// controllers/aiController.js
const Replicate = require('replicate');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const axios = require('axios');
const AiGeneratedImage = require('../models/AiGeneratedImage');
const AiGeneratedBgm = require('../models/AiGeneratedBgm');

// Replicate 클라이언트 초기화
const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });

// --- 경로 설정 ---
const IMAGE_UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'images');
const BGM_UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'bgm');

// Google Imagen-4 API 호출 및 파일 저장 (기존 코드)
const callGoogleImageAPI = async (prompt) => {
  try {
    console.log(`[AI] Replicate (google/imagen-4) 호출 시작: "${prompt}"`);
    const MODEL_ID = "google/imagen-4";
    const input = {
      prompt: `A professional, high-quality photograph of: ${prompt}`,
      aspect_ratio: "1:1",
      safety_filter_level: "block_medium_and_above"
    };

    const outputStream = await replicate.run(MODEL_ID, { input });
    console.log('[AI] Replicate 생성 완료: ReadableStream을 받았습니다.');

    const filename = `ai_image_${Date.now()}.jpg`;
    const imagePath = path.join(IMAGE_UPLOAD_DIR, filename);
    
    if (!fs.existsSync(IMAGE_UPLOAD_DIR)) {
      fs.mkdirSync(IMAGE_UPLOAD_DIR, { recursive: true });
    }

    const fileStream = fs.createWriteStream(imagePath);
    const reader = outputStream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      fileStream.write(value);
    }
    fileStream.end();
    await new Promise((resolve, reject) => {
      fileStream.on('finish', resolve);
      fileStream.on('error', reject);
    });

    console.log(`[AI] 이미지 파일 저장 완료: ${imagePath}`);
    return `/uploads/images/${filename}`; 
  } catch (error) {
    let errorMessage = '이미지 생성에 실패했습니다. (Replicate API 오류)';
    if (error.response && error.response.data && error.response.data.detail) {
      errorMessage = `Replicate 오류: ${error.response.data.detail}`;
    } else {
      errorMessage = error.message;
    }
    console.error('Google Imagen (Replicate) API 오류:', errorMessage);
    throw new Error(errorMessage);
  }
};

// --- 👇 2. [수정] Aiva API 대신 meta/musicgen 호출 ---
const callMusicGenAPI = async (prompt) => {
  try {
    console.log(`[AI] Replicate (meta/musicgen) 호출 시작: "${prompt}"`);
    
    // MusicGen 모델 ID
    const MUSICGEN_MODEL = "meta/musicgen:671ac645ce5e552cc63a54a2bbff63fcf798043055d2dac5fc9e36a837eedcfb";
    
    const output = await replicate.run(
      MUSICGEN_MODEL,
      {
        input: {
          model_version: "stereo-melody-large", // BGM에 적합한 고품질 스테레오 모델
          prompt: `cinematic, background music, ${prompt}`, // BGM임을 명시
          duration: 30, // 생성할 음악의 길이 (초) - 최대 30초
          output_format: "mp3" // mp3 파일로 받기
        }
      }
    );
    
    console.log('[AI] MusicGen 생성 완료:', output);
    // output은 생성된 mp3 파일의 URL입니다.
    return output; 

  } catch (error) {
    console.error('MusicGen (Replicate) API 오류:', error.message);
    throw new Error('BGM 생성에 실패했습니다.');
  }
};

// --- 컨트롤러 함수들 ---
exports.generateImage = async (req, res) => {
  try {
    const { prompt } = req.body;
    const authorId = req.user.userId; // 👈 1. 로그인한 사용자 ID 가져오기

    if (!prompt) {
      return res.status(400).json({ message: '이미지 프롬프트를 입력해주세요.' });
    }

    const imageUrl = await callGoogleImageAPI(prompt); // 2. 이미지 생성 (예: /uploads/images/file.jpg)

    // 3. 생성된 이미지 정보를 MongoDB에 저장
    await AiGeneratedImage.create({
      filename: path.basename(imageUrl),
      path: imageUrl,
      prompt: prompt,
      authorId: authorId // 👈 4. 생성자 ID 기록
    });

    res.json({ message: '이미지 생성이 완료되었습니다.', imageUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.generateBgm = async (req, res) => {
  try {
    const { prompt } = req.body;
    const authorId = req.user.userId;

    if (!prompt) return res.status(400).json({ message: 'BGM 프롬프트를 입력해주세요.' });

    // 1. MusicGen 호출
    const bgmUrlFromReplicate = await callMusicGenAPI(prompt);

    // 2. 서버에 mp3 다운로드
    const response = await axios.get(bgmUrlFromReplicate, { responseType: 'arraybuffer' });
    const filename = `ai_bgm_${Date.now()}.mp3`;
    const filePath = path.join(BGM_UPLOAD_DIR, filename);

    if (!fs.existsSync(BGM_UPLOAD_DIR)) fs.mkdirSync(BGM_UPLOAD_DIR, { recursive: true });
    await fsp.writeFile(filePath, response.data);

    // 3. DB에 저장
    await AiGeneratedBgm.create({
      filename,
      path: `/uploads/bgm/${filename}`,
      prompt,
      authorId
    });

    // 4. 프론트로 반환
    res.json({ message: 'BGM 생성이 완료되었습니다.', bgmUrl: `/uploads/bgm/${filename}` });

  } catch (err) {
    console.error('BGM 생성 오류:', err);
    res.status(500).json({ message: 'BGM 생성에 실패했습니다.' });
  }
};


// --- 이미지 목록 조회 ---
exports.listGeneratedImages = async (req, res) => {
  try {
    const authorId = req.user.userId; // 👈 로그인한 사용자 ID

    // 5. DB에서 '내'가 만든 이미지 목록만 검색 (최신순)
    const images = await AiGeneratedImage.find({ authorId: authorId })
                                         .sort({ createdAt: -1 });
    
    // 6. 파일 경로만 배열로 반환
    const imagePaths = images.map(img => img.path);
    res.json(imagePaths);
    
  } catch (err) {
    console.error('AI 이미지 목록 조회 오류:', err);
    res.status(500).json({ message: '이미지 목록을 불러오는 데 실패했습니다.' });
  }
};

// --- 이미지 삭제 ---
exports.deleteGeneratedImage = async (req, res) => {
  try {
    const { filename } = req.body;
    const authorId = req.user.userId; // 👈 로그인한 사용자 ID
    
    const safeFilename = path.basename(filename);
    if (!filename || safeFilename !== filename) {
      return res.status(400).json({ message: '유효하지 않은 파일 이름입니다.' });
    }

    // 7. DB에서 이미지 정보 찾기
    const imageRecord = await AiGeneratedImage.findOne({ filename: safeFilename });

    if (!imageRecord) {
      return res.status(404).json({ message: '삭제할 파일의 DB 정보를 찾을 수 없습니다.' });
    }

    // 8. 🚨 [핵심] 이미지 소유권 확인
    if (imageRecord.authorId !== authorId) {
      return res.status(403).json({ message: '본인이 생성한 이미지만 삭제할 수 있습니다.' });
    }

    // 9. 소유권이 확인되면 파일 및 DB에서 삭제
    const imagePath = path.join(IMAGE_UPLOAD_DIR, safeFilename);
    if (fs.existsSync(imagePath)) {
      await fsp.unlink(imagePath);
    }
    await imageRecord.deleteOne(); // DB에서 정보 삭제

    res.json({ message: '이미지가 성공적으로 삭제되었습니다.' });
  } catch (err) {
    console.error('AI 이미지 삭제 오류:', err);
    res.status(500).json({ message: '이미지 삭제에 실패했습니다.' });
  }
};

// --- 👇 [신규] 이미지 다운로드 전용 API ---
exports.downloadImage = (req, res) => { // 👈 async가 필요 없습니다.
  try {
    const { filename } = req.query;
    
    // 1. 사용자 ID(authorId)를 확인하는 로직을 모두 제거합니다.
    
    const safeFilename = path.basename(filename);
    if (!filename || safeFilename !== filename) {
      return res.status(400).json({ message: '유효하지 않은 파일 이름입니다.' });
    }

    const imagePath = path.join(IMAGE_UPLOAD_DIR, safeFilename);

    if (fs.existsSync(imagePath)) {
      // 2. DB에서 소유권을 확인할 필요 없이, 파일이 존재하면 즉시 다운로드시킵니다.
      res.download(imagePath, safeFilename, (err) => {
        if (err) {
          console.error('파일 다운로드 중 오류:', err);
          res.status(500).json({ message: '파일을 다운로드할 수 없습니다.' });
        }
      });
    } else {
      res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
    }
  } catch (err) {
    console.error('AI 이미지 다운로드 오류:', err);
    res.status(500).json({ message: '파일 다운로드에 실패했습니다.' });
  }
};

// --- 👇 [신규] 생성된 '내' BGM 목록 반환 ---
exports.listGeneratedBgms = async (req, res) => {
  try {
    const authorId = req.user.userId;
    const bgms = await AiGeneratedBgm.find({ authorId: authorId })
                                      .sort({ createdAt: -1 });
    const bgmPaths = bgms.map(bgm => bgm.path);
    res.json(bgmPaths);
  } catch (err) {
    console.error('AI BGM 목록 조회 오류:', err);
    res.status(500).json({ message: 'BGM 목록을 불러오는 데 실패했습니다.' });
  }
};

// --- 👇 [신규] 특정 AI BGM 삭제 (소유권 확인) ---
exports.deleteGeneratedBgm = async (req, res) => {
  try {
    const { filename } = req.body;
    const authorId = req.user.userId;
    const safeFilename = path.basename(filename);
    if (!filename || safeFilename !== filename) {
      return res.status(400).json({ message: '유효하지 않은 파일 이름입니다.' });
    }
    const bgmRecord = await AiGeneratedBgm.findOne({ filename: safeFilename });
    if (!bgmRecord) {
      return res.status(404).json({ message: '삭제할 파일의 DB 정보를 찾을 수 없습니다.' });
    }
    if (bgmRecord.authorId !== authorId) {
      return res.status(403).json({ message: '본인이 생성한 BGM만 삭제할 수 있습니다.' });
    }
    const bgmPath = path.join(BGM_UPLOAD_DIR, safeFilename);
    if (fs.existsSync(bgmPath)) {
      await fsp.unlink(bgmPath);
    }
    await bgmRecord.deleteOne();
    res.json({ message: 'BGM이 성공적으로 삭제되었습니다.' });
  } catch (err) {
    console.error('AI BGM 삭제 오류:', err);
    res.status(500).json({ message: 'BGM 삭제에 실패했습니다.' });
  }
};

// --- 👇 [신규] BGM 다운로드 전용 API (인증 없음) ---
exports.downloadBgm = (req, res) => {
  try {
    const { filename } = req.query;
    const safeFilename = path.basename(filename);
    if (!filename || safeFilename !== filename) {
      return res.status(400).json({ message: '유효하지 않은 파일 이름입니다.' });
    }
    const bgmPath = path.join(BGM_UPLOAD_DIR, safeFilename);
    if (fs.existsSync(bgmPath)) {
      res.download(bgmPath, safeFilename);
    } else {
      res.status(404).json({ message: '파일을 찾을 수 없습니다.' });
    }
  } catch (err) {
    console.error('AI BGM 다운로드 오류:', err);
    res.status(500).json({ message: '파일 다운로드에 실패했습니다.' });
  }
};