// src/api/comment.js
import api from './axios'; // axios 인스턴스

// 댓글 조회
export const getComments = async ({ novelId, chapterId }) => {
  const res = await api.get('/comments', { params: { novelId, chapterId } });
  return res.data;
};

// 댓글 등록
export const createComment = async ({ novelId, chapterId, content, parentId }) => {
  const res = await api.post('/comments', { novelId, chapterId, content, parentId });
  return res.data;
};

// 댓글 수정
export const updateComment = async (commentId, content) => {
  const res = await api.patch(`/comments/${commentId}`, { content });
  return res.data;
};

// 댓글 삭제
export const deleteComment = async (commentId) => {
  const res = await api.delete(`/comments/${commentId}`);
  return res.data;
};

// 댓글 단일 조회
export const getCommentById = async (commentId) => {
  const res = await api.get(`/comments/${commentId}`);
  return res.data;
};
// 좋아요/싫어요 토글
export const toggleLike = async (commentId) => {
  const res = await api.post(`/comments/${commentId}/like-toggle`);
  return res.data; // { liked: true/false, likes: 총 좋아요 수 }
};

export const toggleDislike = async (commentId) => {
  const res = await api.post(`/comments/${commentId}/dislike-toggle`);
  return res.data; // { disliked: true/false, dislikes: 총 싫어요 수 }
};

// 좋아요/싫어요 체크
export const checkLike = async (commentId) => {
  const res = await api.get(`/comments/${commentId}/like-check`);
  return res.data; // { liked: true/false }
};

export const checkDislike = async (commentId) => {
  const res = await api.get(`/comments/${commentId}/dislike-check`);
  return res.data; // { disliked: true/false }
};
