import api from './axios';

// ✅ 이미지 업로드
export const uploadImage = async (file) => {
  try {
    const formData = new FormData();
    formData.append('image', file);

    const response = await api.post('/upload/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data; // { url: "http://localhost:4000/uploads/images/..." }
  } catch (error) {
    throw error.response?.data || { message: '이미지 업로드 실패' };
  }
};

// ✅ BGM 업로드
export const uploadBgm = async (file) => {
  try {
    const formData = new FormData();
    formData.append('bgm', file);

    const response = await api.post('/upload/bgm', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    return response.data; // { url: "http://localhost:4000/uploads/bgm/..." }
  } catch (error) {
    throw error.response?.data || { message: 'BGM 업로드 실패' };
  }
};

// ✅ 이미지/BGM 공용 삭제
export const deleteFile = async (url) => {
  try {
    const response = await api.delete('/upload/delete-file', {
      data: { url }, // DELETE 메서드는 body가 없어서 axios는 data 옵션 사용
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: '파일 삭제 실패' };
  }
};