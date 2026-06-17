const mongoose = require('mongoose');

const LikeSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // 좋아요 누른 유저
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', default: null },
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', default: null },
  commentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
  createdAt: { type: Date, default: Date.now },
});

// 좋아요 대상이 하나는 꼭 있어야 함
LikeSchema.pre('save', function (next) {
  if (!this.novelId && !this.chapterId && !this.commentId) {
    return next(new Error('좋아요 대상이 필요합니다.'));
  }
  next();
});

module.exports = mongoose.model('Like', LikeSchema);
