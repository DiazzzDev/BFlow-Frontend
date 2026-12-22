import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import sitemap from 'vite-plugin-sitemap'
import { tmpdir } from 'node:os'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '')
	const apiTarget = env.VITE_API_URL?.trim()
	return {
	// Keep Vite's optimizer cache off shared workspace mounts; those mounts can
	// reject the atomic directory renames Vite uses while refreshing dependencies.
	cacheDir: path.join(tmpdir(), 'bflow-frontend-vite-cache'),
	server: {
		host: "0.0.0.0",
		watch: {
			usePolling: true,
			interval: 300,
		},
		...(apiTarget ? { proxy: { '/api': { target: apiTarget, changeOrigin: true, secure: true } } } : {}),
	},
	plugins: [
		react(),
		tailwindcss(),
		sitemap({
			hostname: 'https://www.bflow-studio.com',
			dynamicRoutes: ['/', '/terms', '/privacy', '/cookies'],
			exclude: ['/app/**', '/auth/**'],
			robots: [{ userAgent: '*', disallow: ['/app/', '/auth/'], allow: ['/'] }],
			generateRobotsTxt: false,
			changefreq: 'weekly',
			priority: 0.8,
		}),
	],
	resolve: {
		dedupe: ['react', 'react-dom'],
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
}
})
 