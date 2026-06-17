// src/api/ai.js
import api from './axios';

// 이미지 생성 API
export const generateAiImage = async (prompt) => {
  try {
    const response = await api.post('/ai/generate-image', { prompt });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '이미지 생성에 실패했습니다.');
  }
};

// [신규] 생성된 AI 이미지 목록 가져오기
export const listAiImages = async () => {
  try {
    const response = await api.get('/ai/images');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '이미지 목록 조회에 실패했습니다.');
  }
};

// [신규] AI 이미지 삭제
export const deleteAiImage = async (imageUrl) => {
  try {
    // URL(예: /uploads/images/file.jpg)에서 파일 이름(file.jpg)만 추출
    const filename = imageUrl.split('/').pop();
    const response = await api.delete('/ai/image', {
      data: { filename: filename } // body에 filename을 담아 전송
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '이미지 삭제에 실패했습니다.');
  }
};

// --- 👇 [신규] BGM API ---
export const generateAiBgm = async (prompt) => {
  try {
    const response = await api.post('/ai/generate-bgm', { prompt });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'BGM 생성에 실패했습니다.');
  }
};

export const listAiBgms = async () => {
  try {
    const response = await api.get('/ai/bgms');
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'BGM 목록 조회에 실패했습니다.');
  }
};

export const deleteAiBgm = async (bgmUrl) => {
  try {
    const filename = bgmUrl.split('/').pop();
    const response = await api.delete('/ai/bgm', {
      data: { filename: filename }
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'BGM 삭제에 실패했습니다.');
  }
};