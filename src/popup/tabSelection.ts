import { proxy } from 'valtio/vanilla';
import { proxySet } from 'valtio/vanilla/utils';

export const selection = proxy({
	selectedTabIds: proxySet<number>(),
});

let lastSelectedTabId: number | undefined;

export function toggleTabSelection(tabId: number, isSelected?: boolean) {
	const willSelect = isSelected ?? !selection.selectedTabIds.has(tabId);
	if (willSelect) {
		selection.selectedTabIds.add(tabId);
		lastSelectedTabId = tabId;
	} else {
		selection.selectedTabIds.delete(tabId);
		if (lastSelectedTabId === tabId) {
			lastSelectedTabId = undefined;
		}
	}
}

export function selectTabRange(order: readonly (number | undefined)[], toTabId: number) {
	const toIndex = order.indexOf(toTabId);
	if (toIndex === -1) {
		return;
	}
	const fromIndex = lastSelectedTabId != null ? order.indexOf(lastSelectedTabId) : -1;
	const startIndex = fromIndex !== -1 ? Math.min(fromIndex, toIndex) : toIndex;
	const endIndex = fromIndex !== -1 ? Math.max(fromIndex, toIndex) : toIndex;

	for (let i = startIndex; i <= endIndex; i++) {
		const id = order[i];
		if (typeof id === 'number') {
			selection.selectedTabIds.add(id);
		}
	}
	lastSelectedTabId = toTabId;
}

export function clearSelection() {
	selection.selectedTabIds.clear();
	lastSelectedTabId = undefined;
}
