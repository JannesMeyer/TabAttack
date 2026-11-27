import React, { useMemo, useState } from 'react';
import { useSnapshot } from 'valtio';

import { useTabStore } from '../../lib/TabStoreContext';
import { OverlayMenu } from '../../ui/OverlayMenu';
import { actionType } from '../popup';
import { clearSelection, selection } from '../tabSelection';
import { moveTabsToNewWindow } from '../util/moveTabsToNewWindow';
import type { TabContextMenuTarget } from './TabContextMenuContext';
import { TabIcon } from './TabIcon';

import styles from './TabOverlayMenu.module.css';

export function TabOverlayMenu({ target: { tabId, windowId, anchorY }, onClose }: { target: TabContextMenuTarget; onClose: () => void }) {
	const store = useTabStore();
	const { selectedTabIds } = useSnapshot(selection);
	const snap = useSnapshot(store.state);
	const tab = snap.tabs.get(tabId);
	const [view, setView] = useState<'main' | 'move'>('main');
	const isMultiSelected = selectedTabIds.has(tabId) && selectedTabIds.size > 1;

	const targetTabIds = useMemo(() => {
		if (isMultiSelected) {
			const order = snap.tabOrder.get(windowId) ?? [];
			const filtered = order.filter((id): id is number => typeof id === 'number' && selectedTabIds.has(id));
			if (filtered.length > 0) {
				return filtered;
			}
		}
		return [tabId];
	}, [tabId, windowId, isMultiSelected, snap.tabOrder, selectedTabIds]);

	const otherWindows = useMemo(() => {
		return Array.from(snap.windows.values())
			.filter(w => w.type === 'normal' && w.id !== windowId)
			.map(w => {
				const order = snap.tabOrder.get(w.id) ?? [];
				const activeTabId = snap.activeTabs.get(w.id);
				const activeTab = activeTabId != null ? snap.tabs.get(activeTabId) : undefined;
				const firstTabId = order[0];
				const firstTab = firstTabId != null ? snap.tabs.get(firstTabId) : undefined;
				const title = activeTab?.title || firstTab?.title || `Window ${w.id}`;
				return {
					id: w.id,
					title,
					tabCount: order.length,
				};
			});
	}, [snap.windows, snap.tabOrder, snap.activeTabs, snap.tabs, windowId]);

	// Actions
	const handleActivateTab = () => {
		void chrome.tabs.update(tabId, { active: true });
		void chrome.windows.update(windowId, { focused: true });
		if (actionType === 'default' || actionType === 'popup') {
			close();
		}
		onClose();
	};

	const handleCloseTab = () => {
		void chrome.tabs.remove(targetTabIds);
		onClose();
	};

	const handleDuplicateTab = () => {
		for (const id of targetTabIds) {
			void chrome.tabs.duplicate(id);
		}
		onClose();
	};

	const handleMoveToNewWindow = () => {
		void moveTabsToNewWindow(targetTabIds);
		clearSelection();
		onClose();
	};

	const handleMoveToExistingWindow = (targetWinId: number) => {
		void chrome.tabs.move(targetTabIds, { windowId: targetWinId, index: -1 });
		clearSelection();
		onClose();
	};

	if (!tab) {
		return null;
	}

	const tabCountLabel = targetTabIds.length > 1 ? ` (${targetTabIds.length})` : '';

	return (
		<OverlayMenu
			label={view === 'move' ? 'Move to window' : [tab.title, tab.url].filter(Boolean).join(' ') || 'Tab actions'}
			anchorY={anchorY}
			viewKey={view}
			onBack={view === 'move' ? () => setView('main') : undefined}
			onClose={onClose}
		>
			{view === 'main' ? (
				<>
					{/* Tab Header preview / activate */}
					<button type={'button'} className={styles.tabOverlayHeader} onClick={handleActivateTab}>
						<TabIcon className={styles.favicon} loading={tab.status === 'loading'} favIconUrl={tab.favIconUrl} url={tab.url} />
						<div className={styles.tabOverlayHeaderText}>
							<span className={styles.title}>{tab.title}</span>
							<span className={styles.url}>{tab.url}</span>
						</div>
					</button>
					<button
						type={'button'}
						className={styles.tabOverlayItem}
						onClick={() => {
							setView('move');
						}}
					>
						<span>Move to window{tabCountLabel}</span>
						<span className={styles.submenuArrow}>▶</span>
					</button>
					<button type={'button'} className={styles.tabOverlayItem} onClick={handleDuplicateTab}>
						<span>Duplicate tab{tabCountLabel}</span>
					</button>
					<button type={'button'} className={styles.tabOverlayItem} onClick={handleCloseTab}>
						<span>Close tab{tabCountLabel}</span>
					</button>
				</>
			) : (
				<>
					<div className={styles.tabOverlaySubmenuHeader}>
						<button
							type={'button'}
							className={styles.tabOverlayBackBtn}
							onClick={() => {
								setView('main');
							}}
						>
							<span>◀ Back</span>
						</button>
					</div>
					<button type={'button'} className={styles.tabOverlayItem} onClick={handleMoveToNewWindow}>
						<span>+ New window</span>
					</button>
					{otherWindows.map(win => (
						<button key={win.id} type={'button'} className={styles.tabOverlayItem} onClick={() => handleMoveToExistingWindow(win.id)}>
							<span className={styles.windowTitle}>{win.title}</span>
							<span className={styles.tabCount}>
								{win.tabCount} tab{win.tabCount === 1 ? '' : 's'}
							</span>
						</button>
					))}
				</>
			)}
		</OverlayMenu>
	);
}
