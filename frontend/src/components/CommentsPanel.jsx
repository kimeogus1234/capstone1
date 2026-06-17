import React, { useState } from 'react';
import { IoSettingsOutline, IoChatboxOutline, IoThumbsUpOutline } from 'react-icons/io5';
import { GoSmiley } from 'react-icons/go';
import './CommentsPanel.css'; // 자체 CSS 임포트

function CommentsPanel({ chapterTitle, comments = [] }) {
  // 1. 댓글 입력창을 위한 state
  const [newComment, setNewComment] = useState('');
  
  // 2. 정렬 순서를 위한 state
  const [sortOrder, setSortOrder] =useState('date'); // 'date', 'likes', 'mine'

  // 3. 댓글 개수
  const commentCount = comments ? comments.length : 0;
  
  return (
    // [수정] <aside> -> <div>. 
    // 이 컴포넌트는 이제 Viewer.jsx의 <main> 영역을 대체합니다.
    <div className="comments-page-container">
      
      {/* 1. 챕터 제목 (이미지와 동일하게) */}
      <div className="comments-page-chapter-title">
        {chapterTitle || "댓글"}
      </div>

      {/* 2. 헤더 (댓글 개수 표시) */}
      <div className="comments-panel-header">
        <h3>댓글 <span className="comment-count">[{commentCount}]</span></h3>
        {/* (닫기 버튼은 Viewer.jsx의 푸터 '댓글' 버튼이 토글하므로 여기선 제거) */}
      </div>

      {/* 3. 댓글 입력 폼 */}
      <div className="comment-input-area">
        <textarea 
          placeholder="댓글을 입력해 보세요."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          rows={3}
        />
        <div className="comment-submit-box">
          <div className="comment-input-toolbar">
            <GoSmiley />
            <IoSettingsOutline />
          </div>
          <button className="comment-submit-btn">댓글입력</button>
        </div>
      </div>

      {/* 4. 정렬 옵션 */}
      <div className="comment-sort-options">
        <button 
          className={sortOrder === 'date' ? 'active' : ''}
          onClick={() => setSortOrder('date')}
        >
          등록순
        </button>
        <button 
          className={sortOrder === 'likes' ? 'active' : ''}
          onClick={() => setSortOrder('likes')}
        >
          추천순
        </button>
        <button 
          className={sortOrder === 'mine' ? 'active' : ''}
          onClick={() => setSortOrder('mine')}
        >
          내댓글
        </button>
      </div>

      {/* 5. 댓글 목록 */}
      <ul className="comments-list-content">
        {comments && comments.length > 0 ? (
          comments.map((comment, index) => (
            <li key={index} className="comment-item">
              <div className="comment-header">
                {comment.isBest && <span className="comment-best-tag">BEST</span>}
                <span className="comment-author">{comment.author}</span>
              </div>
              
              <p className="comment-text">{comment.text}</p>
              
              <div className="comment-meta">
                <button className="meta-btn"><IoChatboxOutline /> 답글</button>
                <button className="meta-btn"><IoThumbsUpOutline /> 추천</button>
                {comment.likes > 0 && (
                  <span className="like-count">{comment.likes}</span>
                )}
                <button className="meta-btn report">신고</button>
              </div>
            </li>
          ))
        ) : (
          <li className="comment-item-none">
            등록된 댓글이 없습니다.
          </li>
        )}
      </ul>
    </div>
  );
}

export default CommentsPanel;