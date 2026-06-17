// src/components/MainBanner.jsx
import React, { useState, useEffect } from 'react';
import { getPublicBanners } from '../api/public';
import './MainBanner.css';

export default function MainBanner() {
  const [banners, setBanners] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);

  // 이미지 절대경로 변환 함수
  const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url; // 이미 절대경로
    const base = import.meta.env.VITE_API_BASE_URL || '';
    return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
  };

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const res = await getPublicBanners();
        if (Array.isArray(res.data)) {
          const sorted = res.data.sort((a, b) => a.order - b.order);
          setBanners(sorted);
        }
      } catch (err) {
        console.error('배너 로딩 실패', err);
      }
    };
    fetchBanners();
  }, []);

  // 자동 슬라이드
  useEffect(() => {
    if (banners.length === 0) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [banners]);

  if (banners.length === 0) {
    return <div className="main-banner-carousel">배너를 불러오는 중...</div>;
  }

  return (
    <div className="main-banner-carousel">
      <div className="carousel-slide-container">
        {banners.map((banner, index) =>
          banner.imageUrl ? (
            <img
              key={banner._id}
              className={`carousel-slide ${index === currentSlide ? 'active' : ''}`}
              src={getImageUrl(banner.imageUrl)} // ⭐ 절대경로 적용
              alt={`배너 ${index + 1}`}
            />
          ) : (
            <div
              key={banner._id}
              className={`carousel-slide empty ${index === currentSlide ? 'active' : ''}`}
            ></div>
          )
        )}
      </div>

      <div
        className="carousel-content"
        onClick={() => {
          const link = banners[currentSlide].linkUrl;
          if (!link) return;

          // 외부 링크는 그대로 이동
          if (link.startsWith("http://") || link.startsWith("https://")) {
            window.location.href = link;
          } else {
            // 내부 링크: 앞에 / 붙이기 (이미 /로 시작하면 그대로, 안 붙이면 붙이기)
            const path = link.startsWith('/') ? link : `/${link}`;
            window.location.href = `${window.location.origin}${path}`;
          }
        }}
        style={{ cursor: 'pointer' }}
      >
        <h2>{banners[currentSlide].title || ''}</h2> {/* 필요 시 title */}
      </div>

      <button
        className="carousel-nav-button prev"
        onClick={() =>
          setCurrentSlide((prev) => (prev - 1 + banners.length) % banners.length)
        }
      >
        &#10094;
      </button>
      <button
        className="carousel-nav-button next"
        onClick={() =>
          setCurrentSlide((prev) => (prev + 1) % banners.length)
        }
      >
        &#10095;
      </button>

      <div className="carousel-indicators">
        {banners.map((_, index) => (
          <span
            key={index}
            className={`indicator-dot ${index === currentSlide ? 'active' : ''}`}
            onClick={() => setCurrentSlide(index)}
          ></span>
        ))}
      </div>
    </div>
  );
}
