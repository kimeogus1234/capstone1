import api from './axios';

/**
 * 공용 신고 생성
 * targetType: 'comment' | 'chapter' | 'novel' | 'user'
 * targetId: 신고 대상 ID
 * reason: 신고 사유 (필수)
 * detail: 상세 내용 (선택)
 */
export const createReport = async (targetType, targetId, reason, detail = '') => {
  try {
    const response = await api.post('/report', { targetType, targetId, reason, detail });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '신고 실패' };
  }
};