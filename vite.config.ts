import { resolve } from 'node:path';

import { patchCssModules } from 'vite-css-modules';
import { defineConfig } from 'vite-plus';

export default defineConfig(({ mode }) => ({
	fmt: {
		useTabs: true,
		singleQuote: true,
		printWidth: 150,
		arrowParens: 'avoid',
		ignorePatterns: ['fixtures'],
		sortImports: true,
	},
	lint: {
		jsPlugins: [{ name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' }],
		rules: { curly: 'error', 'vite-plus/prefer-vite-plus-imports': 'error' },
		options: { typeAware: true, typeCheck: true },
	},
	root: resolve(import.meta.dirname, 'src'),
	base: './',
	publicDir: false,
	plugins: [patchCssModules({ generateSourceTypes: true, declarationMap: true, exportMode: 'default' })],
	test: {
		server: {
			deps: {
				// This package uses extensionless ESM imports that need Vite resolution.
				inline: ['@material/material-color-utilities'],
			},
		},
	},
	build: {
		outDir: resolve(import.meta.dirname, 'dist'),
		// Static icons, translations, and the manifest are maintained in dist.
		emptyOutDir: false,
		minify: mode === 'production',
		// Preserve native light-dark() values
		cssTarget: ['chrome123', 'firefox120', 'safari17.5'],
		modulePreload: false,
		rolldownOptions: {
			input: {
				newtab: resolve(import.meta.dirname, 'src/newtab.html'),
				options: resolve(import.meta.dirname, 'src/options.html'),
				background: resolve(import.meta.dirname, 'src/background.ts'),
			},
			external: [/^chrome:/],
			output: {
				entryFileNames: '[name].js',
				chunkFileNames: 'assets/[name]-[hash].js',
				assetFileNames: 'assets/[name]-[hash][extname]',
			},
		},
	},
}));
