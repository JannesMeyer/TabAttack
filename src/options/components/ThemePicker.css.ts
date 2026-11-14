import { style } from '@vanilla-extract/css';

export const themeGrid = style({
	display: 'grid',
	gridTemplateColumns: 'repeat(4, 1fr)',
	gap: 8,
});

export const themeButton = style({
	position: 'relative',
	borderRadius: 16,
	border: 'none',
	cursor: 'pointer',
	padding: 12,
});

export const selectedThemeIndicator = style({
	position: 'absolute',
	top: -2,
	right: -2,
	width: 18,
	height: 18,
	borderRadius: '50%',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	backgroundColor: '#0b57d0',
	color: '#ffffff',
	border: '2px solid light-dark(#ffffff, #282a2d)',
	boxShadow: '0 1px 3px rgba(0, 0, 0, 0.25)',
});
