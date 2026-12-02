import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 화면은 5174번에서 뜨고, /api 로 가는 요청은 백엔드(4000번)로 넘긴다.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { '/api': 'http://localhost:4000' },
  },
})
