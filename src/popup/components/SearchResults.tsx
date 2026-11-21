import Fuse from 'fuse.js';
import React from 'react';
import { useSnapshot } from 'valtio';

import { cx } from '../../lib/cx';
import { useTabStore } from '../../lib/TabStoreContext';
import { Tab } from './Tab';

import * as sharedStyles from '../popup.css';
import * as styles from './SearchResults.css';

export const SearchResults = ({ windows, query }: { windows: number[]; query: string }) => {
	const store = useTabStore();
	const { tabOrder, tabs } = useSnapshot(store.state);
	const fuse = React.useMemo(
		() =>
			new Fuse(
				windows.flatMap(
					windowId =>
						tabOrder
							.get(windowId)
							?.map(tabId => {
								const { title, url, audible } = (tabId != null ? tabs.get(tabId) : undefined) ?? {};
								return { windowId, tabId, title, url, keywords: cx({ audible }) };
							})
							.reverse() ?? [],
				),
				{
					keys: ['title', 'url', 'keywords'],
					shouldSort: false,
					useTokenSearch: true,
					tokenMatch: 'all',
					threshold: 0.2,
					includeMatches: true,
				},
			),
		[windows, tabOrder, tabs],
	);
	const results = fuse.search(query);
	return (
		<div className={sharedStyles.activeWindow}>
			{results.length === 0 ? (
				<div className={styles.noResults}>No results</div>
			) : (
				results.map(({ item: { tabId, windowId }, matches }) => (
					<Tab key={tabId} tabId={tabId} windowId={windowId} matchIndices={matches?.find(m => m.key === 'title')?.indices} />
				))
			)}
		</div>
	);
};
