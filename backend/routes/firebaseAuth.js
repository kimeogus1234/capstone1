// backend/routes/firebaseAuth.js
const express = require('express');
const router = express.Router();
const admin = require('../firebaseService'); // Firebase Admin SDK 초기화
const User = require('../models/User');       // Sequelize User 모델
const { generateToken } = require('../utils/jwtUtil'); // JWT 생성 함수

// [POST] /firebaseAuth/verify
router.post('/verify', async (req, res) => {
  try {
    const { idToken, userId } = req.body;

    if (!idToken || !userId) {
      return res.status(400).json({ success: false, message: 'idToken 또는 userId가 없습니다.' });
    }

    // Firebase 토큰 검증
    const decoded = await admin.auth().verifyIdToken(idToken);

    // DB에서 사용자 찾기
    const user = await User.findOne({ where: { userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: '사용자를 찾을 수 없습니다.' });
    }

    // 권한(author)로 변경
    user.role = 'author';
    await user.save();

    // 🔹 최신 권한 정보 포함 JWT 발급
    const tokenPayload = {
      id: user.id,
      userId: user.userId,
      role: user.role,
    };
    const newToken = generateToken(tokenPayload, '1h');

    res.json({
      success: true,
      message: '본인 인증 성공! 작가 권한으로 변경되었습니다.',
      token: newToken, // 새 토큰 전달
      user: tokenPayload, // 클라이언트 상태용
    });
  } catch (error) {
    console.error('인증 오류:', error);
    res.status(500).json({ success: false, message: '인증 실패', error: error.message });
  }
});

module.exports = router;
