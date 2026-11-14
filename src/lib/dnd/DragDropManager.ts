import * as sharedStyles from '../../popup/popup.css';
import { MIME_TYPE } from './constants';
import * as styles from './DragDropManager.css';
import { createDragGhost, setNativeDragGhost } from './dragGhost';
import type { ActiveDropTarget, DropPosition, TabDragPayload } from './types';

export class DragDropManager {
	private source: { windowId: number; tabIds: Set<number> } | null = null;
	private target: ActiveDropTarget | null = null;
	private container: { element: HTMLElement; top: number } | null = null;
	private dropTimeout: ReturnType<typeof setTimeout> | null = null;
	private shiftedElements = new Set<HTMLElement>();
	private draggedElements = new Set<HTMLElement>();

	startDrag(
		{ dataTransfer, currentTarget }: { dataTransfer: DataTransfer; currentTarget: HTMLElement },
		payload: TabDragPayload,
		url?: string,
	) {
		this.reset();
		const source = { windowId: payload.sourceWindowId, tabIds: new Set(payload.tabIds) };
		this.source = source;

		dataTransfer.setData(MIME_TYPE, JSON.stringify(payload));
		if (url) {
			dataTransfer.setData('text/plain', url);
		}
		dataTransfer.effectAllowed = 'move';

		const ghost = createDragGhost(payload.tabIds, currentTarget);
		setNativeDragGhost(dataTransfer, ghost);

		const applyDragging = () => {
			if (this.source !== source) return;
			for (const id of source.tabIds) {
				const el = document.querySelector<HTMLElement>(`[data-tab="${id}"]`);
				if (el && !this.draggedElements.has(el)) {
					el.classList.add(styles.dragging);
					this.draggedElements.add(el);
				}
			}
		};

		applyDragging();
		requestAnimationFrame(applyDragging);
		setTimeout(applyDragging, 0);
	}

	previewTab(
		{ currentTarget, clientY }: { currentTarget: HTMLElement; clientY: number },
		{ id, windowId }: { id: number; windowId: number },
	) {
		if (this.dropTimeout !== null) return;

		const container = currentTarget.closest<HTMLElement>(`.${sharedStyles.activeWindow}`) ?? currentTarget.parentElement;
		if (!container) return;
		if (this.container?.element !== container) {
			this.container = { element: container, top: container.getBoundingClientRect().top };
		}

		// Offsets exclude CSS transforms applied by the current preview.
		const relativeY = clientY - this.container.top + container.scrollTop - currentTarget.offsetTop;
		const position: DropPosition = relativeY < (currentTarget.offsetHeight || 30) / 2 ? 'top' : 'bottom';
		if (this.target?.id === id && this.target.position === position) return;
		this.target = { id, position };

		const tabs = container.children as HTMLCollectionOf<HTMLElement>;
		const localIds = this.source?.windowId === windowId ? this.source.tabIds : undefined;
		let targetIndex = -1;
		let draggedIndex = -1;
		for (let i = 0; i < tabs.length; i++) {
			const tab = tabs.item(i)!;
			if (tab === currentTarget) targetIndex = i;
			if (draggedIndex === -1 && localIds?.has(Number(tab.dataset.tab))) draggedIndex = i;
			if (targetIndex !== -1 && (!localIds || draggedIndex !== -1)) break;
		}
		if (targetIndex === -1) return;

		// Same-window previews make room by shifting only the rows between the first dragged tab and the insertion point.
		const insertionIndex = position === 'top' ? targetIndex : targetIndex + 1;
		const shiftUp = draggedIndex !== -1 && draggedIndex < insertionIndex;
		const start = shiftUp ? draggedIndex + 1 : insertionIndex;
		const end = draggedIndex === -1 ? tabs.length : shiftUp ? insertionIndex : draggedIndex;
		const shift = shiftUp ? styles.shiftUp : styles.shiftDown;
		const nextShifted = new Set<HTMLElement>();
		for (let i = start; i < end; i++) {
			const tab = tabs.item(i)!;
			if (draggedIndex !== -1 && localIds?.has(Number(tab.dataset.tab))) continue;
			if (!tab.classList.contains(shift)) {
				tab.classList.remove(styles.shiftUp, styles.shiftDown);
				tab.classList.add(shift);
			}
			nextShifted.add(tab);
		}
		for (const tab of this.shiftedElements) {
			if (!nextShifted.has(tab)) tab.classList.remove(styles.shiftUp, styles.shiftDown);
		}
		this.shiftedElements = nextShifted;
	}

	clearPreview() {
		for (const tab of this.shiftedElements) {
			tab.classList.remove(styles.shiftUp, styles.shiftDown);
		}
		this.shiftedElements.clear();
		this.target = null;
	}

	drop(
		dataTransfer: DataTransfer,
		onDrop: (payload: TabDragPayload, target: ActiveDropTarget | null) => 'complete' | void,
	) {
		const raw = dataTransfer.getData(MIME_TYPE);
		this.source = null;
		// Keep the preview until the browser's tab order reaches the UI, with a timeout if it never changes.
		if (this.dropTimeout !== null) clearTimeout(this.dropTimeout);
		this.dropTimeout = setTimeout(() => this.finishDrop(), 500);

		try {
			if (raw) {
				const payload = JSON.parse(raw) as TabDragPayload;
				if (Array.isArray(payload?.tabIds) && payload.tabIds.length > 0 && onDrop(payload, this.target) !== 'complete') {
					return;
				}
			}
		} catch {
			// Invalid payloads and failed drop handlers both need to clear the preview.
		}
		this.finishDrop();
	}

	finishDrop() {
		if (this.dropTimeout === null && this.shiftedElements.size === 0 && this.draggedElements.size === 0) return;

		const modified = new Set([...this.shiftedElements, ...this.draggedElements]);
		for (const tab of modified) tab.classList.add(styles.noTransition);
		this.reset();

		if (modified.size > 0) {
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					for (const tab of modified) tab.classList.remove(styles.noTransition);
				});
			});
		}
	}

	endDrag() {
		if (this.dropTimeout === null) this.reset();
	}

	private reset() {
		if (this.dropTimeout !== null) {
			clearTimeout(this.dropTimeout);
			this.dropTimeout = null;
		}
		this.clearPreview();
		for (const tab of this.draggedElements) {
			tab.classList.remove(styles.dragging);
		}
		this.draggedElements.clear();
		this.source = null;
		this.container = null;
	}
}
