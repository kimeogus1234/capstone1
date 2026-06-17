const express = require('express');
const router = express.Router();
const controller = require('../controllers/bannerPageController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// ⭐ 관리자 전용: 전체 목록 조회 추가 (isActive 상관없이 모두 보여줌)
router.get('/admin/all', authenticate, authorize(['admin', 'superadmin']), controller.getAllBannerPages);
// 관리자 전용 id 조회
router.get('/admin/:id', authenticate, authorize(['admin', 'superadmin']), controller.getBannerPageByAdmin);

// 관리자 전용 (로그인 + role: admin)
router.post('/', authenticate, authorize(['admin', 'superadmin']), controller.createBannerPage);
router.put('/:id', authenticate, authorize(['admin', 'superadmin']), controller.updateBannerPage);
router.delete('/:id', authenticate, authorize(['admin', 'superadmin']), controller.deleteBannerPage);

// 공개 (로그인 필요 없음)
router.get('/:id', controller.getBannerPage);
router.get('/', controller.getBannerPages);

module.exports = router;
