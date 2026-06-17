import api from './axios';

// 관리자
export const createBannerPage = (data) => api.post('/banner-pages', data);
export const updateBannerPage = (id, data) => api.put(`/banner-pages/${id}`, data);
export const deleteBannerPage = (id) => api.delete(`/banner-pages/${id}`);

// 공개
export const getBannerPage = (id) => api.get(`/banner-pages/${id}`);
export const getBannerPages = () => api.get(`/banner-pages`);
// ⭐ 관리자 전체 조회 (isActive 상관없음)
export const getAdminBannerPages = () => api.get('/banner-pages/admin/all');
// 관리자 전용 페이지 조회 (id 기준)
export const getAdminBannerPage = (id) => api.get(`/banner-pages/admin/${id}`);
