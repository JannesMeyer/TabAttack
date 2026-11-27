import type React from 'react';
import { useCallback } from 'react';

import { MIME_TYPE } from './constants';
import { useDndManager } from './DndContext';
import type { ActiveDropTarget, TabDragPayload } from './types';

export interface UseDroppableOptions {
	/** Omit for a window container. */
	tab?: { id: number; windowId: number };
	disabled?: boolean;
	/** Return 'complete' if no browser reorder is needed. */
	onDrop: (payload: TabDragPayload, target: ActiveDropTarget | null) => 'complete' | void;
}

export function useDroppable({ tab, disabled = false, onDrop }: UseDroppableOptions) {
	const manager = useDndManager();

	return {
		onDragOver: useCallback(
			(ev: React.DragEvent<HTMLElement>) => {
				if (disabled || !ev.dataTransfer.types.includes(MIME_TYPE)) {
					return;
				}
				ev.preventDefault();
				ev.dataTransfer.dropEffect = 'move';
				if (tab) {
					manager.previewTab(ev, tab);
				}
			},
			[disabled, manager, tab],
		),
		onDragLeave: useCallback(
			(ev: React.DragEvent<HTMLElement>) => {
				if (!tab && !ev.currentTarget.contains(ev.relatedTarget as Node)) {
					manager.clearPreview();
				}
			},
			[manager, tab],
		),
		onDrop: useCallback(
			(ev: React.DragEvent<HTMLElement>) => {
				if (disabled || (!tab && ev.target !== ev.currentTarget)) {
					return;
				}
				ev.preventDefault();
				ev.stopPropagation();
				manager.drop(ev.dataTransfer, (payload, target) =>
					onDrop(payload, tab && target?.id !== tab.id ? { id: tab.id, position: 'bottom' } : target),
				);
			},
			[disabled, manager, onDrop, tab],
		),
	};
}
