import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.REACT_APP_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// JWT 자동 전송
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token'); // 로그인 시 발급된 JWT
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  return config;
});

export default api;
