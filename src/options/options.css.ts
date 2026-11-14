import { globalStyle, style } from '@vanilla-extract/css';

globalStyle(':root', {
	vars: {
		'--background-color-box': 'light-dark(#ffffff, #23222b)',
		'--in-content-page-color': 'light-dark(rgb(21, 20, 26), rgb(251, 251, 254))',
		'--link-color': 'light-dark(#0060df, #00ddff)',
		'--link-color-active': 'light-dark(#054096, #aaf2ff)',
		'--link-color-hover': 'light-dark(#0250bb, #80ebff)',
	},
});

globalStyle('html', { font: 'menu' });

globalStyle('body', {
	background: 'var(--background-color-box)',
	color: 'var(--in-content-page-color)',
	margin: 0,
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'flex-start',
});

globalStyle('h3', {
	fontSize: '1rem',
	fontWeight: 'bold',
	marginTop: 16,
	marginBottom: 8,
});

globalStyle('input[type="checkbox"]', { margin: '0 4px 0 0' });
globalStyle('a', { color: 'var(--link-color)' });
globalStyle('a:hover', { color: 'var(--link-color-hover)' });
globalStyle('a:active', {
	color: 'var(--link-color-active)',
	textDecoration: 'none',
});

export const dynamicIconLabel = style({
	display: 'flex',
	alignItems: 'center',
	gap: 6,
	cursor: 'pointer',
});
