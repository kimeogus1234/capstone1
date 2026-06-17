const express = require('express');
const router = express.Router();
const bannerController = require('../controllers/bannerController');

// 공개 배너 조회
router.get('/banners', bannerController.getPublicBanners);

module.exports = router;
