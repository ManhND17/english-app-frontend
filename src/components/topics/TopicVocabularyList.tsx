import { useState, useEffect, useRef, useCallback } from 'react'
import { formatPartsOfSpeech } from '../vocabulary/partOfSpeechLabels'
import { Search, Volume2, VolumeX, BookOpen, RefreshCw, AlertCircle } from 'lucide-react'
import { vocabularyService } from '../../services/vocabularyService'
import type { Vocabulary } from '../../types'
import { optimizedImageUrl } from '../../utils/image'
import Pagination from '../common/Pagination'
import ScrollArea from '../common/ScrollArea'
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch'
import { usePagination } from '../../hooks/usePagination'

export interface TopicVocabularyListProps {
  topicId?: number
  topicName?: string
  canManage?: boolean
}

export default function TopicVocabularyList({ topicId, topicName,}: TopicVocabularyListProps) {
  const [vocabularies, setVocabularies] = useState<Vocabulary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const { page, size, setPage, setSize } = usePagination({ defaultSize: 10 })
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [playingId, setPlayingId] = useState<number | null>(null)

  const audioRef = useRef<HTMLAudioElement | null>(null)

  useDebouncedSearch(search, value => { setDebouncedSearch(value); setPage(0) })

  // Cleanup audio khi unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }
  }, [])

  const fetchVocabularies = useCallback(async () => {
    if (!topicId) return
    setLoading(true)
    setError(null)
    try {
      const res = await vocabularyService.listByTopic({
        topicId,
        page,
        size,
        wordSearch: debouncedSearch || undefined,
      })
      setVocabularies(res.content || [])
      setTotalPages(res.totalPages || 0)
      setTotalElements(res.totalElements || 0)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách từ vựng.')
    } finally {
      setLoading(false)
    }
  }, [topicId, page, size, debouncedSearch])

  useEffect(() => {
    if (topicId) {
      fetchVocabularies()
    }
  }, [fetchVocabularies, topicId])

  const handlePlayAudio = (vocab: Vocabulary) => {
    const audioUrl = vocab.audioUsUrl || vocab.audioUkUrl
    if (!audioUrl) return

    if (audioRef.current) {
      audioRef.current.pause()
    }

    const audio = new Audio(audioUrl)
    audioRef.current = audio
    setPlayingId(vocab.id)

    audio.play().catch(() => {
      setPlayingId(null)
    })

    audio.onended = () => {
      setPlayingId(null)
    }

    audio.onerror = () => {
      setPlayingId(null)
    }
  }

  // Trường hợp tạo mới chủ đề (chưa có topicId)
  if (!topicId) {
    return (
      <div className="tm-vocab-card tm-vocab-card--disabled">
        <div className="tm-vocab-card-header">
          <div>
            <h2 className="tm-card-title">Danh sách từ vựng thuộc chủ đề</h2>
            <span className="tm-card-subtitle">
              Quản lý các từ vựng và phiên âm được học viên luyện tập trong chủ đề này
            </span>
          </div>
        </div>
        <div className="tm-vocab-notice-box">
          <BookOpen size={28} className="tm-vocab-notice-icon" />
          <div className="tm-vocab-notice-text">
            <strong>Chưa có danh sách từ vựng</strong>
            <p>Vui lòng lưu thông tin chủ đề mới trước khi bắt đầu xem và quản lý danh sách từ vựng.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="tm-vocab-card">
      <div className="tm-vocab-card-header">
        <div className="tm-vocab-title-col">
          <div className="tm-vocab-title-row">
            <h2 className="tm-card-title">Danh sách từ vựng thuộc chủ đề</h2>
            <span className="tm-vocab-count-badge">
              {totalElements} từ vựng
            </span>
          </div>
          <span className="tm-card-subtitle">
            {topicName ? `Từ vựng trong chủ đề "${topicName}"` : 'Các từ vựng gắn với chủ đề này trên ứng dụng'}
          </span>
        </div>

        <div className="tm-vocab-actions">
          <div className="tm-vocab-search-wrap">
            <Search size={16} className="tm-vocab-search-icon" />
            <input
              type="text"
              className="tm-vocab-search-input"
              placeholder="Tìm từ vựng tiếng Anh..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="tm-vocab-search-clear"
                onClick={() => setSearch('')}
                title="Xóa tìm kiếm"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {error ? (
        <div className="tm-vocab-error">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button
            type="button"
            className="tm-vocab-retry-btn"
            onClick={fetchVocabularies}
          >
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      ) : loading && vocabularies.length === 0 ? (
        <div className="tm-vocab-loading">
          <RefreshCw size={24} className="tm-spin" />
          <span>Đang nạp danh sách từ vựng...</span>
        </div>
      ) : vocabularies.length === 0 ? (
        <div className="tm-vocab-empty">
          <BookOpen size={40} className="tm-vocab-empty-icon" />
          <h3>{debouncedSearch ? 'Không tìm thấy từ vựng phù hợp' : 'Chưa có từ vựng nào trong chủ đề'}</h3>
          <p>
            {debouncedSearch
              ? `Không có kết quả nào khớp với "${debouncedSearch}". Thử tìm với từ khóa khác.`
              : 'Chủ đề này hiện chưa được gán từ vựng nào trong kho học liệu.'}
          </p>
        </div>
      ) : (
        <ScrollArea direction="horizontal" className="tm-vocab-table-container">
          <table className="tm-table">
            <thead>
              <tr>
                <th className="tm-col-id">STT</th>
                <th>Từ vựng & Phiên âm</th>
                <th>Nghĩa tiếng Việt</th>
                <th className="tm-col-center">Cấp độ CEFR</th>
                <th className="tm-col-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {vocabularies.map((vocab, index) => {
                const hasAudio = Boolean(vocab.audioUsUrl || vocab.audioUkUrl)
                const isPlaying = playingId === vocab.id

                return (
                  <tr key={vocab.id}>
                    <td className="tm-col-id">
                      {page * size + index + 1}
                    </td>

                    <td>
                      <div className="tm-vocab-word-cell">
                        {vocab.imageUrl && (
                          <img
                            src={optimizedImageUrl(vocab.imageUrl, 'thumb')}
                            alt={vocab.word}
                            className="tm-vocab-thumb"
                            width={38}
                            height={38}
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                        <div className="tm-vocab-word-info">
                          <span className="tm-vocab-word-text">{vocab.word}</span>
                          {vocab.ipaTranscription && (
                            <span className="tm-vocab-ipa">{vocab.ipaTranscription}</span>
                          )}
                        </div>

                        {hasAudio ? (
                          <button
                            type="button"
                            className={`tm-vocab-audio-btn${isPlaying ? ' tm-vocab-audio-btn--playing' : ''}`}
                            onClick={() => handlePlayAudio(vocab)}
                            title={isPlaying ? 'Đang phát âm...' : 'Nghe phát âm'}
                          >
                            <Volume2 size={16} />
                          </button>
                        ) : (
                          <span className="tm-vocab-audio-btn tm-vocab-audio-btn--disabled" title="Chưa có file âm thanh">
                            <VolumeX size={16} />
                          </span>
                        )}
                      </div>
                    </td>

                    <td>
                      <span className="tm-vocab-def">{vocab.partsOfSpeech?.length ? `(${formatPartsOfSpeech(vocab.partsOfSpeech)}) ` : ''}{vocab.definitionVi || '—'}</span>
                    </td>

                    <td className="tm-col-center">
                      {vocab.cefrLevel ? (
                        <span className={`tm-cefr-badge tm-cefr-${vocab.cefrLevel.toLowerCase()}`}>
                          {vocab.cefrLevel}
                        </span>
                      ) : (
                        <span className="tm-badge-muted">—</span>
                      )}
                    </td>

                    <td className="tm-col-center">
                      <span className={vocab.status === 'PUBLISHED' ? 'tm-badge-active' : 'tm-badge-inactive'}>
                        {vocab.status === 'PUBLISHED' ? 'Đang hoạt động' : vocab.status === 'DRAFT' ? 'Bản nháp' : (vocab.status || 'Chưa định nghĩa')}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ScrollArea>
      )}

      {totalElements > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalElements={totalElements}
          itemName="từ vựng"
          loading={loading}
          size={size}
          onPageChange={setPage}
          onSizeChange={(newSize) => {
            setSize(newSize)
            setPage(0)
          }}
        />
      )}
    </div>
  )
}
