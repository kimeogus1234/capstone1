// src/api/subscription.js
import api from './axios';

// ────────── 구독 상태 조회 ──────────
export const getMySubscription = async () => {
  try {
    const res = await api.get('/subscription/status');
    return res.data;
  } catch (err) {
    if (err.response?.status === 404) return null;
    throw new Error (err.response?.data?.message || err.message);
  }
};

// ────────── 정기구독 시작 ──────────
export const startSubscription = async ({ customerKey, billingKey }) => {
  try {
    const res = await api.post('/subscription/start', { customerKey, billingKey });
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
};

// ────────── 정기구독 취소 (subscriptionId 필요) ──────────
export const cancelSubscription = async (subscriptionId) => {
  try {
    const res = await api.post(`/subscription/cancel/${subscriptionId}`);
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
};

// ────────── 단건결제 기록 (amount: 19900 또는 199000) ──────────
export const startOneTimePayment = async ({ amount, orderId, paymentKey }) => {
  try {
    const res = await api.post('/subscription/one-time', { amount, orderId, paymentKey });
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || err.message);
  }
};
