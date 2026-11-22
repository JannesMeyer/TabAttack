import * as stylex from '@stylexjs/stylex';
import React from 'react';
import { useSnapshot } from 'valtio';

import { DndProvider } from '../../lib/dnd';
import { useTabStore } from '../../lib/TabStoreContext';
import { useShortcut } from '../../lib/useShortcut';
import { actionType } from '../popup';
import { focusAdjacentControl } from '../util/focusAdjacentControl';
import { ScrollToActive } from './ScrollToActive';
import { SearchResults } from './SearchResults';
import { TabContextMenuProvider, useTabContextMenu } from './TabContextMenuContext';
import { TabOverlayMenu } from './TabOverlayMenu';
import { Window } from './Window';

export function PopupApp() {
	return (
		<TabContextMenuProvider>
			<PopupAppContent />
		</TabContextMenuProvider>
	);
}

function PopupAppContent() {
	const store = useTabStore();
	const { initialWindowId, windows } = useSnapshot(store.state);
	const { target, openContextMenu, closeContextMenu } = useTabContextMenu();
	const [searchQuery, setSearchQuery] = React.useState('');

	// Autofocus the active tab
	React.useEffect(() => {
		const focus = () => document.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
		if (document.hasFocus()) {
			focus();
			return;
		}
		addEventListener('focus', focus, { once: true });
		// On the new tab page we don't want clicking into the page to cause focus changes.
		// Only "autofocus" or keyboard navigation should cause the focus to change.
		addEventListener('mousedown', idempotentCleanup, { once: true });
		return idempotentCleanup;
		function idempotentCleanup() {
			removeEventListener('focus', focus);
			removeEventListener('mousedown', idempotentCleanup);
		}
	}, []);

	const shortcutsEnabled = target == null;
	const shortcutOptions = { enabled: shortcutsEnabled };
	const inputShortcutOptions = { enabled: shortcutsEnabled, allowInInput: true };

	useShortcut(['ArrowDown', 'j'], () => focusAdjacentControl(1), inputShortcutOptions);
	useShortcut(['ArrowUp', 'k'], () => focusAdjacentControl(-1), inputShortcutOptions);
	useShortcut(
		['ArrowRight', ' ', 'l'],
		() => {
			const tab = getFocusedTab();
			if (!tab) {
				return;
			}
			const { tab: tabData, window: windowData } = tab.dataset;
			const tabId = asNumber(tabData);
			const windowId = asNumber(windowData);
			if (tabId != null && windowId != null) {
				openContextMenu({ tabId, windowId, anchorY: tab.getBoundingClientRect().top });
				return true;
			}
		},
		shortcutOptions,
	);
	useShortcut(['/', 'f', 'Escape'], () => focus('input'), shortcutOptions);
	useShortcut(
		'd',
		() => {
			const id = asNumber(getData(document.activeElement)?.tab);
			if (id != null) {
				chrome.tabs.remove(id);
				return true;
			}
		},
		shortcutOptions,
	);

	const sortedWindows = React.useMemo(
		() =>
			Array.from(windows.values())
				.filter(w => w.type === 'normal')
				.map(w => w.id)
				.sort((a, b) => Number(b === initialWindowId) - Number(a === initialWindowId) || b - a),
		[windows, initialWindowId],
	);
	return (
		<>
			<div {...stylex.props(styles.search)}>
				<input
					{...stylex.props(styles.input)}
					tabIndex={1}
					type={'search'}
					placeholder={'Search tabs'}
					value={searchQuery}
					onChange={ev => setSearchQuery(ev.target.value)}
					onKeyDown={ev => {
						if (ev.currentTarget.value === '' && (ev.key === ' ' || ev.key === 'Enter')) {
							focus('[data-tab][data-active]');
							ev.preventDefault();
							return;
						}
						if (ev.key === 'Enter') {
							document.querySelector<HTMLElement>('[data-tab]')?.click();
							setSearchQuery('');
							ev.preventDefault();
							return;
						}
						if (ev.key === 'Escape') {
							if (actionType === 'popup') {
								close();
							} else {
								setSearchQuery('');
							}
							ev.preventDefault();
							return;
						}
					}}
				/>
			</div>
			<ScrollToActive />
			<DndProvider>{searchQuery ? <SearchResults windows={sortedWindows} query={searchQuery} /> : <Window id={initialWindowId ?? -1} />}</DndProvider>
			{target && <TabOverlayMenu key={`${target.windowId}:${target.tabId}`} target={target} onClose={closeContextMenu} />}
		</>
	);
}

function getFocusedTab() {
	const { activeElement } = document;
	return activeElement?.matches('[data-tab]') ? (activeElement as HTMLElement) : undefined;
}

function getData(el: Element | null) {
	return (el as HTMLElement | null)?.dataset;
}

function asNumber(str: string | undefined) {
	const n = typeof str === 'string' ? Number.parseInt(str, 10) : undefined;
	return n == null || Number.isNaN(n) ? undefined : n;
}

function focus(selector: string) {
	const el = document.querySelector<HTMLElement>(selector);
	if (!el) {
		return false;
	}
	el.focus();
	return true;
}

const styles = stylex.create({
	search: {
		position: 'relative',
		'::after': {
			pointerEvents: 'none',
			content: "''",
			backgroundColor: 'color-mix(in srgb, currentColor 54%, transparent)',
			display: 'block',
			mask: "url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'><path d='M11.354,10.646l-0.707.707L7.295,8A4.483,4.483,0,1,1,9,4.5,4.458,4.458,0,0,1,8,7.295ZM4.5,1A3.5,3.5,0,1,0,8,4.5,3.5,3.5,0,0,0,4.5,1Z'/></svg>\")\n\t\tno-repeat",
			width: '12px',
			height: '12px',
			position: 'absolute',
			top: '50%',
			transform: 'translate(12px, -50%)',
		},
	},
	input: {
		width: '100%',
		paddingLeft: '32px',
		outline: { default: 'none', ':focus-visible': { default: 'none', '@media (min-width: 500px)': '1px solid var(--accent-color)' } },
		lineHeight: '3.5',
		font: 'inherit',
		color: 'inherit',
		backgroundColor: 'transparent',
		borderStyle: 'none',
		'::placeholder': { color: 'color-mix(in srgb, currentColor 54%, transparent)' },
	},
});
