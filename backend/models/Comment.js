const mongoose = require('mongoose');

const CommentSchema = new mongoose.Schema({
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter' },
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel' },
  userId: { type: String, required: true }, // MySQL userId 참조
  content: { type: String, required: true, maxlength: 500 },
  isDeleted: { type: Boolean, default: false },
  edited: { type: Boolean, default: false }, // 수정 여부 표시
  reportCount: { type: Number, default: 0 },

  // 🔹 좋아요/싫어요 카운트
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },

  // 🔹 좋아요/싫어요 누른 유저 배열 (상호 배타적)
  likedUsers: { type: [String], default: [] },
  dislikedUsers: { type: [String], default: [] },

  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null } // 🔹 부모 댓글
}, { timestamps: true });

// chapterId 또는 novelId 둘 중 하나는 반드시 있어야 함
CommentSchema.pre('validate', function(next) {
  if (!this.chapterId && !this.novelId) {
    next(new Error('chapterId 또는 novelId 중 하나는 반드시 필요합니다.'));
  } else {
    next();
  }
});

module.exports = mongoose.model('Comment', CommentSchema);
