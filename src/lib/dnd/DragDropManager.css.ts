import { globalStyle, style } from '@vanilla-extract/css';

import { tab } from '../../popup/popup.css';

export const noTransition = style({});

export const shiftUp = style({});

export const shiftDown = style({});

export const dragging = style({});

globalStyle(`.${tab}.${noTransition}`, {
	transition: 'none !important',
});

globalStyle(`.${tab}.${shiftUp}`, {
	transform: 'translateY(-30px)',
});

globalStyle(`.${tab}.${shiftDown}`, {
	transform: 'translateY(30px)',
});

globalStyle(`.${tab}.${dragging}`, {
	backgroundColor: 'transparent !important',
	color: 'transparent !important',
	outline: 'none !important',
	boxShadow: 'none !important',
	transition: 'none !important',
});

globalStyle(`.${tab}.${dragging} > *`, {
	visibility: 'hidden',
});
