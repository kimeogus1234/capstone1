// models/Banner.js
const mongoose = require('mongoose');

const BannerSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true }, // 배너 이미지 URL
  linkUrl: { type: String, required: true },  // 클릭 시 이동 URL
  order: { type: Number, default: 0 },        // 배너 순서
  isActive: { type: Boolean, default: true }, // 배너 활성 여부
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Banner', BannerSchema);
