const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const novelRoutes = require('./routes/novel');
const chapterRoutes = require('./routes/chapter');
const commentRoutes = require('./routes/comment');
const subscriptionRoutes = require('./routes/subscription');
const adminRoutes = require('./routes/admin');
const uploadRouter = require('./routes/upload');
const supportRouter = require('./routes/support');
const settlementRouter = require('./routes/settlement');
const firebaseAuthRoute = require('./routes/firebaseAuth');
const ttsRouter = require('./routes/tts');
const reportRouter = require('./routes/report');
const aiRoutes = require('./routes/ai');
const likeRoutes = require('./routes/like');
const publicRoutes = require('./routes/public');
const BannerPagesRoutes = require('./routes/bannerPage');
const app = express();

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// MongoDB 연결
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB 연결 성공'))
  .catch((err) => console.error('MongoDB 연결 실패:', err));

// 라우터 연결
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/novels', novelRoutes);
app.use('/api/chapters', chapterRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRouter);
app.use('/api/support', supportRouter);
app.use('/api/settlement', settlementRouter);
app.use('/api/firebaseAuth', firebaseAuthRoute);
app.use('/api/tts', ttsRouter);
app.use('/api/report', reportRouter);
app.use('/api/ai', aiRoutes);
app.use('/api/like', likeRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/banner-pages', BannerPagesRoutes);
// ✅ 업로드된 파일을 정적 제공 (브라우저에서 접근 가능)
app.use('/api/uploads', express.static('uploads'));
// 404 처리
app.use((req, res) => {
  res.status(404).json({ message: '요청하신 페이지를 찾을 수 없습니다.' });
});

module.exports = app;
