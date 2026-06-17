// src/pages/AIGenerationPage.jsx
import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import {
  generateAiImage,
  generateAiBgm,
  listAiImages,
  deleteAiImage,
  listAiBgms,
  deleteAiBgm,
} from '../api/ai';
import './AIGenerationPage.css';

export default function AIGenerationPage() {
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageList, setImageList] = useState([]);
  const [imageLoading, setImageLoading] = useState(false);

  const [bgmPrompt, setBgmPrompt] = useState('');
  const [bgmList, setBgmList] = useState([]);
  const [bgmLoading, setBgmLoading] = useState(false);

  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchImages = async () => {
    try {
      const images = await listAiImages();
      setImageList(images);
    } catch (err) {
      setMessage({ text: err.message || '이미지 목록 불러오기 실패', type: 'error' });
    }
  };

  const fetchBgms = async () => {
    try {
      const bgms = await listAiBgms();
      setBgmList(bgms);
    } catch (err) {
      setMessage({ text: err.message || 'BGM 목록 불러오기 실패', type: 'error' });
    }
  };

  useEffect(() => {
    fetchImages();
    fetchBgms();
  }, []);

  const handleImageSubmit = async (e) => {
    e.preventDefault();
    setImageLoading(true);
    setMessage({ text: '', type: '' });
    try {
      await generateAiImage(imagePrompt);
      setMessage({ text: '이미지 생성이 완료되었습니다!', type: 'success' });
      setImagePrompt('');
      fetchImages();
    } catch (err) {
      setMessage({ text: err.message || '이미지 생성 실패', type: 'error' });
    } finally {
      setImageLoading(false);
    }
  };

  const handleBgmSubmit = async (e) => {
    e.preventDefault();
    setBgmLoading(true);
    setMessage({ text: '', type: '' });
    try {
      await generateAiBgm(bgmPrompt);
      setMessage({ text: 'BGM 생성이 완료되었습니다!', type: 'success' });
      setBgmPrompt('');
      fetchBgms();
    } catch (err) {
      setMessage({ text: err.message || 'BGM 생성 실패', type: 'error' });
    } finally {
      setBgmLoading(false);
    }
  };

  // ========================
  // CloudFront 다운로드 처리
  // ========================
  const handleCloudDownload = async (fileUrl) => {
    const filename = fileUrl.split('/').pop();

    try {
      const response = await fetch(fileUrl, { mode: 'cors' });
      if (!response.ok) throw new Error('파일을 가져올 수 없습니다.');

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      alert(`다운로드 실패: ${err.message}\n서버를 통해 다운로드하도록 구현해야 할 수 있습니다.`);
    }
  };

  // 삭제: filename만 전송
  const handleDeleteImage = async (imageUrl) => {
    if (!window.confirm('이 이미지를 서버에서 영구적으로 삭제하시겠습니까?')) return;
    const filename = imageUrl.split('/').pop();
    try {
      await deleteAiImage(filename);
      setMessage({ text: '이미지가 삭제되었습니다.', type: 'success' });
      fetchImages();
    } catch (err) {
      setMessage({ text: err.message || '삭제 실패', type: 'error' });
    }
  };

  const handleDeleteBgm = async (bgmUrl) => {
    if (!window.confirm('이 BGM을 서버에서 영구적으로 삭제하시겠습니까?')) return;
    const filename = bgmUrl.split('/').pop();
    try {
      await deleteAiBgm(filename);
      setMessage({ text: 'BGM이 삭제되었습니다.', type: 'success' });
      fetchBgms();
    } catch (err) {
      setMessage({ text: err.message || '삭제 실패', type: 'error' });
    }
  };

  return (
    <main className="ai-gen-container">
      <h1 className="page-title">AI 콘텐츠 생성</h1>
      <p className="page-subtitle">각 항목에 맞는 프롬프트를 입력하여 콘텐츠를 생성하세요.</p>

      {message.text && <div className={`form-message ${message.type}`}>{message.text}</div>}

      {/* 이미지 생성 폼 */}
      <form onSubmit={handleImageSubmit} className="ai-gen-form">
        <div className="input-group">
          <label htmlFor="imagePrompt">배경 이미지 생성</label>
          <textarea
            id="imagePrompt"
            rows="3"
            value={imagePrompt}
            onChange={(e) => setImagePrompt(e.target.value)}
            placeholder="예: 어두운 숲, 비가 내리는 밤"
            required
          />
        </div>
        <button type="submit" className="submit-button" disabled={imageLoading}>
          {imageLoading ? '생성 중...' : '이미지 생성'}
        </button>
      </form>

      {/* 이미지 보관함 */}
      <div className="gallery-container">
        <h2>AI 이미지 보관함</h2>
        {imageList.length === 0 && !imageLoading && (
          <p className="no-results-message">생성된 이미지가 없습니다.</p>
        )}
        <div className="image-grid">
          {imageList.map((imageUrl) => (
            <div key={imageUrl} className="image-card">
              <img src={imageUrl} alt="AI 생성 이미지" />
              <div className="image-actions">
                <button onClick={() => handleCloudDownload(imageUrl)} className="download-btn">
                  다운로드
                </button>
                <button onClick={() => handleDeleteImage(imageUrl)} className="delete-btn">
                  삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <hr className="divider" />

      {/* BGM 생성 폼 */}
      <form onSubmit={handleBgmSubmit} className="ai-gen-form">
        <div className="input-group">
          <label htmlFor="bgmPrompt">배경 음악 (BGM) 생성</label>
          <textarea
            id="bgmPrompt"
            rows="3"
            value={bgmPrompt}
            onChange={(e) => setBgmPrompt(e.target.value)}
            placeholder="예: 긴장감 있는, 웅장한, 영화 같은"
            required
          />
        </div>
        <button type="submit" className="submit-button" disabled={bgmLoading}>
          {bgmLoading ? '생성 중...' : 'BGM 생성'}
        </button>
      </form>

      {/* BGM 보관함 */}
      <div className="gallery-container">
        <h2>AI BGM 보관함</h2>
        {bgmList.length === 0 && !bgmLoading && (
          <p className="no-results-message">생성된 BGM이 없습니다.</p>
        )}
        <div className="bgm-list">
          {bgmList.map((bgmUrl) => (
            <div key={bgmUrl} className="bgm-card">
              <audio controls src={bgmUrl}></audio>
              <div className="bgm-actions">
                <button onClick={() => handleCloudDownload(bgmUrl)} className="download-btn">
                  다운로드
                </button>
                <button onClick={() => handleDeleteBgm(bgmUrl)} className="delete-btn">
                  삭제
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
