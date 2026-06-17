const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middlewares/authMiddleware');

// 프로필 조회
router.get('/profile', authenticate, userController.getProfile);

// 프로필 수정 (닉네임, 프로필 이미지)
router.put('/profile', authenticate, userController.updateProfile);

// 비밀번호 변경
router.put('/change-password', authenticate, userController.changePassword);

// 여기 추가: 권한(role) 업데이트 API
router.put('/role', authenticate, userController.updateUserRole);

module.exports = router;
