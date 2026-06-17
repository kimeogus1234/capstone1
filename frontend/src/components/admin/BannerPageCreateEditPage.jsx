import React, { useState, useEffect } from 'react';
import { createBannerPage, updateBannerPage, getAdminBannerPage } from '../../api/bannerPage';
import { uploadImage } from '../../api/upload';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';

export default function BannerPageCreateEditPage({ mode = 'create', id, onBack }) {
  const [title, setTitle] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    extensions: [StarterKit, Image],
    content: '',
  });

  useEffect(() => {
    if (mode === 'edit' && id && editor) {
      (async () => {
        const res = await getAdminBannerPage(id);
        setTitle(res.data.title);
        setThumbnail(res.data.thumbnail);
        setIsActive(res.data.isActive);

        // content 내 이미지 상대경로를 절대경로로 변환
        const contentWithAbsoluteUrls = res.data.content?.replace(
          /src="\/uploads/g,
          `src="${import.meta.env.VITE_API_BASE_URL}/uploads`
        );
        editor.commands.setContent(contentWithAbsoluteUrls || '');

      })();
    }
  }, [id, mode, editor]);

  const handleSubmit = async () => {
    const data = {
      title,
      thumbnail,
      isActive,
      content: editor.getHTML(),
    };

    if (mode === 'create') {
      await createBannerPage(data);
    } else {
      await updateBannerPage(id, data);
    }

    onBack();
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await uploadImage(file);

      // 상대경로이면 API_BASE_URL 붙이기
      const imageUrl = res.url.startsWith('http') ? res.url : `${import.meta.env.VITE_API_BASE_URL}${res.url}`;
      editor.chain().focus().setImage({ src: imageUrl }).run();

    } catch {
      alert('이미지 업로드 실패');
    } finally {
      setUploading(false);
      e.target.value = null;
    }
  };

  return (
    <section>
      <div className="banner-create-box">
        <h2>{mode === 'create' ? 'Banner Page 생성' : 'Banner Page 수정'}</h2>

        <input
          type="text"
          placeholder="제목"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div 
          onClick={() => setIsActive(!isActive)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            cursor: 'pointer',
            backgroundColor: isActive ? 'green' : 'gray',
            color: '#fff',
            padding: '6px 12px',
            borderRadius: 20,
            userSelect: 'none'
          }}
        >
          {isActive ? '공개' : '비공개'}
        </div>

        <div style={{ margin: '10px 0' }}>
          <input type="file" accept="image/*" onChange={handleImageUpload} />
          {uploading && <span style={{ marginLeft: 10 }}>이미지 업로드 중...</span>}
        </div>

        <div style={{ marginTop: 15, marginBottom: 5, fontWeight: 500, color: '#555' }}>
          내용을 입력하세요⬇
        </div>
      </div>

      <EditorContent editor={editor} className="banner-editor" />

      <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
        <button onClick={handleSubmit}>{mode === 'create' ? '생성' : '저장'}</button>
        <button className="cancel-btn" onClick={onBack}>뒤로가기</button>
      </div>
    </section>
  );
}
