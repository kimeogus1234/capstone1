const Banner = require('../models/Banner');

exports.getPublicBanners = async (req, res) => {
  try {
    const banners = await Banner.find({ isActive: true }).sort({ order: 1 });
    res.json(banners);
  } catch (err) {
    console.error('[getBanners Error]', err);
    res.status(500).json({ message: '공개 배너 조회 실패' });
  }
};