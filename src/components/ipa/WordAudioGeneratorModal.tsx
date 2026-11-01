import { FormEvent, useEffect, useRef, useState } from 'react'
import { Check, Copy, Sparkles, Square, Volume2, X } from 'lucide-react'
import Button from '../common/Button'
import { toast } from '../../lib/toast'
import { ipaService } from '../../services/ipaService'
import type { GeneratedWordAudioResponse, WordAudioAccent, WordAudioGender } from '../../types'

export interface WordAudioGeneratorModalProps {
  isOpen: boolean
  onClose: () => void
}

const VOICE_PREVIEW_LABELS: Record<WordAudioAccent, Record<WordAudioGender, string>> = {
  US: {
    FEMALE: 'en-US-JennyNeural · Chuẩn bản xứ Mỹ',
    MALE: 'en-US-GuyNeural · Trầm tự nhiên Mỹ',
  },
  UK: {
    FEMALE: 'en-GB-SoniaNeural · Chuẩn Anh RP',
    MALE: 'en-GB-RyanNeural · Trầm ấm Anh Quốc',
  },
}

export default function WordAudioGeneratorModal({ isOpen, onClose }: WordAudioGeneratorModalProps) {
  const [word, setWord] = useState('')
  const [accent, setAccent] = useState<WordAudioAccent>('US')
  const [gender, setGender] = useState<WordAudioGender>('FEMALE')
  const [isGenerating, setIsGenerating] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [result, setResult] = useState<GeneratedWordAudioResponse | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [copied, setCopied] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    setIsPlaying(false)
  }

  useEffect(() => {
    if (!isOpen) {
      stopPreview()
    }
    return () => {
      stopPreview()
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [isOpen])

  if (!isOpen) {
    return null
  }

  const handleClose = () => {
    if (isGenerating) return
    stopPreview()
    onClose()
  }

  const handleGenerate = async (event: FormEvent) => {
    event.preventDefault()
    const trimmedWord = word.trim()
    if (!trimmedWord) {
      setErrorMessage('Vui lòng nhập từ vựng hoặc cụm từ cần sinh audio.')
      return
    }

    stopPreview()
    setIsGenerating(true)
    setErrorMessage('')
    setCopied(false)

    try {
      const generated = await ipaService.generateWordAudio({
        word: trimmedWord,
        accent,
        gender,
      })
      setResult(generated)
      toast.success(`Đã sinh link audio ${generated.accent} cho "${generated.word}"!`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể sinh audio từ vựng. Vui lòng kiểm tra dịch vụ Azure TTS.'
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleTogglePlay = () => {
    if (!result?.audioUrl) return

    if (isPlaying) {
      stopPreview()
      return
    }

    stopPreview()
    const audio = new Audio(result.audioUrl)
    audioRef.current = audio
    setIsPlaying(true)
    audio.onended = () => setIsPlaying(false)
    audio.onerror = () => {
      setIsPlaying(false)
      toast.error('Không thể phát file audio này.')
    }
    audio.play().catch(() => {
      setIsPlaying(false)
      toast.error('Trình duyệt không thể phát file audio này.')
    })
  }

  const handleCopyUrl = async () => {
    if (!result?.audioUrl) return
    try {
      await navigator.clipboard.writeText(result.audioUrl)
      setCopied(true)
      toast.success('Đã sao chép link audio vào bộ nhớ tạm!')
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Không thể tự động sao chép, vui lòng bôi đen và copy thủ công.')
    }
  }

  return (
    <div className="ipa-modal-overlay" onClick={handleClose}>
      <div className="ipa-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleGenerate}>
          <div className="ipa-modal-header">
            <h3 className="ipa-modal-title">
              <Sparkles size={17} color="var(--brand)" />
              Sinh Audio Từ Vựng (US / UK)
            </h3>
            <button
              type="button"
              className="ipa-drawer-close-btn"
              onClick={handleClose}
              disabled={isGenerating}
              aria-label="Đóng"
            >
              <X size={16} />
            </button>
          </div>

          <div className="ipa-modal-body">
            <div className="ipa-tts-info-banner">
              <Volume2 size={16} className="ipa-tts-info-icon" />
              <span>
                Nhập từ hoặc cụm từ tiếng Anh cần tạo phát âm. Hệ thống sinh file MP3 qua <strong>Azure Neural TTS</strong> và trả về đường dẫn cố định để bạn sao chép thủ công.
              </span>
            </div>

            <div className="ipa-form-group">
              <label className="ipa-form-label" htmlFor="ipa-word-tts-input">
                Từ vựng / Cụm từ tiếng Anh
              </label>
              <input
                id="ipa-word-tts-input"
                type="text"
                className="ipa-form-input"
                placeholder="Ví dụ: schedule, resilient, sustainable..."
                value={word}
                maxLength={150}
                autoFocus
                disabled={isGenerating}
                onChange={(e) => setWord(e.target.value)}
              />
            </div>

            <div className="ipa-form-group">
              <span className="ipa-form-label">Giọng vùng miền (Accent)</span>
              <div className="ipa-word-tts-options" role="radiogroup" aria-label="Chọn giọng vùng miền">
                <button
                  type="button"
                  role="radio"
                  aria-checked={accent === 'US'}
                  disabled={isGenerating}
                  className={`ipa-word-tts-choice${accent === 'US' ? ' is-selected' : ''}`}
                  onClick={() => setAccent('US')}
                >
                  <strong>Anh - Mỹ (US)</strong>
                  <small>Phát âm chuẩn Bắc Mỹ</small>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={accent === 'UK'}
                  disabled={isGenerating}
                  className={`ipa-word-tts-choice${accent === 'UK' ? ' is-selected' : ''}`}
                  onClick={() => setAccent('UK')}
                >
                  <strong>Anh - Anh (UK)</strong>
                  <small>Phát âm chuẩn British RP</small>
                </button>
              </div>
            </div>

            <div className="ipa-form-group">
              <span className="ipa-form-label">Giới tính giọng đọc</span>
              <div className="ipa-word-tts-options" role="radiogroup" aria-label="Chọn giới tính giọng đọc">
                <button
                  type="button"
                  role="radio"
                  aria-checked={gender === 'FEMALE'}
                  disabled={isGenerating}
                  className={`ipa-word-tts-choice${gender === 'FEMALE' ? ' is-selected' : ''}`}
                  onClick={() => setGender('FEMALE')}
                >
                  <strong>Giọng Nữ</strong>
                  <small>{VOICE_PREVIEW_LABELS[accent].FEMALE}</small>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={gender === 'MALE'}
                  disabled={isGenerating}
                  className={`ipa-word-tts-choice${gender === 'MALE' ? ' is-selected' : ''}`}
                  onClick={() => setGender('MALE')}
                >
                  <strong>Giọng Nam</strong>
                  <small>{VOICE_PREVIEW_LABELS[accent].MALE}</small>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="ipa-word-tts-error" role="alert">
                {errorMessage}
              </div>
            )}

            {result && (
              <div className="ipa-word-tts-result">
                <div className="ipa-word-tts-result-head">
                  <span className="ipa-word-tts-result-meta">
                    Link audio cho &ldquo;{result.word}&rdquo; ({result.accent} · {result.gender === 'FEMALE' ? 'Nữ' : 'Nam'})
                  </span>
                  <span className="ipa-word-tts-result-voice">{result.voiceName}</span>
                </div>

                <div className="ipa-audio-input-wrap">
                  <input
                    type="url"
                    readOnly
                    className="ipa-form-input"
                    value={result.audioUrl}
                    aria-label="Link audio đã sinh"
                    onFocus={(e) => e.currentTarget.select()}
                  />
                  <button
                    type="button"
                    className={`ipa-audio-preview-btn ipa-word-tts-copy-btn${copied ? ' is-copied' : ''}`}
                    onClick={handleCopyUrl}
                    title="Sao chép link audio"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Đã chép' : 'Copy link'}</span>
                  </button>
                </div>

                <div className="ipa-word-tts-player-row">
                  <button
                    type="button"
                    className={`ipa-audio-preview-btn${isPlaying ? ' playing' : ''}`}
                    onClick={handleTogglePlay}
                  >
                    {isPlaying ? <Square size={13} /> : <Volume2 size={14} />}
                    <span>{isPlaying ? 'Dừng nghe' : 'Nghe thử'}</span>
                  </button>
                  <audio
                    className="ipa-word-tts-audio"
                    controls
                    preload="metadata"
                    src={result.audioUrl}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="ipa-modal-footer">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleClose}
              disabled={isGenerating}
            >
              Đóng
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={<Sparkles size={15} className={isGenerating ? 'cm-spin' : ''} />}
              disabled={isGenerating || !word.trim()}
            >
              {isGenerating ? 'Đang sinh Audio...' : 'Sinh link Audio'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

