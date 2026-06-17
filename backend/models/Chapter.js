const mongoose = require('mongoose');

const ChapterSchema = new mongoose.Schema({
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  authorId: { type: String, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  images: [{ type: String }], // ✅ 배경 이미지 (그대로 유지)
  bgm: { type: String },      // ✅ BGM 링크 또는 파일 URL
  isFree: { type: Boolean, default: false }, // ✅ 무료 여부
  likeCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Chapter', ChapterSchema);
