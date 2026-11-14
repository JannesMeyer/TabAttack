import { globalStyle, style } from '@vanilla-extract/css';

export const search = style({
	position: 'relative',
});

globalStyle(`.${search} input`, {
	width: '100%',
	paddingLeft: '32px',
	outline: 'none',
	lineHeight: '3.5',
});

globalStyle(`.${search} input:focus-visible`, {
	'@media': {
		'(min-width: 500px)': {
			outline: '1px solid var(--accent-color)',
		},
	},
});

globalStyle(`.${search} input::placeholder`, {
	color: 'color-mix(in srgb, currentColor 54%, transparent)',
});

globalStyle(`.${search}::after`, {
	pointerEvents: 'none',
	content: "''",
	background: 'color-mix(in srgb, currentColor 54%, transparent)',
	display: 'block',
	mask:
		"url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'><path d='M11.354,10.646l-0.707.707L7.295,8A4.483,4.483,0,1,1,9,4.5,4.458,4.458,0,0,1,8,7.295ZM4.5,1A3.5,3.5,0,1,0,8,4.5,3.5,3.5,0,0,0,4.5,1Z'/></svg>\")\n\t\tno-repeat",
	width: '12px',
	height: '12px',
	position: 'absolute',
	top: '50%',
	transform: 'translate(12px, -50%)',
});
