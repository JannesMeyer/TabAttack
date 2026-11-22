import * as stylex from '@stylexjs/stylex';
import React from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

type Props = Omit<ComponentPropsWithoutRef<'span'>, 'className'> & {
	xstyle?: stylex.StyleXStyles;
	children: ReactNode;
	onClick: MouseEventHandler<HTMLSpanElement>;
};

export function Keycap({ children, xstyle, ...props }: Props) {
	return (
		<span role="button" {...props} {...stylex.props(styles.target, xstyle)}>
			<span {...stylex.props(styles.face)}>{children}</span>
		</span>
	);
}

const styles = stylex.create({
	target: {
		display: 'inline-grid',
		'--keycap-border': { default: '3px', ':active:hover': '1px' },
		'--keycap-offset': { default: '0px', ':active:hover': '2px' },
		alignItems: 'center',
	},
	face: {
		display: 'grid',
		placeItems: 'center',
		height: 19,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: '#a29e98',
		borderBottomWidth: 'var(--keycap-border)',
		transform: 'translateY(var(--keycap-offset))',
		borderRadius: 4,
		backgroundColor: '#f3f1ec',
		color: '#36312d',
		font: 'bold 10px monospace',
		transition: { default: 'transform 70ms ease-out, border-bottom-width 70ms ease-out', '@media (prefers-reduced-motion: reduce)': 'none' },
	},
});
