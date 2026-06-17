// routes/subscription.js
const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const { authenticate } = require('../middlewares/authMiddleware');

// ────────── 정기결제 구독 시작 ──────────
router.post('/start', authenticate, subscriptionController.startSubscription);

// ────────── 단건결제 시작 (1개월/12개월) ──────────
router.post('/one-time', authenticate, subscriptionController.startOneTimeSubscription);

// ────────── 정기결제 구독 취소 (subscriptionId 필요) ──────────
router.post('/cancel/:id', authenticate, subscriptionController.cancelSubscription);

// ────────── 내 구독 상태 조회 ──────────
router.get('/status', authenticate, subscriptionController.getSubscriptionStatus);

module.exports = router;
