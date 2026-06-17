const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/authMiddleware'); // 로그인 체크
const { authorize } = require('../middlewares/roleMiddleware');    // 관리자 등 권한 체크
const commentController = require('../controllers/commentController');

// 댓글 등록 (로그인한 사용자)
router.post('/', authenticate, commentController.createComment);

// 댓글 수정 (작성자만 가능, 로그인 필요)
router.patch('/:commentId', authenticate, commentController.updateComment);

// 댓글 삭제 (작성자 + 관리자 가능)
router.delete('/:commentId', authenticate, commentController.deleteComment);

// 댓글 조회 (소설 or 회차, 공개)
router.get('/', commentController.getComments);

router.get('/:id', commentController.getCommentById); // 단일 댓글 조회
 // 단일 댓글 조회
// 좋아요 토글
router.post('/:commentId/like-toggle', authenticate, commentController.toggleLike);

// 싫어요 토글
router.post('/:commentId/dislike-toggle', authenticate, commentController.toggleDislike);

// 좋아요 체크
router.get('/:commentId/like-check', authenticate, commentController.checkLike);

// 싫어요 체크
router.get('/:commentId/dislike-check', authenticate, commentController.checkDislike);

module.exports = router;
