import api from './axios';

// 회차 생성
export const createChapter = async (novelId, chapterData) => {
  try {
    const response = await api.post(`/chapters/novel/${novelId}`, chapterData);
    return response.data.chapter;
  } catch (error) {
    throw error.response?.data || { message: '회차 생성 실패' };
  }
};

// 회차 수정
export const updateChapter = async (chapterId, chapterData) => {
  try {
    const response = await api.put(`/chapters/${chapterId}`, chapterData);
    return response.data.chapter;
  } catch (error) {
    throw error.response?.data || { message: '회차 수정 실패' };
  }
};

// 회차 삭제
export const deleteChapter = async (chapterId) => {
  try {
    const response = await api.delete(`/chapters/${chapterId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '회차 삭제 실패' };
  }
};

// 회차 목록 조회
export const getChaptersByNovel = async (novelId) => {
  try {
    const response = await api.get(`/chapters/novel/${novelId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '회차 목록 조회 실패' };
  }
};

// 회차 상세 조회
export const getChapterById = async (chapterId) => {
  try {
    const response = await api.get(`/chapters/${chapterId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '회차 조회 실패' };
  }
};

// 이전/다음 회차 조회
export const getPrevNextChapter = async (chapterId) => {
  try {
    const response = await api.get(`/chapters/${chapterId}/navigation`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '이전/다음 회차 조회 실패' };
  }
};
