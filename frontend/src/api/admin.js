import api from './axios';

/* ======================================================
 🧑‍💼 관리자 기본 기능
====================================================== */

// 신고 목록 조회
export const getReports = async () => {
  try {
    const res = await api.get('/admin/reports');
    return res.data;  // << 이게 핵심
  } catch (err) {
    console.error('getReports 실패', err);
    return []; // 실패 시 빈 배열 반환
  }
};

// 신고 처리
export const handleReport = async (reportId, handled = true) => {
  try {
    const response = await api.patch(`/admin/reports/${reportId}`, { handled });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '신고 처리 실패' };
  }
};

// 회원 목록 조회
export const getAllUsers = () => api.get('/admin/users');

// 전체 통계 조회
export const getStats = () => api.get('/admin/statistics');

// 회원 정지 (기간, 사유 포함)
export const suspendUser = (userId, data) => api.post(`/admin/suspend/${userId}`, data);

// 관리자 이메일 발송
export const sendEmail = (data) => api.post('/admin/send-email', data);

export const updateUserRole = async (userId, data) => {
  return api.put(`/admin/users/${userId}/role`, data);
};

/* ======================================================
 💰 정산 (Settlement) 관리
====================================================== */

// 정산 목록 조회 (authorId, period 필터 가능)
export const getSettlements = (params) => api.get('/admin/settlements', { params });

// 정산 생성
export const createSettlement = (data) => api.post('/admin/settlements', data);

// 정산 상태 변경 (‘대기’ ↔ ‘완료’)
export const updateSettlementStatus = (id, status) =>
  api.put(`/admin/settlements/${id}/status`, { status });


/* ======================================================
 💸 작가 수익 리포트
====================================================== */

// 작가별 월별 수익 리포트 조회
export const getAuthorRevenueReport = (params) =>
  api.get('/admin/author-revenue', { params });


/* ======================================================
 🪙 후원 관리
====================================================== */

// 작가별 후원 순위 / 메시지 목록
export const getSupportRanking = (params) =>
  api.get('/admin/support-ranking', { params });


/* ======================================================
 ⚠️ 정산 누락 감지
====================================================== */

// counted=false 항목 자동 검출
export const detectUncountedRevenue = () =>
  api.get('/admin/uncounted-revenue');
/* ======================================================
 🖼️ 배너 관리
====================================================== */

// 배너 등록 (imageUrl, linkUrl, order)
export const createBanner = (data) => api.post('/admin/banner', data);

// 배너 목록 조회
export const getBanners = () => api.get('/admin/banner');

// 배너 수정 (imageUrl, linkUrl, isActive)
export const updateBanner = (id, data) => api.put(`/admin/banner/${id}`, data);

// 배너 삭제
export const deleteBanner = (id) => api.delete(`/admin/banner/${id}`);

// 배너 순서 변경 [{id, order}, ...]
export const updateBannerOrder = (data) => api.put('/admin/banner-order', data);

// src/api/admin.js (기존 파일 맨 아래에 추가)
export const createBannerPage = (data) => api.post('/admin/banner-pages', data);
export const updateBannerPage = (id, data) => api.put(`/admin/banner-pages/${id}`, data);
export const deleteBannerPage = (id) => api.delete(`/admin/banner-pages/${id}`);
export const getAdminBannerPages = () => api.get('/admin/banner-pages'); // 관리자 목록
export const getAdminBannerPage = (id) => api.get(`/admin/banner-pages/${id}`);
