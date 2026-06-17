// src/api/public.js
import api from './axios';

export const getPublicBanners = () => {
  return api.get('/public/banners'); // 🔥복수로 수정
};

export const getBannerPage = (id) => api.get(`/public/banner-pages/${id}`);
export const listPublicBannerPages = () => api.get('/public/banner-pages');