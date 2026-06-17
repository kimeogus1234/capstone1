const Comment = require('../models/Comment');
const User = require('../models/User'); // Sequelize User 모델

// 댓글 등록 (답글 포함)
exports.createComment = async (req, res) => {
  try {
    const { chapterId, novelId, content, parentId } = req.body;
    const userId = req.user.userId;

    const comment = await Comment.create({
      chapterId: chapterId || null,
      novelId: novelId || null,
      userId,
      content,
      parentId: parentId || null,
      likes: 0,      // 초기 좋아요
      dislikes: 0    // 초기 싫어요
    });

    res.status(201).json({ message: '댓글이 등록되었습니다.', comment });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 댓글 조회 (답글 포함)
exports.getComments = async (req, res) => {
  try {
    const { novelId, chapterId } = req.query;

    const comments = await Comment.find({ 
      ...(novelId && { novelId }),
      ...(chapterId && { chapterId })
    }).sort({ createdAt: -1 }); // 최신순

    // MySQL에서 사용자 정보 가져오기
    const userIds = comments.map(c => c.userId);
    const users = await User.findAll({
      where: { userId: userIds },
      attributes: ['userId', 'nickname', 'profileImage']
    });

    const commentsWithUser = comments.map(c => {
      const user = users.find(u => u.userId === c.userId);
      return {
        ...c.toObject(),
        nickname: user?.nickname || '알 수 없음',
        profileImage: user?.profileImage || null,
        replies: [],         // 초기 답글 배열
        likes: c.likes || 0,       // 좋아요 수 포함
        dislikes: c.dislikes || 0  // 싫어요 수 포함
      };
    });

    // 계층화
    const commentMap = {};
    commentsWithUser.forEach(c => { commentMap[String(c._id)] = c; });

    const rootComments = [];
    commentsWithUser.forEach(c => {
      if (!c.parentId) {
        rootComments.push(c);
      } else {
        const parent = commentMap[String(c.parentId)];
        if (parent) parent.replies.push(c);
        else rootComments.push(c);
      }
    });

    res.json(rootComments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '댓글 조회 실패' });
  }
};

// 댓글 수정
exports.updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;
    const userId = req.user.userId;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });
    if (comment.userId !== userId) return res.status(403).json({ message: '작성자만 수정 가능합니다.' });

    comment.content = content;
    comment.edited = true;
    await comment.save();

    res.json({ message: '댓글이 수정되었습니다.', comment });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 댓글 삭제
exports.deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });
    if (comment.userId !== userId && !['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({ message: '삭제 권한이 없습니다.' });
    }

    comment.isDeleted = true;
    await comment.save();

    res.json({ message: '댓글이 삭제되었습니다.', comment });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// 특정 댓글 조회
exports.getCommentById = async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await Comment.findById(id);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    const user = await User.findOne({
      where: { userId: comment.userId },
      attributes: ['userId', 'nickname', 'profileImage']
    });

    res.json({
      ...comment.toObject(),
      nickname: user?.nickname || '알 수 없음',
      profileImage: user?.profileImage || null,
      likes: comment.likes || 0,
      dislikes: comment.dislikes || 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '댓글 조회 실패' });
  }
};

// 댓글 좋아요 토글
exports.toggleLike = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    comment.likedUsers = comment.likedUsers || [];   // userId 배열
    comment.dislikedUsers = comment.dislikedUsers || [];

    let liked = false;

    if (comment.likedUsers.includes(userId)) {
      // 이미 좋아요 → 취소
      comment.likedUsers = comment.likedUsers.filter(id => id !== userId);
    } else {
      // 좋아요
      comment.likedUsers.push(userId);
      liked = true;

      // 싫어요가 있으면 제거
      if (comment.dislikedUsers.includes(userId)) {
        comment.dislikedUsers = comment.dislikedUsers.filter(id => id !== userId);
      }
    }

    comment.likes = comment.likedUsers.length;
    comment.dislikes = comment.dislikedUsers.length;

    await comment.save();

    res.json({ liked, likes: comment.likes, dislikes: comment.dislikes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '좋아요 토글 실패' });
  }
};

// 댓글 싫어요 토글
exports.toggleDislike = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    comment.likedUsers = comment.likedUsers || [];
    comment.dislikedUsers = comment.dislikedUsers || [];

    let disliked = false;

    if (comment.dislikedUsers.includes(userId)) {
      // 이미 싫어요 → 취소
      comment.dislikedUsers = comment.dislikedUsers.filter(id => id !== userId);
    } else {
      // 싫어요
      comment.dislikedUsers.push(userId);
      disliked = true;

      // 좋아요가 있으면 제거
      if (comment.likedUsers.includes(userId)) {
        comment.likedUsers = comment.likedUsers.filter(id => id !== userId);
      }
    }

    comment.likes = comment.likedUsers.length;
    comment.dislikes = comment.dislikedUsers.length;

    await comment.save();

    res.json({ disliked, likes: comment.likes, dislikes: comment.dislikes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '싫어요 토글 실패' });
  }
};

// 좋아요 체크
exports.checkLike = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    const liked = comment.likedUsers?.includes(userId) || false;
    res.json({ liked });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 싫어요 체크
exports.checkDislike = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: '댓글을 찾을 수 없습니다.' });

    const disliked = comment.dislikedUsers?.includes(userId) || false;
    res.json({ disliked });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
