const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// 회원가입
router.post('/register', authController.register);

// 로그인
router.post('/login', authController.login);

// 이메일 인증번호 발송
router.post('/send-verification-code', authController.sendVerificationCode);

// 이메일 인증번호 확인
router.post('/verify-email', authController.verifyEmail);

// 아이디 찾기
router.post('/find-id', authController.findId);

// 비밀번호 찾기 (재설정)
router.post('/reset-password', authController.resetPassword);

// 아이디 중복 확인
router.post('/check-userid', authController.checkUserId);

// 닉네임 중복 확인
router.post('/check-nickname', authController.checkNickname);

router.post('/delete-verification', authController.deleteVerification);

module.exports = router;
