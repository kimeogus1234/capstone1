const mongoose = require('mongoose');

const ChapterViewSchema = new mongoose.Schema({
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  userId: { type: String, required: true }, // MySQL userId 참조
  viewedAt: { type: Date, default: Date.now },
  duration: { type: Number, default: 0 }, // 체류 시간(초)
  isPaid: { type: Boolean, default: true }, // 유료 회차만 정산용
  counted: { type: Boolean, default: false } // 정산에 이미 반영됐는지
});

// 1분 이상 체류 확인 로직은 API 레벨에서 처리 가능
module.exports = mongoose.model('ChapterView', ChapterViewSchema);
