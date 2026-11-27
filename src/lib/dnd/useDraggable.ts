import type React from 'react';
import { useCallback, useRef } from 'react';

import { useDndManager } from './DndContext';

export interface UseDraggableOptions {
	windowId: number;
	url?: string;
	disabled?: boolean;
	getDragTabIds: () => number[];
	onDragStart?: (tabIds: number[]) => void;
	onTearOff?: (tabIds: number[]) => void;
}

export interface UseDraggableReturn {
	draggable: boolean;
	onClickCapture: (ev: React.MouseEvent<HTMLElement>) => void;
	onPointerDownCapture: (ev: React.PointerEvent<HTMLElement>) => void;
	onDragStart: (ev: React.DragEvent<HTMLElement>) => void;
	onDragEnd: (ev: React.DragEvent<HTMLElement>) => void;
}

export function useDraggable({
	windowId,
	url,
	disabled = false,
	getDragTabIds,
	onDragStart: onDragStartCallback,
	onTearOff,
}: UseDraggableOptions): UseDraggableReturn {
	const manager = useDndManager();

	// Native dragstart can target the draggable row even when the press began on a child.
	const pressedControl = useRef(false);
	const onPointerDownCapture = useCallback((ev: React.PointerEvent<HTMLElement>) => {
		const control =
			ev.target instanceof Element
				? ev.target.closest(
						'button, a[href], input, select, textarea, label, summary, [role="button"], [role="link"], [contenteditable]:not([contenteditable="false"])',
					)
				: null;
		pressedControl.current = control !== ev.currentTarget && ev.currentTarget.contains(control);
	}, []);

	const onClickCapture = useCallback((ev: React.MouseEvent<HTMLElement>) => {
		// A press on a child and release on the tab targets their common ancestor.
		if (pressedControl.current && ev.detail > 0 && ev.target === ev.currentTarget) {
			ev.preventDefault();
			ev.stopPropagation();
		}
	}, []);

	const handleDragStart = useCallback(
		(ev: React.DragEvent<HTMLElement>) => {
			if (pressedControl.current) {
				ev.preventDefault();
				return;
			}
			if (disabled) {
				return;
			}
			const tabIds = getDragTabIds();
			onDragStartCallback?.(tabIds);

			manager.startDrag(ev, { tabIds, sourceWindowId: windowId }, url);
		},
		[disabled, getDragTabIds, onDragStartCallback, manager, windowId, url],
	);

	const handleDragEnd = useCallback(
		(ev: React.DragEvent<HTMLElement>) => {
			if (disabled) {
				return;
			}
			const isCancelled = ev.dataTransfer.dropEffect === 'none';
			manager.endDrag();

			if (isCancelled && visualViewport && onTearOff) {
				const { clientX: x, clientY: y } = ev;
				const { offsetLeft: left, offsetTop: top, width, height } = visualViewport;
				if (x < left || y < top || x > left + width || y > top + height) {
					const tabIds = getDragTabIds();
					onTearOff(tabIds);
				}
			}
		},
		[disabled, manager, onTearOff, getDragTabIds],
	);

	return {
		draggable: !disabled,
		onPointerDownCapture,
		onClickCapture,
		onDragStart: handleDragStart,
		onDragEnd: handleDragEnd,
	};
}
