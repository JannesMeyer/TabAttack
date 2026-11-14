// Component classes are exported for typed JSX and imperative DOM references.
import { globalStyle, style } from '@vanilla-extract/css';

export const defaultPage = style({});

export const popup = style({});

export const activeWindow = style({
	paddingBottom: 'var(--margin-y)',
	overflowY: 'auto',
	overflowX: 'clip',
	contain: 'layout',
});

export const tab = style({
	position: 'relative',
	display: 'flex',
	alignItems: 'center',
	gap: '8px',
	padding: '7px',
	paddingLeft: '9px',
	cursor: 'default',
	transform: 'translate3d(0, 0, 0)',
	transition: 'transform 120ms cubic-bezier(0.2, 0, 0, 1)',
	willChange: 'transform',
	backfaceVisibility: 'hidden',
});

export const ghost = style({});

export const active = style({});

export const favicon = style({});

export const title = style({});

export const selectionCount = style({});

globalStyle(`:root`, {
	colorScheme: 'light dark',
	font: 'menu',
	backgroundColor: 'var(--main-background, initial)',
	color: 'var(--main-text, initial)',
	vars: {
		'--accent-color': 'AccentColor',
		'--accent-color-text': 'AccentColorText',
	},
});

globalStyle(`:root.${defaultPage}`, {
	vars: {
		'--margin-y': '30px',
		'--margin-x': '30px',
	},
});

globalStyle(`html`, {
	boxSizing: 'border-box',
});

globalStyle(`*, *:before, *:after`, {
	boxSizing: 'inherit',
});

globalStyle(`a`, {
	color: 'inherit',
	textDecoration: 'none',
});

globalStyle(`html, body, main`, {
	height: '100%',
});

globalStyle(`:root.${popup}`, {
	height: 'auto',
});

globalStyle(`:root.${popup} body`, {
	width: '380px',
});

globalStyle(`body`, {
	margin: '0',
	userSelect: 'none',
});

globalStyle(`main`, {
	display: 'flex',
	flexDirection: 'column',
	width: 'min(100%, max(500px, 60%))',
	marginInline: 'auto',
});

globalStyle(`input[type='search']`, {
	font: 'inherit',
	color: 'inherit',
	background: 'none',
	border: 'none',
});
