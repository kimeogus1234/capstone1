// routes/ai.js
const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middlewares/authMiddleware');

// --- 이미지 ---
router.post('/generate-image', authenticate, aiController.generateImage);
router.get('/images', authenticate, aiController.listGeneratedImages);
router.delete('/image', authenticate, aiController.deleteGeneratedImage);
router.get('/download', aiController.downloadImage); // 인증 없음

// --- 👇 [신규] BGM ---
router.post('/generate-bgm', authenticate, aiController.generateBgm);
router.get('/bgms', authenticate, aiController.listGeneratedBgms);
router.delete('/bgm', authenticate, aiController.deleteGeneratedBgm);
router.get('/download-bgm', aiController.downloadBgm); // 인증 없음

module.exports = router;