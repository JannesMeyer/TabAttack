import React from 'react';
import type { ComponentPropsWithoutRef, MouseEventHandler, ReactNode } from 'react';

import { cx } from '../../lib/cx';

import * as styles from './Keycap.css';

type Props = ComponentPropsWithoutRef<'span'> & {
	children: ReactNode;
	onClick: MouseEventHandler<HTMLSpanElement>;
};

export function Keycap({ children, className, ...props }: Props) {
	return (
		<span role="button" {...props} className={cx(styles.target, className)}>
			<span className={styles.face}>{children}</span>
		</span>
	);
}
