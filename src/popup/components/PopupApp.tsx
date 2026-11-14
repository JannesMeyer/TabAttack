import React from 'react';
import { useSnapshot } from 'valtio';
import { DndProvider } from '../../lib/dnd';
import { useTabStore } from '../../lib/TabStoreContext';
import { useGlobalShortcut } from '../../lib/useGlobalShortcut';
import { actionType } from '../popup';
import * as sharedStyles from '../popup.css';
import * as styles from './PopupApp.css';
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

	// Keyboard focus navigation
	useGlobalShortcut((k, ev) => {
		if (target != null) {
			return;
		}
		// Prevent browser dialogs for shortcuts that might be used to open the popup in the first place
		if (actionType === 'popup' && (ev.ctrlKey || ev.metaKey) && (k === 'p' || k === 's')) {
			focusTab(1);
			ev.preventDefault();
			return;
		}

		const { ctrlKey } = ev;
		const interactive = isInteractive(ev.target);
		if (k === 'ArrowDown' || (!interactive || ctrlKey) && k === 'j') {
			return focusTab(+1);
		}
		if (k === 'ArrowUp' || (!interactive || ctrlKey) && k === 'k') {
			return focusTab(-1);
		}
		if ((!interactive && (k === 'ArrowRight' || k === ' ')) || (!interactive || ctrlKey) && k === 'l') {
			const tab = getFocusedTab();
			if (tab) {
				const tabId = asNumber(getData(tab)?.tab);
				const windowId = asNumber(getData(tab)?.window);
				if (tabId != null && windowId != null) {
					const rect = tab.getBoundingClientRect();
					openContextMenu({
						tabId,
						windowId,
						anchorY: rect.top,
					});
					return true;
				}
			}
			return;
		}

		// Everything below should not apply in interactive inputs
		if (interactive) {
			return;
		}
		// TODO: Implement selection
		// if (k === ' ') {
		// 	const id = asNumber(getData(getActionTab())?.tab);
		// }
		if (k === '/' || k === 'f') {
			return focus('input');
		}
		if (k === 'd') {
			const id = asNumber(getData(document.activeElement)?.tab);
			if (id != null) {
				chrome.tabs.remove(id);
				return true;
			}
			return;
		}
	});

	const sortedWindows = React.useMemo(() =>
		Array.from(windows.values())
			.filter(w => w.type === 'normal')
			.map(w => w.id)
			.sort((a, b) => Number(b === initialWindowId) - Number(a === initialWindowId) || b - a), [windows, initialWindowId]);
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
			<DndProvider>
				{searchQuery
					? <SearchResults windows={sortedWindows} query={searchQuery} />
					: <Window id={initialWindowId ?? -1} />}
			</DndProvider>
			<TabOverlayMenu
				isOpen={target != null}
				tabId={target?.tabId}
				windowId={target?.windowId}
				anchorY={target?.anchorY}
				onClose={closeContextMenu}
			/>
		</>
	);
}

const tabClassName = sharedStyles.tab;

function getFocusedTab() {
	const { activeElement } = document;
	return activeElement?.classList.contains(tabClassName) ? activeElement as HTMLElement : undefined;
}

function isInteractive(target: EventTarget | null) {
	if (!target) {
		return false;
	}
	const { tagName, isContentEditable } = target as HTMLElement;
	return tagName === 'INPUT' || tagName === 'TEXTAREA' || isContentEditable;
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
	const next = focusable[opts?.absolute ? to : ((focusable.length + i + to) % focusable.length)];
	if (!next) {
		return false;
	}
	next.focus();
	return true;
}
