const Report = require('../models/Report');
const mongoose = require('mongoose');
const Comment = require('../models/Comment'); // 댓글 모델
const Novel = require('../models/Novel'); // 필요 시 게시물/소설 모델

// 공용 신고 생성
exports.createReport = async (req, res) => {
  try {
    const { targetType, targetId, reason, detail } = req.body;
    const reporterId = req.user.userId;

    // 유효성 체크
    if (!targetType || !targetId || !reason) {
      return res.status(400).json({ message: '필수 값이 누락되었습니다.' });
    }
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ message: '유효하지 않은 대상 ID입니다.' });
    }

    let targetUserId = null;

    // 댓글인 경우 작성자 가져오기
    if (targetType === 'comment') {
      const comment = await Comment.findById(targetId);
      if (!comment) return res.status(404).json({ message: '댓글이 존재하지 않습니다.' });
      targetUserId = comment.userId; // 작성자 ID
    }

    // 소설/게시물인 경우 작성자 가져오기
    if (targetType === 'novel') {
      const novel = await Novel.findById(targetId);
      if (!novel) return res.status(404).json({ message: '소설이 존재하지 않습니다.' });
      targetUserId = novel.authorId; // 작성자 ID
    }

    const report = new Report({
      targetType,
      targetId,
      reporterId,
      targetUserId, // ★ 작성자 ID 추가
      reason,
      detail
    });

    await report.save();

    res.status(201).json({ message: '신고가 접수되었습니다.', report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '신고 생성 중 오류가 발생했습니다.' });
  }
};
