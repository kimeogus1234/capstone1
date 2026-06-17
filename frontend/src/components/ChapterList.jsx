import React, { useState, useContext } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import './ChapterList.css';
import { deleteChapter } from '../api/chapter';

const ChapterList = ({ chapters }) => {
  const { novelId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [ascOrder, setAscOrder] = useState(true); // true: 첫 화부터, false: 최신화부터
  const [loadingChapterId, setLoadingChapterId] = useState(null);

  if (!chapters || chapters.length === 0) {
    return <p className="no-chapters">회차가 없습니다.</p>;
  }

  const sortedChapters = [...chapters].sort((a, b) =>
    ascOrder
      ? new Date(a.createdAt) - new Date(b.createdAt)
      : new Date(b.createdAt) - new Date(a.createdAt)
  );

  // 삭제 핸들러
  const handleDelete = async (chapterId) => {
    const confirmDelete = window.confirm('정말 이 회차를 삭제하시겠습니까?');
    if (!confirmDelete) return;

    try {
      setLoadingChapterId(chapterId);
      await deleteChapter(chapterId);
      alert('회차가 삭제되었습니다.');
      window.location.reload();
    } catch (err) {
      alert(err.message || '회차 삭제 실패');
    } finally {
      setLoadingChapterId(null);
    }
  };

  // 권한 체크
  const canEditOrDelete = (chapter) => {
    const userId = user?.userId || user?.id || user?._id;
    const authorId = chapter.authorId;
    return userId && (String(userId) === String(authorId) || ['admin', 'superadmin'].includes(user?.role));
  };

  // 회차 클릭 시 접근 제한 처리
  const handleChapterClick = (chapter) => {
    const userId = user?.userId || user?.id || user?._id;
    const isAuthor = userId && String(userId) === String(chapter.authorId);

    if (!chapter.isFree && !user?.isSubscribed && !isAuthor && !['admin','superadmin'].includes(user?.role)) {
      alert('이 회차는 유료입니다. 구독 후 이용해주세요.');
      return;
    }

    navigate(`/novels/${novelId}/chapter/${chapter._id || chapter.id}`);
  };

  return (
    <div className="chapter-list-container">
      <div className="chapter-toggle">
        <button onClick={() => setAscOrder(!ascOrder)}>
          {ascOrder ? '첫 화부터' : '최신화부터'}
        </button>
      </div>

      <ul className="chapter-list">
        {sortedChapters.map((chapter, index) => {
          const userId = user?.userId || user?.id || user?._id;
          const isAuthor = userId && String(userId) === String(chapter.authorId);

          return (
            <li key={chapter._id || chapter.id} className="chapter-item">

              {/* 제목 + 무료/유료 뱃지 */}
              <div
                className="chapter-link"
                style={{ cursor: (!chapter.isFree && !user?.isSubscribed && !isAuthor) ? 'not-allowed' : 'pointer' }}
                onClick={() => handleChapterClick(chapter)}
              >
                <div className="chapter-top">
                  <span className={`chapter-badge ${chapter.isFree ? 'free' : 'plus'}`}>
                    {chapter.isFree ? '무료' : 'PLUS'}
                  </span>
                  <span className="chapter-title">{chapter.title}</span>

                  {/* 👉 여기 자리에 수정/삭제 이동 */}
                  {canEditOrDelete(chapter) && (
                    <div className="chapter-action-inline">
                      <button
                        className="btn-edit"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/novels/${novelId}/chapter/${chapter._id || chapter.id}/edit`);
                        }}
                      >
                        수정
                      </button>
                      <button
                        className="chapter-btn-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(chapter._id || chapter.id);
                        }}
                        disabled={loadingChapterId === (chapter._id || chapter.id)}
                      >
                        {loadingChapterId === (chapter._id || chapter.id) ? '삭제 중...' : '삭제'}
                      </button>
                    </div>
                  )}
                </div>

                {/* EP 번호 */}
                <div className="chapter-ep">
                  EP.{ascOrder ? index + 1 : sortedChapters.length - index}
                </div>
              </div>

              {/* 👉 여기로 조회/추천 이동 */}
              <div className="chapter-meta-bottom">
                <span>조회 {chapter.views || 0}</span>
                <span>추천 {chapter.likes || 0}</span>
              </div>

            </li>
          );
        })}
      </ul>
      <button className="load-more-episodes">더 많은 회차 보기</button>
    </div>
  );
};

export default ChapterList;
