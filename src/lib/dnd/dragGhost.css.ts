import { globalStyle, style } from '@vanilla-extract/css';

import { favicon } from '../../popup/popup.css';

export const tabDragGhost = style({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '6px',
	padding: '6px 10px',
	backgroundColor: 'var(--accent-color)',
	color: 'var(--accent-color-text)',
	borderRadius: '8px',
	boxShadow: '0 4px 14px rgba(0, 0, 0, 0.3)',
	border: '1px solid color-mix(in srgb, currentColor 15%, transparent)',
	position: 'fixed',
	top: '-9999px',
	left: '-9999px',
	pointerEvents: 'none',
	zIndex: '99999',
});

globalStyle(`.${tabDragGhost} .${favicon}`, {
	width: '16px',
	height: '16px',
	flexShrink: '0',
	display: 'block',
});
