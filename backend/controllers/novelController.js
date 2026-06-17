const { Op } = require('sequelize');
const Novel = require('../models/Novel');
const Chapter = require('../models/Chapter');
const User = require('../models/User');
const SupportModel = require('../models/Support');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// 소설 목록 조회 (페이징, 카테고리 필터 포함)
exports.listNovels = async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const filter = category ? { category } : {};

    const novels = await Novel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const novelsWithAuthor = await Promise.all(
      novels.map(async (novel) => {
        let authorName = '작가 미정';
        if (novel.authorId) {
          const user = await User.findByUserId(novel.authorId);
          if (user) authorName = user.nickname;
        }
        return { ...novel.toObject(), authorName };
      })
    );

    const totalCount = await Novel.countDocuments(filter);

    res.json({ novels: novelsWithAuthor, totalCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '소설 목록 조회 중 오류가 발생했습니다.' });
  }
};

// 🔹 소설 생성
exports.createNovel = async (req, res) => {
  try {
    const { 
      title, description, genre, tags, 
      isExclusive, volumeType, ageRating,
      serializationDays, agreement 
    } = req.body;

    const authorId = req.user.userId;
    let { bookCoverUrl, coverImageUrl } = req.body;

    // fallback 처리
    if (!coverImageUrl && bookCoverUrl) coverImageUrl = bookCoverUrl;

    const novel = await Novel.create({
      title,
      description,
      genre,
      tags: Array.isArray(tags) ? tags : tags?.split(',')?.map(t => t.trim()) || [],
      bookCover: bookCoverUrl || '',
      coverImage: coverImageUrl || '',
      isExclusive: isExclusive === true || isExclusive === 'true',
      volumeType: volumeType || 'free',
      ageRating: ageRating || 'all',
      serializationDays: serializationDays || [],
      agreement: agreement === true || agreement === 'true',
      authorId
    });

    res.status(201).json({
      message: '소설이 성공적으로 등록되었습니다.',
      novel,
    });
  } catch (error) {
    console.error('❌ createNovel error:', error);
    res.status(500).json({ error: '소설 등록 중 오류가 발생했습니다.' });
  }
};

// 🔹 소설 수정 (안전하게)
exports.updateNovel = async (req, res) => {
  try {
    const { novelId } = req.params;
    const {
      title, description, genre, tags,
      isExclusive, volumeType, ageRating,
      serializationDays, agreement,
      bookCover, coverImage, status
    } = req.body;

    const userId = req.user.userId;
    const userRole = req.user.role;

    if (!mongoose.Types.ObjectId.isValid(novelId))
      return res.status(400).json({ message: '유효하지 않은 소설 ID입니다.' });

    const novel = await Novel.findById(novelId);
    if (!novel) return res.status(404).json({ message: '소설을 찾을 수 없습니다.' });

    if (novel.authorId !== userId && !['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }

    // 제목 중복 체크 (_id 제외)
    if (title && title !== novel.title) {
      const exists = await Novel.findOne({ title, _id: { $ne: novelId } });
      if (exists) return res.status(400).json({ message: '중복된 소설 제목입니다.' });
      novel.title = title;
    }

    novel.description = description ?? novel.description;
    novel.genre = genre ?? novel.genre;
    novel.isExclusive = isExclusive !== undefined ? isExclusive === 'true' || isExclusive === true : novel.isExclusive;
    novel.volumeType = volumeType ?? novel.volumeType;
    novel.ageRating = ageRating ?? novel.ageRating;
    novel.agreement = agreement !== undefined ? agreement === 'true' || agreement === true : novel.agreement;
    novel.status = status ?? novel.status;

    // 배열 처리 안전하게
    if (tags !== undefined) {
      if (typeof tags === 'string') novel.tags = tags.split(',').map(t => t.trim());
      else if (Array.isArray(tags)) novel.tags = tags.map(t => t.toString().trim());
    }

    if (serializationDays !== undefined) {
      if (typeof serializationDays === 'string') novel.serializationDays = serializationDays.split(',').map(d => d.trim());
      else if (Array.isArray(serializationDays)) novel.serializationDays = serializationDays.map(d => d.toString().trim());
    }

    // 빈 문자열도 허용
    if (bookCover !== undefined) novel.bookCover = bookCover;
    if (coverImage !== undefined) novel.coverImage = coverImage;


    await novel.save();
    res.json({ message: '소설이 수정되었습니다.', novel });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '소설 수정 중 오류가 발생했습니다.' });
  }
};

// 소설 상세 조회 + 조회수 증가
exports.getNovel = async (req, res) => {
  try {
    const { novelId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(novelId))
      return res.status(400).json({ message: '유효하지 않은 소설 ID입니다.' });

    const novel = await Novel.findByIdAndUpdate(novelId, { $inc: { views: 1 } }, { new: true });
    if (!novel) return res.status(404).json({ message: '소설을 찾을 수 없습니다.' });

    let authorName = '작가 미정';
    if (novel.authorId) {
      const user = await User.findByUserId(novel.authorId);
      if (user) authorName = user.nickname;
    }

    res.json({
      ...novel.toObject(),
      authorName
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '소설 조회 중 오류가 발생했습니다.' });
  }
};

// 소설 삭제
exports.deleteNovel = async (req, res) => {
  try {
    const { novelId } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;

    if (!mongoose.Types.ObjectId.isValid(novelId)) {
      return res.status(400).json({ message: '유효하지 않은 소설 ID입니다.' });
    }

    const novel = await Novel.findById(novelId);
    if (!novel) return res.status(404).json({ message: '소설을 찾을 수 없습니다.' });

    if (novel.authorId !== userId && !['admin', 'superadmin'].includes(userRole)) {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }

    // 🔹 이미지 파일 삭제
  // 🔹 이미지 파일 삭제 (상대 경로 사용)
  if (novel.bookCover) {
    const bookCoverPath = path.join(__dirname, '..', novel.bookCover); // replace 불필요
    if (fs.existsSync(bookCoverPath)) fs.unlinkSync(bookCoverPath);
  }

  if (novel.coverImage) {
    const coverImagePath = path.join(__dirname, '..', novel.coverImage);
    if (fs.existsSync(coverImagePath)) fs.unlinkSync(coverImagePath);
  }


    // 🔹 DB 삭제
    await novel.deleteOne();
    await Chapter.deleteMany({ novelId: novel._id });

    res.json({ message: '소설과 관련 회차, 표지 이미지가 삭제되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '소설 삭제 중 오류가 발생했습니다.' });
  }
};


// 작가 통계 조회
exports.getAuthorStats = async (req, res) => {
  try {
    const authorId = req.params.authorId;

    // 1️⃣ 해당 작가 정보 조회
    const author = await User.findByUserId(authorId);
    const authorName = author ? author.nickname : '작가 미정';

    // 2️⃣ 작가 소설 조회
    const novels = await Novel.find({ authorId }).lean();

    // 3️⃣ 각 소설에 authorName 추가
    const novelsWithAuthor = novels.map(novel => ({
      ...novel,
      authorName
    }));

    // 4️⃣ 통계 계산
    const totalNovels = novelsWithAuthor.length;
    const totalViews = novelsWithAuthor.reduce((sum, n) => sum + (n.views || 0), 0);

    res.json({
      stats: { totalNovels, totalViews, totalRevenue: 0, totalSupport: 0 },
      novels: novelsWithAuthor
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '작가 통계를 가져오는 데 실패했습니다.' });
  }
};


// 작가 후원 정보 조회
exports.getAuthorSupport = async (req, res) => {
  try {
    const authorId = req.params.authorId;

    // 실제 DB 후원 컬렉션 조회
    const supports = await SupportModel.find({ authorId }).sort({ createdAt: -1 });
    const totalSupport = supports.reduce((sum, s) => sum + s.amount, 0);

    res.json({ supports, totalSupport });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '작가 후원 정보를 가져오는 데 실패했습니다.' });
  }
};

// 소설 검색 (정렬, 장르 필터, 작가 이름 포함)
exports.searchNovels = async (req, res) => {
  try {
    const { q, sortBy = 'views', genre, page = 1, limit = 20 } = req.query;

    if (!q) {
      return res.status(400).json({ message: '검색어를 입력해주세요.' });
    }

    // 1. 작가 닉네임으로 작가 ID(userId) 찾기 (Sequelize)
    const authors = await User.findAll({
      where: { nickname: { [Op.like]: `%${q}%` } },
      attributes: ['userId']
    });
    const authorUserIds = authors.map(author => author.userId);

    // 2. 기본 검색 조건 (제목, 태그, 작가)
    const baseQuery = {
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } },
        { authorId: { $in: authorUserIds } }
      ]
    };

    // 3. 장르 필터 추가: genre가 있으면 기본 검색 조건에 genre 조건을 추가
    const filter = baseQuery;
    if (genre) {
      filter.genre = { $regex: `^${genre}$`, $options: 'i' };
    }

    // 4. 정렬 기준 설정
    const sortOptions = {};
    if (sortBy === 'createdAt') {
      sortOptions.createdAt = -1; // 신작순
    } else {
      sortOptions.views = -1; // 인기순 (기본값)
    }

    // 5. 최종 쿼리 실행
    const novels = await Novel.find(filter)
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .lean(); // 👈 .lean()을 추가하여 가벼운 객체로 변환

    // 6. 작가 닉네임 수동으로 추가 (MySQL/MongoDB 조인)
    const novelsWithAuthor = await Promise.all(
      novels.map(async (novel) => {
        let authorName = '작가 미정';
        if (novel.authorId) {
          const user = await User.findOne({ where: { userId: novel.authorId } });
          if (user) authorName = user.nickname;
        }
        return { ...novel, authorName };
      })
    );

    res.json(novelsWithAuthor);
  } catch (err) {
    console.error('소설 검색 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};

// 랭킹/정렬된 소설 목록 조회 (장르 필터와 정렬 동시 적용)
exports.getRankedNovels = async (req, res) => {
  try {
    const { sortBy = 'views', genre, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (genre) {
      filter.genre = { $regex: `^${genre}$`, $options: 'i' };
    }

    const sortOptions = {};
    if (sortBy === 'createdAt') {
      sortOptions.createdAt = -1; // 신작순
    } else {
      sortOptions.views = -1; // 인기순
    }

    // DB에서 소설 조회
    const novelsRaw = await Novel.find(filter)
      .sort(sortOptions)
      .skip((page - 1) * parseInt(limit))
      .limit(parseInt(limit))
      .lean(); // lean() 사용 -> 일반 JS 객체

    // 각 소설마다 authorName 추가 (병렬 처리)
    const novels = await Promise.all(
      novelsRaw.map(async (novel) => {
        let authorName = '작가 미정';
        if (novel.authorId) {
          const user = await User.findByUserId(novel.authorId);
          if (user) authorName = user.nickname;
        }
        return { ...novel, authorName };
      })
    );

    const totalCount = await Novel.countDocuments(filter);

    res.json({ novels, totalCount });
  } catch (err) {
    console.error('랭킹 소설 조회 오류:', err);
    res.status(500).json({ message: '서버 오류가 발생했습니다.' });
  }
};
