const express = require('express');
const router = express.Router();
const chapterController = require('../controllers/chapterController');
const { authenticate } = require('../middlewares/authMiddleware');
const { authorize } = require('../middlewares/roleMiddleware');

// 회차 목록 조회 (특정 소설)
router.get('/novel/:novelId', chapterController.listChapters);

// 회차 상세 조회
router.get('/:chapterId', authenticate, chapterController.getChapter);

// 회차 생성 (작가 이상)
router.post('/novel/:novelId', authenticate, authorize(['author', 'admin', 'superadmin']), chapterController.createChapter);

// 회차 수정 (작가 이상)
router.put('/:chapterId', authenticate, authorize(['author', 'admin', 'superadmin']), chapterController.updateChapter);

// 회차 삭제 (작가 이상)
router.delete('/:chapterId', authenticate, authorize(['author', 'admin', 'superadmin']), chapterController.deleteChapter);

// 이전/다음 회차 조회
router.get('/:chapterId/navigation', chapterController.getPrevNextChapter);

module.exports = router;
