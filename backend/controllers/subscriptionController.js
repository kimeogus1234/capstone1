// controllers/subscriptionController.js
const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const User = require('../models/User');
const sequelize = require('../config/db');
const email = require('../utils/emailUtil');
const logger = require('../config/logger');
const axios = require('axios');

/* ─────────────────────────────────────────────
     TossPayments 정기결제(빌링키) 검증
────────────────────────────────────────────── */
async function verifyTossPayment(billingKey, customerKey, expectedAmount) {
  const secretKey = process.env.TOSS_SECRET_KEY;
  const auth = Buffer.from(`${secretKey}:`).toString('base64');

  try {
    const res = await axios.get(`https://api.tosspayments.com/v1/billing/${billingKey}`, {
      headers: { Authorization: `Basic ${auth}` },
    });

    const paymentInfo = res.data;
    if (paymentInfo.customerKey !== customerKey) throw new Error('결제 소유자 불일치');
    if (paymentInfo.amount !== expectedAmount) throw new Error('결제 금액 불일치');
    if (String(paymentInfo.status).toLowerCase() !== 'active')
      throw new Error('결제 상태가 활성 상태가 아님');

    return paymentInfo;
  } catch (err) {
    console.error('Toss 정기결제 검증 실패', err.response?.data || err.message);
    throw new Error('정기결제 검증 실패');
  }
}

/* ─────────────────────────────────────────────
     TossPayments 단건결제(paymentKey) 검증
────────────────────────────────────────────── */
async function verifyTossOneTimePayment(paymentKey, orderId, expectedAmount) {
  const secretKey = process.env.TOSS_SECRET_KEY;
  const auth = Buffer.from(`${secretKey}:`).toString('base64');

  try {
    const res = await axios.post(
      'https://api.tosspayments.com/v1/payments/confirm',
      { paymentKey, orderId, amount: expectedAmount },
      { headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' } }
    );

    const paymentResult = res.data;
    return paymentResult;
  } catch (err) {
    console.error('Toss 단건 결제 검증 실패', err.response?.data || err.message);
    throw new Error('단건 결제 검증 실패');
  }
}

/* ─────────────────────────────────────────────
      정기결제 구독 시작 (billingKey)
────────────────────────────────────────────── */
exports.startSubscription = async (req, res) => {
  const { billingKey, customerKey } = req.body;
  const { userId } = req.user;
  const t = await sequelize.transaction();

  try {
    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(404).json({ message: '사용자 없음' });

    const amount = 14900;
    await verifyTossPayment(billingKey, customerKey, amount);

    const now = new Date();
    let subscription = await Subscription.findOne({ where: { userId } });

    // 취소 예정(CANCELED_PENDING)일 수도 있으므로 기간 이어서 재활성화
    let baseDate = subscription?.expiredAt > now ? subscription.expiredAt : now;

    const newExpiredAt = new Date(baseDate.getTime());
    newExpiredAt.setMonth(newExpiredAt.getMonth() + 1);

    if (!subscription) {
      subscription = await Subscription.create(
        {
          userId,
          type: 'RECURRING',
          amount,
          customerKey,
          billingKey,
          startAt: now,
          expiredAt: newExpiredAt,
          status: 'ACTIVE',
        },
        { transaction: t }
      );
    } else {
      subscription.customerKey = customerKey;
      subscription.billingKey = billingKey;
      subscription.amount = amount;
      subscription.startAt = now;
      subscription.expiredAt = newExpiredAt;
      subscription.status = 'ACTIVE';
      await subscription.save({ transaction: t });
    }

    await Payment.create(
      {
        userId,
        subscriptionId: subscription.id,
        amount,
        status: 'success',
        paidAt: now,
        transactionId: billingKey,
        billingKey,
        retryCount: 0,
      },
      { transaction: t }
    );

    user.isSubscribed = true;
    user.subscriptionEndDate = newExpiredAt;
    await user.save({ transaction: t });

    await t.commit();
    await email.sendPaymentSuccessEmail(user.email, amount);

    res.json({ message: '정기결제 구독 시작 완료', subscription });
  } catch (err) {
    await t.rollback();
    console.error('정기결제 구독 시작 실패:', err);
    res.status(500).json({ message: '정기결제 구독 시작 실패', error: err.message });
  }
};

/* ─────────────────────────────────────────────
        단건 구독(1개월 / 12개월)
────────────────────────────────────────────── */
exports.startOneTimeSubscription = async (req, res) => {
  const { userId } = req.user;
  const { amount, paymentKey, orderId } = req.body;

  if (!paymentKey || !orderId || !amount)
    return res.status(400).json({ message: 'paymentKey, orderId, amount 필요' });

  const t = await sequelize.transaction();

  try {
    const user = await User.findOne({ where: { userId } });
    if (!user) return res.status(404).json({ message: '사용자 없음' });

    const now = new Date();
    const monthsToAdd = amount === 199000 ? 12 : 1;

    await verifyTossOneTimePayment(paymentKey, orderId, amount);

    let subscription = await Subscription.findOne({
      where: { userId, type: 'SINGLE' },
      lock: t.LOCK.UPDATE,
      transaction: t,
    });

    // 기간 이어서 적용
    let baseDate = subscription?.expiredAt > now ? subscription.expiredAt : now;
    baseDate = new Date(baseDate);
    baseDate.setMonth(baseDate.getMonth() + monthsToAdd);

    if (subscription) {
      subscription.expiredAt = baseDate;
      subscription.amount += amount;
      subscription.status = 'ACTIVE';
      await subscription.save({ transaction: t });
    } else {
      subscription = await Subscription.create(
        {
          userId,
          type: 'SINGLE',
          amount,
          startAt: now,
          expiredAt: baseDate,
          status: 'ACTIVE',
        },
        { transaction: t }
      );
    }

    await Payment.create(
      {
        userId,
        subscriptionId: subscription.id,
        amount,
        status: 'success',
        paidAt: now,
        transactionId: paymentKey,
        externalOrderId: orderId,
        retryCount: 0,
      },
      { transaction: t }
    );

    user.isSubscribed = true;
    user.subscriptionEndDate = baseDate;
    await user.save({ transaction: t });

    await t.commit();
    res.json({ message: '단건결제 구독 완료', subscription });
  } catch (err) {
    await t.rollback();
    console.error('단건결제 구독 실패', err);
    res.status(500).json({ message: '단건결제 구독 실패', error: err.message });
  }
};

/* ─────────────────────────────────────────────
          구독 취소 (다음달부터 해지)
────────────────────────────────────────────── */
exports.cancelSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByPk(req.params.id);
    if (!subscription || subscription.type !== 'RECURRING')
      return res.status(400).json({ message: '정기구독만 취소 가능' });

    // Toss 빌링키 삭제 = 다음달 자동 결제 중지 예약됨
    await axios.post(
      `https://api.tosspayments.com/v1/billing/${subscription.billingKey}/inactivate`,
      { reason: '사용자 구독 취소' },
      {
        headers: {
          Authorization: `Basic ${Buffer.from(process.env.TOSS_SECRET_KEY + ':').toString(
            'base64'
          )}`,
          'Content-Type': 'application/json',
        },
      }
    );

    // 즉시 끊는 게 아님 → 다음 결제일까지만 이용 가능
    subscription.status = 'CANCELED_PENDING';
    await subscription.save();

    // ★ User 테이블 업데이트(중요)
    const user = await User.findOne({ where: { userId: subscription.userId } });
    if (user) {
      user.isSubscribed = true;                        // 아직 사용 가능
      user.subscriptionEndDate = subscription.expiredAt; // 종료일 그대로 유지
      await user.save();
    }

    res.json({
      message: '정기구독 취소 예약 완료 (만료일까지 이용 가능)',
      subscription,
    });
  } catch (err) {
    console.error('정기구독 취소 실패', err.response?.data || err.message);
    res.status(500).json({ message: '정기구독 취소 실패', error: err.message });
  }
};


/* ─────────────────────────────────────────────
            구독 상태 조회
────────────────────────────────────────────── */
exports.getSubscriptionStatus = async (req, res) => {
  const { userId } = req.user;
  try {
    const subscription = await Subscription.findOne({
      where: { userId },
      order: [['createdAt', 'DESC']],
    });

    if (!subscription) {
      return res.json({
        userId,
        type: 'STANDARD',
        status: 'INACTIVE',
        startAt: null,
        expiredAt: null,
        remainingDays: null,
        amount: 0,
      });
    }

    const now = new Date();
    const remainingDays =
      subscription.expiredAt > now
        ? Math.ceil((subscription.expiredAt - now) / (1000 * 60 * 60 * 24))
        : 0;

    res.json({
      userId: subscription.userId,
      type: subscription.type,
      status: subscription.status,
      startAt: subscription.startAt,
      expiredAt: subscription.expiredAt,
      remainingDays,
      amount: subscription.amount,
    });
  } catch (err) {
    console.error('구독 상태 조회 실패', err);
    res.status(500).json({ message: '구독 상태 조회 실패', error: err.message });
  }
};
