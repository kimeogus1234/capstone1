import api from './axios';

// 사용자 정보 조회
export const getUserProfile = async () => {
  try {
    const response = await api.get('/user/profile');
    return response.data;
  } catch (error) {
    // error.response가 없을 수도 있으니 대비
    const message = error.response?.data?.message || error.message || '알 수 없는 오류가 발생했습니다.';
    throw new Error(message);
  }
};

// 사용자 정보 수정
export const updateUserProfile = async (userData) => {
  try {
    const response = await api.put('/user/profile', userData);
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '알 수 없는 오류가 발생했습니다.';
    throw new Error(message);
  }
};

// 구독 정보 조회
export const getSubscriptionInfo = async () => {
  try {
    const response = await api.get('/user/subscription');
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '알 수 없는 오류가 발생했습니다.';
    throw new Error(message);
  }
};

// 구독 취소
export const cancelSubscription = async () => {
  try {
    const response = await api.delete('/user/subscription');
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '알 수 없는 오류가 발생했습니다.';
    throw new Error(message);
  }
};
export const changePassword = async ({ currentPassword, newPassword }) => {
  try {
    const response = await api.put('/user/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '비밀번호 변경에 실패했습니다.';
    throw new Error(message);
  }
};

// 사용자 권한(role) 변경 API
export const updateUserRole = async (newRole) => {
  try {
    const response = await api.put('/user/role', { role: newRole });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '권한 변경 실패';
    throw new Error(message);
  }
};
