import React from 'react';
import type { ComponentPropsWithoutRef } from 'react';

import styles from './TabList.module.css';

export function TabList(props: ComponentPropsWithoutRef<'div'>) {
	return <div {...props} data-tab-list="" className={styles.list} />;
}
