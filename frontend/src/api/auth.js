import api from './axios';

// 회원가입
export const registerUser = async (userData) => {
  try {
    const response = await api.post('/auth/register', userData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '회원가입에 실패했습니다.');
  }
};

// 로그인
export const loginUser = async (credentials) => {
  try {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '로그인에 실패했습니다.');
  }
};

// 이메일 인증번호 발송
export const sendVerificationCode = async (email) => {
  try {
    const response = await api.post('/auth/send-verification-code', { email });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '인증번호 발송에 실패했습니다.');
  }
};

// 이메일 인증 확인
export const verifyEmail = async (email, verificationCode) => {
  try {
    const response = await api.post('/auth/verify-email', { email, verificationCode });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '이메일 인증에 실패했습니다.');
  }
};

// 아이디 찾기
export const findId = async ({ email, password }) => {
  try {
    const response = await api.post('/auth/find-id', { email, password });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '아이디 찾기에 실패했습니다.');
  }
};

// 비밀번호 재설정 (임시 비밀번호 발급)
export const resetPassword = async ({ email, userId }) => {
  try {
    const response = await api.post('/auth/reset-password', { email, userId });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '비밀번호 재설정에 실패했습니다.');
  }
};

// 아이디 중복 확인
export const checkUserId = async (userId) => {
  try {
    const response = await api.post('/auth/check-userid', { userId });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '아이디 중복 확인에 실패했습니다.');
  }
};

// 닉네임 중복 확인
export const checkNickname = async (nickname) => {
  try {
    const response = await api.post('/auth/check-nickname', { nickname });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '닉네임 중복 확인에 실패했습니다.');
  }
};

// 인증정보 삭제
export const deleteVerification = async ({ email }) => {
  try {
    const response = await api.post('/auth/delete-verification', { email });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '인증 정보 삭제에 실패했습니다.');
  }
};

// 사용자 프로필 가져오기
export const getUserProfile = async () => {
  try {
    const response = await api.get('/user/profile');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '프로필 정보 로딩에 실패했습니다.');
  }
};

// 비밀번호 변경
export const changePassword = async (passwordData) => {
  try {
    const response = await api.put('/user/change-password', passwordData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '비밀번호 변경에 실패했습니다.');
  }
};