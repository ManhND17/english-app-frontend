import { Sparkles } from 'lucide-react'

interface Props {
  disabled: boolean
  forTeacher: boolean
  hasDocument: boolean
  onPick: (question: string) => void
}

const STUDENT_QUESTIONS = [
  'Phân biệt present perfect và past simple',
  'Khi nào dùng since và for?',
  'Tôi hay sai ngữ pháp nào? Nên ôn gì?',
  'Cho tôi ví dụ về câu điều kiện loại 2',
]

const TEACHER_QUESTIONS = [
  'Cách dạy học viên phân biệt present perfect và past simple',
  'Lỗi học viên hay gặp với câu điều kiện loại 2',
  'Gợi ý bài luyện cho thì hiện tại hoàn thành',
  'Giải thích mạo từ a, an, the cho người mới học',
]

const DOCUMENT_QUESTIONS = [
  'Tài liệu này nói về điều gì?',
  'Liệt kê từ vựng quan trọng trong tài liệu',
  'Cho tôi 3 câu hỏi ôn tập về tài liệu này',
]

export default function TutorSuggestions({ disabled, forTeacher, hasDocument, onPick }: Props) {
  const questions = hasDocument ? DOCUMENT_QUESTIONS : forTeacher ? TEACHER_QUESTIONS : STUDENT_QUESTIONS
  return (
    <div className="tutor-suggestions">
      <span className="tutor-suggestions-label"><Sparkles size={14} /> Thử hỏi</span>
      <div className="tutor-suggestions-list">
        {questions.map(question => (
          <button key={question} type="button" className="tutor-suggestion" disabled={disabled} onClick={() => onPick(question)}>
            {question}
          </button>
        ))}
      </div>
    </div>
  )
}
