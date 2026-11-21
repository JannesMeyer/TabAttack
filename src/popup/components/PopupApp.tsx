import React from 'react';
import { useSnapshot } from 'valtio';

import { DndProvider } from '../../lib/dnd';
import { useTabStore } from '../../lib/TabStoreContext';
import { useShortcut } from '../../lib/useShortcut';
import { actionType } from '../popup';
import { ScrollToActive } from './ScrollToActive';
import { SearchResults } from './SearchResults';
import { TabContextMenuProvider, useTabContextMenu } from './TabContextMenuContext';
import { TabOverlayMenu } from './TabOverlayMenu';
import { Window } from './Window';

import * as sharedStyles from '../popup.css';
import * as styles from './PopupApp.css';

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

	// Prevent browser dialogs for shortcuts that might be used to open the popup in the first place.
	useShortcut(
		's',
		ev => {
			if (ev.ctrlKey || ev.metaKey) {
				focusTab(1);
				return true;
			}
		},
		{ enabled: shortcutsEnabled && actionType === 'popup', allowInInput: true },
	);

	useShortcut('ArrowDown', () => focusTab(1), inputShortcutOptions);
	useShortcut('ArrowUp', () => focusTab(-1), inputShortcutOptions);
	useShortcut('j', () => focusTab(1), shortcutOptions);
	useShortcut('k', () => focusTab(-1), shortcutOptions);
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
	useShortcut(['/', 'f'], () => focus('input'), shortcutOptions);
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
			<div className={styles.search}>
				<input
					tabIndex={1}
					type={'search'}
					placeholder={'Search tabs'}
					value={searchQuery}
					onChange={ev => setSearchQuery(ev.target.value)}
					onKeyDown={ev => {
						if (ev.key === 'Enter') {
							document.querySelector<HTMLElement>(`.${sharedStyles.tab}`)?.click();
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

const tabClassName = sharedStyles.tab;

function getFocusedTab() {
	const { activeElement } = document;
	return activeElement?.classList.contains(tabClassName) ? (activeElement as HTMLElement) : undefined;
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

function focusTab(to: number, opts?: { absolute?: boolean }) {
	const focused = getFocusedTab();
	if (!focused) {
		const active = document.querySelector<HTMLElement>(`.${tabClassName}.${sharedStyles.active}`);
		if (!active) {
			return false;
		}
		active.focus();
		return true;
	}
	const focusable = document.querySelectorAll<HTMLElement>(`.${sharedStyles.tab}`);
	const i = Array.prototype.indexOf.call(focusable, focused);
	const next = focusable[opts?.absolute ? to : (focusable.length + i + to) % focusable.length];
	if (!next) {
		return false;
	}
	next.focus();
	return true;
}
