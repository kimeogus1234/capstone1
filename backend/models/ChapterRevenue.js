const mongoose = require('mongoose');

const ChapterRevenueSchema = new mongoose.Schema({
  chapterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chapter', required: true },
  novelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Novel', required: true },
  authorId: { type: String, required: true },
  period: { type: String, required: true }, // 예: "2025-11"
  subscriberCount: { type: Number, default: 0 },
  revenueAmount: { type: Number, default: 0 },
  paidViews: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ChapterRevenue', ChapterRevenueSchema);
