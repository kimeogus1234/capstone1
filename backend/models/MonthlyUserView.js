const mongoose = require('mongoose');

const MonthlyUserViewSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  month: { type: String, required: true }, // 예: "2025-11"
  paidChapterCount: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('MonthlyUserView', MonthlyUserViewSchema);
