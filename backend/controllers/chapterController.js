const Chapter = require('../models/Chapter');
const Novel = require('../models/Novel');
const User = require('../models/User');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// 회차 목록 조회 (특정 소설의 모든 회차)
exports.listChapters = async (req, res) => {
  try {
    const { novelId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(novelId)) {
      return res.status(400).json({ message: '유효하지 않은 소설 ID입니다.' });
    }

    const chapters = await Chapter.find({ novelId }).sort({ createdAt: 1 });
    res.json(chapters);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '회차 목록 조회 중 오류가 발생했습니다.' });
  }
};

// 회차 상세 조회 (유료 접근 제한 포함) ← 이거 고치면 됨!
exports.getChapter = async (req, res) => {
  try {
    const { chapterId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ message: '유효하지 않은 회차 ID입니다.' });
    }

    const chapter = await Chapter.findById(chapterId).populate('novelId', 'authorId');
    if (!chapter) return res.status(404).json({ message: '회차를 찾을 수 없습니다.' });

    // 유료 회차 접근 제한
    if (!chapter.isFree) {
      if (!req.user) {
        return res.status(401).json({ message: '로그인이 필요합니다.' });
      }

      // 작가 본인인지 확인 (MongoDB의 novelId.authorId와 비교)
      const isAuthor = String(req.user.userId) === String(chapter.novelId.authorId);
      const isAdmin = ['admin', 'superadmin'].includes(req.user.role);

      // 여기서 MySQL에서 진짜 구독 상태 확인!!
      const mysqlUser = await User.findOne({ 
        where: { userId: req.user.userId } 
      });

      const isSubscribed = mysqlUser?.isSubscribed || false;

      if (!isSubscribed && !isAuthor && !isAdmin) {
        return res.status(403).json({ 
          message: '유료 회차입니다. 구독 후 이용해주세요.' 
        });
      }
    }

    // 조회수 증가
    chapter.views += 1;
    await chapter.save();

    res.json(chapter);
  } catch (err) {
    console.error('회차 조회 오류:', err);
    res.status(500).json({ message: '서버 오류' });
  }
};


// 회차 생성 (작가 권한 필요)
exports.createChapter = async (req, res) => {
  try {
    const { novelId } = req.params;
    const { title, content, images, fontStyle, isFree, bgm } = req.body;
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(novelId)) {
      return res.status(400).json({ message: '유효하지 않은 소설 ID입니다.' });
    }

    const novel = await Novel.findById(novelId);
    if (!novel) return res.status(404).json({ message: '소설을 찾을 수 없습니다.' });

    if (novel.authorId !== userId && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }

    const chapter = new Chapter({
      novelId,
      title,
      content,
      images: images || [],
      fontStyle: fontStyle || '',
      isFree: isFree || false,
      bgm: bgm || '',
      authorId: userId,
    });

    await chapter.save();
    res.status(201).json({ message: '회차가 생성되었습니다.', chapter });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '회차 생성 중 오류가 발생했습니다.' });
  }
};


// 🔹 회차 수정 (작가 또는 관리자 권한 필요)
exports.updateChapter = async (req, res) => {
  try {
    const { chapterId } = req.params;
    const { title, content, images, fontStyle, isFree, bgm } = req.body;
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ message: '유효하지 않은 회차 ID입니다.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) return res.status(404).json({ message: '회차를 찾을 수 없습니다.' });

    const novel = await Novel.findById(chapter.novelId);
    if (!novel) return res.status(404).json({ message: '관련 소설을 찾을 수 없습니다.' });

    if (novel.authorId !== userId && !['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }

    // 🔹 이전 이미지 삭제 필요 시
    if (images) {
      if (chapter.images && chapter.images.length > 0) {
        chapter.images.forEach(imgUrl => {
          try {
            const filePath = path.join(__dirname, '..', imgUrl); // 상대경로 기준
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          } catch (err) {
            console.warn(`이미지 삭제 실패: ${imgUrl}`, err);
          }
        });
      }
    }

    // 🔹 이전 BGM 삭제 필요 시
    if (bgm && chapter.bgm) {
      try {
        const filePath = path.join(__dirname, '..', chapter.bgm);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (err) {
        console.warn(`BGM 삭제 실패: ${chapter.bgm}`, err);
      }
    }

    // 데이터 업데이트
    chapter.title = title || chapter.title;
    chapter.content = content || chapter.content;
    chapter.images = images || chapter.images;
    chapter.fontStyle = fontStyle || chapter.fontStyle;
    chapter.isFree = typeof isFree === 'boolean' ? isFree : chapter.isFree;
    chapter.bgm = typeof bgm === 'string' ? bgm : chapter.bgm;

    await chapter.save();
    res.json({ message: '회차가 수정되었습니다.', chapter });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '회차 수정 중 오류가 발생했습니다.' });
  }
};

// 🔹 회차 삭제 (작가 또는 관리자 권한 필요, 이미지/BGM 삭제 포함)
exports.deleteChapter = async (req, res) => {
  try {
    const { chapterId } = req.params;
    const userId = req.user.userId;

    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ message: '유효하지 않은 회차 ID입니다.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) return res.status(404).json({ message: '회차를 찾을 수 없습니다.' });

    const novel = await Novel.findById(chapter.novelId);
    if (!novel) return res.status(404).json({ message: '관련 소설을 찾을 수 없습니다.' });

    if (novel.authorId !== userId && !['admin', 'superadmin'].includes(req.user.role)) {
      return res.status(403).json({ message: '권한이 없습니다.' });
    }

    // 🔹 이미지 삭제
    if (chapter.images && chapter.images.length > 0) {
      chapter.images.forEach(imgUrl => {
        try {
          const filePath = path.join(__dirname, '..', imgUrl); // 상대경로 기준
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (err) {
          console.warn(`이미지 삭제 실패: ${imgUrl}`, err);
        }
      });
    }

    // 🔹 BGM 삭제
    if (chapter.bgm) {
      try {
        const filePath = path.join(__dirname, '..', chapter.bgm);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch (err) {
        console.warn(`BGM 삭제 실패: ${chapter.bgm}`, err);
      }
    }

    await chapter.deleteOne();
    res.json({ message: '회차와 관련 파일이 삭제되었습니다.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '회차 삭제 중 오류가 발생했습니다.' });
  }
};



// 이전/다음 회차 조회 (해당 회차 기준)
exports.getPrevNextChapter = async (req, res) => {
  try {
    const { chapterId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(chapterId)) {
      return res.status(400).json({ message: '유효하지 않은 회차 ID입니다.' });
    }

    const chapter = await Chapter.findById(chapterId);
    if (!chapter) return res.status(404).json({ message: '회차를 찾을 수 없습니다.' });

    // 같은 소설 내 회차들 생성일 기준으로 정렬
    const chapters = await Chapter.find({ novelId: chapter.novelId }).sort({ createdAt: 1 });
    const idx = chapters.findIndex((ch) => ch._id.equals(chapter._id));

    const prevChapter = idx > 0 ? chapters[idx - 1] : null;
    const nextChapter = idx < chapters.length - 1 ? chapters[idx + 1] : null;

    res.json({ prevChapter, nextChapter });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: '이전/다음 회차 조회 중 오류가 발생했습니다.' });
  }
};
