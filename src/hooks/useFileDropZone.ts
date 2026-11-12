import { useRef, useState, type DragEvent } from 'react'

/**
 * Handlers for an element that accepts dropped files, plus whether files are being dragged over it.
 * Only drags that carry files react, so dragging text or images inside the page is unaffected.
 */
export function useFileDropZone(enabled: boolean, onFiles: (files: File[]) => void) {
  const [dragOver, setDragOver] = useState(false)
  // dragenter/dragleave also fire for every child element; count them so the overlay does not flicker.
  const depthRef = useRef(0)

  const carriesFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files')

  const handlers = {
    onDragEnter: (e: DragEvent) => {
      if (!enabled || !carriesFiles(e)) return
      e.preventDefault()
      depthRef.current += 1
      setDragOver(true)
    },
    onDragOver: (e: DragEvent) => {
      if (enabled && carriesFiles(e)) e.preventDefault()
    },
    onDragLeave: (e: DragEvent) => {
      if (!enabled || !carriesFiles(e)) return
      depthRef.current = Math.max(0, depthRef.current - 1)
      if (depthRef.current === 0) setDragOver(false)
    },
    onDrop: (e: DragEvent) => {
      if (!enabled || !carriesFiles(e)) return
      e.preventDefault()
      depthRef.current = 0
      setDragOver(false)
      onFiles(Array.from(e.dataTransfer.files ?? []))
    },
  }

  return { dragOver, handlers }
}
