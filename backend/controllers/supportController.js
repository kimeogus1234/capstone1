const Support = require('../models/Support');
const Novel = require('../models/Novel');

exports.getAuthorSupport = async (req, res) => {
  try {
    const { authorId } = req.params;

    const supports = await Support.find({ authorId }).populate('novelId', 'title');

    const totalSupport = supports.reduce((sum, s) => sum + s.amount, 0);

    const formatted = supports.map(s => ({
      _id: s._id,
      novelTitle: s.novelId?.title || '작품 없음',
      amount: s.amount,
      message: s.message,
      supporterId: s.supporterId || '익명',
      createdAt: s.createdAt,
    }));

    res.json({ supports: formatted, totalSupport });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '작가 후원 정보를 가져오는 데 실패했습니다.' });
  }
};

exports.addSupport = async (req, res) => {
  try {
    const { authorId, novelId, amount, message, supporterId } = req.body;
    if (!authorId || !amount) return res.status(400).json({ message: '필수 정보 누락' });

    const support = new Support({ authorId, novelId, amount, message, supporterId });
    await support.save();

    res.status(201).json({ message: '후원이 등록되었습니다.', support });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '후원 등록에 실패했습니다.' });
  }
};
