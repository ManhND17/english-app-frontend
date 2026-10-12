import type { AssignmentSubmissionStatus } from '../../types'
import { submissionStatusLabels } from '../../utils/assignment'

export interface SubmissionStatusBadgeProps {
  status: AssignmentSubmissionStatus
}

export default function SubmissionStatusBadge({ status }: SubmissionStatusBadgeProps) {
  return <span className={`as-badge as-badge--${status.toLowerCase()}`}>{submissionStatusLabels[status]}</span>
}
