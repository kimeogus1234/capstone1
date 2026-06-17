import React, { useEffect, useState } from 'react';
import { getAdminBannerPages, deleteBannerPage } from '../../api/bannerPage';

export default function BannerPageListPage({ onCreate, onEdit }) {
  const [pages, setPages] = useState([]);

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    const res = await getAdminBannerPages();
    setPages(res.data || []);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) return;
    await deleteBannerPage(id);
    loadPages();
  };

  const copyLink = (id) => {
    const text = `/banner-page/${id}`; // 호스트 없이 고정 경로

    // Clipboard API 사용 가능하면 시도, 아니면 fallback
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => alert('링크가 복사되었습니다!'))
        .catch(() => fallbackCopyTextToClipboard(text));
    } else {
      fallbackCopyTextToClipboard(text);
    }
  };

  function fallbackCopyTextToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    try {
      document.execCommand('copy');
      alert('링크가 복사되었습니다!');
    } catch (err) {
      alert('링크 복사에 실패했습니다.');
    }

    document.body.removeChild(textarea);
  }


  return (
    <section>
      <h2>배너 페이지 목록</h2>

      <button onClick={onCreate}>새 페이지 생성</button>

      <ul>
        {pages.map((p) => (
          <li
            key={p._id}
            style={{
              marginBottom: 15,
              padding: 10,
              border: '1px solid #ddd',
              borderRadius: 5,
            }}
          >
            {/* 제목과 공개 상태 표시 */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <strong>{p.title}</strong>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontSize: 12,
                  color: '#fff',
                  backgroundColor: p.isActive ? 'green' : 'gray',
                }}
              >
                {p.isActive ? '공개' : '비공개'}
              </span>
            </div>

            {/* 버튼 영역 */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => window.open(`/banner-page/${p._id}`, '_blank')}>보기</button>
              <button onClick={() => copyLink(p._id)}>링크 복사</button>
              <button onClick={() => onEdit(p._id)}>수정</button>
              <button className="cancel-btn" onClick={() => handleDelete(p._id)}>삭제</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
