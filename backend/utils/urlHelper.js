// utils/urlHelper.js
const BASE_URL = process.env.BASE_URL || 'http://localhost:4000/uploads';

/**
 * 파일 경로 앞에 기본 URL 붙이기
 * @param {string|null} filePath - DB에 저장된 파일 경로
 * @param {string} type - 'image', 'bgm', 'video' 등
 * @returns {string|null} full URL
 */
function getFileUrl(filePath, type = 'image') {
  if (!filePath) return null;

  return `${BASE_URL}${filePath}`;
}

module.exports = { getFileUrl };
