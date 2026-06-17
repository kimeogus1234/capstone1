import axios from 'axios';

const api = axios.create({
  // .env 파일의 VITE_API_BASE_URL 값을 API의 기본 경로로 사용
  // 예: VITE_API_BASE_URL = http://localhost:4000/api
  baseURL: import.meta.env.VITE_API_BASE_URL,
});

// 요청 인터셉터: 모든 요청에 JWT를 자동으로 첨부
api.interceptors.request.use(
  (config) => {
    // localStorage에서 토큰을 가져옴
    const token = localStorage.getItem('token');
    
    // 토큰이 있으면 Authorization 헤더에 추가
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;