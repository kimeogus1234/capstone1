const mongoose = require('mongoose');

const NovelSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  genre: { type: String, required: true },
  tags: { type: [String], default: [] },
  bookCover: { type: String },   // 책 표지 (직사각형)
  coverImage: { type: String },  // 웹소설 내부 커버 이미지
  isExclusive: { type: Boolean, default: false },
  volumeType: { type: String, enum: ['free', 'plus'], default: 'free' },
  ageRating: { type: String, enum: ['all', '19'], default: 'all' },
  serializationDays: { type: [String], default: [] },
  agreement: { type: Boolean, default: false },
  authorId: { type: String, required: true },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  views: { type: Number, default: 0 },
  likeCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// updatedAt 자동 갱신
NovelSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Novel', NovelSchema);
