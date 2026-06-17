const express = require('express');
const router = express.Router();
const novelController = require('../controllers/novelController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// GET /api/novels/search?q=검색어
router.get('/search', novelController.searchNovels);

// GET /novels/ranking?sortBy=views 소설 검색
router.get('/ranking', novelController.getRankedNovels);

// 소설 목록 조회 (공개용)
router.get('/', novelController.listNovels);

// 소설 상세 조회
router.get('/:novelId', novelController.getNovel);

// 소설 생성 (작가 이상) - multer 제거, URL로 처리
router.post(
  '/',
  authenticate,
  authorize(['author', 'admin', 'superadmin']),
  novelController.createNovel
);

// 소설 수정 (작가 이상)
router.put(
  '/:novelId',
  authenticate,
  authorize(['author', 'admin', 'superadmin']),
  novelController.updateNovel
);

// 소설 삭제 (작가 이상)
router.delete(
  '/:novelId',
  authenticate,
  authorize(['author', 'admin', 'superadmin']),
  novelController.deleteNovel
);

// 작가 통계 조회
router.get(
  '/author/:authorId/stats',
  authenticate,
  authorize(['author', 'admin', 'superadmin']),
  novelController.getAuthorStats
);

// 작가 후원 조회 (공개)
router.get('/author/:authorId/support', novelController.getAuthorSupport);

module.exports = router;
