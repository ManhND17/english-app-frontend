import { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Square, Trash2, Upload } from 'lucide-react'
import Button from '../common/Button'

export type AudioCommentValue =
  | { kind: 'none' }
  | { kind: 'existing'; url: string }
  | { kind: 'new'; blob: Blob; fileName: string }

export interface AudioCommentInputProps {
  value: AudioCommentValue
  disabled?: boolean
  onChange: (value: AudioCommentValue) => void
  onError: (message: string) => void
}

const MAX_AUDIO_BYTES = 5 * 1024 * 1024
const MAX_RECORDING_MS = 3 * 60 * 1000
const ACCEPTED_AUDIO = '.mp3,.wav,.webm,.m4a,audio/mpeg,audio/wav,audio/webm,audio/mp4,audio/x-m4a'

function extensionFor(mimeType: string) {
  if (mimeType.includes('mp4')) return 'm4a'
  if (mimeType.includes('ogg')) return 'ogg'
  return 'webm'
}

export default function AudioCommentInput({ value, disabled = false, onChange, onError }: AudioCommentInputProps) {
  const [recording, setRecording] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const stopTimerRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const canRecord = typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

  const previewUrl = useMemo(() => value.kind === 'new' ? URL.createObjectURL(value.blob) : value.kind === 'existing' ? value.url : '', [value])
  useEffect(() => () => { if (value.kind === 'new') URL.revokeObjectURL(previewUrl) }, [previewUrl, value.kind])

  useEffect(() => () => {
    if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      const chunks: BlobPart[] = []
      recorder.ondataavailable = event => { if (event.data.size > 0) chunks.push(event.data) }
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop())
        if (stopTimerRef.current) window.clearTimeout(stopTimerRef.current)
        setRecording(false)
        const mimeType = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunks, { type: mimeType })
        if (blob.size === 0) { onError('Không ghi được âm thanh. Vui lòng thử lại.'); return }
        if (blob.size > MAX_AUDIO_BYTES) { onError('Bản ghi vượt quá 5 MB. Vui lòng ghi ngắn hơn.'); return }
        onChange({ kind: 'new', blob, fileName: `nhan-xet.${extensionFor(mimeType)}` })
      }
      recorderRef.current = recorder
      recorder.start()
      setRecording(true)
      stopTimerRef.current = window.setTimeout(() => { if (recorder.state !== 'inactive') recorder.stop() }, MAX_RECORDING_MS)
    } catch {
      onError('Không thể truy cập micro. Hãy cấp quyền micro cho trình duyệt hoặc tải file audio lên.')
    }
  }

  const stopRecording = () => {
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive') recorder.stop()
  }

  const pickFile = (file?: File) => {
    if (!file) return
    if (file.size > MAX_AUDIO_BYTES) { onError('File audio không được vượt quá 5 MB.'); return }
    onChange({ kind: 'new', blob: file, fileName: file.name })
  }

  return (
    <div className="as-audio">
      {value.kind !== 'none' && previewUrl ? (
        <div className="as-audio-preview">
          <audio controls src={previewUrl} />
          <Button variant="ghost" size="sm" icon={<Trash2 size={15} />} disabled={disabled || recording} onClick={() => onChange({ kind: 'none' })}>Xóa audio</Button>
        </div>
      ) : (
        <p className="as-audio-empty">Chưa có nhận xét bằng giọng nói.</p>
      )}
      <div className="as-audio-actions">
        {canRecord && (recording
          ? <Button variant="danger" size="sm" icon={<Square size={14} />} onClick={stopRecording}>Dừng ghi âm</Button>
          : <Button variant="outline" size="sm" icon={<Mic size={15} />} disabled={disabled} onClick={() => void startRecording()}>{value.kind === 'none' ? 'Ghi âm' : 'Ghi âm lại'}</Button>)}
        <Button variant="outline" size="sm" icon={<Upload size={15} />} disabled={disabled || recording} onClick={() => fileInputRef.current?.click()}>Tải file audio</Button>
        <input ref={fileInputRef} className="as-hidden-input" type="file" accept={ACCEPTED_AUDIO} onChange={event => { pickFile(event.target.files?.[0]); event.target.value = '' }} />
        {recording && <span className="as-recording-dot">Đang ghi âm…</span>}
      </div>
      <small>MP3, WAV, WEBM hoặc M4A, tối đa 5 MB; ghi âm tối đa 3 phút.</small>
    </div>
  )
}
