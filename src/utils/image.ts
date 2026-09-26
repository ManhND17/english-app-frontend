/**
 * Rendered-size presets. Pixel values are about 2x the CSS box so images stay sharp on HiDPI screens:
 * thumb covers boxes up to about 56px (list icons, avatars), card up to about 120px (previews), large is for the lightbox.
 */
export type ImageSize = 'thumb' | 'card' | 'large'

const SIZE_PX: Record<ImageSize, number> = { thumb: 96, card: 240, large: 1200 }

/**
 * Returns a CDN-resized URL for Unsplash and Cloudinary images; other URLs (including blob:/data: previews) are unchanged.
 * Stored URLs point at the original full-resolution photos (often 2–4 MB), which made list pages slow.
 */
export function optimizedImageUrl(url: string | null | undefined, size: ImageSize): string {
  if (!url) return ''
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return url
  }
  const px = SIZE_PX[size]
  const crop = size !== 'large'

  if (parsed.hostname === 'images.unsplash.com') {
    parsed.searchParams.set('w', String(px))
    if (crop) {
      parsed.searchParams.set('h', String(px))
      parsed.searchParams.set('fit', 'crop')
    } else {
      parsed.searchParams.delete('h')
      parsed.searchParams.set('fit', 'max')
    }
    parsed.searchParams.set('auto', 'format')
    parsed.searchParams.set('q', crop ? '70' : '80')
    return parsed.toString()
  }

  const marker = '/image/upload/'
  if (parsed.hostname === 'res.cloudinary.com' && parsed.pathname.includes(marker)) {
    const transform = crop ? `c_fill,w_${px},h_${px},f_auto,q_auto` : `c_limit,w_${px},f_auto,q_auto`
    parsed.pathname = parsed.pathname.replace(marker, `${marker}${transform}/`)
    return parsed.toString()
  }

  return url
}
