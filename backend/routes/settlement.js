// routes/settlement.js
const express = require('express');
const router = express.Router();
const Settlement = require('../models/Settlement'); // 이제 모듈 존재

// routes/settlement.js
router.get('/:userId', async (req, res) => {
  const { userId } = req.params; // 여기서 userId가 'admin'으로 들어감
  try {
    const settlements = await Settlement.findAll({ where: { authorId: userId } });
    res.json(settlements);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: '서버 오류 발생' });
  }
});


module.exports = router;
