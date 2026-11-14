import { globalStyle, style } from '@vanilla-extract/css';
import { ghost, tab } from '../../popup/popup.css';

export const noTransition = style({});

export const shiftUp = style({});

export const shiftDown = style({});

export const dragging = style({});

globalStyle(`.${tab}.${noTransition}, .${tab}[data-no-transition='true']`, {
	transition: 'none !important',
});

globalStyle(`.${tab}.${shiftUp}, .${tab}[data-shift='up']`, {
	transform: 'translate3d(0, -30px, 0)',
});

globalStyle(`.${tab}.${shiftDown}, .${tab}[data-shift='down']`, {
	transform: 'translate3d(0, 30px, 0)',
});

globalStyle(`.${tab}.${ghost}, .${tab}.${dragging}, .${tab}[data-dragging='true']`, {
	backgroundColor: 'transparent !important',
	color: 'transparent !important',
	outline: 'none !important',
	boxShadow: 'none !important',
	transition: 'none !important',
});

globalStyle(`.${tab}.${ghost} > *, .${tab}.${dragging} > *, .${tab}[data-dragging='true'] > *`, {
	visibility: 'hidden',
});
