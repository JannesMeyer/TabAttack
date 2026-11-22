import * as stylex from '@stylexjs/stylex';
import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSnapshot } from 'valtio';

import { useTabStore } from '../../lib/TabStoreContext';
import { actionType } from '../popup';
import { clearSelection, selection } from '../tabSelection';
import { focusAdjacentControl } from '../util/focusAdjacentControl';
import { moveTabsToNewWindow } from '../util/moveTabsToNewWindow';
import type { TabContextMenuTarget } from './TabContextMenuContext';
import { TabIcon } from './TabIcon';

export function TabOverlayMenu({ target: { tabId, windowId, anchorY }, onClose }: { target: TabContextMenuTarget; onClose: () => void }) {
	const store = useTabStore();
	const { selectedTabIds } = useSnapshot(selection);
	const snap = useSnapshot(store.state);
	const tab = snap.tabs.get(tabId);
	const hasTab = tab != null;
	const [view, setView] = useState<'main' | 'move'>('main');
	const [cardHeight, setCardHeight] = useState<number>(0);
	const menuCardRef = useRef<HTMLDivElement>(null);
	const titleId = useId();

	// Measure card height for clamping
	useLayoutEffect(() => {
		if (menuCardRef.current) {
			setCardHeight(menuCardRef.current.offsetHeight);
		}
	}, [hasTab, view]);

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
		chrome.tabs.update(tabId, { active: true });
		chrome.windows.update(windowId, { focused: true });
		if (actionType === 'default' || actionType === 'popup') {
			close();
		}
		onClose();
	};

	const handleCloseTab = () => {
		chrome.tabs.remove(targetTabIds);
		onClose();
	};

	const handleDuplicateTab = () => {
		for (const id of targetTabIds) {
			chrome.tabs.duplicate(id);
		}
		onClose();
	};

	const handleMoveToNewWindow = () => {
		void moveTabsToNewWindow(targetTabIds);
		clearSelection();
		onClose();
	};

	const handleMoveToExistingWindow = (targetWinId: number) => {
		chrome.tabs.move(targetTabIds, { windowId: targetWinId, index: -1 });
		clearSelection();
		onClose();
	};

	// Focus the first action when the menu opens or changes view.
	useEffect(() => {
		menuCardRef.current?.querySelector('button')?.focus();
	}, [hasTab, view]);

	const handleKeyDown = (ev: React.KeyboardEvent) => {
		ev.stopPropagation();
		if (ev.key === 'Tab' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
			const backwards = ev.key === 'ArrowUp' || (ev.key === 'Tab' && ev.shiftKey);
			if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && focusAdjacentControl(backwards ? -1 : 1, ev.currentTarget)) {
				ev.preventDefault();
			}
			return;
		}

		if (ev.key === 'Escape') {
			ev.preventDefault();
			if (view === 'move') {
				setView('main');
			} else {
				onClose();
			}
			return;
		}

		if (ev.key === 'ArrowLeft' && view === 'move') {
			ev.preventDefault();
			setView('main');
		}
	};

	if (!tab) {
		return null;
	}

	const tabCountLabel = targetTabIds.length > 1 ? ` (${targetTabIds.length})` : '';

	return (
		<div
			{...stylex.props(styles.tabOverlay)}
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
			<div {...stylex.props(styles.tabOverlayCard)} ref={menuCardRef} style={topPosition != null ? { position: 'absolute', top: topPosition } : undefined}>
				{view === 'main' ? (
					<>
						{/* Tab Header preview / activate */}
						<button
							type={'button'}
							{...stylex.props(stylex.defaultMarker(), styles.tabOverlayHeader)}
							id={titleId}
							onClick={handleActivateTab}
						>
							<TabIcon {...stylex.props(styles.favicon)} loading={tab.status === 'loading'} favIconUrl={tab.favIconUrl} url={tab.url} />
							<div {...stylex.props(styles.tabOverlayHeaderText)}>
								<span {...stylex.props(styles.title)}>{tab.title}</span>
								<span {...stylex.props(styles.url)}>{tab.url}</span>
							</div>
						</button>
						<button
							type={'button'}
							{...stylex.props(styles.tabOverlayItem)}
							onClick={() => {
								setView('move');
							}}
						>
							<span>Move to window{tabCountLabel}</span>
							<span {...stylex.props(styles.submenuArrow)}>▶</span>
						</button>
						<button type={'button'} {...stylex.props(styles.tabOverlayItem)} onClick={handleDuplicateTab}>
							<span>Duplicate tab{tabCountLabel}</span>
						</button>
						<button type={'button'} {...stylex.props(styles.tabOverlayItem)} onClick={handleCloseTab}>
							<span>Close tab{tabCountLabel}</span>
						</button>
					</>
				) : (
					<>
						<div {...stylex.props(styles.tabOverlaySubmenuHeader)}>
							<button
								type={'button'}
								{...stylex.props(styles.tabOverlayBackBtn)}
								onClick={() => {
									setView('main');
								}}
							>
								<span>◀ Back</span>
							</button>
						</div>
						<button type={'button'} {...stylex.props(styles.tabOverlayItem)} onClick={handleMoveToNewWindow}>
							<span>+ New window</span>
						</button>
						{otherWindows.map(win => (
							<button key={win.id} type={'button'} {...stylex.props(styles.tabOverlayItem)} onClick={() => handleMoveToExistingWindow(win.id)}>
								<span {...stylex.props(styles.windowTitle)}>{win.title}</span>
								<span {...stylex.props(styles.tabCount)}>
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

const tabOverlayFadeIn = stylex.keyframes({
	from: {
		opacity: '0',
	},
	to: {
		opacity: '1',
	},
});

const tabOverlayScaleIn = stylex.keyframes({
	from: {
		opacity: '0',
		transform: 'scale(0.95)',
	},
	to: {
		opacity: '1',
		transform: 'scale(1)',
	},
});

const styles = stylex.create({
	tabOverlay: {
		position: 'fixed',
		inset: '0',
		zIndex: '1000',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: 'rgba(0, 0, 0, 0.45)',
		backdropFilter: 'blur(4px)',
		animationName: tabOverlayFadeIn,
		animationDuration: '120ms',
		animationTimingFunction: 'ease-out',
	},
	tabOverlayCard: {
		backgroundColor: 'Canvas',
		color: 'CanvasText',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: 'color-mix(in srgb, currentColor 18%, transparent)',
		borderRadius: '8px',
		boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)',
		minWidth: '220px',
		maxWidth: 'min(340px, 90vw)',
		padding: '6px',
		display: 'flex',
		flexDirection: 'column',
		gap: '2px',
		animationName: tabOverlayScaleIn,
		animationDuration: '120ms',
		animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
	},
	tabOverlayHeader: {
		display: 'flex',
		alignItems: 'center',
		gap: '8px',
		padding: '8px 10px',
		minWidth: '0',
		width: '100%',
		borderStyle: 'none',
		borderRadius: '6px',
		font: 'inherit',
		color: { default: 'inherit', ':is(:hover, :focus-visible)': 'var(--accent-color-text)' },
		textAlign: 'left',
		cursor: 'pointer',
		userSelect: 'none',
		transition: 'background-color 80ms ease, color 80ms ease',
		backgroundColor: { default: 'transparent', ':is(:hover, :focus-visible)': 'var(--accent-color)' },
		outline: { default: null, ':is(:hover, :focus-visible)': 'none' },
	},
	tabOverlayHeaderText: {
		display: 'flex',
		flexDirection: 'column',
		gap: '4px',
		minWidth: '0',
		overflow: 'hidden',
	},
	url: {
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		fontSize: '11px',
		opacity: { default: 0.6, [stylex.when.ancestor(':is(:hover, :focus-visible)')]: 0.85 },
	},
	tabOverlayItem: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: '8px',
		width: '100%',
		padding: '8px 12px',
		borderRadius: '6px',
		borderStyle: 'none',
		font: 'inherit',
		fontSize: '13px',
		color: { default: 'inherit', ':is(:hover, :focus-visible)': 'var(--accent-color-text)' },
		textAlign: 'left',
		cursor: 'pointer',
		userSelect: 'none',
		transition: 'background-color 80ms ease, color 80ms ease',
		backgroundColor: { default: 'transparent', ':is(:hover, :focus-visible)': 'var(--accent-color)' },
		outline: { default: null, ':is(:hover, :focus-visible)': 'none' },
	},
	tabOverlaySubmenuHeader: {
		display: 'flex',
		alignItems: 'center',
		gap: '6px',
		padding: '4px 6px 6px',
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: 'color-mix(in srgb, currentColor 12%, transparent)',
		marginBottom: '4px',
	},
	tabOverlayBackBtn: {
		borderStyle: 'none',
		padding: '4px 6px',
		borderRadius: '4px',
		font: 'inherit',
		fontSize: '12px',
		color: 'inherit',
		cursor: 'pointer',
		display: 'flex',
		alignItems: 'center',
		gap: '4px',
		opacity: { default: '0.8', ':is(:hover, :focus-visible)': 1 },
		backgroundColor: { default: 'transparent', ':is(:hover, :focus-visible)': 'hsla(0, 0%, 50%, 0.15)' },
		outline: { default: null, ':is(:hover, :focus-visible)': 'none' },
	},
	submenuArrow: { opacity: 0.5, fontSize: 11 },
	windowTitle: {
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		maxWidth: 200,
	},
	tabCount: { opacity: 0.5, fontSize: 11, flexShrink: 0 },
	favicon: {
		width: '32px',
		height: '32px',
		flexShrink: '0',
		display: 'block',
	},
	title: {
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		fontWeight: '600',
		fontSize: '13px',
	},
});
