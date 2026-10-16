import React, { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react'
import Button from '../common/Button'
import ScrollArea from '../common/ScrollArea'
import { placementQuestionService } from '../../services/placementQuestionService'
import type {
  AdminQuestionRequestPayload,
  CefrLevel,
  PlacementQuestionType,
  QuestionSkill,
} from '../../types'

interface PlacementCsvImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

interface ParsedRow {
  rowNum: number
  cefrLevel: string
  skill: string
  questionType: string
  question: string
  options: string
  correctAnswer: string
  timeoutSeconds: string
  difficultyIndex: string
  explanation: string
  passage: string
  transcript: string
  word: string
  ipaTranscription: string
  assessmentFocus: string
  isValid: boolean
  errorMessage?: string
  payload?: AdminQuestionRequestPayload
}

const VALID_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const VALID_SKILLS: QuestionSkill[] = [
  'VOCABULARY',
  'GRAMMAR',
  'READING',
  'LISTENING',
  'PRONUNCIATION',
]

/** Parse a CSV line taking quotes into account */
function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  result.push(current.trim())
  return result
}

export const PlacementCsvImportModal: React.FC<PlacementCsvImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState<{ current: number; total: number; success: number; failed: number } | null>(null)
  const [importSummary, setImportSummary] = useState<string | null>(null)

  if (!isOpen) return null

  // ─── Download Template CSV ──────────────────────────────────────────────────
  const handleDownloadTemplate = () => {
    const headers = [
      'cefrLevel',
      'skill',
      'questionType',
      'question',
      'options',
      'correctAnswer',
      'timeoutSeconds',
      'difficultyIndex',
      'explanation',
      'passage',
      'transcript',
      'word',
      'ipaTranscription',
      'assessmentFocus',
    ]

    const sampleRows = [
      [
        'A1',
        'VOCABULARY',
        'MULTIPLE_CHOICE',
        'What is the opposite of "big"?',
        'small|huge|tall|wide',
        'small',
        '30',
        '0.2',
        '"big" nghĩa là to lớn, đối nghĩa là "small"',
        '',
        '',
        '',
        '',
        '',
      ],
      [
        'A2',
        'GRAMMAR',
        'FILL_BLANK',
        'Yesterday, she ___ (go) to the supermarket.',
        '',
        'went',
        '30',
        '0.35',
        'Quá khứ đơn của go là went',
        '',
        '',
        '',
        '',
        '',
      ],
      [
        'B1',
        'READING',
        'READING_COMPREHENSION',
        'Why was the shop closed?',
        'Due to holiday|Renovation|Bad weather|Staff meeting',
        'Renovation',
        '45',
        '0.5',
        'Đoạn văn nêu rõ cửa hàng đóng cửa để sửa chữa',
        '"The downtown bookstore announced it will close for two weeks starting Monday for complete interior renovation."',
        '',
        '',
        '',
        '',
      ],
      [
        'B2',
        'LISTENING',
        'LISTENING',
        'What time will the train depart?',
        '8:15 AM|8:45 AM|9:00 AM|9:30 AM',
        '8:45 AM',
        '45',
        '0.6',
        'Thông báo nói rõ chuyến tàu lùi lại lúc 8:45 AM',
        '',
        '"Attention passengers, the morning express to Chicago has been rescheduled to 8:45 AM due to platform maintenance."',
        '',
        '',
        '',
      ],
      [
        'A2',
        'PRONUNCIATION',
        'PRONUNCIATION',
        '',
        '',
        'comfortable',
        '60',
        '0.4',
        '',
        '',
        '',
        'comfortable',
        '/ˈkʌm.fər.tə.bəl/',
        'stress on first syllable',
      ],
    ]

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...sampleRows.map((r) => r.join(','))].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'placement_questions_template.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // ─── Handle File Upload & Parse ─────────────────────────────────────────────
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImportSummary(null)
    setProgress(null)

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      if (!text) return

      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0)
      if (lines.length <= 1) {
        alert('File CSV không có dữ liệu câu hỏi!')
        return
      }

      const parsed: ParsedRow[] = []
      // Skip header line
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i]
        const cols = parseCsvLine(line)

        const rowNum = i + 1
        const cefrLevel = (cols[0] || '').trim().toUpperCase()
        const skill = (cols[1] || '').trim().toUpperCase()
        const questionType = (cols[2] || '').trim().toUpperCase()
        const question = (cols[3] || '').trim()
        const optionsRaw = (cols[4] || '').trim()
        const correctAnswer = (cols[5] || '').trim()
        const timeoutSeconds = (cols[6] || '30').trim()
        const difficultyIndex = (cols[7] || '0.5').trim()
        const explanation = (cols[8] || '').trim()
        const passage = (cols[9] || '').trim()
        const transcript = (cols[10] || '').trim()
        const word = (cols[11] || '').trim()
        const ipaTranscription = (cols[12] || '').trim()
        const assessmentFocus = (cols[13] || '').trim()

        // Validate
        let isValid = true
        let errorMessage = ''

        if (!VALID_LEVELS.includes(cefrLevel as CefrLevel)) {
          isValid = false
          errorMessage = `Trình độ CEFR không hợp lệ: "${cefrLevel}". Phải là A1, A2, B1, B2, C1, C2.`
        } else if (!VALID_SKILLS.includes(skill as QuestionSkill)) {
          isValid = false
          errorMessage = `Kỹ năng không hợp lệ: "${skill}". Phải là VOCABULARY, GRAMMAR, READING, LISTENING, PRONUNCIATION.`
        } else if (
          skill === 'LISTENING' &&
          questionType !== 'LISTENING'
        ) {
          isValid = false
          errorMessage = 'Kỹ năng LISTENING chỉ chấp nhận loại câu hỏi LISTENING.'
        } else if (
          skill === 'READING' &&
          questionType !== 'READING_COMPREHENSION'
        ) {
          isValid = false
          errorMessage = 'Kỹ năng READING chỉ chấp nhận loại câu hỏi READING_COMPREHENSION.'
        } else if (
          skill === 'PRONUNCIATION' &&
          questionType !== 'PRONUNCIATION'
        ) {
          isValid = false
          errorMessage = 'Kỹ năng PRONUNCIATION chỉ chấp nhận loại câu hỏi PRONUNCIATION.'
        } else if (
          (skill === 'VOCABULARY' || skill === 'GRAMMAR') &&
          questionType !== 'MULTIPLE_CHOICE' &&
          questionType !== 'FILL_BLANK'
        ) {
          isValid = false
          errorMessage = 'Kỹ năng VOCABULARY/GRAMMAR chỉ chấp nhận MULTIPLE_CHOICE hoặc FILL_BLANK.'
        } else if (questionType === 'PRONUNCIATION') {
          if (!word) {
            isValid = false
            errorMessage = 'Câu PRONUNCIATION cần có "word".'
          } else if (correctAnswer.toLowerCase() !== word.toLowerCase()) {
            isValid = false
            errorMessage = `Đáp án đúng (${correctAnswer}) phải trùng với từ phát âm (${word}).`
          }
        } else if (questionType === 'MULTIPLE_CHOICE' || questionType === 'READING_COMPREHENSION' || questionType === 'LISTENING') {
          const opts = optionsRaw.split('|').map((o) => o.trim()).filter(Boolean)
          if (opts.length < 2) {
            isValid = false
            errorMessage = 'Cần ít nhất 2 phương án lựa chọn phân cách bằng dấu gạch đứng "|".'
          } else if (!opts.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
            isValid = false
            errorMessage = `Đáp án đúng "${correctAnswer}" không nằm trong danh sách lựa chọn (${optionsRaw}).`
          }
        }

        // Build payload if valid
        let payload: AdminQuestionRequestPayload | undefined
        if (isValid) {
          let contentObj: Record<string, any> = {}
          if (questionType === 'MULTIPLE_CHOICE') {
            contentObj = {
              question,
              options: optionsRaw.split('|').map((o) => o.trim()).filter(Boolean),
              explanation: explanation || undefined,
            }
          } else if (questionType === 'FILL_BLANK') {
            contentObj = {
              question,
              explanation: explanation || undefined,
            }
          } else if (questionType === 'READING_COMPREHENSION') {
            contentObj = {
              passage,
              question,
              options: optionsRaw.split('|').map((o) => o.trim()).filter(Boolean),
              explanation: explanation || undefined,
            }
          } else if (questionType === 'LISTENING') {
            contentObj = {
              transcript,
              question,
              options: optionsRaw.split('|').map((o) => o.trim()).filter(Boolean),
              explanation: explanation || undefined,
            }
          } else if (questionType === 'PRONUNCIATION') {
            contentObj = {
              word,
              referenceText: word,
              ipaTranscription,
              assessmentFocus,
              instruction: 'Read the text clearly at a natural pace.',
            }
          }

          payload = {
            cefrLevel: cefrLevel as CefrLevel,
            skill: skill as QuestionSkill,
            questionType: questionType as PlacementQuestionType,
            contentJson: JSON.stringify(contentObj),
            correctAnswer,
            timeoutSeconds: Number(timeoutSeconds) || 30,
            difficultyIndex: difficultyIndex ? Number(difficultyIndex) : 0.5,
            // LISTENING questions MUST start inactive so audio can be generated first
            isActive: questionType === 'LISTENING' ? false : true,
          }
        }

        parsed.push({
          rowNum,
          cefrLevel,
          skill,
          questionType,
          question: question || word,
          options: optionsRaw,
          correctAnswer,
          timeoutSeconds,
          difficultyIndex,
          explanation,
          passage,
          transcript,
          word,
          ipaTranscription,
          assessmentFocus,
          isValid,
          errorMessage,
          payload,
        })
      }

      setRows(parsed)
    }
    reader.readAsText(file, 'utf-8')
  }

  // ─── Execute Batch Import ───────────────────────────────────────────────────
  const handleStartImport = async () => {
    const validRows = rows.filter((r) => r.isValid && r.payload)
    if (validRows.length === 0) {
      alert('Không có dòng dữ liệu hợp lệ nào để import!')
      return
    }

    setIsProcessing(true)
    let successCount = 0
    let failedCount = 0

    setProgress({
      current: 0,
      total: validRows.length,
      success: 0,
      failed: 0,
    })

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i]
      try {
        await placementQuestionService.createQuestion(row.payload!)
        successCount++
      } catch (err: any) {
        console.error(`Error importing row #${row.rowNum}:`, err?.message)
        failedCount++
      }

      setProgress({
        current: i + 1,
        total: validRows.length,
        success: successCount,
        failed: failedCount,
      })
    }

    setIsProcessing(false)
    setImportSummary(
      `Hoàn tất import! Thành công: ${successCount} câu hỏi, Thất bại: ${failedCount} câu hỏi.`
    )
    if (successCount > 0) {
      onSuccess()
    }
  }

  const validCount = rows.filter((r) => r.isValid).length
  const invalidCount = rows.length - validCount

  return (
    <div
      className="tm-overlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose()
      }}
    >
      <div className="tm-modal tm-modal-lg" style={{ maxWidth: '920px', width: '92%' }}>
        <div className="tm-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <FileSpreadsheet size={20} style={{ color: 'var(--brand)' }} />
            <h2 className="tm-modal-title">Nhập câu hỏi Placement Test hàng loạt từ CSV</h2>
          </div>
          <button
            type="button"
            className="tm-icon-btn tm-modal-close-top"
            onClick={onClose}
            disabled={isProcessing}
          >
            <X size={18} />
          </button>
        </div>

        <div className="pq-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Instructions and Download Template */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ fontSize: '0.86rem', color: 'var(--text)', lineHeight: '1.5' }}>
              <strong>Hướng dẫn nhập file CSV:</strong>
              <ul style={{ margin: '0.35rem 0 0 1.25rem', padding: 0, color: 'var(--muted)' }}>
                <li>Hỗ trợ 5 loại câu hỏi: MULTIPLE_CHOICE, FILL_BLANK, READING, LISTENING, PRONUNCIATION.</li>
                <li>Các lựa chọn trắc nghiệm phân cách bằng dấu gạch đứng (Ví dụ: <code>A|B|C|D</code>).</li>
                <li>Câu hỏi LISTENING sẽ tự động lưu ở trạng thái Inactive để Admin dùng tính năng sinh audio TTS sau.</li>
              </ul>
            </div>

            <Button variant="secondary" onClick={handleDownloadTemplate} disabled={isProcessing}>
              <Download size={15} />
              <span>Tải file mẫu (Template CSV)</span>
            </Button>
          </div>

          {/* File Picker */}
          <div>
            <label
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px dashed var(--border)',
                borderRadius: '10px',
                padding: '2rem 1rem',
                cursor: isProcessing ? 'not-allowed' : 'pointer',
                background: 'var(--surface)',
                transition: 'border-color 0.15s ease',
              }}
            >
              <Upload size={32} style={{ color: 'var(--brand)', marginBottom: '0.5rem' }} />
              <strong style={{ fontSize: '0.95rem', color: 'var(--text)' }}>
                Bấm vào đây để chọn tệp CSV từ máy tính
              </strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                Hỗ trợ định dạng .csv (UTF-8 encoding)
              </span>
              <input
                type="file"
                accept=".csv"
                style={{ display: 'none' }}
                disabled={isProcessing}
                onChange={handleFileChange}
              />
            </label>
          </div>

          {/* Summary or Progress */}
          {progress && (
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '8px',
                padding: '1rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                <span>
                  Đang xử lý: {progress.current} / {progress.total} câu hỏi...
                </span>
                <span>
                  Thành công: <strong style={{ color: '#10b981' }}>{progress.success}</strong> | Thất bại: <strong style={{ color: '#ef4444' }}>{progress.failed}</strong>
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: '8px',
                  background: '#dbeafe',
                  borderRadius: '9999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.round((progress.current / progress.total) * 100)}%`,
                    background: 'var(--brand)',
                    transition: 'width 0.2s ease',
                  }}
                />
              </div>
            </div>
          )}

          {importSummary && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                color: '#065f46',
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.9rem',
              }}
            >
              {importSummary}
            </div>
          )}

          {/* Parsed Rows Preview */}
          {rows.length > 0 && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                <strong style={{ fontSize: '0.95rem', color: 'var(--text)' }}>
                  Xem trước dữ liệu ({rows.length} dòng):
                </strong>
                <div style={{ display: 'flex', gap: '0.65rem', fontSize: '0.82rem' }}>
                  <span style={{ color: '#059669', fontWeight: 700 }}>
                    ✓ {validCount} dòng hợp lệ
                  </span>
                  {invalidCount > 0 && (
                    <span style={{ color: '#dc2626', fontWeight: 700 }}>
                      ✗ {invalidCount} dòng có lỗi
                    </span>
                  )}
                </div>
              </div>

              <div style={{ border: '1px solid var(--border)', borderRadius: '8px', overflow: 'hidden' }}>
                <ScrollArea direction="both" style={{ maxHeight: '280px' }}>
                  <table className="pq-table" style={{ fontSize: '0.82rem' }}>
                    <thead>
                      <tr>
                        <th style={{ width: '45px' }}>Dòng</th>
                        <th style={{ width: '85px' }}>Trạng thái</th>
                        <th style={{ width: '65px' }}>CEFR</th>
                        <th style={{ width: '95px' }}>Kỹ năng</th>
                        <th style={{ width: '120px' }}>Loại câu</th>
                        <th style={{ width: '240px' }}>Nội dung</th>
                        <th style={{ width: '120px' }}>Đáp án</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.rowNum} style={{ background: r.isValid ? undefined : '#fef2f2' }}>
                          <td>#{r.rowNum}</td>
                          <td>
                            {r.isValid ? (
                              <span style={{ color: '#059669', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                                <CheckCircle2 size={13} /> Hợp lệ
                              </span>
                            ) : (
                              <span style={{ color: '#dc2626', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }} title={r.errorMessage}>
                                <AlertCircle size={13} /> Lỗi
                              </span>
                            )}
                          </td>
                          <td><strong>{r.cefrLevel}</strong></td>
                          <td>{r.skill}</td>
                          <td><span className="pq-type-tag">{r.questionType}</span></td>
                          <td>
                            <div style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {r.question}
                            </div>
                            {!r.isValid && r.errorMessage && (
                              <small style={{ color: '#dc2626', display: 'block', marginTop: '0.15rem' }}>
                                {r.errorMessage}
                              </small>
                            )}
                          </td>
                          <td>
                            <code style={{ background: '#f1f5f9', padding: '0.1rem 0.35rem', borderRadius: '4px' }}>
                              {r.correctAnswer}
                            </code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              </div>
            </div>
          )}
        </div>

        <div className="tm-modal-footer">
          <Button variant="secondary" onClick={onClose} disabled={isProcessing}>
            Đóng
          </Button>
          <Button
            variant="primary"
            disabled={validCount === 0 || isProcessing}
            onClick={handleStartImport}
          >
            {isProcessing ? (
              <>
                <RefreshCw size={15} className="spin" />
                <span>Đang Import...</span>
              </>
            ) : (
              <>
                <Upload size={15} />
                <span>Bắt đầu Import ({validCount} câu hợp lệ)</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
