import { globalStyle, style } from '@vanilla-extract/css';

import { active, favicon, selectionCount, tab, title } from '../popup.css';

export const discarded = style({});

export const attention = style({});

export const windowIndicator = style({});

export const selected = style({});

export const pinned = style({});

export const audible = style({});

export const audibleToggle = style({ display: 'flex' });

globalStyle(`button.${tab}`, {
	width: '100%',
	backgroundColor: 'transparent',
	border: 0,
	color: 'inherit',
	font: 'inherit',
});

globalStyle(`.${tab} > *`, {
	pointerEvents: 'none',
});

globalStyle(`.${tab}:hover`, {
	backgroundColor: 'hsla(0, 0%, 50%, 0.15)',
});

globalStyle(`.${tab}.${active}`, {
	backgroundColor: 'hsla(0, 0%, 50%, 0.2)',
});

globalStyle(`.${tab}.${active}:focus-visible`, {
	outlineColor: 'var(--accent-color-text)',
});

globalStyle(`.${tab}.${discarded}`, {
	color: 'color-mix(in srgb, currentColor 80%, transparent)',
});

globalStyle(`.${tab}.${attention}`, {
	backgroundColor: 'red',
});

globalStyle(`.${tab}:focus-visible`, {
	backgroundColor: 'var(--accent-color)',
	color: 'var(--accent-color-text)',
	outline: 'none',
});

globalStyle(`.${tab} .${favicon}`, {
	flexShrink: '0',
	display: 'block',
	width: '16px',
	height: '16px',
});

globalStyle(`.${tab} .${title}`, {
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
});

globalStyle(`.${tab} .${selectionCount}`, {
	fontSize: '11px',
	fontWeight: '600',
	lineHeight: '1',
	padding: '2px 6px',
	borderRadius: '10px',
	backgroundColor: 'light-dark(#0060df, #3880ff)',
	color: '#ffffff',
	marginLeft: 'auto',
	flexShrink: '0',
});

globalStyle(`.${tab} .${windowIndicator}`, {
	marginLeft: 'auto',
	flexShrink: '0',
	display: 'flex',
	alignItems: 'center',
	opacity: '0.35',
});

export const closeButton = style({
	position: 'absolute',
	insetInlineEnd: 16,
	top: '50%',
	transform: 'translateY(-50%)',
	width: 24,
	height: 24,
	opacity: 0,
	pointerEvents: 'none',
	selectors: {
		[`${tab}:hover > &`]: { opacity: 1, pointerEvents: 'auto' },
	},
});
