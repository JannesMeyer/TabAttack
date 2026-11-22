import * as stylex from '@stylexjs/stylex';
import React from 'react';
import type { ComponentPropsWithoutRef } from 'react';

export function TabList(props: ComponentPropsWithoutRef<'div'>) {
	return <div {...props} data-tab-list="" {...stylex.props(styles.list)} />;
}

const styles = stylex.create({
	list: {
		paddingBottom: 'var(--margin-y)',
		overflowY: 'auto',
		overflowX: 'clip',
		contain: 'layout',
	},
});
