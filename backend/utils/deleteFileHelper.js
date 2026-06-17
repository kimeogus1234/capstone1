// utils/deleteFileHelper.js
const fs = require('fs');
const path = require('path');
const { S3Client, DeleteObjectCommand } = require('@aws-sdk/client-s3');

// =========================
// AWS S3 설정 (v3)
// =========================
const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// 🔹 S3 파일 삭제
async function deleteS3File(fileKey) {
  const params = {
    Bucket: process.env.AWS_S3_BUCKET_NAME,
    Key: fileKey,
  };
  try {
    await s3.send(new DeleteObjectCommand(params));
    console.log(`S3 파일 삭제 성공: ${fileKey}`);
  } catch (err) {
    console.error(`S3 파일 삭제 실패: ${fileKey}`, err);
  }
}

// 🔹 로컬 + S3 통합 파일 삭제
async function deleteFile(fileUrl, type = 'image') {
  if (!fileUrl) return;

  if (fileUrl.startsWith('http')) {
    // S3 URL 예시: https://bucket-name.s3.region.amazonaws.com/images/example.jpg
    const urlParts = fileUrl.split('/');
    const key = urlParts.slice(-2).join('/'); // S3 Key 추출
    await deleteS3File(key);
  } else {
    // 로컬 파일
    const filePath = path.join(__dirname, '..', 'uploads', fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`로컬 파일 삭제 성공: ${filePath}`);
    } else {
      console.log(`파일이 존재하지 않습니다: ${filePath}`);
    }
  }
}

module.exports = { deleteFile };
