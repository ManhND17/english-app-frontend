import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Backend application.yaml cho phép FRONTEND_URL=http://localhost:3000 mặc định.
export default defineConfig({
    plugins: [react()],
    server: {
        port: 3000,
        proxy: {
            '/api': {
                target: 'https://english-app-backend-fvhdetejdng4aceg.japaneast-01.azurewebsites.net',
                changeOrigin: true,
                secure: false,
            },
        },
    },
});
