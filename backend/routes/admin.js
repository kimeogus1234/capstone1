const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// ------------------------------------------------------
// 🔒 관리자 인증/권한 미들웨어 적용
// ------------------------------------------------------
router.use(authenticate);
router.use(authorize(['admin', 'superadmin']));

// ------------------------------------------------------
// 👤 회원 관리
// ------------------------------------------------------

// 회원 정지 (이메일 알림 포함)
// POST /admin/suspend/:userId
router.post('/suspend/:userId', adminController.suspendUser);

// 전체 사용자 목록 조회
// GET /admin/users
router.get('/users', adminController.getAllUsers);

// ------------------------------------------------------
// ⚠️ 신고 관리
// ------------------------------------------------------

// 신고 댓글 목록 조회 (신고 횟수 높은 순)
// GET /admin/reports
// 관리자용 신고 목록 조회
router.get('/reports', adminController.listReports);

// 관리자용 신고 처리 상태 업데이트
router.patch('/reports/:reportId', adminController.handleReport);
// ------------------------------------------------------
// 📊 전체 통계
// ------------------------------------------------------

// 사이트 전체 통계 (회원, 구독, 소설, 댓글, 작가 통계)
// GET /admin/statistics
router.get('/statistics', adminController.getStatistics);

// ------------------------------------------------------
// 📧 관리자 이메일 발송
// ------------------------------------------------------

// 특정 사용자 또는 그룹에게 이메일 전송
// POST /admin/send-email
router.post('/send-email', adminController.sendEmail);

// ------------------------------------------------------
// 💰 정산 관리 (Settlement CRUD)
// ------------------------------------------------------

// 정산 목록 조회 (필터: authorId, period)
// GET /admin/settlements?authorId=xxx&period=2025-11
router.get('/settlements', adminController.getSettlements);

// 정산 생성
// POST /admin/settlements
router.post('/settlements', adminController.createSettlement);

// 정산 상태 변경 (대기 ↔ 완료)
// PUT /admin/settlements/:id/status
router.put('/settlements/:id/status', adminController.updateSettlementStatus);

// ------------------------------------------------------
// 💸 작가별 월별 수익 리포트
// ------------------------------------------------------

// GET /admin/author-revenue?authorId=xxx&period=2025-11
router.get('/author-revenue', adminController.getAuthorRevenueReport);

// ------------------------------------------------------
// 🪙 후원 내역 및 랭킹
// ------------------------------------------------------

// GET /admin/support-ranking?authorId=xxx
router.get('/support-ranking', adminController.getSupportRanking);

// ------------------------------------------------------
// ⚠️ 정산 누락 감지
// ------------------------------------------------------

// GET /admin/uncounted-revenue
router.get('/uncounted-revenue', adminController.detectUncountedRevenue);

router.put('/users/:userId/role', adminController.updateUserRole);
// 배너 관리
router.post('/banner', adminController.createBanner);
router.get('/banner', adminController.getBanners);
router.put('/banner/:id', adminController.updateBanner);
router.delete('/banner/:id', adminController.deleteBanner);

module.exports = router;
