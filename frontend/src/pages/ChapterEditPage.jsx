import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { uploadImage, uploadBgm, deleteFile } from '../api/upload';
import { getChapterById, updateChapter, deleteChapter } from '../api/chapter';
import styles from './ChapterCreatePage.module.css';
import Header from '../components/Header';
import Footer from '../components/Footer';
// 서버 상대경로 처리
const getFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http')) return url;
  const base = import.meta.env.VITE_API_BASE_URL || '';
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

// 이미지 미리보기
const ImagePreview = ({ file, existingImage, placeholderText }) => {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    } else if (existingImage) {
      setPreview(getFileUrl(existingImage));
    } else {
      setPreview(null);
    }
  }, [file, existingImage]);

  return (
    <div className={styles.imagePreviewBox}>
      {preview ? <img src={preview} alt="미리보기" /> : <span>{placeholderText}</span>}
    </div>
  );
};

// 오디오 미리보기
const AudioPreview = ({ file, existingUrl, placeholderText }) => {
  const [preview, setPreview] = useState(existingUrl || null);

  useEffect(() => {
    if (file) setPreview(URL.createObjectURL(file));
    else if (!existingUrl) setPreview(null);
    else setPreview(getFileUrl(existingUrl));
  }, [file, existingUrl]);

  if (!preview) return <span>{placeholderText}</span>;

  return (
    <audio controls style={{ marginTop: '8px', width: '100%' }}>
      <source src={preview} type={file ? file.type : 'audio/mpeg'} />
      브라우저가 오디오를 지원하지 않습니다.
    </audio>
  );
};

export default function ChapterEditPage() {
  const navigate = useNavigate();
  const { chapterId, novelId } = useParams();

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    isFree: true,
    images: [],
    bgm: '',
  });

  const [files, setFiles] = useState({ bgImage: null, bgm: null });
  const [removedFlags, setRemovedFlags] = useState({ bgImage: false, bgm: false });
  const [fileKeys, setFileKeys] = useState({ bgImage: Date.now(), bgm: Date.now() });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    const fetchChapter = async () => {
      try {
        const data = await getChapterById(chapterId);
        setFormData({
          title: data.title,
          content: data.content,
          isFree: data.isFree,
          images: data.images || [],
          bgm: data.bgm || '',
        });
      } catch (err) {
        setMessage({ text: err.message || '회차 불러오기 실패', type: 'error' });
      }
    };
    fetchChapter();
  }, [chapterId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (value === 'true' ? true : value === 'false' ? false : value),
    }));
  };

  const handleFileChange = (file, type) => {
    setFiles(prev => ({ ...prev, [type]: file }));
    setRemovedFlags(prev => ({ ...prev, [type]: false }));
    setFileKeys(prev => ({ ...prev, [type]: Date.now() }));
  };

  const handleRemoveFile = (type) => {
    setFiles(prev => ({ ...prev, [type]: null }));
    setRemovedFlags(prev => ({ ...prev, [type]: true }));
    setFileKeys(prev => ({ ...prev, [type]: Date.now() }));
  };

  const handleUpdate = async () => {
    setLoading(true);
    setMessage({ text: '', type: '' });

    if (!formData.title.trim() || !formData.content.trim()) {
      setMessage({ text: '제목과 내용을 입력해주세요.', type: 'error' });
      setLoading(false);
      return;
    }

    try {
      const payload = { title: formData.title, content: formData.content, isFree: formData.isFree };

      // 이미지 처리
      if (files.bgImage) {
        const res = await uploadImage(files.bgImage);
        payload.images = [res.url];
        if (formData.images[0]) await deleteFile(formData.images[0]);
      } else if (removedFlags.bgImage) {
        if (formData.images[0]) await deleteFile(formData.images[0]);
        payload.images = [];
      }

      // BGM 처리
      if (files.bgm) {
        const res = await uploadBgm(files.bgm);
        payload.bgm = res.url;
        if (formData.bgm) await deleteFile(formData.bgm);
      } else if (removedFlags.bgm) {
        if (formData.bgm) await deleteFile(formData.bgm);
        payload.bgm = '';
      }

      await updateChapter(chapterId, payload);
      setMessage({ text: '회차가 수정되었습니다.', type: 'success' });
      setTimeout(() => navigate(`/novels/${novelId}`), 1200);
    } catch (err) {
      setMessage({ text: err.message || '회차 수정 실패', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('정말 이 회차를 삭제하시겠습니까?')) return;
    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      await deleteChapter(chapterId);
      setMessage({ text: '회차가 삭제되었습니다.', type: 'success' });
      setTimeout(() => navigate(`/novels/${novelId}`), 1200);
    } catch (err) {
      setMessage({ text: err.message || '회차 삭제 실패', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
    <main className={styles.chapterCreatePage}>
      <h2 className={styles.pageTitle}>회차 수정 / 삭제</h2>
      <p className={styles.pageSubtitle}>제목, 내용, 배경 이미지, BGM을 수정하세요.</p>

      {message.text && <div className={`${styles.formMessage} ${styles[message.type]}`}>{message.text}</div>}

      <form className={styles.formGrid}>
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
            <ImagePreview
              file={files.bgImage}
              existingImage={removedFlags.bgImage ? null : formData.images[0]}
              placeholderText="이미지를 드래그하거나 클릭하여 업로드"
            />
            <div className={styles.fileRow}>
              <input
                key={fileKeys.bgImage}
                type="file"
                name="bgImage"
                accept="image/*"
                onChange={(e) => handleFileChange(e.target.files[0], 'bgImage')}
                className={styles.fileInput}
              />
              {(files.bgImage || formData.images[0]) && (
                <button type="button" className={styles.removeBtnInline} onClick={() => handleRemoveFile('bgImage')}>
                  삭제
                </button>
              )}
            </div>
          </div>

          {/* BGM 업로드 */}
          <div className={styles.inputGroup} style={{ marginTop: '16px' }}>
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
              {(files.bgm || formData.bgm) && (
                <button type="button" className={styles.removeBtnInline} onClick={() => handleRemoveFile('bgm')}>
                  삭제
                </button>
              )}
            </div>
            {(files.bgm || formData.bgm) && (
              <AudioPreview
                file={files.bgm}
                existingUrl={removedFlags.bgm ? null : formData.bgm}
                placeholderText="BGM을 업로드하세요"
              />
            )}
          </div>

          {/* AI 버튼 */}
          <div className={styles.inputGroup} style={{ marginTop: '10px' }}>
            <button type="button" className={styles.btnSecondary} onClick={() => window.open('/ai-generator', '_blank')}>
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
            <textarea id="content" name="content" rows={12} value={formData.content} onChange={handleChange} required />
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
        <button type="button" className={styles.btnDelete} onClick={handleDelete} disabled={loading}>
          {loading ? '삭제 중...' : '삭제'}
        </button>
        <button type="button" className={styles.btnCancel} onClick={() => navigate(-1)}>
          취소
        </button>
        <button type="button" className={styles.btnUpdate} onClick={handleUpdate} disabled={loading}>
          {loading ? '수정 중...' : '수정'}
        </button>
      </div>
    </main>
          <Footer />
    </>
  );
}
