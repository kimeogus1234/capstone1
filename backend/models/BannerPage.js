// models/BannerPage.js
const mongoose = require('mongoose');

const BannerPageSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('BannerPage', BannerPageSchema);
