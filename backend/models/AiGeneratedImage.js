// models/AiGeneratedImage.js
const mongoose = require('mongoose');

const AiGeneratedImageSchema = new mongoose.Schema({
  filename: { type: String, required: true }, // 예: ai_image_12345.jpg
  path: { type: String, required: true },     // 예: /uploads/images/ai_image_12345.jpg
  prompt: { type: String, required: true },   // 생성 시 사용한 프롬프트
  authorId: { type: String, required: true }, // 생성한 사용자의 userId (MySQL의 User.userId와 연결)
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AiGeneratedImage', AiGeneratedImageSchema);