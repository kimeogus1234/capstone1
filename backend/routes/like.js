const express = require('express');
const router = express.Router();
const likeController = require('../controllers/likeController');
const { authenticate } = require('../middlewares/authMiddleware');

// 좋아요 토글
router.post('/toggle', authenticate, likeController.toggleLike);

// 특정 대상 좋아요 여부 확인
router.get('/check', authenticate, likeController.checkLike);

router.get('/favorites', authenticate, likeController.getFavoriteNovels);

module.exports = router;
