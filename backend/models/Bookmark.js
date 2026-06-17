const BookmarkSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
  // 책갈피 위치 (페이지 or 스크롤 위치)
  positionType: { type: String, enum: ['page', 'scroll'], required: true },
  positionValue: { type: Number, required: true }, // page 번호 또는 scroll Y좌표
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Bookmark', BookmarkSchema);
