import React from 'react';
import { useNavigate } from 'react-router-dom';
import './NovelCard.css';

export default function NovelCard({ novel, onClick }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (onClick) {
      onClick(novel);
    } else {
      navigate(`/novels/${novel._id}`);
    }
  };

  // 장르 + 태그 최대 2개
  const displayTags = novel.tags?.slice(0, 2) || [];

  // 제목 20자 이상이면 ... 처리
  const displayTitle = novel.title.length > 20 ? `${novel.title.slice(0, 20)}...` : novel.title;

  return (
    <li className="novel-card" onClick={handleClick}>
      <div className="novel-card-left">
        {novel.bookCover ? (
          <img
            src={
              novel.bookCover.startsWith('http')
                ? novel.bookCover
                : `${import.meta.env.VITE_API_BASE_URL}${novel.bookCover}`
            }
            alt={novel.title}
          />
        ) : (
          <div className="no-image">{novel.title}</div>
        )}
      </div>

      <div className="novel-card-right">
        {/* 제목 */}
        <h3>{displayTitle}</h3>

        {/* 작가 이름 */}
        <p className="novel-author">{novel.authorName || '작가 미정'}</p>
        <br></br>
        {/* 장르 • 태그1 • 태그2 (제목 아래 한 줄) */}
        <p className="novel-genre-tags">
            {novel.genre}
            {displayTags.length > 0 && ` • ${displayTags.join(' • ')}`}
        </p>
      </div>
    </li>
  );
}
