const mongoose = require('mongoose');

const supportSchema = new mongoose.Schema({
  authorId: {
    type: String, // 혹은 ObjectId, 사용자 ID 타입에 맞게
    required: true,
  },
  supporterId: {
    type: String, // 후원한 사람 ID (로그인 회원이라면)
    default: null,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  message: {
    type: String, // 후원 시 남긴 메시지
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Support', supportSchema);
