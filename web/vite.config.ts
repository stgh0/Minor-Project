import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const release=process.env.VERCEL_GIT_COMMIT_SHA||process.env.RENDER_GIT_COMMIT||`build-${Date.now()}`;
export default defineConfig({
  define:{'import.meta.env.VITE_APP_RELEASE':JSON.stringify(release)},
  plugins:[react(),{name:'salesvision-release',generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({version:release})});}}],
  server:{proxy:{'/api':'http://127.0.0.1:8000'}},
  build:{outDir:'dist',emptyOutDir:true},
});
