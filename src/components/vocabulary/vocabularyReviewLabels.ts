import type { VocabularyImportItemStatus, VocabularyQualityFlag, VocabularySource } from '../../types'

export const QUALITY_FLAG_LABEL: Record<VocabularyQualityFlag, { label: string; hint: string }> = {
  POS_MISSING: { label: 'Thiếu loại từ', hint: 'Từ chưa có loại từ; cần bổ sung trước khi duyệt.' },
  AI_GENERATED: { label: 'Nội dung do AI viết', hint: 'Nghĩa hoặc câu ví dụ không có trong nguồn dữ liệu mở, do AI viết thêm.' },
  IPA_MISSING: { label: 'IPA chưa kiểm chứng', hint: 'Từ điển phát âm không có từ này; IPA do AI điền.' },
  IPA_HETERONYM: { label: 'Nhiều cách đọc', hint: 'Từ có nhiều cách phát âm theo nghĩa; kiểm tra IPA khớp với nghĩa đã chọn.' },
  MEANING_MISSING: { label: 'Thiếu nghĩa', hint: 'Nguồn dữ liệu không có nghĩa tiếng Việt.' },
  EXAMPLE_MISSING: { label: 'Thiếu ví dụ', hint: 'Nguồn dữ liệu không có câu ví dụ phù hợp.' },
  TOPIC_UNCERTAIN: { label: 'Chủ đề chưa chắc', hint: 'AI xếp chủ đề với độ tin cậy thấp.' },
  LEVEL_MISMATCH: { label: 'Lệch trình độ so với CEFR-J', hint: 'Trình độ hiện tại lệch từ 2 mức trở lên so với danh sách từ CEFR-J; xem ghi chú để quyết định giữ hay đổi.' },
}

export const SOURCE_LABEL: Record<VocabularySource, string> = {
  MANUAL: 'Nhập tay',
  AI_GENERATED: 'Sinh bằng AI',
  IMPORTED: 'Nhập từ nguồn mở',
}

export const SOURCE_CODE_SHORT: Record<string, string> = {
  CEFR_J: 'CEFR-J',
  OCTANOVE: 'Octanove',
  WIKTIONARY: 'Wiktionary',
  IPA_DICT: 'ipa-dict',
  AZURE_TTS: 'Azure TTS',
  ARASAAC: 'ARASAAC',
  PROJECT_AUTHORED: 'Nhóm đồ án',
  AI_ASSISTED: 'AI hỗ trợ',
}

export const AI_FIELD_LABEL: Record<string, string> = {
  definitionVi: 'nghĩa',
  exampleSentences: 'câu ví dụ',
  exampleTranslations: 'dịch ví dụ',
  ipaTranscription: 'IPA',
  topicId: 'chủ đề',
  imageUrl: 'ảnh',
  collocations: 'cụm từ',
}

export const IMPORT_ITEM_STATUS_LABEL: Record<VocabularyImportItemStatus, string> = {
  PENDING: 'Đang chờ xử lý',
  CREATED: 'Đã tạo',
  SKIPPED: 'Bỏ qua',
  FAILED: 'Lỗi dịch vụ',
  INVALID: 'Dữ liệu sai',
}
