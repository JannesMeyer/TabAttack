import type { ActiveDropTarget, TabDragPayload } from '../../lib/dnd';
import type { TabStore } from '../../lib/TabStore';
import { clearSelection } from '../tabSelection';
import { calculateDropIndex } from './calculateDropIndex';

export function dropTabs(
	store: TabStore,
	{ tabIds, sourceWindowId }: TabDragPayload,
	windowId: number,
	target: ActiveDropTarget | null,
	fallbackIndex = -1,
): 'complete' | void {
	const order = store.state.tabOrder.get(windowId) ?? [];
	const targetIndex = target
		? calculateDropIndex({
				order,
				targetId: target.id,
				sourceWindowId,
				targetWindowId: windowId,
				draggedIds: tabIds,
				position: target.position,
			})
		: -1;
	const index = targetIndex === -1 ? fallbackIndex : targetIndex;
	if (index === -1) {
		return;
	}

	const isNoOp = targetIndex !== -1 && sourceWindowId === windowId && tabIds.every((id, offset) => order[index + offset] === id);
	if (!isNoOp) {
		void chrome.tabs.move(tabIds, { windowId, index });
	}
	clearSelection();
	if (isNoOp) {
		return 'complete';
	}
}
