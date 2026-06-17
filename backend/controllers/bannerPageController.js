const BannerPage = require('../models/BannerPage');

// 관리자 전용
exports.createBannerPage = async (req, res) => {
  try {
    const { title, content, thumbnail, isActive } = req.body;
    const page = new BannerPage({ title, content, thumbnail, isActive });
    await page.save();
    res.status(201).json(page);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 생성 실패' });
  }
};

exports.updateBannerPage = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, thumbnail, isActive } = req.body;
    const page = await BannerPage.findByIdAndUpdate(
      id,
      { title, content, thumbnail, isActive },
      { new: true }
    );
    if (!page) return res.status(404).json({ message: '페이지를 찾을 수 없습니다.' });
    res.json(page);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 수정 실패' });
  }
};

exports.deleteBannerPage = async (req, res) => {
  try {
    const { id } = req.params;
    const page = await BannerPage.findByIdAndDelete(id);
    if (!page) return res.status(404).json({ message: '페이지를 찾을 수 없습니다.' });
    res.json({ message: '페이지 삭제 완료' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 삭제 실패' });
  }
};

// 공개 API
exports.getBannerPage = async (req, res) => {
  try {
    const { id } = req.params;
    const page = await BannerPage.findById(id);
    if (!page || !page.isActive) return res.status(404).json({ message: '페이지를 찾을 수 없습니다.' });
    res.json(page);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 조회 실패' });
  }
};

exports.getBannerPages = async (req, res) => {
  try {
    const pages = await BannerPage.find({ isActive: true }).sort({ createdAt: -1 });
    res.json(pages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 목록 조회 실패' });
  }
};
// 관리자 전용: 활성/비활성 전체 조회
exports.getAllBannerPages = async (req, res) => {
  try {
    const pages = await BannerPage.find().sort({ createdAt: -1 });
    res.json(pages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '전체 페이지 목록 조회 실패' });
  }
};
exports.getBannerPageByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const page = await BannerPage.findById(id);
    if (!page) return res.status(404).json({ message: '페이지를 찾을 수 없습니다.' });
    res.json(page);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '페이지 조회 실패' });
  }
};
