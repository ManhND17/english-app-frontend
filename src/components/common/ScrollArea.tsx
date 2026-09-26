import { CSSProperties, HTMLAttributes, ReactNode, forwardRef } from 'react'

export type ScrollDirection = 'vertical' | 'horizontal' | 'both'

export interface ScrollAreaProps extends HTMLAttributes<HTMLDivElement> {
  /** Which axis may scroll; the other axis is clipped. Default: vertical. */
  direction?: ScrollDirection
  /** Caps the height (vertical/both); number = px. */
  maxHeight?: number | string
  /** Light thumb for dark surfaces such as the sidebar. */
  variant?: 'default' | 'dark'
  children?: ReactNode
}

/**
 * Shared scroll container with the app's thin scrollbar (styles/scroll-area.css).
 * The same look is available as CSS classes: `scroll-area scroll-area--vertical|horizontal|both`.
 */
const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { direction = 'vertical', maxHeight, variant = 'default', className = '', style, children, ...rest },
  ref,
) {
  const classes = ['scroll-area', `scroll-area--${direction}`, variant === 'dark' ? 'scroll-area--dark' : '', className].filter(Boolean).join(' ')
  const sizing = maxHeight === undefined ? style : { ...style, '--scroll-max-height': typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight } as CSSProperties
  return <div ref={ref} className={classes} style={sizing} {...rest}>{children}</div>
})

export default ScrollArea
