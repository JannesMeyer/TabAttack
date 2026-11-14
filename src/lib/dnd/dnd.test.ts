import { afterEach, describe, expect, test, vi } from 'vitest';
import { MIME_TYPE } from './constants';
import { DragDropManager } from './DragDropManager';
import { createDragGhost } from './dragGhost';
import * as styles from './dragGhost.css';

afterEach(() => {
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
		expect(ghost.className).toBe(styles.tabDragGhost);
	});

	test('DragDropManager tracks lifecycle and cleans up classes', () => {
		const manager = new DragDropManager();

		expect(manager.getActiveDropTarget()).toBeNull();
		manager.cleanup();
		expect(manager.getActiveDropTarget()).toBeNull();
	});
});
