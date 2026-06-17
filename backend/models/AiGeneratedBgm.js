// models/AiGeneratedBgm.js
const mongoose = require('mongoose');

const AiGeneratedBgmSchema = new mongoose.Schema({
  filename: { type: String, required: true }, // 예: ai_bgm_12345.mp3
  path: { type: String, required: true },     // 예: /uploads/bgm/ai_bgm_12345.mp3
  prompt: { type: String, required: true },   // 생성 시 사용한 프롬프트
  authorId: { type: String, required: true }, // 생성한 사용자의 userId
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AiGeneratedBgm', AiGeneratedBgmSchema);