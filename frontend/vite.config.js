import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/', // 빌드 후 S3/CloudFront에서 상대경로로 로드
})
