import { afterEach, describe, expect, test, vi } from 'vite-plus/test';

import { MIME_TYPE } from './constants';
import { DragDropManager } from './DragDropManager';
import { createDragGhost } from './dragGhost';

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('dnd library', () => {
	test('has valid MIME type', () => {
		expect(MIME_TYPE).toBe('application/x-tabattack-tabs');
	});

	test('creates drag ghost element', () => {
		// Mock the canvas API in the Node test environment
		const mockElement = {
			className: '',
			style: {} as Record<string, string>,
			childNodes: [] as any[],
			appendChild(child: any) {
				this.childNodes.push(child);
			},
			querySelectorAll() {
				return this.childNodes;
			},
			getContext() {
				return null;
			},
		};

		vi.stubGlobal('document', {
			createElement: () => ({ ...mockElement }),
			querySelector: () => null,
		});

		const ghost = createDragGhost([101]);
		expect(ghost.className).toMatch(/\S/);
		expect(ghost.style.width).toBe('36px');
		expect(ghost.style.height).toBe('28px');
	});

	test('previews a same-window drag in both directions and skips selected rows', () => {
		const { tabs, frames, transfer } = mockDrag();
		const manager = new DragDropManager();
		const [first, second, third, last] = tabs;
		const payload = { tabIds: [1, 3], sourceWindowId: 1 };
		manager.startDrag({ dataTransfer: transfer, currentTarget: last.element }, payload, 'https://example.com');
		expect(transfer.getData(MIME_TYPE)).toBe(JSON.stringify(payload));
		expect(transfer.getData('text/plain')).toBe('https://example.com');
		expect(last.element.dataset.dragging).toBe('');
		expect(second.element.dataset.dragging).toBe('');

		manager.previewTab({ currentTarget: first.element, clientY: 100 }, { id: 4, windowId: 1 });
		expect(first.element.dataset.shift).toBe('down');
		manager.previewTab({ currentTarget: last.element, clientY: 219 }, { id: 1, windowId: 1 });
		expect(first.element.dataset).toEqual({ tab: '4' });
		expect(third.element.dataset.shift).toBe('up');
		expect(last.element.dataset.shift).not.toBe('up');

		manager.endDrag();
		for (const frame of frames) {
			frame(0);
		}
		vi.runAllTimers();
		for (const { element } of tabs) {
			expect(Object.keys(element.dataset)).toEqual(['tab']);
		}
	});

	test('keeps a cross-window preview until the target window finishes the drop', () => {
		const { tabs, frames, transfer } = mockDrag();
		const manager = new DragDropManager();
		const [first, second, third, last] = tabs;
		const payload = { tabIds: [8, 9], sourceWindowId: 2 };
		transfer.setData(MIME_TYPE, JSON.stringify(payload));
		manager.previewTab({ currentTarget: second.element, clientY: 130 }, { id: 3, windowId: 1 });
		expect(first.element.dataset).toEqual({ tab: '4' });
		for (const tab of [second, third, last]) {
			expect(tab.element.dataset.shift).toBe('down');
		}

		const onDrop = vi.fn();
		manager.drop(transfer, onDrop);
		expect(onDrop).toHaveBeenCalledExactlyOnceWith(payload, { id: 3, position: 'top' });
		manager.endDrag();
		expect(second.element.dataset.shift).toBe('down');
		manager.finishDrop();
		expect(second.element.dataset).toEqual({ tab: '3', noTransition: '' });
		for (const frame of frames) {
			frame(0);
		}
		for (const { element } of tabs) {
			expect(Object.keys(element.dataset)).toEqual(['tab']);
		}
		expect(vi.getTimerCount()).toBe(0);
	});

	test.each(['timeout', 'complete', 'invalid'] as const)('cleans up a drop after %s', outcome => {
		const {
			tabs: [tab],
			transfer,
		} = mockDrag();
		const manager = new DragDropManager();
		manager.previewTab({ currentTarget: tab.element, clientY: 100 }, { id: 4, windowId: 1 });
		transfer.setData(MIME_TYPE, outcome === 'invalid' ? '{' : JSON.stringify({ tabIds: [8], sourceWindowId: 2 }));
		const onDrop = vi.fn(() => (outcome === 'complete' ? ('complete' as const) : undefined));
		manager.drop(transfer, onDrop);
		if (outcome === 'timeout') {
			expect(tab.element.dataset.shift).toBe('down');
			vi.runAllTimers();
		}
		expect(tab.element.dataset.shift).not.toBe('down');
		expect(onDrop).toHaveBeenCalledTimes(outcome === 'invalid' ? 0 : 1);
	});
});

function mockDrag() {
	vi.useFakeTimers();
	const frames: FrameRequestCallback[] = [];
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
	const container = {
		getBoundingClientRect: () => ({ top: 100 }),
		scrollTop: 0,
		get children() {
			return { length: tabs.length, item: (index: number) => tabs[index]?.element ?? null };
		},
	};
	const createTab = (id: number, index: number) => {
		const element = {
			dataset: { tab: String(id) },
			closest: () => container,
			offsetTop: index * 30,
			offsetHeight: 30,
		} as unknown as HTMLElement;
		return { element };
	};
	const tabs = [createTab(4, 0), createTab(3, 1), createTab(2, 2), createTab(1, 3)] as const;
	vi.stubGlobal('document', {
		body: { appendChild: vi.fn() },
		createElement: () => ({ style: {}, getContext: () => null, remove: vi.fn() }),
		querySelector: (selector: string) => tabs.find(({ element }) => selector === `[data-tab="${element.dataset.tab}"]`)?.element ?? null,
	});
	const data = new Map<string, string>();
	const transfer = {
		setData: (type: string, value: string) => data.set(type, value),
		getData: (type: string) => data.get(type) ?? '',
		setDragImage: vi.fn(),
	} as unknown as DataTransfer;
	return { tabs, frames, transfer };
}
