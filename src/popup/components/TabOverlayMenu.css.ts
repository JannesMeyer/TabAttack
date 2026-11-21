import { globalStyle, keyframes, style } from '@vanilla-extract/css';

import { favicon, title } from '../popup.css';

const tabOverlayFadeIn = keyframes({
	from: {
		opacity: '0',
	},
	to: {
		opacity: '1',
	},
});

const tabOverlayScaleIn = keyframes({
	from: {
		opacity: '0',
		transform: 'scale(0.95)',
	},
	to: {
		opacity: '1',
		transform: 'scale(1)',
	},
});

export const tabOverlay = style({
	position: 'fixed',
	inset: '0',
	zIndex: '1000',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	backgroundColor: 'rgba(0, 0, 0, 0.45)',
	backdropFilter: 'blur(4px)',
	animation: `${tabOverlayFadeIn} 120ms ease-out`,
});

export const tabOverlayCard = style({
	backgroundColor: 'Canvas',
	color: 'CanvasText',
	border: '1px solid color-mix(in srgb, currentColor 18%, transparent)',
	borderRadius: '8px',
	boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
	minWidth: '220px',
	maxWidth: 'min(340px, 90vw)',
	padding: '6px',
	display: 'flex',
	flexDirection: 'column',
	gap: '2px',
	animation: `${tabOverlayScaleIn} 120ms cubic-bezier(0.16, 1, 0.3, 1)`,
});

export const tabOverlayHeader = style({
	display: 'flex',
	alignItems: 'center',
	gap: '8px',
	padding: '8px 10px',
	minWidth: '0',
});

export const tabOverlayHeaderText = style({});

export const url = style({});

export const tabOverlayHeaderButton = style({});

export const tabOverlayItem = style({
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'space-between',
	gap: '8px',
	width: '100%',
	padding: '8px 12px',
	borderRadius: '6px',
	border: 'none',
	background: 'none',
	font: 'inherit',
	fontSize: '13px',
	color: 'inherit',
	textAlign: 'left',
	cursor: 'pointer',
	userSelect: 'none',
	transition: 'background-color 80ms ease, color 80ms ease',
});

export const danger = style({});

export const tabOverlaySubmenuHeader = style({
	display: 'flex',
	alignItems: 'center',
	gap: '6px',
	padding: '4px 6px 6px',
	borderBottom: '1px solid color-mix(in srgb, currentColor 12%, transparent)',
	marginBottom: '4px',
});

export const tabOverlayBackBtn = style({
	background: 'none',
	border: 'none',
	padding: '4px 6px',
	borderRadius: '4px',
	font: 'inherit',
	fontSize: '12px',
	color: 'inherit',
	cursor: 'pointer',
	display: 'flex',
	alignItems: 'center',
	gap: '4px',
	opacity: '0.8',
});

globalStyle(`.${tabOverlayHeader} .${favicon}`, {
	width: '32px',
	height: '32px',
	flexShrink: '0',
	display: 'block',
});

globalStyle(`.${tabOverlayHeader} .${tabOverlayHeaderText}`, {
	display: 'flex',
	flexDirection: 'column',
	gap: '4px',
	minWidth: '0',
	overflow: 'hidden',
});

globalStyle(`.${tabOverlayHeader} .${title}`, {
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	fontWeight: '600',
	fontSize: '13px',
});

globalStyle(`.${tabOverlayHeader} .${url}`, {
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
	fontSize: '11px',
	opacity: '0.6',
});

globalStyle(`.${tabOverlayHeader}.${tabOverlayHeaderButton}`, {
	width: '100%',
	border: 'none',
	borderRadius: '6px',
	background: 'none',
	font: 'inherit',
	color: 'inherit',
	textAlign: 'left',
	cursor: 'pointer',
	userSelect: 'none',
	transition: 'background-color 80ms ease, color 80ms ease',
});

globalStyle(`.${tabOverlayHeader}.${tabOverlayHeaderButton}:hover, .${tabOverlayHeader}.${tabOverlayHeaderButton}:focus-visible`, {
	backgroundColor: 'var(--accent-color)',
	color: 'var(--accent-color-text)',
	outline: 'none',
});

globalStyle(`.${tabOverlayHeader}.${tabOverlayHeaderButton}:hover .${url}, .${tabOverlayHeader}.${tabOverlayHeaderButton}:focus-visible .${url}`, {
	opacity: '0.85',
});

globalStyle(`.${tabOverlayItem} .${title}`, {
	whiteSpace: 'nowrap',
	overflow: 'hidden',
	textOverflow: 'ellipsis',
});

globalStyle(`.${tabOverlayItem}:hover, .${tabOverlayItem}:focus-visible`, {
	backgroundColor: 'var(--accent-color)',
	color: 'var(--accent-color-text)',
	outline: 'none',
});

globalStyle(`.${tabOverlayItem}.${danger}:hover, .${tabOverlayItem}.${danger}:focus-visible`, {
	backgroundColor: '#e02424',
	color: '#ffffff',
});

globalStyle(`.${tabOverlayBackBtn}:hover, .${tabOverlayBackBtn}:focus-visible`, {
	backgroundColor: 'hsla(0, 0%, 50%, 0.15)',
	opacity: '1',
	outline: 'none',
});

export const submenuArrow = style({ opacity: 0.5, fontSize: 11 });

export const windowTitle = style({ maxWidth: 200 });

export const tabCount = style({ opacity: 0.5, fontSize: 11, flexShrink: 0 });
