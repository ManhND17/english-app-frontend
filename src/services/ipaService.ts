import { api } from '../lib/api'
import type {
  AutoGenerateIpaMediaPayload,
  AutoGenerateIpaMediaResponse,
  IpaBoardData,
  MinimalPair,
  Phoneme,
  PhonemeRule,
  PhonemeWordExample,
} from '../types'

// Dữ liệu chuẩn quốc tế 44 âm IPA tiếng Anh (Monophthongs, Diphthongs, Consonants)
export const standardIpaBoardData: IpaBoardData = {
  monophthongs: [
    {
      id: 1,
      symbol: 'iː',
      type: 'MONOPHTHONG',
      name: 'Long e',
      descriptionVi: 'Nguyên âm dài. Miệng mở nhẹ sang hai bên như đang cười mỉm, lưỡi nâng cao hướng về phía trước.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/sheep--_gb_1.mp3',
      examples: [
        { id: 101, phonemeId: 1, word: 'sheep', ipa: '/ʃiːp/', meaningVi: 'con cừu', targetLetterPosition: 'ee' },
        { id: 102, phonemeId: 1, word: 'meet', ipa: '/miːt/', meaningVi: 'gặp gỡ', targetLetterPosition: 'ee' },
        { id: 103, phonemeId: 1, word: 'team', ipa: '/tiːm/', meaningVi: 'đội ngũ', targetLetterPosition: 'ea' },
      ],
    },
    {
      id: 2,
      symbol: 'ɪ',
      type: 'MONOPHTHONG',
      name: 'Short i',
      descriptionVi: 'Nguyên âm ngắn. Miệng mở hơi hẹp hơn âm /i:/, môi thả lỏng tự nhiên, phát âm dứt khoát.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/ship--_gb_1.mp3',
      examples: [
        { id: 104, phonemeId: 2, word: 'ship', ipa: '/ʃɪp/', meaningVi: 'tàu thuyền', targetLetterPosition: 'i' },
        { id: 105, phonemeId: 2, word: 'sit', ipa: '/sɪt/', meaningVi: 'ngồi', targetLetterPosition: 'i' },
        { id: 106, phonemeId: 2, word: 'minute', ipa: '/ˈmɪn.ɪt/', meaningVi: 'phút', targetLetterPosition: 'i' },
      ],
    },
    {
      id: 3,
      symbol: 'ʊ',
      type: 'MONOPHTHONG',
      name: 'Short u',
      descriptionVi: 'Nguyên âm ngắn. Môi tròn nhẹ nhưng hơi thả lỏng, cuống lưỡi nâng lên cao hướng về ngạc mềm.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/good--_gb_1.mp3',
      examples: [
        { id: 107, phonemeId: 3, word: 'good', ipa: '/ɡʊd/', meaningVi: 'tốt', targetLetterPosition: 'oo' },
        { id: 108, phonemeId: 3, word: 'put', ipa: '/pʊt/', meaningVi: 'đặt, để', targetLetterPosition: 'u' },
        { id: 109, phonemeId: 3, word: 'book', ipa: '/bʊk/', meaningVi: 'cuốn sách', targetLetterPosition: 'oo' },
      ],
    },
    {
      id: 4,
      symbol: 'uː',
      type: 'MONOPHTHONG',
      name: 'Long u',
      descriptionVi: 'Nguyên âm dài. Môi tròn nhỏ và chu ra phía trước, phát âm ngân dài và tròn vành môi.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/shoot--_gb_1.mp3',
      examples: [
        { id: 110, phonemeId: 4, word: 'shoot', ipa: '/ʃuːt/', meaningVi: 'bắn', targetLetterPosition: 'oo' },
        { id: 111, phonemeId: 4, word: 'blue', ipa: '/bluː/', meaningVi: 'màu xanh', targetLetterPosition: 'ue' },
        { id: 112, phonemeId: 4, word: 'food', ipa: '/fuːd/', meaningVi: 'thức ăn', targetLetterPosition: 'oo' },
      ],
    },
    {
      id: 5,
      symbol: 'e',
      type: 'MONOPHTHONG',
      name: 'Short e',
      descriptionVi: 'Nguyên âm ngắn. Miệng mở rộng hơn âm /ɪ/, khóe miệng hơi căng sang hai bên, phát âm nhanh.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/bed--_gb_1.mp3',
      examples: [
        { id: 113, phonemeId: 5, word: 'bed', ipa: '/bed/', meaningVi: 'cái giường', targetLetterPosition: 'e' },
        { id: 114, phonemeId: 5, word: 'pen', ipa: '/pen/', meaningVi: 'cây bút', targetLetterPosition: 'e' },
        { id: 115, phonemeId: 5, word: 'head', ipa: '/hed/', meaningVi: 'cái đầu', targetLetterPosition: 'ea' },
      ],
    },
    {
      id: 6,
      symbol: 'ə',
      type: 'MONOPHTHONG',
      name: 'Schwa',
      descriptionVi: 'Âm Schwa (âm phổ biến nhất tiếng Anh). Môi, lưỡi và hàm thả lỏng tuyệt đối, phát âm ngắn và nhẹ.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/teacher--_gb_1.mp3',
      examples: [
        { id: 116, phonemeId: 6, word: 'teacher', ipa: '/ˈtiː.tʃər/', meaningVi: 'giáo viên', targetLetterPosition: 'er' },
        { id: 117, phonemeId: 6, word: 'about', ipa: '/əˈbaʊt/', meaningVi: 'về (chủ đề)', targetLetterPosition: 'a' },
        { id: 118, phonemeId: 6, word: 'banana', ipa: '/bəˈnɑː.nə/', meaningVi: 'quả chuối', targetLetterPosition: 'a' },
      ],
    },
    {
      id: 7,
      symbol: 'ɜː',
      type: 'MONOPHTHONG',
      name: 'Long Schwa',
      descriptionVi: 'Nguyên âm dài. Môi thả lỏng, thân lưỡi nâng nhẹ ở giữa khoang miệng, phát âm ngân dài.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/bird--_gb_1.mp3',
      examples: [
        { id: 119, phonemeId: 7, word: 'bird', ipa: '/bɜːd/', meaningVi: 'con chim', targetLetterPosition: 'ir' },
        { id: 120, phonemeId: 7, word: 'learn', ipa: '/lɜːn/', meaningVi: 'học hỏi', targetLetterPosition: 'ear' },
        { id: 121, phonemeId: 7, word: 'nurse', ipa: '/nɜːs/', meaningVi: 'y tá', targetLetterPosition: 'ur' },
      ],
    },
    {
      id: 8,
      symbol: 'ɔː',
      type: 'MONOPHTHONG',
      name: 'Long o',
      descriptionVi: 'Nguyên âm dài. Hàm hạ thấp, môi tròn và hơi nhô ra phía trước, phát âm sâu trong cổ họng.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/door--_gb_1.mp3',
      examples: [
        { id: 122, phonemeId: 8, word: 'door', ipa: '/dɔːr/', meaningVi: 'cửa ra vào', targetLetterPosition: 'oor' },
        { id: 123, phonemeId: 8, word: 'short', ipa: '/ʃɔːt/', meaningVi: 'ngắn, thấp', targetLetterPosition: 'or' },
        { id: 124, phonemeId: 8, word: 'water', ipa: '/ˈwɔː.tər/', meaningVi: 'nước', targetLetterPosition: 'a' },
      ],
    },
    {
      id: 9,
      symbol: 'æ',
      type: 'MONOPHTHONG',
      name: 'Ash / Short a',
      descriptionVi: 'Nguyên âm bẹt (a bướm). Miệng mở rộng theo cả chiều dọc và chiều ngang, cuống lưỡi hạ thấp.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/cat--_gb_1.mp3',
      examples: [
        { id: 125, phonemeId: 9, word: 'cat', ipa: '/kæt/', meaningVi: 'con mèo', targetLetterPosition: 'a' },
        { id: 126, phonemeId: 9, word: 'apple', ipa: '/ˈæp.əl/', meaningVi: 'quả táo', targetLetterPosition: 'a' },
        { id: 127, phonemeId: 9, word: 'black', ipa: '/blæk/', meaningVi: 'màu đen', targetLetterPosition: 'a' },
      ],
    },
    {
      id: 10,
      symbol: 'ʌ',
      type: 'MONOPHTHONG',
      name: 'Caret / Wedge',
      descriptionVi: 'Nguyên âm ngắn (á). Miệng mở vừa phải, hàm dưới hạ nhẹ, phát âm tựa như chữ "á" dứt khoát.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/up--_gb_1.mp3',
      examples: [
        { id: 128, phonemeId: 10, word: 'up', ipa: '/ʌp/', meaningVi: 'lên', targetLetterPosition: 'u' },
        { id: 129, phonemeId: 10, word: 'cup', ipa: '/kʌp/', meaningVi: 'cái chén', targetLetterPosition: 'u' },
        { id: 130, phonemeId: 10, word: 'sun', ipa: '/sʌn/', meaningVi: 'mặt trời', targetLetterPosition: 'u' },
      ],
    },
    {
      id: 11,
      symbol: 'ɑː',
      type: 'MONOPHTHONG',
      name: 'Long a',
      descriptionVi: 'Nguyên âm dài. Miệng mở rộng, hạ quai hàm xuống tối đa, lưỡi hạ thấp, phát âm sâu từ cuống họng.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/far--_gb_1.mp3',
      examples: [
        { id: 131, phonemeId: 11, word: 'far', ipa: '/fɑːr/', meaningVi: 'xa xôi', targetLetterPosition: 'ar' },
        { id: 132, phonemeId: 11, word: 'car', ipa: '/kɑːr/', meaningVi: 'xe hơi', targetLetterPosition: 'ar' },
        { id: 133, phonemeId: 11, word: 'heart', ipa: '/hɑːt/', meaningVi: 'trái tim', targetLetterPosition: 'ear' },
      ],
    },
    {
      id: 12,
      symbol: 'ɒ',
      type: 'MONOPHTHONG',
      name: 'Short o',
      descriptionVi: 'Nguyên âm ngắn. Miệng mở hơi tròn, môi hơi dẩu nhẹ, phát âm ngắn gọn dứt khoát.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/on--_gb_1.mp3',
      examples: [
        { id: 134, phonemeId: 12, word: 'on', ipa: '/ɒn/', meaningVi: 'ở trên', targetLetterPosition: 'o' },
        { id: 135, phonemeId: 12, word: 'hot', ipa: '/hɒt/', meaningVi: 'nóng', targetLetterPosition: 'o' },
        { id: 136, phonemeId: 12, word: 'box', ipa: '/bɒks/', meaningVi: 'cái hộp', targetLetterPosition: 'o' },
      ],
    },
  ],

  diphthongs: [
    {
      id: 13,
      symbol: 'ɪə',
      type: 'DIPHTHONG',
      name: 'Near',
      descriptionVi: 'Nguyên âm đôi. Chuyển từ âm /ɪ/ ngắn sang âm /ə/ nhẹ nhàng.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/here--_gb_1.mp3',
      examples: [
        { id: 137, phonemeId: 13, word: 'here', ipa: '/hɪər/', meaningVi: 'ở đây', targetLetterPosition: 'ere' },
        { id: 138, phonemeId: 13, word: 'near', ipa: '/nɪər/', meaningVi: 'gần', targetLetterPosition: 'ear' },
        { id: 139, phonemeId: 13, word: 'clear', ipa: '/klɪər/', meaningVi: 'rõ ràng', targetLetterPosition: 'ear' },
      ],
    },
    {
      id: 14,
      symbol: 'eɪ',
      type: 'DIPHTHONG',
      name: 'Face',
      descriptionVi: 'Nguyên âm đôi. Phát âm từ /e/ rồi khép dần miệng trượt nhẹ sang âm /ɪ/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/wait--_gb_1.mp3',
      examples: [
        { id: 140, phonemeId: 14, word: 'wait', ipa: '/weɪt/', meaningVi: 'chờ đợi', targetLetterPosition: 'ai' },
        { id: 141, phonemeId: 14, word: 'day', ipa: '/deɪ/', meaningVi: 'ngày', targetLetterPosition: 'ay' },
        { id: 142, phonemeId: 14, word: 'name', ipa: '/neɪm/', meaningVi: 'tên', targetLetterPosition: 'a' },
      ],
    },
    {
      id: 15,
      symbol: 'ʊə',
      type: 'DIPHTHONG',
      name: 'Cure',
      descriptionVi: 'Nguyên âm đôi. Bắt đầu từ âm /ʊ/ môi hơi tròn rồi mở nhẹ sang âm /ə/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/tourist--_gb_1.mp3',
      examples: [
        { id: 143, phonemeId: 15, word: 'tourist', ipa: '/ˈtʊə.rɪst/', meaningVi: 'khách du lịch', targetLetterPosition: 'our' },
        { id: 144, phonemeId: 15, word: 'pure', ipa: '/pjʊər/', meaningVi: 'thuần khiết', targetLetterPosition: 'ure' },
        { id: 145, phonemeId: 15, word: 'sure', ipa: '/ʃʊər/', meaningVi: 'chắc chắn', targetLetterPosition: 'ure' },
      ],
    },
    {
      id: 16,
      symbol: 'ɔɪ',
      type: 'DIPHTHONG',
      name: 'Choice',
      descriptionVi: 'Nguyên âm đôi. Môi tròn ở âm /ɔː/ sau đó dẹt dần khóe miệng sang âm /ɪ/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/boy--_gb_1.mp3',
      examples: [
        { id: 146, phonemeId: 16, word: 'boy', ipa: '/bɔɪ/', meaningVi: 'cậu bé', targetLetterPosition: 'oy' },
        { id: 147, phonemeId: 16, word: 'voice', ipa: '/vɔɪs/', meaningVi: 'giọng nói', targetLetterPosition: 'oi' },
        { id: 148, phonemeId: 16, word: 'join', ipa: '/dʒɔɪn/', meaningVi: 'tham gia', targetLetterPosition: 'oi' },
      ],
    },
    {
      id: 17,
      symbol: 'əʊ',
      type: 'DIPHTHONG',
      name: 'Goat',
      descriptionVi: 'Nguyên âm đôi. Môi mở tự nhiên ở âm /ə/ rồi khép dần và tròn môi sang âm /ʊ/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/show--_gb_1.mp3',
      examples: [
        { id: 149, phonemeId: 17, word: 'show', ipa: '/ʃəʊ/', meaningVi: 'trình diễn', targetLetterPosition: 'ow' },
        { id: 150, phonemeId: 17, word: 'go', ipa: '/ɡəʊ/', meaningVi: 'đi', targetLetterPosition: 'o' },
        { id: 151, phonemeId: 17, word: 'home', ipa: '/həʊm/', meaningVi: 'ngôi nhà', targetLetterPosition: 'o' },
      ],
    },
    {
      id: 18,
      symbol: 'eə',
      type: 'DIPHTHONG',
      name: 'Square',
      descriptionVi: 'Nguyên âm đôi. Mở miệng ở âm /e/ rồi lướt nhẹ nhàng sang âm Schwa /ə/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/hair--_gb_1.mp3',
      examples: [
        { id: 152, phonemeId: 18, word: 'hair', ipa: '/heər/', meaningVi: 'mái tóc', targetLetterPosition: 'air' },
        { id: 153, phonemeId: 18, word: 'care', ipa: '/keər/', meaningVi: 'quan tâm', targetLetterPosition: 'are' },
        { id: 154, phonemeId: 18, word: 'there', ipa: '/ðeər/', meaningVi: 'ở đó', targetLetterPosition: 'ere' },
      ],
    },
    {
      id: 19,
      symbol: 'aɪ',
      type: 'DIPHTHONG',
      name: 'Price',
      descriptionVi: 'Nguyên âm đôi. Miệng mở rộng thoải mái ở âm /a/ sau đó khép dần khóe miệng sang /ɪ/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/my--_gb_1.mp3',
      examples: [
        { id: 155, phonemeId: 19, word: 'my', ipa: '/maɪ/', meaningVi: 'của tôi', targetLetterPosition: 'y' },
        { id: 156, phonemeId: 19, word: 'time', ipa: '/taɪm/', meaningVi: 'thời gian', targetLetterPosition: 'i' },
        { id: 157, phonemeId: 19, word: 'night', ipa: '/naɪt/', meaningVi: 'buổi đêm', targetLetterPosition: 'igh' },
      ],
    },
    {
      id: 20,
      symbol: 'aʊ',
      type: 'DIPHTHONG',
      name: 'Mouth',
      descriptionVi: 'Nguyên âm đôi. Miệng mở rộng âm /a/ rồi thu nhỏ tròn môi lướt sang âm /ʊ/.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/cow--_gb_1.mp3',
      examples: [
        { id: 158, phonemeId: 20, word: 'cow', ipa: '/kaʊ/', meaningVi: 'con bò', targetLetterPosition: 'ow' },
        { id: 159, phonemeId: 20, word: 'now', ipa: '/naʊ/', meaningVi: 'bây giờ', targetLetterPosition: 'ow' },
        { id: 160, phonemeId: 20, word: 'house', ipa: '/haʊs/', meaningVi: 'căn nhà', targetLetterPosition: 'ou' },
      ],
    },
  ],

  consonants: [
    {
      id: 21,
      symbol: 'p',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced p',
      descriptionVi: 'Phụ âm bật hơi vô thanh. Khép chặt hai môi chặn luồng khí rồi bật mạnh ra ngoài, dây thanh không rung.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/pen--_gb_1.mp3',
      examples: [{ id: 201, phonemeId: 21, word: 'pen', ipa: '/pen/', meaningVi: 'cây bút', targetLetterPosition: 'p' }],
    },
    {
      id: 22,
      symbol: 'b',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced b',
      descriptionVi: 'Phụ âm hữu thanh. Khép hai môi chặn luồng khí rồi bật ra ngoài đồng thời làm rung dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/bad--_gb_1.mp3',
      examples: [{ id: 202, phonemeId: 22, word: 'bad', ipa: '/bæd/', meaningVi: 'tồi tệ', targetLetterPosition: 'b' }],
    },
    {
      id: 23,
      symbol: 't',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced t',
      descriptionVi: 'Phụ âm bật hơi vô thanh. Đầu lưỡi chạm vào chân răng hàm trên, bật mạnh luồng khí dứt khoát.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/tea--_gb_1.mp3',
      examples: [{ id: 203, phonemeId: 23, word: 'tea', ipa: '/tiː/', meaningVi: 'trà', targetLetterPosition: 't' }],
    },
    {
      id: 24,
      symbol: 'd',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced d',
      descriptionVi: 'Phụ âm hữu thanh. Đầu lưỡi chạm chân răng trên, bật luồng hơi kết hợp rung dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/did--_gb_1.mp3',
      examples: [{ id: 204, phonemeId: 24, word: 'did', ipa: '/dɪd/', meaningVi: 'đã làm', targetLetterPosition: 'd' }],
    },
    {
      id: 25,
      symbol: 'tʃ',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced ch',
      descriptionVi: 'Phụ âm tắc xát vô thanh. Môi hơi chu tròn, đầu lưỡi chạm ngạc cứng rồi bật xát nhẹ, không rung thanh.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/church--_gb_1.mp3',
      examples: [{ id: 205, phonemeId: 25, word: 'church', ipa: '/tʃɜːtʃ/', meaningVi: 'nhà thờ', targetLetterPosition: 'ch' }],
    },
    {
      id: 26,
      symbol: 'dʒ',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced j',
      descriptionVi: 'Phụ âm tắc xát hữu thanh. Khẩu hình tương tự âm /tʃ/ nhưng phát âm kết hợp rung mạnh dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/judge--_gb_1.mp3',
      examples: [{ id: 206, phonemeId: 26, word: 'judge', ipa: '/dʒʌdʒ/', meaningVi: 'thẩm phán', targetLetterPosition: 'j' }],
    },
    {
      id: 27,
      symbol: 'k',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced k',
      descriptionVi: 'Phụ âm vô thanh. Cuống lưỡi nâng lên chạm ngạc mềm chặn hơi rồi bật dứt khoát ra ngoài.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/cat--_gb_1.mp3',
      examples: [{ id: 207, phonemeId: 27, word: 'cat', ipa: '/kæt/', meaningVi: 'con mèo', targetLetterPosition: 'c' }],
    },
    {
      id: 28,
      symbol: 'ɡ',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced g',
      descriptionVi: 'Phụ âm hữu thanh. Cuống lưỡi chạm ngạc mềm bật hơi có rung dây thanh quản rõ rệt.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/go--_gb_1.mp3',
      examples: [{ id: 208, phonemeId: 28, word: 'go', ipa: '/ɡəʊ/', meaningVi: 'đi', targetLetterPosition: 'g' }],
    },
    {
      id: 29,
      symbol: 'f',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced f',
      descriptionVi: 'Phụ âm răng môi vô thanh. Răng hàm trên chạm nhẹ môi dưới, đẩy luồng hơi xát qua kẽ răng.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/fly--_gb_1.mp3',
      examples: [{ id: 209, phonemeId: 29, word: 'fly', ipa: '/flaɪ/', meaningVi: 'bay', targetLetterPosition: 'f' }],
    },
    {
      id: 30,
      symbol: 'v',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced v',
      descriptionVi: 'Phụ âm răng môi hữu thanh. Răng trên chạm môi dưới, luồng hơi thoát ra kèm rung cổ họng.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/video--_gb_1.mp3',
      examples: [{ id: 210, phonemeId: 30, word: 'video', ipa: '/ˈvɪd.i.əʊ/', meaningVi: 'video', targetLetterPosition: 'v' }],
    },
    {
      id: 31,
      symbol: 'θ',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced th',
      descriptionVi: 'Phụ âm vô thanh th-ngắn. Đặt đầu lưỡi nhẹ giữa hai hàm răng, đẩy hơi qua kẽ răng, không rung cổ.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/think--_gb_1.mp3',
      examples: [{ id: 211, phonemeId: 31, word: 'think', ipa: '/θɪŋk/', meaningVi: 'suy nghĩ', targetLetterPosition: 'th' }],
    },
    {
      id: 32,
      symbol: 'ð',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced th',
      descriptionVi: 'Phụ âm hữu thanh th-rung. Đầu lưỡi giữa hai hàm răng, đẩy luồng hơi kèm rung mạnh dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/this--_gb_1.mp3',
      examples: [{ id: 212, phonemeId: 32, word: 'this', ipa: '/ðɪs/', meaningVi: 'cái này', targetLetterPosition: 'th' }],
    },
    {
      id: 33,
      symbol: 's',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced s',
      descriptionVi: 'Phụ âm xát vô thanh. Khép nhẹ hai hàm răng, đầu lưỡi đặt gần chân răng trên, đẩy luồng hơi xì nhẹ.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/see--_gb_1.mp3',
      examples: [{ id: 213, phonemeId: 33, word: 'see', ipa: '/siː/', meaningVi: 'nhìn thấy', targetLetterPosition: 's' }],
    },
    {
      id: 34,
      symbol: 'z',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced z',
      descriptionVi: 'Phụ âm xát hữu thanh. Vị trí môi răng tương tự âm /s/ nhưng kết hợp làm rung rõ dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/zoo--_gb_1.mp3',
      examples: [{ id: 214, phonemeId: 34, word: 'zoo', ipa: '/zuː/', meaningVi: 'vườn thú', targetLetterPosition: 'z' }],
    },
    {
      id: 35,
      symbol: 'ʃ',
      type: 'CONSONANT',
      voiced: false,
      name: 'Unvoiced sh',
      descriptionVi: 'Phụ âm vô thanh sh-nặng. Môi hơi chu tròn về trước, thân lưỡi nâng lên ngạc cứng, đẩy luồng hơi xì mạnh.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/shall--_gb_1.mp3',
      examples: [{ id: 215, phonemeId: 35, word: 'shall', ipa: '/ʃæl/', meaningVi: 'sẽ', targetLetterPosition: 'sh' }],
    },
    {
      id: 36,
      symbol: 'ʒ',
      type: 'CONSONANT',
      voiced: true,
      name: 'Voiced zh',
      descriptionVi: 'Phụ âm hữu thanh. Khẩu hình chu môi giống âm /ʃ/ nhưng phát ra âm rung dây thanh quản.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/television--_gb_1.mp3',
      examples: [{ id: 216, phonemeId: 36, word: 'television', ipa: '/ˈtel.ɪ.vɪʒ.ən/', meaningVi: 'ti vi', targetLetterPosition: 's' }],
    },
    {
      id: 37,
      symbol: 'm',
      type: 'CONSONANT',
      voiced: true,
      name: 'Nasal m',
      descriptionVi: 'Phụ âm mũi hữu thanh. Khép chặt hai môi, hạ ngạc mềm để luồng âm thanh thoát ra qua khoang mũi.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/man--_gb_1.mp3',
      examples: [{ id: 217, phonemeId: 37, word: 'man', ipa: '/mæn/', meaningVi: 'người đàn ông', targetLetterPosition: 'm' }],
    },
    {
      id: 38,
      symbol: 'n',
      type: 'CONSONANT',
      voiced: true,
      name: 'Nasal n',
      descriptionVi: 'Phụ âm mũi hữu thanh. Đầu lưỡi chạm chân răng trên chặn miệng, đẩy luồng âm thanh rung lên mũi.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/now--_gb_1.mp3',
      examples: [{ id: 218, phonemeId: 38, word: 'now', ipa: '/naʊ/', meaningVi: 'ngay bây giờ', targetLetterPosition: 'n' }],
    },
    {
      id: 39,
      symbol: 'ŋ',
      type: 'CONSONANT',
      voiced: true,
      name: 'Nasal ng',
      descriptionVi: 'Phụ âm mũi hữu thanh. Cuống lưỡi nâng lên chạm ngạc mềm, luồng âm thanh rung thoát ra qua đường mũi.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/sing--_gb_1.mp3',
      examples: [{ id: 219, phonemeId: 39, word: 'sing', ipa: '/sɪŋ/', meaningVi: 'ca hát', targetLetterPosition: 'ng' }],
    },
    {
      id: 40,
      symbol: 'h',
      type: 'CONSONANT',
      voiced: false,
      name: 'Glottal h',
      descriptionVi: 'Phụ âm thanh hầu vô thanh. Mở nhẹ miệng, thở ra luồng hơi ấm từ sâu trong lồng ngực.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/hat--_gb_1.mp3',
      examples: [{ id: 220, phonemeId: 40, word: 'hat', ipa: '/hæt/', meaningVi: 'cái mũ', targetLetterPosition: 'h' }],
    },
    {
      id: 41,
      symbol: 'l',
      type: 'CONSONANT',
      voiced: true,
      name: 'Lateral l',
      descriptionVi: 'Phụ âm bên hữu thanh. Đầu lưỡi đặt chắc vào chân răng hàm trên, luồng hơi thoát ra hai bên cạnh lưỡi.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/leg--_gb_1.mp3',
      examples: [{ id: 221, phonemeId: 41, word: 'leg', ipa: '/leɡ/', meaningVi: 'cái chân', targetLetterPosition: 'l' }],
    },
    {
      id: 42,
      symbol: 'r',
      type: 'CONSONANT',
      voiced: true,
      name: 'Approximant r',
      descriptionVi: 'Phụ âm tiếp cận hữu thanh. Đầu lưỡi uốn cong nhẹ về phía sau vòm miệng (không chạm), môi hơi tròn.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/red--_gb_1.mp3',
      examples: [{ id: 222, phonemeId: 42, word: 'red', ipa: '/red/', meaningVi: 'màu đỏ', targetLetterPosition: 'r' }],
    },
    {
      id: 43,
      symbol: 'w',
      type: 'CONSONANT',
      voiced: true,
      name: 'Semi-vowel w',
      descriptionVi: 'Bán nguyên âm hữu thanh. Tròn môi như âm /u:/ rồi nhanh chóng mở miệng chuyển sang nguyên âm tiếp theo.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/wet--_gb_1.mp3',
      examples: [{ id: 223, phonemeId: 43, word: 'wet', ipa: '/wet/', meaningVi: 'ẩm ướt', targetLetterPosition: 'w' }],
    },
    {
      id: 44,
      symbol: 'j',
      type: 'CONSONANT',
      voiced: true,
      name: 'Semi-vowel y',
      descriptionVi: 'Bán nguyên âm hữu thanh. Thân lưỡi nâng cao như âm /i:/ rồi lướt nhanh sang nguyên âm kế tiếp.',
      audioUrl: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/yes--_gb_1.mp3',
      examples: [{ id: 224, phonemeId: 44, word: 'yes', ipa: '/jes/', meaningVi: 'đồng ý', targetLetterPosition: 'y' }],
    },
  ],
}

// Cặp âm tối thiểu (Minimal Pairs) phổ biến dễ gây nhầm lẫn nhất
export const standardMinimalPairs: MinimalPair[] = [
  {
    id: 1,
    phoneme1Symbol: 'iː',
    phoneme2Symbol: 'ɪ',
    word1: 'sheep',
    ipa1: '/ʃiːp/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/sheep--_gb_1.mp3',
    word2: 'ship',
    ipa2: '/ʃɪp/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/ship--_gb_1.mp3',
    noteVi: 'Cặp âm i-dài (/i:/) cần kéo dài và khóe miệng cười mỉm, trong khi i-ngắn (/ɪ/) phát âm dứt khoát.',
  },
  {
    id: 2,
    phoneme1Symbol: 'e',
    phoneme2Symbol: 'æ',
    word1: 'bed',
    ipa1: '/bed/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/bed--_gb_1.mp3',
    word2: 'bad',
    ipa2: '/bæd/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/bad--_gb_1.mp3',
    noteVi: 'Âm /æ/ miệng phải mở rộng hết cỡ theo cả chiều dọc và ngang so với âm /e/ mở hẹp hơn.',
  },
  {
    id: 3,
    phoneme1Symbol: 's',
    phoneme2Symbol: 'ʃ',
    word1: 'see',
    ipa1: '/siː/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/see--_gb_1.mp3',
    word2: 'she',
    ipa2: '/ʃiː/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/she--_gb_1.mp3',
    noteVi: 'Âm /s/ xì nhẹ hai răng, âm /ʃ/ phải chu môi tròn và đẩy luồng hơi nặng.',
  },
  {
    id: 4,
    phoneme1Symbol: 't',
    phoneme2Symbol: 'θ',
    word1: 'tree',
    ipa1: '/triː/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/tree--_gb_1.mp3',
    word2: 'three',
    ipa2: '/θriː/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/three--_gb_1.mp3',
    noteVi: 'Âm /t/ đầu lưỡi chạm chân răng trên bật hơi, âm /θ/ kẹp lưỡi nhẹ giữa hai hàm răng thổi hơi.',
  },
  {
    id: 5,
    phoneme1Symbol: 'p',
    phoneme2Symbol: 'b',
    word1: 'pen',
    ipa1: '/pen/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/pen--_gb_1.mp3',
    word2: 'ben',
    ipa2: '/ben/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/ben--_gb_1.mp3',
    noteVi: 'Cặp phụ âm đôi môi: /p/ bật hơi vô thanh (không rung), /b/ bật hơi hữu thanh (rung cổ họng).',
  },
  {
    id: 6,
    phoneme1Symbol: 'l',
    phoneme2Symbol: 'r',
    word1: 'light',
    ipa1: '/laɪt/',
    audio1Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/light--_gb_1.mp3',
    word2: 'right',
    ipa2: '/raɪt/',
    audio2Url: 'https://ssl.gstatic.com/dictionary/static/sounds/20200429/right--_gb_1.mp3',
    noteVi: 'Âm /l/ đầu lưỡi chạm cố định chân răng hàm trên, âm /r/ uốn lưỡi về phía vòm họng và không chạm.',
  },
]

// Các quy tắc ngữ âm trọng tâm (Phonetic Rules)
export const standardPhoneticRules: PhonemeRule[] = [
  {
    id: 1,
    title: 'Quy tắc phát âm đuôi -ed',
    category: 'Đuôi từ (Suffixes)',
    contentVi:
      'Đuôi "-ed" của động từ quá khứ và tính từ có 3 cách phát âm chính dựa trên âm tận cùng trước nó:\n1. Phát âm là /ɪd/ khi âm tận cùng là /t/ hoặc /d/.\n2. Phát âm là /t/ khi âm tận cùng là âm vô thanh: /p/, /k/, /f/, /s/, /ʃ/, /tʃ/.\n3. Phát âm là /d/ với các trường hợp còn lại (âm hữu thanh và nguyên âm).',
    examples: [
      { word: 'wanted', ipa: '/ˈwɒn.tɪd/', note: 'Tận cùng là /t/ -> /ɪd/' },
      { word: 'needed', ipa: '/ˈniː.dɪd/', note: 'Tận cùng là /d/ -> /ɪd/' },
      { word: 'stopped', ipa: '/stɒpt/', note: 'Tận cùng là /p/ vô thanh -> /t/' },
      { word: 'washed', ipa: '/wɒʃt/', note: 'Tận cùng là /ʃ/ vô thanh -> /t/' },
      { word: 'played', ipa: '/pleɪd/', note: 'Tận cùng là nguyên âm hữu thanh -> /d/' },
      { word: 'lived', ipa: '/lɪvd/', note: 'Tận cùng là /v/ hữu thanh -> /d/' },
    ],
  },
  {
    id: 2,
    title: 'Quy tắc phát âm đuôi -s / -es',
    category: 'Đuôi từ (Suffixes)',
    contentVi:
      'Đuôi "-s" hoặc "-es" ở danh từ số nhiều và động từ ngôi thứ ba số ít có 3 cách phát âm:\n1. Phát âm là /ɪz/ khi âm tận cùng là âm xát/tắc xát: /s/, /z/, /ʃ/, /ʒ/, /tʃ/, /dʒ/.\n2. Phát âm là /s/ khi âm tận cùng là âm vô thanh: /p/, /t/, /k/, /f/, /θ/.\n3. Phát âm là /z/ với các trường hợp còn lại (âm hữu thanh và nguyên âm).',
    examples: [
      { word: 'watches', ipa: '/ˈwɒtʃ.ɪz/', note: 'Tận cùng là /tʃ/ -> /ɪz/' },
      { word: 'boxes', ipa: '/ˈbɒk.sɪz/', note: 'Tận cùng là /s/ -> /ɪz/' },
      { word: 'cats', ipa: '/kæts/', note: 'Tận cùng là /t/ vô thanh -> /s/' },
      { word: 'books', ipa: '/bʊks/', note: 'Tận cùng là /k/ vô thanh -> /s/' },
      { word: 'dogs', ipa: '/dɒɡz/', note: 'Tận cùng là /g/ hữu thanh -> /z/' },
      { word: 'days', ipa: '/deɪz/', note: 'Tận cùng là nguyên âm -> /z/' },
    ],
  },
  {
    id: 3,
    title: 'Quy tắc chữ cái câm (Silent Letters)',
    category: 'Ngữ âm đặc biệt (Orthography)',
    contentVi:
      'Một số chữ cái không được phát âm trong từ tiếng Anh:\n- Chữ "b" câm khi đứng sau "m" ở cuối từ (climb, bomb, lamb) hoặc trước "t" (debt, doubt).\n- Chữ "k" câm khi đứng đầu từ trước chữ "n" (know, knife, knee).\n- Chữ "w" câm khi đứng trước chữ "r" (write, wrong, wrist).\n- Chữ "l" câm trước các âm "k", "m", "f" (half, talk, walk, calm).',
    examples: [
      { word: 'climb', ipa: '/klaɪm/', note: 'Chữ b câm sau m' },
      { word: 'knife', ipa: '/naɪf/', note: 'Chữ k câm trước n' },
      { word: 'write', ipa: '/raɪt/', note: 'Chữ w câm trước r' },
      { word: 'walk', ipa: '/wɔːk/', note: 'Chữ l câm trước k' },
    ],
  },
]

export const ipaService = {
  // Lấy toàn bộ bảng âm 44 IPA
  getIpaBoard: async (): Promise<IpaBoardData> => {
    try {
      const res = await api<IpaBoardData | Phoneme[]>('/ipa')
      if (Array.isArray(res) && res.length > 0) {
        return {
          monophthongs: res.filter((p) => p.type === 'MONOPHTHONG'),
          diphthongs: res.filter((p) => p.type === 'DIPHTHONG'),
          consonants: res.filter((p) => p.type === 'CONSONANT'),
        }
      }
      if (res && typeof res === 'object' && ('monophthongs' in res || 'consonants' in res)) {
        return res as IpaBoardData
      }
      return standardIpaBoardData
    } catch {
      // Fallback về bảng âm chuẩn quốc tế phong phú nếu backend chưa khởi tạo
      return standardIpaBoardData
    }
  },

  // Cập nhật thông tin mô tả khẩu hình của âm
  updatePhoneme: (id: number, payload: Partial<Phoneme>) =>
    api<Phoneme>(`/admin/ipa/phonemes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Quản lý từ ví dụ cho âm
  addExampleWord: (phonemeId: number, payload: Omit<PhonemeWordExample, 'id'>) =>
    api<PhonemeWordExample>(`/admin/ipa/phonemes/${phonemeId}/words`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateExampleWord: (phonemeId: number, wordId: number, payload: Partial<PhonemeWordExample>) =>
    api<PhonemeWordExample>(`/admin/ipa/phonemes/${phonemeId}/words/${wordId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteExampleWord: (phonemeId: number, wordId: number) =>
    api<void>(`/admin/ipa/phonemes/${phonemeId}/words/${wordId}`, {
      method: 'DELETE',
    }),

  // Quản lý cặp âm tối thiểu (Minimal Pairs)
  listMinimalPairs: async (): Promise<MinimalPair[]> => {
    try {
      const res = await api<MinimalPair[]>('/admin/ipa/minimal-pairs')
      if (Array.isArray(res) && res.length > 0) return res
      return standardMinimalPairs
    } catch {
      return standardMinimalPairs
    }
  },

  createMinimalPair: (payload: Omit<MinimalPair, 'id'>) =>
    api<MinimalPair>('/admin/ipa/minimal-pairs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMinimalPair: (id: number, payload: Partial<MinimalPair>) =>
    api<MinimalPair>(`/admin/ipa/minimal-pairs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteMinimalPair: (id: number) =>
    api<void>(`/admin/ipa/minimal-pairs/${id}`, {
      method: 'DELETE',
    }),

  // Quản lý quy tắc ngữ âm (Phonetic Rules)
  listRules: async (): Promise<PhonemeRule[]> => {
    try {
      const res = await api<PhonemeRule[]>('/admin/ipa/rules')
      if (Array.isArray(res) && res.length > 0) return res
      return standardPhoneticRules
    } catch {
      return standardPhoneticRules
    }
  },

  createRule: (payload: Omit<PhonemeRule, 'id'>) =>
    api<PhonemeRule>('/admin/ipa/rules', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateRule: (id: number, payload: Partial<PhonemeRule>) =>
    api<PhonemeRule>(`/admin/ipa/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteRule: (id: number) =>
    api<void>(`/admin/ipa/rules/${id}`, {
      method: 'DELETE',
    }),

  // Kích hoạt Azure TTS sinh audio mẫu hàng loạt
  autoGenerateMedia: (payload: AutoGenerateIpaMediaPayload = {}) =>
    api<AutoGenerateIpaMediaResponse>('/admin/ipa/media/auto-generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}
