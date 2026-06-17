import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createChapter } from '../api/chapter';
import { uploadImage, uploadBgm } from '../api/upload';
import AuthContext from '../context/AuthContext';
import styles from './ChapterCreatePage.module.css';

// 이미지 미리보기 컴포넌트
const ImagePreview = ({ file, placeholderText }) => {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  }, [file]);

  return (
    <div className={styles.imagePreviewBox}>
      {preview ? <img src={preview} alt="배경 미리보기" /> : <span>{placeholderText}</span>}
    </div>
  );
};

export default function ChapterCreatePage() {
  const navigate = useNavigate();
  const { novelId } = useParams();
  const { user } = useContext(AuthContext);

  const [formData, setFormData] = useState({ title: '', content: '', isFree: true });
  const [files, setFiles] = useState({ bgImage: null, bgm: null });
  const [fileKeys, setFileKeys] = useState({ bgImage: Date.now(), bgm: Date.now() });
  const [message, setMessage] = useState({ text: '', type: '' });
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user, navigate]);

  if (!user) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (value === 'true' ? true : value === 'false' ? false : value),
    }));
  };

  const handleFileChange = (file, type) => {
    setFiles(prev => ({ ...prev, [type]: file }));
    setFileKeys(prev => ({ ...prev, [type]: Date.now() }));
  };

  const handleRemoveFile = (type) => {
    setFiles(prev => ({ ...prev, [type]: null }));
    setFileKeys(prev => ({ ...prev, [type]: Date.now() }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    if (!formData.title.trim() || !formData.content.trim()) {
      setMessage({ text: '제목과 내용을 입력해주세요.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      let bgImageUrl = '';
      let bgmUrl = '';

      if (files.bgImage) {
        const { url } = await uploadImage(files.bgImage);
        bgImageUrl = url;
      }
      if (files.bgm) {
        const { url } = await uploadBgm(files.bgm);
        bgmUrl = url;
      }

      const newChapter = {
        title: formData.title,
        content: formData.content,
        images: bgImageUrl ? [bgImageUrl] : [],
        bgm: bgmUrl || '',
        isFree: formData.isFree,
      };

      await createChapter(novelId, newChapter);
      setMessage({ text: '회차 등록 완료!', type: 'success' });
      setTimeout(() => navigate(`/novels/${novelId}`), 1500);
    } catch (err) {
      console.error('회차 등록 실패:', err);
      setMessage({ text: err.message || '회차 등록 중 오류가 발생했습니다.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className={styles.chapterCreatePage}>
      <h2 className={styles.pageTitle}>회차 등록</h2>
      <p className={styles.pageSubtitle}>제목, 내용, 배경 이미지, BGM을 등록하세요.</p>

      {message.text && <div className={`${styles.formMessage} ${styles[message.type]}`}>{message.text}</div>}

      <form onSubmit={handleSubmit} className={styles.formGrid}>
        <div className={styles.formColumn}>
{/* 이미지 업로드 */}
<div
  className={`${styles.imageDropZone} ${dragOver ? styles.dragOver : ''}`}
  onDrop={(e) => {
    e.preventDefault();
    e.stopPropagation();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type.startsWith('image/')) {
      handleFileChange(droppedFile, 'bgImage');
      setDragOver(false);
    }
  }}
  onDragOver={(e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }}
  onDragLeave={(e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }}
>
  <ImagePreview file={files.bgImage} placeholderText="이미지를 드래그하거나 클릭하여 업로드" />
  <div className={styles.fileRow}>
    <input
      key={fileKeys.bgImage}
      type="file"
      name="bgImage"
      accept="image/*"
      onChange={(e) => handleFileChange(e.target.files[0], 'bgImage')}
      className={styles.fileInput}
    />
    {files.bgImage && (
      <button type="button" className={styles.removeBtnInline} onClick={() => handleRemoveFile('bgImage')}>
        삭제
      </button>
    )}
  </div>
</div>

{/* BGM 업로드 */}
<div className={styles.inputGroup}>
  <label>BGM 업로드</label>
  <div className={styles.fileRow}>
    <input
      key={fileKeys.bgm}
      type="file"
      name="bgm"
      accept="audio/*"
      onChange={(e) => handleFileChange(e.target.files[0], 'bgm')}
      className={styles.fileInput}
    />
    {files.bgm && (
      <button type="button" className={styles.removeBtnInline} onClick={() => handleRemoveFile('bgm')}>
        삭제
      </button>
    )}
  </div>
  {files.bgm && (
    <audio controls style={{ marginTop: '8px', width: '100%' }}>
      <source src={URL.createObjectURL(files.bgm)} type={files.bgm.type} />
      브라우저가 오디오를 지원하지 않습니다.
    </audio>
  )}
</div>


          {/* AI 생성 링크 */}
          <div className={styles.inputGroup}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() => window.open('/ai-generator', '_blank')}
            >
              AI로 생성하러 가기
            </button>
          </div>
        </div>

        <div className={styles.formColumn}>
          <div className={styles.inputGroup}>
            <label htmlFor="title">회차 제목</label>
            <input id="title" name="title" type="text" value={formData.title} onChange={handleChange} required />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="content">내용</label>
            <textarea id="content" name="content" rows="12" value={formData.content} onChange={handleChange} required />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="isFree">무료 공개</label>
            <select id="isFree" name="isFree" value={formData.isFree} onChange={handleChange}>
              <option value={true}>무료</option>
              <option value={false}>유료</option>
            </select>
          </div>
        </div>
      </form>

      <div className={styles.formActions}>
        <button type="button" className={styles.btnCancel} onClick={() => navigate(-1)}>
          취소
        </button>
        <button type="submit" className={styles.btnUpdate} onClick={handleSubmit} disabled={loading}>
          {loading ? '등록 중...' : '등록'}
        </button>
      </div>
    </main>
  );
}
 