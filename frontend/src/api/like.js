import api from './axios';

// 좋아요 토글
export const toggleLike = async (type, targetId) => {
  try {
    const response = await api.post('/like/toggle', {
      type,
      targetId,
    });
    return response.data; // { liked: true/false }
  } catch (error) {
    throw error.response?.data || { message: '좋아요 처리 실패' };
  }
};

// 좋아요 했는지 확인
export const checkLike = async (type, targetId) => {
  try {
    const response = await api.get('/like/check', {
      params: { type, targetId }
    });
    return response.data; // { liked: true/false }
  } catch (error) {
    throw error.response?.data || { message: '좋아요 상태 조회 실패' };
  }
};
// 찜한 소설 목록 조회
export const getFavoriteNovels = async () => {
  try {
    const response = await api.get('/like/favorites');
    return response.data; // 배열 [{_id, title, ...}, ...]
  } catch (error) {
    throw error.response?.data || { message: '찜한 소설 조회 실패' };
  }
};