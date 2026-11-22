import * as stylex from '@stylexjs/stylex';
import Fuse from 'fuse.js';
import React from 'react';
import { useSnapshot } from 'valtio';

import { useTabStore } from '../../lib/TabStoreContext';
import { Tab } from './Tab';
import { TabList } from './TabList';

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
								return { windowId, tabId, title, url, keywords: audible ? 'audible' : '' };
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
		<TabList>
			{results.length === 0 ? (
				<div {...stylex.props(styles.noResults)}>No results</div>
			) : (
				results.map(({ item: { tabId, windowId }, matches }) => (
					<Tab key={tabId} tabId={tabId} windowId={windowId} matchIndices={matches?.find(m => m.key === 'title')?.indices} />
				))
			)}
		</TabList>
	);
};

const styles = stylex.create({
	noResults: {
		color: 'color-mix(in srgb, currentColor 40%, transparent)',
		textAlign: 'center',
		fontSize: '1.539rem',
		lineHeight: '2',
		paddingBottom: '9px',
	},
});
