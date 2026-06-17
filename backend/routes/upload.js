// routes/upload.js
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// uploads 폴더 없으면 생성
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// 파일 저장 설정
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // 파일 타입에 따라 다른 폴더로 저장
    let folder = uploadDir;

    if (file.mimetype.startsWith('image/')) folder = path.join(uploadDir, 'images');
    else if (file.mimetype.startsWith('audio/')) folder = path.join(uploadDir, 'bgm');

    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });

    cb(null, folder);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);

    // 타임스탬프 + 6자리 랜덤 숫자
    const uniqueName = `${Date.now()}-${Math.floor(Math.random() * 1000000)}${ext}`;
    
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });

// ✅ 이미지 업로드
router.post('/image', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: '이미지 파일이 없습니다.' });
  const url = `/uploads/images/${req.file.filename}`;
  res.json({ url });
});

// ✅ BGM 업로드
router.post('/bgm', upload.single('bgm'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'BGM 파일이 없습니다.' });
  const url = `/uploads/bgm/${req.file.filename}`;
  res.json({ url });
});

// ✅ 이미지/BGM 공용 삭제
router.delete('/delete-file', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: '삭제할 파일 URL이 없습니다.' });

    // URL에서 uploads 이하 경로 추출
    // 예: http://localhost:4000/uploads/images/abc.png → /images/abc.png
    const relativePath = url.split('uploads')[1];
    const filePath = path.join(__dirname, '..', 'uploads', relativePath);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`✅ 파일 삭제 완료: ${filePath}`);
      return res.json({ success: true });
    } else {
      console.warn(`⚠️ 파일을 찾을 수 없음: ${filePath}`);
      return res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
    }
  } catch (error) {
    console.error('❌ 파일 삭제 오류:', error);
    res.status(500).json({ message: '파일 삭제 실패' });
  }
});

module.exports = router;
