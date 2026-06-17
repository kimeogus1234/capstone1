// src/components/SubscriptionManager.jsx
import React, { useContext, useState, useEffect, useCallback } from 'react';
import AuthContext from '../context/AuthContext';
import {
  getMySubscription,
  startSubscription,
  cancelSubscription,
  startOneTimePayment
} from '../api/subscription';

const SubscriptionManager = () => {
  const { user, setUser } = useContext(AuthContext);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // 구독 정보 불러오기
  const fetchSubscription = useCallback(async () => {
    if (!user?.userId) return;
    try {
      const data = await getMySubscription();
      setSubscription(data);

      // ✅ AuthContext에도 최신 구독 정보 반영
      if (setUser) {
        const updatedUser = {
          ...user,
          isSubscribed: data?.status === 'ACTIVE',
          subscriptionEndDate: data?.expiredAt || null,
        };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.error(err);
      setMessage('구독 상태 조회 실패');
    }
  }, [user, setUser]);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  // 정기 구독 시작
  const handleStartSubscription = async () => {
    if (!window.TossPayments || !user?.userId)
      return alert('결제 준비 실패');

    setLoading(true);
    setMessage('');

    try {
      const toss = window.TossPayments(import.meta.env.VITE_TOSS_CLIENT_KEY);

      const billingResult = await toss.requestBillingAuth('카드', {
        customerKey: user.userId,
        successUrl: `${window.location.origin}/billing/success?type=RECURRING`,
        failUrl: `${window.location.origin}/billing/fail`,
      });

      await startSubscription({
        customerKey: user.userId,
        billingKey: billingResult.billingKey,
      });

      setMessage('정기구독 시작 완료');
      fetchSubscription(); // ✅ AuthContext까지 반영
    } catch (err) {
      console.error(err);
      setMessage(err.message || '정기구독 시작 실패');
    }

    setLoading(false);
  };

  // 단건 결제
  const handleOneTimePayment = async (amount, method) => {
    if (!window.TossPayments || !user?.userId)
      return alert('결제 준비 실패');

    setLoading(true);
    setMessage('');

    try {
      const toss = window.TossPayments(import.meta.env.VITE_TOSS_CLIENT_KEY);

      const orderId = `ONETIME_${user.userId}_${Date.now()}`;

      const paymentResult = await toss.requestPayment(method, {
        amount,
        orderId,
        orderName: `웹소설 단건결제`,
        customerKey: user.userId,
      });

      await startOneTimePayment({
        amount,
        orderId,
        paymentKey: paymentResult.paymentKey,
      });

      setMessage(`단건결제 ${amount.toLocaleString()}원 완료`);
      fetchSubscription(); // ✅ AuthContext까지 반영
    } catch (err) {
      console.error(err);
      setMessage(err.message || '단건결제 실패');
    }

    setLoading(false);
  };

  // 정기 구독 취소
  const handleCancelSubscription = async () => {
    if (!subscription || subscription.type !== 'RECURRING') return;

    setLoading(true);
    setMessage('');

    try {
      await cancelSubscription(subscription.id);
      setMessage('정기구독 취소 완료');
      fetchSubscription(); // ✅ AuthContext까지 반영
    } catch (err) {
      console.error(err);
      setMessage(err.message || '정기구독 취소 실패');
    }

    setLoading(false);
  };

  // 남은 일수 계산
  const getRemainingDays = (endDate) => {
    if (!endDate) return 0;
    const today = new Date();
    const end = new Date(endDate);
    return Math.max(0, Math.ceil((end - today) / (1000 * 60 * 60 * 24)));
  };

  // 표시할 상태 텍스트
  const displayStatus = {
    ACTIVE: '활성',
    CANCELED_PENDING: '취소 예정',
    EXPIRED: '만료됨'
  };

  const paymentMethods = ['카드', '휴대폰', 'TRANSFER', 'VIRTUAL_ACCOUNT'];
  const methodLabels = {
    카드: '카드',
    휴대폰: '휴대폰',
    TRANSFER: '계좌이체',
    VIRTUAL_ACCOUNT: '가상계좌'
  };

  const oneTimePlans = [
    { months: 1, amount: 19900 },
    { months: 12, amount: 199000 }
  ];

  return (
    <div className="subscription-status-card">
      {message && (
        <p className={`form-message ${message.includes('실패') ? 'error' : 'success'}`}>
          {message}
        </p>
      )}

      {/* 구독 정보 표시 */}
      {subscription && (
        <div className="status-grid">
          <div className="status-label">구독 상태</div>
          <div
            className={`status-value ${subscription.status === 'ACTIVE' ? 'active' : 'inactive'}`}
          >
            {displayStatus[subscription.status] || '알 수 없음'}
          </div>

          <div className="status-label">타입</div>
          <div className="status-value">
            {subscription.type === 'RECURRING'
              ? '정기결제'
              : subscription.type === 'SINGLE'
              ? '단건결제'
              : 'STANDARD'}
          </div>

          <div className="status-label">시작일</div>
          <div className="status-value">
            {subscription.startAt
              ? new Date(subscription.startAt).toLocaleDateString()
              : '-'}
          </div>

          <div className="status-label">만료일</div>
          <div className="status-value">
            {subscription.expiredAt
              ? new Date(subscription.expiredAt).toLocaleDateString()
              : '-'}
          </div>

          <div className="status-label">남은 일수</div>
          <div className="status-value">
            {getRemainingDays(subscription.expiredAt)}일
          </div>

          <div className="status-label">누적 결제 금액</div>
          <div className="status-value">
            {subscription.amount?.toLocaleString() || 0}원
          </div>
        </div>
      )}

      {/* 액션 버튼들 */}
      <div className="action-buttons-group">

        {/* 정기 구독 취소 버튼 */}
        {subscription?.type === 'RECURRING' &&
          subscription.status === 'ACTIVE' && (
            <button
              className="submit-button danger"
              onClick={handleCancelSubscription}
              disabled={loading}
            >
              {loading ? '처리 중...' : '정기구독 취소'}
            </button>
          )}

        {/* 정기 구독 시작 버튼 */}
        {(!subscription ||
          subscription.status !== 'ACTIVE' ||
          subscription.type !== 'RECURRING') && (
          <button
            className="submit-button"
            onClick={handleStartSubscription}
            disabled={loading}
          >
            {loading ? '처리 중...' : '카드로 14,900원 정기구독 시작'}
          </button>
        )}

        {/* 단건 결제 */}
        {oneTimePlans.map((plan) => (
          <div key={plan.amount} style={{ marginTop: 20 }}>
            <div style={{ marginBottom: 8, fontWeight: 'bold' }}>
              단건결제 {plan.months}개월 {plan.amount.toLocaleString()}원
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {paymentMethods.map((method) => (
                <button
                  key={method}
                  className="submit-button"
                  onClick={() => handleOneTimePayment(plan.amount, method)}
                  disabled={loading}
                >
                  {methodLabels[method]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SubscriptionManager;
