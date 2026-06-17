// src/pages/NovelCreatePage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createNovel } from '../api/novel';
import { uploadImage } from '../api/upload';
import './NovelEditPage.css';   // ← 이거 하나만 import!

export default function NovelCreatePage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    volumeType: 'free',
    isExclusive: 'false',
    ageRating: 'all',
    categoryTag: '',
    serializationDays: [],
    description: '',
    agreement: '',
  });

  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [files, setFiles] = useState({ bookCover: null, coverImage: null });
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);

  const DAYS_ORDER = ['월', '화', '수', '목', '금', '토', '일', '비정기'];

  // 입력 핸들러
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // 연재 요일 클릭
  const toggleDay = (day) => {
    const updated = formData.serializationDays.includes(day)
      ? formData.serializationDays.filter(d => d !== day)
      : [...formData.serializationDays, day];
    updated.sort((a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b));
    setFormData(prev => ({ ...prev, serializationDays: updated }));
  };

  // 태그 입력
  const handleTagKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const newTag = tagInput.trim();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setTagInput('');
    }
  };

  const removeTag = (tag) => setTags(tags.filter(t => t !== tag));

  // 이미지 업로드 핸들러
  const handleImageChange = (type, file) => {
    if (file && file.type.startsWith('image/')) {
      setFiles(prev => ({ ...prev, [type]: file }));
    }
  };

  const handleImageDrop = (type, e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleImageChange(type, file);
  };

  const removeImage = (type) => {
    setFiles(prev => ({ ...prev, [type]: null }));
  };

  // 제출
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    if (!formData.title.trim() || !formData.description.trim() || !formData.categoryTag) {
      setMessage({ text: '제목, 설명, 장르는 필수입니다.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      let bookCoverUrl = '';
      let coverImageUrl = '';

      if (files.bookCover) {
        const res = await uploadImage(files.bookCover);
        bookCoverUrl = res.url;
      }
      if (files.coverImage) {
        const res = await uploadImage(files.coverImage);
        coverImageUrl = res.url;
      }

      const data = {
        title: formData.title,
        description: formData.description,
        genre: formData.categoryTag,
        volumeType: formData.volumeType,
        isExclusive: formData.isExclusive === 'true',
        ageRating: formData.ageRating,
        serializationDays: formData.serializationDays,
        agreement: formData.agreement === 'true',
        tags,
        bookCoverUrl,
        coverImageUrl,
      };

      await createNovel(data);
      setMessage({ text: '작품 등록 완료!', type: 'success' });
      setTimeout(() => navigate('/author'), 1500);
    } catch (err) {
      setMessage({
        text: err.response?.data?.message || '등록 실패',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="novel-edit-container">
      <h2 className="page-title">작품 등록</h2>
      <p className="page-subtitle">등록하실 작품 정보를 입력해주세요.</p>

      {message.text && <div className={`form-message ${message.type}`}>{message.text}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        {/* 왼쪽: 이미지 업로드 */}
        <div className="form-column">
          {/* 북커버 */}
          <div className="input-group">
            <label>북커버 이미지</label>
            <div
              className="drop-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleImageDrop('bookCover', e)}
            >
              {files.bookCover ? (
                <div className="image-preview-box">
                  <img
                    src={URL.createObjectURL(files.bookCover)}
                    alt="북커버 미리보기"
                  />
                </div>
              ) : (
                <>
                  <div className="image-preview-box" style={{ background: '#f0f0f0' }}>
                    <span style={{ color: '#aaa' }}>북커버 준비중</span>
                  </div>
                  <p className="drop-text">클릭하거나 드래그해서 업로드</p>
                  <label className="file-select-btn">
                    파일 선택
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageChange('bookCover', e.target.files[0])}
                      style={{ display: 'none' }}
                    />
                  </label>
                </>
              )}
            </div>
            {files.bookCover && (
              <button type="button" className="btn-delete-image" onClick={() => removeImage('bookCover')}>
                북커버 삭제
              </button>
            )}
          </div>

          {/* 일러스트 */}
          <div className="input-group">
            <label>일러스트 이미지</label>
            <div
              className="drop-zone"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleImageDrop('coverImage', e)}
            >
              {files.coverImage ? (
                <div className="image-preview-box">
                  <img
                    src={URL.createObjectURL(files.coverImage)}
                    alt="일러스트 미리보기"
                  />
                </div>
              ) : (
                <>
                  <div className="image-preview-box" style={{ background: '#f0f0f0' }}>
                    <span style={{ color: '#aaa' }}>일러스트 준비중</span>
                  </div>
                  <p className="drop-text">클릭하거나 드래그해서 업로드</p>
                  <label className="file-select-btn">
                    파일 선택
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageChange('coverImage', e.target.files[0])}
                      style={{ display: 'none' }}
                    />
                  </label>
                </>
              )}
            </div>
            {files.coverImage && (
              <button type="button" className="btn-delete-image" onClick={() => removeImage('coverImage')}>
                일러스트 삭제
              </button>
            )}
          </div>
        </div>

        {/* 오른쪽: 폼 입력 */}
        <div className="form-column">
          <div className="input-group">
            <label>작품명</label>
            <input name="title" value={formData.title} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>분량</label>
            <select name="volumeType" value={formData.volumeType} onChange={handleChange}>
              <option value="free">자유 연재</option>
              <option value="plus">플러스</option>
            </select>
          </div>

          <div className="input-group">
            <label>독점 여부</label>
            <select name="isExclusive" value={formData.isExclusive} onChange={handleChange}>
              <option value="false">비독점</option>
              <option value="true">독점</option>
            </select>
          </div>

          <div className="input-group">
            <label>연령 등급</label>
            <select name="ageRating" value={formData.ageRating} onChange={handleChange}>
              <option value="all">전 연령</option>
              <option value="19">19세 이용가</option>
            </select>
          </div>

          <div className="input-group">
            <label>장르</label>
            <select name="categoryTag" value={formData.categoryTag} onChange={handleChange} required>
              <option value="">선택</option>
              <option value="판타지">판타지</option>
              <option value="로맨스">로맨스</option>
              <option value="현대판타지">현대판타지</option>
              <option value="무협">무협</option>
              <option value="SF">SF</option>
              <option value="미스터리">미스터리</option>
              <option value="기타">기타</option>
            </select>
          </div>

          <div className="input-group">
            <label>해시태그</label>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder="스페이스바 또는 엔터로 추가"
            />
            <div className="tags-display">
              {tags.map(tag => (
                <div key={tag} className="tag-item">
                  #{tag}
                  <button type="button" onClick={() => removeTag(tag)}>×</button>
                </div>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label>연재 요일</label>
            <div className="day-checkbox-group">
              {DAYS_ORDER.map(day => (
                <div
                  key={day}
                  className={`day-btn ${formData.serializationDays.includes(day) ? 'active' : ''}`}
                  onClick={() => toggleDay(day)}
                >
                  {day}
                </div>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label>작품 소개</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="8"
              required
            />
          </div>

          <div className="input-group">
            <label>표지 사용 규정 확인</label>
            <select name="agreement" value={formData.agreement} onChange={handleChange} required>
              <option value="">선택해주세요</option>
              <option value="true">규정을 확인했으며 동의합니다.</option>
              <option value="false">동의하지 않습니다.</option>
            </select>
          </div>
        </div>
      </form>

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
          취소
        </button>
        <button type="submit" className="btn-primary" onClick={handleSubmit} disabled={loading}>
          {loading ? '등록 중...' : '작품 등록'}
        </button>
      </div>
    </main>
  );
}