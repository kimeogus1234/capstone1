import api from './axios';

export const verifyPhoneNumber = async ({ idToken, userId }) => {
  try {
    const response = await api.post('/firebaseAuth/verify', { idToken, userId });
    return response.data;
  } catch (error) {
    const message = error.response?.data?.message || error.message || '인증 실패';
    throw new Error(message);
  }
};
