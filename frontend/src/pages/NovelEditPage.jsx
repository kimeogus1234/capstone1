// src/pages/NovelEditPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getNovel, deleteNovel, updateNovel } from '../api/novel';
import { uploadImage, deleteFile } from '../api/upload';
import './NovelEditPage.css';

const NovelEditPage = () => {
  const { novelId } = useParams();
  const navigate = useNavigate();

  const [novel, setNovel] = useState(null);
  const [fileBookCover, setFileBookCover] = useState(null);
  const [fileCoverImage, setFileCoverImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);

  const DAYS_ORDER = ['월', '화', '수', '목', '금', '토', '일', '비정기'];

  const bookCoverDropRef = useRef(null);
  const coverImageDropRef = useRef(null);

  const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    const base = import.meta.env.VITE_API_BASE_URL || '';
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    if (!novelId) return;
    const fetchNovel = async () => {
      try {
        const data = await getNovel(novelId);
        setNovel(data);
        setTags(
          Array.isArray(data.tags)
            ? data.tags
            : data.tags
            ? data.tags.split(',').map(t => t.trim()).filter(Boolean)
            : []
        );
      } catch (err) {
        console.error('소설 불러오기 실패:', err);
      }
    };
    fetchNovel();
  }, [novelId]);

  if (!novel) return <div style={{ textAlign: 'center', padding: '4rem', color: '#888' }}>불러오는 중...</div>;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      const updated = checked
        ? [...novel.serializationDays, value]
        : novel.serializationDays.filter(d => d !== value);
      updated.sort((a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b));
      setNovel(prev => ({ ...prev, serializationDays: updated }));
    } else if (name === 'isExclusive' || name === 'agreement') {
      setNovel(prev => ({ ...prev, [name]: value === 'true' }));
    } else {
      setNovel(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleDeleteImage = async (type) => {
    if (!window.confirm('정말로 이 이미지를 삭제하시겠습니까?')) return;
    const url = type === 'bookCover' ? novel.bookCover : novel.coverImage;
    try {
      setLoading(true);
      if (url) await deleteFile(url);
      await updateNovel(novel._id, { [type]: '' });
      setNovel(prev => ({ ...prev, [type]: '' }));
      type === 'bookCover' ? setFileBookCover(null) : setFileCoverImage(null);
      setMessage({ text: '이미지 삭제 완료', type: 'success' });
    } catch {
      setMessage({ text: '삭제 실패', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const processFile = (file, type) => {
    if (file && file.type.startsWith('image/')) {
      type === 'bookCover' ? setFileBookCover(file) : setFileCoverImage(file);
    }
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    e.stopPropagation();
    const ref = type === 'bookCover' ? bookCoverDropRef : coverImageDropRef;
    ref.current?.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) processFile(file, type);
  };

  const handleDragOver = (e) => e.preventDefault();
  const handleDragEnter = (ref) => ref.current?.classList.add('drag-over');
  const handleDragLeave = (ref) => ref.current?.classList.remove('drag-over');

  const handleTagKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const tag = tagInput.trim();
      if (tag && !tags.includes(tag)) setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const removeTag = (tag) => setTags(tags.filter(t => t !== tag));

  const handleDeleteNovel = async () => {
    if (!window.confirm('정말 이 작품을 완전히 삭제하시겠습니까?')) return;
    try {
      setLoading(true);
      await deleteNovel(novel._id);
      setMessage({ text: '작품이 삭제되었습니다.', type: 'success' });
      setTimeout(() => navigate('/author'), 1000);
    } catch {
      setMessage({ text: '삭제 실패', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    try {
      const bookCoverUrl = fileBookCover ? (await uploadImage(fileBookCover)).url : novel.bookCover || '';
      const coverImageUrl = fileCoverImage ? (await uploadImage(fileCoverImage)).url : novel.coverImage || '';

      await updateNovel(novel._id, {
        title: novel.title,
        description: novel.description,
        genre: novel.genre,
        tags: tags.join(','),
        bookCover: bookCoverUrl,
        coverImage: coverImageUrl,
        isExclusive: novel.isExclusive,
        volumeType: novel.volumeType,
        ageRating: novel.ageRating,
        serializationDays: novel.serializationDays,
        agreement: novel.agreement,
      });

      setMessage({ text: '수정 완료!', type: 'success' });
      setTimeout(() => navigate(`/novels/${novel._id}`), 1200);
    } catch {
      setMessage({ text: '수정 실패', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // 재사용 가능한 이미지 업로드 박스
  const ImageUploadBox = ({ type, label, placeholder }) => {
    const hasImage = type === 'bookCover'
      ? (fileBookCover || novel.bookCover)
      : (fileCoverImage || novel.coverImage);

    const imageUrl = type === 'bookCover'
      ? (fileBookCover ? URL.createObjectURL(fileBookCover) : getImageUrl(novel.bookCover))
      : (fileCoverImage ? URL.createObjectURL(fileCoverImage) : getImageUrl(novel.coverImage));

    const ref = type === 'bookCover' ? bookCoverDropRef : coverImageDropRef;

    return (
      <div className="input-group">
        <label>{label}</label>
        <div
          ref={ref}
          className="drop-zone"
          onDrop={(e) => handleDrop(e, type)}
          onDragOver={handleDragOver}
          onDragEnter={() => handleDragEnter(ref)}
          onDragLeave={() => handleDragLeave(ref)}
        >
          {hasImage ? (
            <div className="image-preview-box">
              <img src={imageUrl} alt={label} />
            </div>
          ) : (
            <div className="image-preview-box" style={{
              backgroundColor: '#f6f6f6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#aaa',
              fontSize: '1.1rem'
            }}>
              {placeholder}
            </div>
          )}

          <p className="drop-text">
            {hasImage ? '새 이미지를 드래그하거나 클릭하여 교체' : '클릭하거나 드래그해서 업로드'}
          </p>

          <label className="file-select-btn">
            파일 선택
            <input
              type="file"
              accept="image/*"
              onChange={(e) => processFile(e.target.files[0], type)}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        {hasImage && (
          <button
            type="button"
            className="btn-delete-image"
            onClick={() => {
              if (type === 'bookCover') setFileBookCover(null);
              else setFileCoverImage(null);
              if (!fileBookCover && !fileCoverImage) handleDeleteImage(type);
            }}
          >
            {type === 'bookCover' ? '북커버 삭제' : '일러스트 삭제'}
          </button>
        )}
      </div>
    );
  };

  return (
    <main className="novel-edit-container">
      <h2 className="page-title">작품 수정</h2>
      <p className="page-subtitle">등록된 작품 정보를 수정할 수 있습니다.</p>

      {message.text && <div className={`form-message ${message.type}`}>{message.text}</div>}

      <form onSubmit={handleSubmit} className="form-grid">
        {/* 왼쪽: 이미지 */}
        <div className="form-column">
          <ImageUploadBox type="bookCover" label="북커버 이미지" placeholder="북커버 준비중" />
          <ImageUploadBox type="coverImage" label="일러스트 이미지" placeholder="일러스트 준비중" />
        </div>

        {/* 오른쪽: 폼 */}
        <div className="form-column">
          <div className="input-group">
            <label>작품명</label>
            <input name="title" value={novel.title || ''} onChange={handleChange} required />
          </div>

          <div className="input-group">
            <label>분량</label>
            <select name="volumeType" value={novel.volumeType} onChange={handleChange}>
              <option value="free">자유 연재</option>
              <option value="plus">플러스</option>
            </select>
          </div>

          <div className="input-group">
            <label>독점 여부</label>
            <select name="isExclusive" value={novel.isExclusive} onChange={handleChange}>
              <option value={false}>비독점</option>
              <option value={true}>독점</option>
            </select>
          </div>

          <div className="input-group">
            <label>연령 등급</label>
            <select name="ageRating" value={novel.ageRating} onChange={handleChange}>
              <option value="all">전 연령</option>
              <option value="19">19세 이용가</option>
            </select>
          </div>

          <div className="input-group">
            <label>장르</label>
            <select name="genre" value={novel.genre || ''} onChange={handleChange} required>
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
                  className={`day-btn ${novel.serializationDays?.includes(day) ? 'active' : ''}`}
                  onClick={() => {
                    const updated = novel.serializationDays.includes(day)
                      ? novel.serializationDays.filter(d => d !== day)
                      : [...novel.serializationDays, day];
                    updated.sort((a, b) => DAYS_ORDER.indexOf(a) - DAYS_ORDER.indexOf(b));
                    setNovel(prev => ({ ...prev, serializationDays: updated }));
                  }}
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
              value={novel.description || ''}
              onChange={handleChange}
              rows={8}
            />
          </div>

          <div className="input-group">
            <label>표지 사용 규정 확인</label>
            <select name="agreement" value={novel.agreement} onChange={handleChange}>
              <option value="">선택해주세요</option>
              <option value={true}>규정을 확인했으며 동의합니다.</option>
            </select>
          </div>
        </div>
      </form>

      <div className="form-actions">
        <button type="button" className="btn-delete" onClick={handleDeleteNovel}>삭제</button>
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>취소</button>
        <button type="button" className="btn-primary" onClick={handleSubmit} disabled={loading}>
          {loading ? '수정 중...' : '작품 수정'}
        </button>
      </div>
    </main>
  );
};

export default NovelEditPage;