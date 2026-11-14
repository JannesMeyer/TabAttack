import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSnapshot } from 'valtio';
import { useTabStore } from '../../lib/TabStoreContext';
import { actionType } from '../popup';
import * as sharedStyles from '../popup.css';
import { TabIcon } from './TabIcon';
import * as styles from './TabOverlayMenu.css';

export interface TabOverlayMenuProps {
	isOpen: boolean;
	tabId?: number;
	windowId?: number;
	anchorY?: number;
	onClose: () => void;
	onActivateTab?: () => void;
	onMoveToWindow?: (targetWindowId?: number) => void;
	onDuplicateTab?: () => void;
	onCloseTab?: () => void;
}

export function TabOverlayMenu({
	isOpen,
	tabId,
	windowId,
	anchorY,
	onClose,
	onActivateTab,
	onMoveToWindow,
	onDuplicateTab,
	onCloseTab,
}: TabOverlayMenuProps) {
	const store = useTabStore();
	const snap = useSnapshot(store.state);
	const [view, setView] = useState<'main' | 'move'>('main');
	const [focusedIndex, setFocusedIndex] = useState(0);
	const [cardHeight, setCardHeight] = useState<number>(0);
	const menuCardRef = useRef<HTMLDivElement>(null);
	const titleId = useId();

	// Measure card height for clamping
	useLayoutEffect(() => {
		if (menuCardRef.current) {
			setCardHeight(menuCardRef.current.offsetHeight);
		}
	}, [isOpen, view]);

	const topPosition = useMemo(() => {
		if (anchorY == null) {
			return undefined;
		}

		const margin = 8;
		const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 600;
		const height = cardHeight > 0 ? cardHeight : 180;
		const maxTop = Math.max(margin, viewportHeight - height - margin);
		return Math.max(margin, Math.min(anchorY, maxTop));
	}, [anchorY, cardHeight]);

	// Reset view and focus whenever the overlay opens or tab changes
	useEffect(() => {
		if (isOpen) {
			setView('main');
			setFocusedIndex(0);
		}
	}, [isOpen, tabId, windowId]);

	const tab = tabId != null ? snap.tabs.get(tabId) : undefined;
	const isSelected = tabId != null && snap.selectedTabIds.has(tabId);
	const isMultiSelected = isSelected && snap.selectedTabIds.size > 1;

	const targetTabIds = useMemo(() => {
		if (tabId == null) {
			return [];
		}
		if (windowId != null && isMultiSelected) {
			const order = snap.tabOrder.get(windowId) ?? [];
			const filtered = order.filter((id): id is number => typeof id === 'number' && snap.selectedTabIds.has(id));
			if (filtered.length > 0) {
				return filtered;
			}
		}
		return [tabId];
	}, [tabId, windowId, isMultiSelected, snap.tabOrder, snap.selectedTabIds]);

	const otherWindows = useMemo(() => {
		return Array.from(snap.windows.values())
			.filter(w => w.type === 'normal' && (windowId == null || w.id !== windowId))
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
		if (onActivateTab) {
			onActivateTab();
		} else if (tabId != null && windowId != null) {
			chrome.tabs.update(tabId, { active: true });
			chrome.windows.update(windowId, { focused: true });
			if (actionType === 'default' || actionType === 'popup') {
				close();
			}
		}
		onClose();
	};

	const handleCloseTab = () => {
		if (onCloseTab) {
			onCloseTab();
		} else if (targetTabIds.length > 0) {
			chrome.tabs.remove(targetTabIds);
		}
		onClose();
	};

	const handleDuplicateTab = () => {
		if (onDuplicateTab) {
			onDuplicateTab();
		} else {
			for (const id of targetTabIds) {
				chrome.tabs.duplicate(id);
			}
		}
		onClose();
	};

	const handleMoveToNewWindow = () => {
		if (onMoveToWindow) {
			onMoveToWindow(undefined);
		} else if (targetTabIds.length > 0) {
			chrome.windows.create({ tabId: targetTabIds[0] }).then(newWin => {
				if (newWin?.id && targetTabIds.length > 1) {
					chrome.tabs.move(targetTabIds.slice(1), { windowId: newWin.id, index: -1 });
				}
			});
			store.clearSelection();
		}
		onClose();
	};

	const handleMoveToExistingWindow = (targetWinId: number) => {
		if (onMoveToWindow) {
			onMoveToWindow(targetWinId);
		} else if (targetTabIds.length > 0) {
			chrome.tabs.move(targetTabIds, { windowId: targetWinId, index: -1 });
			store.clearSelection();
		}
		onClose();
	};

	// Focus the active item on change
	useEffect(() => {
		if (!isOpen) {
			return;
		}
		const buttons = menuCardRef.current?.querySelectorAll<HTMLButtonElement>('button');
		if (buttons && buttons.length > 0) {
			const clampedIndex = Math.max(0, Math.min(focusedIndex, buttons.length - 1));
			buttons[clampedIndex]?.focus();
		}
	}, [isOpen, view, focusedIndex]);

	// Keyboard navigation within the overlay
	const handleKeyDown = (ev: React.KeyboardEvent) => {
		ev.stopPropagation();

		if (ev.key === 'Escape') {
			ev.preventDefault();
			if (view === 'move') {
				setView('main');
				setFocusedIndex(0);
			} else {
				onClose();
			}
			return;
		}

		const buttons = menuCardRef.current?.querySelectorAll<HTMLButtonElement>('button');
		if (!buttons || buttons.length === 0) {
			return;
		}

		if (ev.key === 'ArrowDown') {
			ev.preventDefault();
			setFocusedIndex(prev => (prev + 1) % buttons.length);
		} else if (ev.key === 'ArrowUp') {
			ev.preventDefault();
			setFocusedIndex(prev => (prev - 1 + buttons.length) % buttons.length);
		} else if (ev.key === 'ArrowLeft' && view === 'move') {
			ev.preventDefault();
			setView('main');
			setFocusedIndex(0);
		}
	};

	if (!isOpen || tabId == null || !tab) {
		return null;
	}

	const tabCountLabel = targetTabIds.length > 1 ? ` (${targetTabIds.length})` : '';

	return (
		<div
			className={styles.tabOverlay}
			onClick={ev => {
				if (ev.target === ev.currentTarget) {
					onClose();
				}
			}}
			onContextMenu={ev => {
				ev.preventDefault();
				onClose();
			}}
			onKeyDown={handleKeyDown}
			role={'dialog'}
			aria-modal={'true'}
			aria-labelledby={titleId}
		>
			<div
				className={styles.tabOverlayCard}
				ref={menuCardRef}
				style={topPosition != null ? { position: 'absolute', top: topPosition } : undefined}
			>
				{view === 'main'
					? (
						<>
							{/* Tab Header preview / activate */}
							<button
								type={'button'}
								className={styles.tabOverlayHeader + ' ' + styles.tabOverlayHeaderButton}
								id={titleId}
								onClick={handleActivateTab}
							>
								<TabIcon
									className={sharedStyles.favicon}
									loading={tab.status === 'loading'}
									favIconUrl={tab.favIconUrl}
									url={tab.url}
								/>
								<div className={styles.tabOverlayHeaderText}>
									<span className={sharedStyles.title}>{tab.title}</span>
									<span className={styles.url}>{tab.url}</span>
								</div>
							</button>
							<button
								type={'button'}
								className={styles.tabOverlayItem}
								onClick={() => {
									setView('move');
									setFocusedIndex(0);
								}}
							>
								<span>Move to window{tabCountLabel}</span>
								<span className={styles.submenuArrow}>▶</span>
							</button>
							<button
								type={'button'}
								className={styles.tabOverlayItem}
								onClick={handleDuplicateTab}
							>
								<span>Duplicate tab{tabCountLabel}</span>
							</button>
							<button
								type={'button'}
								className={styles.tabOverlayItem}
								onClick={handleCloseTab}
							>
								<span>Close tab{tabCountLabel}</span>
							</button>
						</>
					)
					: (
						<>
							<div className={styles.tabOverlaySubmenuHeader}>
								<button
									type={'button'}
									className={styles.tabOverlayBackBtn}
									onClick={() => {
										setView('main');
										setFocusedIndex(0);
									}}
								>
									<span>◀ Back</span>
								</button>
							</div>
							<button
								type={'button'}
								className={styles.tabOverlayItem}
								onClick={handleMoveToNewWindow}
							>
								<span>+ New window</span>
							</button>
							{otherWindows.map(win => (
								<button
									key={win.id}
									type={'button'}
									className={styles.tabOverlayItem}
									onClick={() => handleMoveToExistingWindow(win.id)}
								>
									<span className={sharedStyles.title + ' ' + styles.windowTitle}>
										{win.title}
									</span>
									<span className={styles.tabCount}>
										{win.tabCount} tab{win.tabCount === 1 ? '' : 's'}
									</span>
								</button>
							))}
						</>
					)}
			</div>
		</div>
	);
}
