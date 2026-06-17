const express = require('express');
const router = express.Router();
const { createReport, listReports, handleReport } = require('../controllers/reportController');
const { authenticate } = require('../middlewares/authMiddleware'); // 로그인 체크
const { authorize } = require('../middlewares/roleMiddleware');   // 관리자 체크

// 회원 신고 생성 (로그인한 사용자)
router.post('/', authenticate, createReport);

module.exports = router;
