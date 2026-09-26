import { useEffect } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { optimizedImageUrl } from '../../utils/image'

export interface ImageLightboxModalProps {
  imageUrl: string | null
  alt?: string
  title?: string
  onClose: () => void
}

export default function ImageLightboxModal({
  imageUrl,
  alt = 'Ảnh minh họa phóng to',
  title = 'Ảnh minh họa chất lượng cao',
  onClose,
}: ImageLightboxModalProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    if (imageUrl) {
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [imageUrl, onClose])

  if (!imageUrl) return null

  return (
    <div
      className="image-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="image-lightbox-content"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="image-lightbox-close"
          onClick={onClose}
          aria-label="Đóng xem ảnh"
        >
          <X size={18} />
        </button>
        <img
          src={optimizedImageUrl(imageUrl, 'large')}
          alt={alt}
          className="image-lightbox-img"
          decoding="async"
        />
        <div className="image-lightbox-footer">
          <span>{title}</span>
          <a
            href={imageUrl}
            target="_blank"
            rel="noreferrer"
            className="vocab-btn-view-large"
          >
            <ExternalLink size={13} />
            <span>Mở link gốc tab mới</span>
          </a>
        </div>
      </div>
    </div>
  )
}
