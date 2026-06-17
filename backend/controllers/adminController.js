const mysql = require('../config/db');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Novel = require('../models/Novel');
const Chapter = require('../models/Chapter');
const ChapterRevenue = require('../models/ChapterRevenue');
const Support = require('../models/Support');
const Settlement = require('../models/Settlement');
const Subscription = require('../models/Subscription');
const transporter = require('../config/gmail'); // gmail.js 경로에 맞게 조정
const Report = require('../models/Report');
const mongoose = require('mongoose');
const Banner = require('../models/Banner');
// ======================================================
// 📌 1. 회원 정지 (이메일 알림 포함)
// ======================================================
exports.suspendUser = async (req, res) => {
  try {
    const { userId } = req.params;
    let { durationDays, reason } = req.body;

    console.log('Received suspendUser request:', { userId, durationDays, reason });

    durationDays = Math.min(durationDays, 365); // 최대 1년 정지
    reason = reason || '관리자에 의한 정지';

    const user = await User.findByUserId(userId);
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });

    const suspendUntil = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
    console.log('Calculated suspendUntil:', suspendUntil);

    await User.updateSuspend(userId, suspendUntil, reason);

    // 이메일 알림 발송
    const mailOptions = {
      from: process.env.GMAIL_ID,
      to: user.email,
      subject: '회원 정지 안내',
      text: `안녕하세요, ${user.nickname}님.\n\n회원님은 ${durationDays}일간 정지되었습니다.\n사유: ${reason}\n\n감사합니다.`,
    };

    await transporter.sendMail(mailOptions);

    res.json({ message: `사용자가 ${durationDays}일간 정지되었습니다.` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '회원 정지 중 오류가 발생했습니다.' });
  }
};

// ======================================================
// 📌 2. 신고 목록 조회
// ======================================================

// 신고 목록 조회 (관리자용)
exports.listReports = async (req, res) => {
  try {
    const { targetType, handled } = req.query;
    const filter = {};
    if (targetType) filter.targetType = targetType;
    if (handled !== undefined) filter.handled = handled === 'true';

    const reports = await Report.find(filter).sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '신고 조회 중 오류가 발생했습니다.' });
  }
};

// 신고 처리 상태 업데이트 (관리자용)
exports.handleReport = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { handled } = req.body;

    if (!mongoose.Types.ObjectId.isValid(reportId)) {
      return res.status(400).json({ message: '유효하지 않은 신고 ID입니다.' });
    }

    const report = await Report.findById(reportId);
    if (!report) return res.status(404).json({ message: '신고를 찾을 수 없습니다.' });

    // ⚠️ Boolean 변환
    report.handled = Boolean(handled);
    await report.save();

    res.json({ message: '신고 상태가 업데이트되었습니다.', report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '신고 처리 중 오류가 발생했습니다.' });
  }
};
// ======================================================
// 📊 3. 전체 관리자 통계 (회원, 구독, 소설, 댓글, 작가)
// ======================================================
// controllers/adminController.js
exports.getStatistics = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // -------------------
    // 1️⃣ 회원 통계
    // -------------------
    const [usersRows] = await mysql.query(`SELECT COUNT(*) AS count FROM users`);
    const [newUsersDailyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM users WHERE DATE(created_at) = CURDATE()`
    );
    const [newUsersWeeklyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    const [newUsersMonthlyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM users WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)`
    );
    const [suspendedRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM users WHERE suspended_until IS NOT NULL AND suspended_until > NOW()`
    );

    const totalUsers = usersRows[0]?.count || 0;
    const newUsersDaily = newUsersDailyRows[0]?.count || 0;
    const newUsersWeekly = newUsersWeeklyRows[0]?.count || 0;
    const newUsersMonthly = newUsersMonthlyRows[0]?.count || 0;
    const suspendedUsers = suspendedRows[0]?.count || 0;

    // -------------------
    // 2️⃣ 구독 통계
    // -------------------
    const [activeSubscribersRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM subscription WHERE status = 'ACTIVE'`
    );
    const [newSubscribersDailyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM subscription WHERE DATE(startAt) = CURDATE()`
    );
    const [newSubscribersWeeklyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM subscription WHERE startAt >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`
    );
    const [newSubscribersMonthlyRows] = await mysql.query(
      `SELECT COUNT(*) AS count FROM subscription WHERE startAt >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)`
    );

    const [totalRevenueRows] = await mysql.query(
      `SELECT SUM(amount) AS total FROM payments WHERE status = 'SUCCESS'`
    );

    const activeSubscribers = activeSubscribersRows[0]?.count || 0;
    const newSubscribersDaily = newSubscribersDailyRows[0]?.count || 0;
    const newSubscribersWeekly = newSubscribersWeeklyRows[0]?.count || 0;
    const newSubscribersMonthly = newSubscribersMonthlyRows[0]?.count || 0;
    const totalRevenue = totalRevenueRows[0]?.total || 0;

    // -------------------
    // 3️⃣ 인기 소설 TOP 5
    // -------------------
    const popularNovels = await Novel.find({})
      .sort({ views: -1 })
      .limit(5)
      .select('title views authorId')
      .lean();

    // -------------------
    // 4️⃣ 회차 통계 (MongoDB)
    // -------------------
    const totalChapters = await Chapter.countDocuments({});
    const paidChapters = await Chapter.countDocuments({ isPaid: true });
    const freeChapters = totalChapters - paidChapters;

    const chapterRevenueAgg = await Chapter.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: '$title', revenue: { $sum: '$price' } } },
      { $sort: { revenue: -1 } },
      { $limit: 5 }
    ]);

    // -------------------
    // 5️⃣ 댓글 통계
    // -------------------
    const totalComments = await Comment.countDocuments({ isDeleted: false });
    const recentCommentsDaily = await Comment.countDocuments({
      isDeleted: false,
      createdAt: { $gte: startOfToday }
    });
    const recentCommentsWeekly = await Comment.countDocuments({
      isDeleted: false,
      createdAt: { $gte: startOfWeek }
    });
    const recentCommentsMonthly = await Comment.countDocuments({
      isDeleted: false,
      createdAt: { $gte: startOfMonth }
    });
    const reportedCommentsCount = await Comment.countDocuments({ reportCount: { $gt: 0 } });

    // -------------------
    // 6️⃣ 작가별 작품 수
    // -------------------
    const authorStats = await Novel.aggregate([
      { $group: { _id: '$authorId', novelCount: { $sum: 1 } } },
      { $sort: { novelCount: -1 } },
      { $limit: 10 }
    ]);

    // -------------------
    // 7️⃣ 응답
    // -------------------
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          daily: newUsersDaily,
          weekly: newUsersWeekly,
          monthly: newUsersMonthly,
          suspended: suspendedUsers
        },
        subscriptions: {
          active: activeSubscribers,
          daily: newSubscribersDaily,
          weekly: newSubscribersWeekly,
          monthly: newSubscribersMonthly,
          totalRevenue
        },
        novels: {
          popularTop5: popularNovels,
          totalChapters,
          paidChapters,
          freeChapters,
          topRevenueChapters: chapterRevenueAgg
        },
        comments: {
          total: totalComments,
          daily: recentCommentsDaily,
          weekly: recentCommentsWeekly,
          monthly: recentCommentsMonthly,
          reported: reportedCommentsCount
        },
        authors: authorStats
      }
    });
  } catch (err) {
    console.error('[getStatistics Error]', err);
    res.status(500).json({
      success: false,
      message: '서버 내부 오류 발생',
      error: err.message
    });
  }
};



// ======================================================
// 👤 4. 전체 사용자 목록
// ======================================================
// ✅ 모든 사용자 정보(비밀번호 제외) 조회
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: {
        exclude: ['password'], // 비밀번호만 제외
      },
      order: [['created_at', 'DESC']], // 최신순 정렬 (선택)
    });

    res.json(users);
  } catch (error) {
    console.error('[getAllUsers Error]', error);
    res.status(500).json({ message: '사용자 목록을 불러오는 데 실패했습니다.' });
  }
};


// ======================================================
// 📧 5. 관리자 이메일 발송
// ======================================================
exports.sendEmail = async (req, res) => {
  try {
    const { to, subject, text } = req.body;

    if (!to || !subject || !text) {
      return res.status(400).json({ message: '모든 항목을 입력해주세요.' });
    }

    const mailOptions = { from: process.env.GMAIL_ID, to, subject, text };
    await transporter.sendMail(mailOptions);

    res.json({ message: '이메일을 성공적으로 발송했습니다.' });
  } catch (err) {
    console.error('[sendEmail Error]', err);
    res.status(500).json({ message: '이메일 발송 중 오류가 발생했습니다.' });
  }
};

// ======================================================
// 💰 6. 정산 관리 (Settlement CRUD)
// ======================================================
// ✅ 정산 목록 조회
exports.getSettlements = async (req, res) => {
  try {
    const { authorId, period } = req.query;
    const where = {};
    if (authorId) where.authorId = authorId;
    if (period) where.period = period;

    // ⚠️ Sequelize는 find() 대신 findAll() 사용
    const settlements = await Settlement.findAll({ where });
    res.json(settlements);
  } catch (err) {
    console.error('[getSettlements Error]', err);
    res.status(500).json({ message: '정산 내역 조회 중 오류가 발생했습니다.' });
  }
};

// ✅ 정산 생성
exports.createSettlement = async (req, res) => {
  try {
    const { authorId, period, amount } = req.body;
    const newSettlement = await Settlement.create({
      authorId,
      period,
      amount,
      status: '대기',
    });
    res.json(newSettlement);
  } catch (err) {
    console.error('[createSettlement Error]', err);
    res.status(500).json({ message: '정산 생성 중 오류가 발생했습니다.' });
  }
};

// ✅ 정산 상태 변경
exports.updateSettlementStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // ⚠️ Sequelize는 updateOne이 아니라 update 사용
    const [updatedCount] = await Settlement.update(
      { status },
      { where: { id } }
    );

    if (updatedCount === 0) {
      return res.status(404).json({ message: '정산 항목을 찾을 수 없습니다.' });
    }

    res.json({ message: `정산 상태가 '${status}'(으)로 변경되었습니다.` });
  } catch (err) {
    console.error('[updateSettlementStatus Error]', err);
    res.status(500).json({ message: '정산 상태 변경 중 오류가 발생했습니다.' });
  }
};


// ======================================================
// 💸 7. 작가별 월별 수익 리포트
// ======================================================
exports.getAuthorRevenueReport = async (req, res) => {
  try {
    const { authorId, period } = req.query;

    const chapterRevenue = await ChapterRevenue.aggregate([
      { $match: { authorId, period } },
      { $group: { _id: null, total: { $sum: '$revenueAmount' } } },
    ]);

    const supportRevenue = await Support.aggregate([
      { $match: { authorId, period } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const total = (chapterRevenue[0]?.total || 0) + (supportRevenue[0]?.total || 0);

    // 👇 프론트에서 map() 가능하도록 배열 형태로 반환
    res.json([
      {
        authorId,
        period,
        chapterRevenue: chapterRevenue[0]?.total || 0,
        supportRevenue: supportRevenue[0]?.total || 0,
        total,
      },
    ]);
  } catch (err) {
    console.error('[getAuthorRevenueReport Error]', err);
    res.status(500).json({
      message: '월별 수익 리포트 조회 중 오류가 발생했습니다.',
    });
  }
};


// ======================================================
// 🪙 8. 후원 내역 조회 (순위/필터링)
// ======================================================
exports.getSupportRanking = async (req, res) => {
  try {
    const { authorId } = req.query;

    const supporters = await Support.aggregate([
      { $match: { authorId } },
      {
        $group: {
          _id: '$supporterId',
          totalAmount: { $sum: '$amount' },
          messages: { $push: '$message' },
        },
      },
      { $sort: { totalAmount: -1 } },
    ]);

    res.json(supporters);
  } catch (err) {
    console.error('[getSupportRanking Error]', err);
    res.status(500).json({ message: '후원 내역 조회 중 오류가 발생했습니다.' });
  }
};

// ======================================================
// ⚠️ 9. 정산 누락 감지 (counted=false)
// ======================================================
exports.detectUncountedRevenue = async (req, res) => {
  try {
    const uncounted = await ChapterRevenue.find({ counted: false });
    res.json(uncounted);
  } catch (err) {
    console.error('[detectUncountedRevenue Error]', err);
    res.status(500).json({ message: '정산 누락 감지 중 오류가 발생했습니다.' });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { userId } = req.params; // URL param
    const { role } = req.body;

    // 유효한 role 체크
    const validRoles = ['user', 'author', 'admin', 'superadmin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: '잘못된 권한 값입니다.' });
    }

    // userId로 사용자 조회
    const user = await User.findByUserId(userId);
    if (!user) return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });

    // 권한 업데이트
    user.role = role;
    await user.save();

    res.json({ success: true, message: `${user.nickname}님의 권한이 ${role}로 변경되었습니다.` });
  } catch (err) {
    console.error('[updateUserRole Error]', err);
    res.status(500).json({ message: '권한 변경 실패', error: err.message });
  }
};

// 배너 생성
exports.createBanner = async (req, res) => {
  try {
    const { imageUrl, linkUrl, order } = req.body;

    if (!imageUrl || !linkUrl) {
      return res.status(400).json({ message: 'imageUrl과 linkUrl은 필수입니다.' });
    }

    const bannerCount = await Banner.countDocuments();

    const newBanner = await Banner.create({
      imageUrl,
      linkUrl,
      order: order ?? bannerCount, // order 미지정 시 마지막에 배치
    });

    res.json({ message: '배너가 등록되었습니다.', banner: newBanner });
  } catch (err) {
    console.error('[createBanner Error]', err);
    res.status(500).json({ message: '배너 생성 중 오류가 발생했습니다.' });
  }
};
exports.getBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1 });
    res.json(banners);
  } catch (err) {
    console.error('[getBanners Error]', err);
    res.status(500).json({ message: '배너 조회 중 오류가 발생했습니다.' });
  }
};
exports.updateBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const { imageUrl, linkUrl, isActive, order } = req.body;

    const banner = await Banner.findById(id);
    if (!banner) return res.status(404).json({ message: '배너를 찾을 수 없습니다.' });

    if (imageUrl) banner.imageUrl = imageUrl;
    if (linkUrl) banner.linkUrl = linkUrl;
    if (isActive !== undefined) banner.isActive = isActive;

    // ✅ order 업데이트 처리
    if (order !== undefined) {
      const existingBanner = await Banner.findOne({ order });
      if (existingBanner && existingBanner._id.toString() !== id) {
        // 같은 order가 있으면 서로 swap
        const tempOrder = existingBanner.order;
        existingBanner.order = banner.order;
        banner.order = tempOrder;
        await existingBanner.save();
      } else {
        banner.order = order;
      }
    }

    await banner.save();

    res.json({ message: '배너가 수정되었습니다.', banner });
  } catch (err) {
    console.error('[updateBanner Error]', err);
    res.status(500).json({ message: '배너 수정 중 오류가 발생했습니다.' });
  }
};

exports.deleteBanner = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await Banner.findByIdAndDelete(id);
    if (!result) return res.status(404).json({ message: '배너를 찾을 수 없습니다.' });

    res.json({ message: '배너가 삭제되었습니다.' });
  } catch (err) {
    console.error('[deleteBanner Error]', err);
    res.status(500).json({ message: '배너 삭제 중 오류가 발생했습니다.' });
  }
};
