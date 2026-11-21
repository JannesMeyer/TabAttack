import { style } from '@vanilla-extract/css';

export const target = style({
	display: 'inline-grid',
	alignItems: 'center',
});

export const face = style({
	display: 'grid',
	placeItems: 'center',
	height: 19,
	border: '1px solid #a29e98',
	borderBottomWidth: 3,
	borderRadius: 4,
	background: '#f3f1ec',
	color: '#36312d',
	font: 'bold 10px monospace',
	transition: 'transform 70ms ease-out, border-bottom-width 70ms ease-out',
	selectors: {
		[`${target}:active:hover &`]: {
			transform: 'translateY(2px)',
			borderBottomWidth: 1,
		},
	},
	'@media': {
		'(prefers-reduced-motion: reduce)': { transition: 'none' },
	},
});
