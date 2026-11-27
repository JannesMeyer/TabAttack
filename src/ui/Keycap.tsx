import React from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

import styles from './Keycap.module.css';

type Props = ComponentPropsWithoutRef<'span'> & {
	children: ReactNode;
	onClick: MouseEventHandler<HTMLSpanElement>;
};

export function Keycap({ children, className, ...props }: Props) {
	return (
		<span role="button" {...props} className={[styles.container, className].filter(Boolean).join(' ')}>
			{children}
		</span>
	);
}
