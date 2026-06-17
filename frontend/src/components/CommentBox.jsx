import React, { useState, useEffect, useContext } from 'react';
import { IoSettingsOutline, IoThumbsUpOutline, IoThumbsDownOutline } from 'react-icons/io5';
import { GoSmiley } from 'react-icons/go';
import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
  toggleLike,
  toggleDislike,
  checkLike,
  checkDislike
} from '../api/comment';
import AuthContext from '../context/AuthContext';
import ReportModal from './ReportModal';
import './CommentBox.css';

const PAGE_SIZE = 20;
const REPLY_PAGE_SIZE = 20;

const CommentBox = ({ novelId, chapterId }) => {
  const { user } = useContext(AuthContext);

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingContent, setEditingContent] = useState('');
  const [replyContent, setReplyContent] = useState({});
  const [openReplies, setOpenReplies] = useState({});
  const [replyVisibleCount, setReplyVisibleCount] = useState({});
  const [likeStatus, setLikeStatus] = useState({});
  const [dislikeStatus, setDislikeStatus] = useState({});
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportTargetId, setReportTargetId] = useState(null);
  const [reportTargetType, setReportTargetType] = useState('comment');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const tabRef = React.useRef(null);
  const [activeTab, setActiveTab] = useState('best');

  const fetchComments = async () => {
    try {
      const data = await getComments({ novelId, chapterId });
      setComments(data);

      if (user) {
        const likeStates = {};
        const dislikeStates = {};
        for (const c of data) {
          const like = await checkLike(c._id);
          const dislike = await checkDislike(c._id);
          likeStates[c._id] = like.liked;
          dislikeStates[c._id] = dislike.disliked;
        }
        setLikeStatus(likeStates);
        setDislikeStatus(dislikeStates);
      }
    } catch (error) {
      console.error('댓글 불러오기 실패:', error);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [novelId, chapterId, user]);

  const handleCreate = async () => {
    if (!newComment.trim()) return;
    await createComment({ novelId, chapterId: chapterId || null, content: newComment });
    setNewComment('');
    fetchComments();
  };

  const startEdit = (comment) => {
    setEditingCommentId(comment._id);
    setEditingContent(comment.content);
  };

  const handleEdit = async () => {
    if (!editingContent.trim()) return;
    await updateComment(editingCommentId, editingContent);
    setEditingCommentId(null);
    setEditingContent('');
    fetchComments();
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('정말 삭제하시겠습니까?')) return;
    await deleteComment(commentId);
    fetchComments();
  };

  const handleReply = async (commentId) => {
    if (!replyContent[commentId]?.trim()) return;
    await createComment({
      novelId,
      chapterId: chapterId || null,
      content: replyContent[commentId],
      parentId: commentId,
    });
    setReplyContent(prev => ({ ...prev, [commentId]: '' }));
    fetchComments();
    setOpenReplies(prev => ({ ...prev, [commentId]: true }));
  };

  const handleToggleLike = async (commentId) => {
    const result = await toggleLike(commentId);
    setLikeStatus(prev => ({ ...prev, [commentId]: result.liked }));
    setDislikeStatus(prev => ({ ...prev, [commentId]: false }));
    fetchComments();
  };

  const handleToggleDislike = async (commentId) => {
    const result = await toggleDislike(commentId);
    setDislikeStatus(prev => ({ ...prev, [commentId]: result.disliked }));
    setLikeStatus(prev => ({ ...prev, [commentId]: false }));
    fetchComments();
  };

  const toggleReplies = (commentId) => {
    setOpenReplies(prev => ({ ...prev, [commentId]: !prev[commentId] }));
    if (!replyVisibleCount[commentId]) {
      setReplyVisibleCount(prev => ({ ...prev, [commentId]: REPLY_PAGE_SIZE }));
    }
  };

  const renderReplies = (comment) => {
    if (!comment.replies) return null;
    const sortedReplies = [...comment.replies].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const visibleReplies = sortedReplies.slice(0, replyVisibleCount[comment._id] || REPLY_PAGE_SIZE);

    return (
      <ul className="reply-list">
        {visibleReplies.map(reply => (
          <li key={reply._id} className="comment-item reply-item">
            <div className="comment-header">
              <img src={reply.profileImage || '/default-profile.png'} alt="프로필" className="comment-profile-img" />
              <span className="comment-author">{reply.nickname}</span>
              {!reply.isDeleted && user && user.userId !== reply.userId && (
                <button className="comment-action-btn report" onClick={() => { setReportTargetId(reply._id); setReportTargetType('comment'); setIsReportOpen(true); }}>
                  신고
                </button>
              )}
            </div>

            {editingCommentId === reply._id ? (
              <div className="comment-edit-box">
                <textarea
                  value={editingContent}
                  onChange={(e) => setEditingContent(e.target.value)}
                  rows={2}
                />
                <div className="btn-row">
                  <button className="comment-action-btn" onClick={handleEdit}>수정 완료</button>
                  <button className="comment-action-btn" onClick={() => setEditingCommentId(null)}>취소</button>
                </div>
              </div>
            ) : (
              <div className="comment-text-line">
                <p className="comment-text">{reply.isDeleted ? '삭제된 댓글입니다.' : reply.content}</p>
                {!reply.isDeleted && user && (
                  <div className="comment-text-actions">
                    {user.userId === reply.userId && (
                      <button className="comment-action-btn" onClick={() => startEdit(reply)}>수정</button>
                    )}
                    {(user.userId === reply.userId || ['admin', 'superadmin'].includes(user.role)) && (
                      <button className="comment-action-btn" onClick={() => handleDelete(reply._id)}>삭제</button>
                    )}
                  </div>
                )}
              </div>
            )}

            {!reply.isDeleted && (
              <div className="comment-meta">
                <div className="left-actions">
                  <button className={`comment-action-btn ${likeStatus[reply._id] ? 'active' : ''}`} onClick={() => handleToggleLike(reply._id)}>
                    <IoThumbsUpOutline /> {reply.likes || 0}
                  </button>
                  <button className={`comment-action-btn ${dislikeStatus[reply._id] ? 'active' : ''}`} onClick={() => handleToggleDislike(reply._id)}>
                    <IoThumbsDownOutline /> {reply.dislikes || 0}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}

        {sortedReplies.length > (replyVisibleCount[comment._id] || REPLY_PAGE_SIZE) && (
          <button className="comment-more-btn" onClick={() => setReplyVisibleCount(prev => ({
            ...prev,
            [comment._id]: (prev[comment._id] || REPLY_PAGE_SIZE) + REPLY_PAGE_SIZE
          }))}>
            더보기 ▼
          </button>
        )}

        {user && (
          <div className="reply-input-box">
            <textarea
              value={replyContent[comment._id] || ''}
              onChange={(e) => setReplyContent(prev => ({ ...prev, [comment._id]: e.target.value }))}
              rows={2}
              placeholder="답글을 입력하세요."
            />
            <div className="btn-row">
              <button className="comment-action-btn" onClick={() => handleReply(comment._id)}>등록</button>
            </div>
          </div>
        )}
      </ul>
    );
  };


  const renderComment = (comment) => (
    <li key={comment._id} className="comment-item">
      <div className="comment-header">
        <img src={comment.profileImage || '/default-profile.png'} alt="프로필" className="comment-profile-img" />
        <span className="comment-author">{comment.nickname}</span>
        {!comment.isDeleted && user && user.userId !== comment.userId && (
          <button className="comment-action-btn report" onClick={() => { setReportTargetId(comment._id); setReportTargetType('comment'); setIsReportOpen(true); }}>
            신고
          </button>
        )}
      </div>

      {editingCommentId === comment._id ? (
        <div className="comment-edit-box">
          <textarea value={editingContent} onChange={(e) => setEditingContent(e.target.value)} rows={2} />
          <div className="btn-row">
            <button className="comment-action-btn" onClick={handleEdit}>수정 완료</button>
            <button className="comment-action-btn" onClick={() => setEditingCommentId(null)}>취소</button>
          </div>
        </div>
      ) : (
        <div className="comment-text-line">
          <p className="comment-text">
            {comment.likes >= 2 && <span className="comment-best-tag">BEST</span>}
            {comment.isDeleted ? '삭제된 댓글입니다.' : comment.content}
          </p>
          {!comment.isDeleted && user && (
            <div className="comment-text-actions">
              {user.userId === comment.userId && (
                <button className="comment-action-btn" onClick={() => startEdit(comment)}>수정</button>
              )}
              {(user.userId === comment.userId || ['admin', 'superadmin'].includes(user.role)) && (
                <button className="comment-action-btn" onClick={() => handleDelete(comment._id)}>삭제</button>
              )}
            </div>
          )}
        </div>
      )}

      {!comment.isDeleted && (
        <div className="comment-meta">
          <div className="left-actions">
            <button className={`comment-action-btn ${likeStatus[comment._id] ? 'active' : ''}`} onClick={() => handleToggleLike(comment._id)}>
              <IoThumbsUpOutline /> {comment.likes || 0}
            </button>
            <button className={`comment-action-btn ${dislikeStatus[comment._id] ? 'active' : ''}`} onClick={() => handleToggleDislike(comment._id)}>
              <IoThumbsDownOutline /> {comment.dislikes || 0}
            </button>
          </div>

          {comment.replies?.length > 0 && (
            <button className="comment-action-btn" onClick={() => toggleReplies(comment._id)}>
              {openReplies[comment._id] ? `▲ 답글 숨기기` : `▼ 답글 보기 (${comment.replies.length})`}
            </button>
          )}
        </div>
      )}

      {openReplies[comment._id] && renderReplies(comment)}
    </li>
  );

  const bestComments = comments.filter(c => c.likes >= 2);
  const normalComments = [...comments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, visibleCount);

  const goToAllComments = () => {
    setActiveTab('all');
    setTimeout(() => {
      if (tabRef.current) tabRef.current.scrollIntoView({ behavior: 'auto', block: 'start' });
    }, 50);
  };

  return (
    <div className="comments-page-container">
      {user && (
        <div className="comment-input-area">
          <textarea placeholder="댓글을 입력해 보세요." value={newComment} onChange={(e) => setNewComment(e.target.value)} rows={3} />
          <div className="comment-submit-box">
            <div className="comment-input-toolbar">
              <GoSmiley />
              <IoSettingsOutline />
            </div>
            <button className="comment-submit-btn" onClick={handleCreate}>댓글 입력</button>
          </div>
        </div>
      )}

      <div className="comment-sort-options" ref={tabRef}>
        <button className={activeTab === 'best' ? 'active' : ''} onClick={() => setActiveTab('best')}>BEST 댓글</button>
        <button className={activeTab === 'all' ? 'active' : ''} onClick={() => setActiveTab('all')}>전체 댓글</button>
      </div>

      {activeTab === 'best' ? (
        <>
          <ul className="comments-list-content">
            {bestComments.length > 0
              ? bestComments.map(comment => renderComment(comment))
              : <li className="comment-item-none">BEST 댓글이 없습니다.</li>}
          </ul>
          <button className="best-comments-more-btn" onClick={goToAllComments}>전체 댓글 보기 ▶</button>
        </>
      ) : (
        <>
          <ul className="comments-list-content">
            {normalComments.length > 0
              ? normalComments.map(comment => renderComment(comment))
              : <li className="comment-item-none">등록된 댓글이 없습니다.</li>}
          </ul>
          {visibleCount < comments.length && (
            <button className="comment-more-btn" onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}>더보기 ▼</button>
          )}
        </>
      )}

      <ReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} targetType={reportTargetType} targetId={reportTargetId} />
    </div>
  );
};

export default CommentBox;
