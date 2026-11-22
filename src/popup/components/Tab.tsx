import * as stylex from '@stylexjs/stylex';
import type { RangeTuple } from 'fuse.js';
import * as React from 'react';
import { useSnapshot } from 'valtio';

import { useDraggable, useDroppable } from '../../lib/dnd';
import { useTabStore } from '../../lib/TabStoreContext';
import { actionType } from '../popup';
import { clearSelection, selectTabRange, selection, toggleTabSelection } from '../tabSelection';
import { dropTabs } from '../util/dropTabs';
import { moveTabsToNewWindow } from '../util/moveTabsToNewWindow';
import { AudibleIcon } from './icons/AudibleIcon';
import { MutedIcon } from './icons/MutedIcon';
import { WindowIcon } from './icons/WindowIcon';
import { Keycap } from './Keycap';
import { useTabContextMenu } from './TabContextMenuContext';
import { TabIcon } from './TabIcon';

const self = location.href;

type Props = {
	windowId: number;
	tabId: number | undefined;
	index?: number;
	matchIndices?: readonly RangeTuple[];
};

export { d as Tab };
const d = React.memo(function Tab({ windowId, tabId = chrome.tabs.TAB_ID_NONE, index, matchIndices: indices }: Props) {
	const store = useTabStore();
	const { openContextMenu } = useTabContextMenu();
	const { selectedTabIds } = useSnapshot(selection);
	const snap = useSnapshot(store.state);
	const tab = snap.tabs.get(tabId);
	const dndDisabled = index == null;
	const isSelected = selectedTabIds.has(tabId);
	const isMultiDrag = isSelected && selectedTabIds.size > 1;
	const active = !dndDisabled && snap.activeTabs.get(windowId) === tabId;
	const isOtherWindow = snap.initialWindowId != null && windowId !== snap.initialWindowId;

	const { draggable, onPointerDownCapture, onClickCapture, onDragStart, onDragEnd } = useDraggable({
		windowId,
		url: tab?.url,
		disabled: dndDisabled,
		getDragTabIds: () => {
			const order = snap.tabOrder.get(windowId) ?? [];
			return isMultiDrag ? order.filter((id): id is number => typeof id === 'number' && selectedTabIds.has(id)) : [tabId];
		},
		onDragStart: () => {
			if (!isMultiDrag) {
				clearSelection();
				toggleTabSelection(tabId, true);
			}
		},
		onTearOff: tabIds => {
			if (tabIds.length > 0) {
				void moveTabsToNewWindow(tabIds);
				clearSelection();
			}
		},
	});

	const { onDragOver, onDrop } = useDroppable({
		tab: { id: tabId, windowId },
		disabled: dndDisabled,
		onDrop: (payload, target) => dropTabs(store, payload, windowId, target),
	});

	if (!tab) {
		return <div>ERROR: {tabId} not found</div>;
	}

	return (
		<button
			type="button"
			data-tab={tabId}
			data-window={windowId}
			draggable={draggable}
			onPointerDownCapture={onPointerDownCapture}
			onClickCapture={onClickCapture}
			onDragStart={onDragStart}
			onDragEnd={onDragEnd}
			onDragOver={onDragOver}
			onDrop={onDrop}
			onClick={ev => {
				ev.preventDefault();
				if (ev.shiftKey) {
					selectTabRange(snap.tabOrder.get(windowId) ?? [], tabId);
					return;
				}
				if (ev.ctrlKey || ev.metaKey) {
					toggleTabSelection(tabId);
					return;
				}
				if (isSelected && isMultiDrag) {
					clearSelection();
				}
				chrome.tabs.update(tabId, { active: true });
				chrome.windows.update(windowId, { focused: true });
				if (actionType === 'default' || actionType === 'popup') {
					close();
				}
			}}
			onAuxClick={ev => {
				if (ev.button === 1) {
					ev.preventDefault();
					if (isMultiDrag) {
						const currentOrder = snap.tabOrder.get(windowId) ?? [];
						const tabsToRemove = currentOrder.filter((id): id is number => typeof id === 'number' && selectedTabIds.has(id));
						chrome.tabs.remove(tabsToRemove);
					} else {
						chrome.tabs.remove(tabId);
					}
				}
			}}
			onContextMenu={ev => {
				ev.preventDefault();
				if (!isSelected) {
					clearSelection();
					toggleTabSelection(tabId, true);
				}
				const rect = ev.currentTarget.getBoundingClientRect();
				openContextMenu({
					tabId,
					windowId,
					anchorY: rect.top,
				});
			}}
			data-active={active || undefined}
			{...stylex.props(stylex.defaultMarker(), styles.row, active && styles.active, tab.discarded && styles.discarded, tab.attention && styles.attention)}
		>
			<TabIcon data-favicon="" {...stylex.props(styles.favicon)} loading={tab.status === 'loading' && tab.url !== self} favIconUrl={tab.favIconUrl} url={tab.url} />
			{(tab.audible || tab.mutedInfo?.muted) && (
				<span
					{...stylex.props(styles.audibleToggle)}
					onClick={ev => {
						ev.preventDefault();
						ev.stopPropagation();
						chrome.tabs.update(tabId, { muted: !tab.mutedInfo?.muted });
					}}
				>
					{tab.mutedInfo?.muted ? <MutedIcon /> : <AudibleIcon />}
				</span>
			)}
			<span {...stylex.props(styles.title)}>{highlightMatches(tab.title, indices)}</span>
			{isOtherWindow && (
				<span {...stylex.props(styles.windowIndicator)}>
					<WindowIcon />
				</span>
			)}
			<Keycap xstyle={styles.closeButton} title="Close tab" onClick={() => chrome.tabs.remove(tabId)}>
				X
			</Keycap>
		</button>
	);
});

function highlightMatches(text: string | undefined, indices?: readonly RangeTuple[]): React.ReactNode {
	if (!text) {
		return;
	}
	if (!indices || indices.length === 0) {
		return text;
	}

	const elements: React.ReactNode[] = [];
	let lastIndex = 0;

	for (let i = 0; i < indices.length; i++) {
		const range = indices[i];
		if (!range) continue;
		const [start, end] = range;
		if (start > lastIndex) {
			elements.push(text.slice(lastIndex, start));
		}
		const matchStart = Math.max(lastIndex, start);
		const matchEnd = end + 1;
		if (matchStart < matchEnd && matchStart < text.length) {
			elements.push(<b key={i}>{text.slice(matchStart, matchEnd)}</b>);
		}
		lastIndex = Math.max(lastIndex, matchEnd);
	}

	if (lastIndex < text.length) {
		elements.push(text.slice(lastIndex));
	}

	return elements;
}

const styles = stylex.create({
	row: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: '8px',
		paddingBlock: '7px',
		paddingRight: '7px',
		paddingLeft: '9px',
		cursor: 'default',
		transform: {
			default: 'translateY(0)',
			':is([data-shift="up"])': 'translateY(-30px)',
			':is([data-shift="down"])': 'translateY(30px)',
		},
		transition: 'transform 200ms cubic-bezier(0.2, 0, 0, 1)',
		width: '100%',
		backgroundColor: { default: 'transparent', ':hover': 'hsla(0, 0%, 50%, 0.15)', ':focus-visible': 'var(--accent-color)' },
		borderStyle: 'none',
		color: { default: 'inherit', ':focus-visible': 'var(--accent-color-text)' },
		outline: { default: null, ':focus-visible': 'none' },
		font: 'inherit',
	},
	active: {
		backgroundColor: { default: 'hsla(0, 0%, 50%, 0.2)', ':hover': 'hsla(0, 0%, 50%, 0.2)', ':focus-visible': 'var(--accent-color)' },
		outlineColor: { default: null, ':focus-visible': 'var(--accent-color-text)' },
	},
	discarded: { color: { default: 'color-mix(in srgb, currentColor 80%, transparent)', ':focus-visible': 'var(--accent-color-text)' } },
	attention: { backgroundColor: { default: 'red', ':hover': 'red', ':focus-visible': 'var(--accent-color)' } },
	favicon: {
		pointerEvents: 'none',
		flexShrink: '0',
		display: 'block',
		width: '16px',
		height: '16px',
	},
	title: {
		pointerEvents: 'none',
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	windowIndicator: {
		pointerEvents: 'none',
		marginLeft: 'auto',
		flexShrink: '0',
		display: 'flex',
		alignItems: 'center',
		opacity: '0.35',
	},
	audibleToggle: { display: 'flex', pointerEvents: 'none' },
	closeButton: {
		position: 'absolute',
		insetInlineEnd: 16,
		top: '50%',
		transform: 'translateY(-50%)',
		width: 24,
		height: 24,
		opacity: { default: 0, [stylex.when.ancestor(':hover')]: 1 },
		pointerEvents: { default: 'none', [stylex.when.ancestor(':hover')]: 'auto' },
	},
});
