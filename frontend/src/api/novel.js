import api from './axios';

// ✅ 소설 생성
export const createNovel = async (formData) => {
  try {
    const res = await api.post('/novels', formData);
    return res.data;
  } catch (err) {
    throw new Error(err.response?.data?.message || '소설 등록 실패');
  }
};

// 소설 목록 조회
export const getNovels = async (page = 1, limit = 20) => {
  try {
    const response = await api.get(`/novels?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

// 소설 상세 조회
export const getNovel = async (novelId) => {
  try {
    const response = await api.get(`/novels/${novelId}`);
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

// ✅ 소설 수정 (JSON 전송)
export const updateNovel = async (novelId, dataObj) => {
  try {
    const response = await api.put(`/novels/${novelId}`, dataObj, {
      headers: { 'Content-Type': 'application/json' }, 
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '소설 수정 실패' };
  }
};


// 소설 삭제
export const deleteNovel = async (novelId) => {
  try {
    const response = await api.delete(`/novels/${novelId}`);
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

// 특정 소설의 회차를 가져오는 함수
export const getChapter = async (chapterId) => {
  try {
    const response = await api.get(`/chapters/${chapterId}`);
    return response.data;
  } catch (error) {
    throw error.response.data;
  }
};

export const getAuthorSettlement = async (authorId) => {
  try {
    const res = await api.get(`/settlement/${authorId}`);
    return res.data || [];
  } catch (err) {
    console.error('정산 정보 조회 실패:', err.response?.data || err.message);
    return [];
  }
};

export const getAuthorSupport = async (authorId) => {
  try {
    const res = await api.get(`/support/${authorId}`);
    return res.data || [];
  } catch (err) {
    console.error('후원 정보 조회 실패:', err.response?.data || err.message);
    return [];
  }
};

export const getAuthorStats = async (authorId) => {
  try {
    const response = await api.get(`/novels/author/${authorId}/stats`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '작가 통계를 가져오는 데 실패했습니다.' };
  }
};

export const addSupport = async ({ authorId, amount, message }) => {
  try {
    const res = await api.post(`/support`, { authorId, amount, message });
    return res.data;
  } catch (err) {
    console.error('후원 추가 실패:', err.response?.data || err.message);
    throw err.response?.data || err;
  }
};

export const searchNovels = async (options = {}) => {
  const { query, sortBy = 'views', genre = null, page = 1 } = options;
  try {
    const params = { q: query, page, limit: 20, sortBy };
    if (genre) params.genre = genre;
    const response = await api.get('/novels/search', { params });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '검색에 실패했습니다.');
  }
};

export const getRankedNovels = async (options = {}) => {
  const { sortBy = 'views', genre = null, page = 1 } = options;
  try {
    const params = { page, limit: 20, sortBy };
    if (genre) params.genre = genre;
    const response = await api.get('/novels/ranking', { params });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || '랭킹 정보를 불러오는 데 실패했습니다.');
  }
};
