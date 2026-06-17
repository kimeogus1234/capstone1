const Like = require('../models/Like');
const Novel = require('../models/Novel');
const Chapter = require('../models/Chapter');
const Comment = require('../models/Comment');

exports.toggleLike = async (req, res) => {
  try {
    const { userId } = req.user;       // 🔥 auth 미들웨어에서 넣어줌
    const { type, targetId } = req.body;

    if (!['novel', 'chapter', 'comment'].includes(type)) {
      return res.status(400).json({ message: '잘못된 type 입니다.' });
    }

    const query = { userId };
    if (type === 'novel') query.novelId = targetId;
    if (type === 'chapter') query.chapterId = targetId;
    if (type === 'comment') query.commentId = targetId;

    const existed = await Like.findOne(query);

    // 🔥 좋아요 취소
    if (existed) {
      await existed.deleteOne();

      if (type === 'novel') await Novel.findByIdAndUpdate(targetId, { $inc: { likeCount: -1 } });
      if (type === 'chapter') await Chapter.findByIdAndUpdate(targetId, { $inc: { likeCount: -1 } });
      if (type === 'comment') await Comment.findByIdAndUpdate(targetId, { $inc: { likeCount: -1 } });

      return res.json({ liked: false });
    }

    // 🔥 좋아요 추가
    const data = { userId };
    if (type === 'novel') data.novelId = targetId;
    if (type === 'chapter') data.chapterId = targetId;
    if (type === 'comment') data.commentId = targetId;

    await Like.create(data);

    if (type === 'novel') await Novel.findByIdAndUpdate(targetId, { $inc: { likeCount: 1 } });
    if (type === 'chapter') await Chapter.findByIdAndUpdate(targetId, { $inc: { likeCount: 1 } });
    if (type === 'comment') await Comment.findByIdAndUpdate(targetId, { $inc: { likeCount: 1 } });

    res.json({ liked: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '좋아요 처리 중 오류 발생' });
  }
};

exports.checkLike = async (req, res) => {
  try {
    const { userId } = req.user;
    const { type, targetId } = req.query;

    const query = { userId };
    if (type === 'novel') query.novelId = targetId;
    if (type === 'chapter') query.chapterId = targetId;
    if (type === 'comment') query.commentId = targetId;

    const existed = await Like.findOne(query);

    res.json({ liked: !!existed });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '좋아요 확인 중 오류' });
  }
};
// likeController.js

exports.getFavoriteNovels = async (req, res) => {
  try {
    const { userId } = req.user;

    // 1. 현재 유저가 좋아요한 소설만 조회
    const likedNovels = await Like.find({ userId, novelId: { $ne: null } }).populate('novelId');

    // 2. populate된 novelId만 배열로 추출
    const favorites = likedNovels.map(like => like.novelId);

    res.json(favorites);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '찜한 소설 조회 중 오류' });
  }
};
