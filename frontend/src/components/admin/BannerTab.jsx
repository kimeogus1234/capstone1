import React, { useState, useEffect } from 'react';
import {
  getBanners,
  createBanner,
  deleteBanner,
  updateBanner,
} from '../../api/admin';
import { uploadImage, deleteFile } from '../../api/upload';

export default function BannerTab() {
  const [banners, setBanners] = useState([]);
  const [imageUrl, setImageUrl] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // ⭐ 수정 모드
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  // 이미지 URL 절대경로 변환 함수
  const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url; // 이미 절대경로
    const base = import.meta.env.VITE_API_BASE_URL || '';
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const res = await getBanners();
    setBanners(res.data || res || []);
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await uploadImage(file);
      setImageUrl(res.url);
    } catch (err) {
      console.error(err);
      alert('이미지 업로드 실패');
    } finally {
      setUploading(false);
    }
  };

  // ⭐ 신규 배너 생성
  const addBanner = async () => {
    if (!imageUrl || !linkUrl) return alert('이미지와 링크 URL을 입력하세요.');

    const order = banners.length;

    await createBanner({ imageUrl, linkUrl, order });

    resetForm();
    load();
  };

  // ⭐ 배너 수정 저장
  const saveEdit = async () => {
    if (!editId) return;
    if (!imageUrl || !linkUrl) return alert("이미지와 링크를 입력해주세요.");

    try {
      await updateBanner(editId, { imageUrl, linkUrl });
      resetForm();
      load();
    } catch (err) {
      console.error(err);
      alert("수정 실패");
    }
  };

  const resetForm = () => {
    setEditMode(false);
    setEditId(null);
    setImageUrl('');
    setLinkUrl('');
  };

  // ⭐ 수정 버튼 클릭 → 폼에 기존 값 채우기
  const startEdit = (banner) => {
    setEditMode(true);
    setEditId(banner._id);
    setImageUrl(banner.imageUrl);
    setLinkUrl(banner.linkUrl);
  };

  const removeBanner = async (banner) => {
    if (!window.confirm("배너와 해당 이미지 파일을 삭제하시겠습니까?")) return;

    try {
      await deleteFile(banner.imageUrl);
      await deleteBanner(banner._id);

      // 남은 배너 순서 재정렬
      const remaining = banners.filter(b => b._id !== banner._id);
      await Promise.all(
        remaining.map((b, i) => updateBanner(b._id, { order: i }))
      );

      setBanners(remaining);
    } catch (err) {
      console.error(err);
      alert("배너 삭제 중 문제가 발생했습니다.");
    }
  };

  const moveBanner = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;

    const copy = [...banners];

    // 서로의 order 교환
    const tempOrder = copy[index].order;
    copy[index].order = copy[target].order;
    copy[target].order = tempOrder;

    // 배열 위치도 교환
    [copy[index], copy[target]] = [copy[target], copy[index]];

    try {
      await Promise.all([
        updateBanner(copy[index]._id, { order: copy[index].order }),
        updateBanner(copy[target]._id, { order: copy[target].order })
      ]);

      setBanners(copy);
    } catch (err) {
      console.error(err);
      alert("배너 순서 변경 실패");
    }
};


  return (
    <div className="admin-page">
      <section>
        <h2>배너 관리</h2>

        {/* ⭐ 생성/수정 공용 입력폼 */}
        <div className="banner-create-box">
          <input type="file" accept="image/*" onChange={handleImageUpload} />
          {uploading && <p>이미지 업로드 중...</p>}

          {imageUrl && (
            <img
              src={getImageUrl(imageUrl)}
              alt=""
              style={{ width: "200px", margin: "10px 0" }}
            />
          )}

          <input
            type="text"
            placeholder="클릭 이동 링크 URL"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
          />

          {!editMode ? (
            <button onClick={addBanner}>배너 등록</button>
          ) : (
            <>
              <button onClick={saveEdit}>수정 저장</button>
              <button onClick={resetForm} className="cancel-btn">수정 취소</button>
            </>
          )}
        </div>

        {/* 배너 리스트 */}
        <ul>
          {banners.map((banner, index) => (
            <li
              key={banner._id}
              className="banner-item-card"
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: 15,
                marginBottom: 15,
                backgroundColor: "#fff",
                boxShadow: "0 4px 12px rgba(0,0,0,0.05)"
              }}
            >
              {/* 카드 헤더: 이미지 + 정보 */}
              <div style={{ display: "flex", gap: 15, alignItems: "center" }}>
                <img
                  src={getImageUrl(banner.imageUrl)}
                  alt=""
                  style={{ width: 120 }}
                />
                <div style={{ flex: 1 }}>
                  <p>URL: {banner.linkUrl}</p>
                  <p>순서: {banner.order}</p>
                </div>
              </div>

              {/* 버튼 그룹 */}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
                <button onClick={() => startEdit(banner)}>수정</button>
                <button onClick={() => moveBanner(index, -1)}>⬆</button>
                <button onClick={() => moveBanner(index, 1)}>⬇</button>
                <button className="cancel-btn" onClick={() => removeBanner(banner)}>삭제</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
