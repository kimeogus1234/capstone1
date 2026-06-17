const express = require('express');
const router = express.Router();
const Support = require('../models/Support'); // 후원 모델

// 작가별 후원 조회
router.get('/:authorId', async (req, res) => {
  const { authorId } = req.params;
  try {
    const supports = await Support.find({ author: authorId })
      .populate('novel', 'title')
      .sort({ createdAt: -1 });

    // 프론트용 데이터 정리
    const response = supports.map(s => ({
      _id: s._id,
      novelTitle: s.novel.title,
      amount: s.amount,
      supporter: s.userName,
      date: s.createdAt
    }));

    res.json(response);
  } catch (err) {
    console.error('후원 조회 실패:', err);
    res.status(500).json({ message: '후원 정보 조회 실패' });
  }
});

module.exports = router;
