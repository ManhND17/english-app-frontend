import { AlertTriangle, CheckCircle2, CircleAlert } from 'lucide-react'
import type { ExerciseContentValidation } from '../../skillExerciseTypes'

export default function ExerciseValidationPanel({ validation }: { validation?: ExerciseContentValidation | null }) {
  if (!validation) return null
  if (validation.valid && validation.warnings.length === 0) {
    return (
      <section className="se-validation se-validation--valid" aria-live="polite">
        <CheckCircle2 size={18} />
        <div><strong>Sẵn sàng xuất bản</strong><p>Nội dung đã vượt qua toàn bộ kiểm tra.</p></div>
      </section>
    )
  }

  return (
    <section className="se-validation" aria-live="polite">
      {validation.errors.length > 0 && (
        <div className="se-validation-group se-validation-group--error">
          <div className="se-validation-title"><CircleAlert size={18} /><strong>Cần sửa trước khi xuất bản</strong></div>
          <ul>{validation.errors.map((issue, index) => <li key={`${issue.code}-${issue.itemPosition ?? 'root'}-${index}`}>{issue.itemPosition ? `Câu ${issue.itemPosition}: ` : ''}{issue.message}</li>)}</ul>
        </div>
      )}
      {validation.warnings.length > 0 && (
        <div className="se-validation-group se-validation-group--warning">
          <div className="se-validation-title"><AlertTriangle size={18} /><strong>Cảnh báo chất lượng</strong></div>
          <ul>{validation.warnings.map((issue, index) => <li key={`${issue.code}-${issue.itemPosition ?? 'root'}-${index}`}>{issue.itemPosition ? `Câu ${issue.itemPosition}: ` : ''}{issue.message}</li>)}</ul>
        </div>
      )}
    </section>
  )
}

