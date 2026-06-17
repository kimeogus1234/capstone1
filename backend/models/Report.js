const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  targetType: { 
    type: String, 
    enum: ['comment', 'chapter', 'novel', 'user'], // 신고 대상
    required: true 
  },
  targetId: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: true 
  }, // 신고 대상 ID
  targetUserId: { type: String }, // 작성자 ID 추가 ★
  reporterId: { type: String, required: true }, // 신고자 userId
  reason: { type: String, required: true }, // 신고 사유
  detail: { type: String }, // 기타 상세 내용
  handled: { type: Boolean, default: false }, // 관리자가 처리했는지 여부
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Report', ReportSchema);
