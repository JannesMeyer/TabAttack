import { afterEach, describe, expect, test, vi } from 'vite-plus/test';

import { TabStore } from './TabStore';

describe('TabStore with Valtio Map', () => {
	afterEach(() => vi.unstubAllGlobals());

	test('initializes with empty window list', () => {
		const store = new TabStore();
		expect(store.state.windows.size).toEqual(0);
	});

	test('updates tab state directly in proxy Map', () => {
		const store = new TabStore();

		store.state.tabs.set(101, {
			url: 'https://example.com',
			status: 'complete',
			title: 'Example',
			mutedInfo: undefined,
			discarded: false,
			audible: false,
			favIconUrl: '',
			pinned: false,
			attention: false,
		});

		expect(store.state.tabs.get(101)?.title).toBe('Example');
	});

	test('keeps the window order intact when a removed tab is already absent', async () => {
		const event = { addListener: vi.fn() };
		const addListener = vi.fn<typeof chrome.tabs.onRemoved.addListener>();
		vi.stubGlobal('chrome', {
			windows: {
				onCreated: event,
				onRemoved: event,
				getAll: async () => [],
				getCurrent: async () => ({ id: 1 }),
			},
			tabs: {
				onCreated: event,
				onRemoved: { addListener },
				onDetached: event,
				onAttached: event,
				onMoved: event,
				onActivated: event,
				onUpdated: event,
			},
		});
		const store = new TabStore();
		await Promise.resolve();
		store.state.tabOrder.set(1, [10, 20]);
		const [onRemoved] = addListener.mock.calls[0]!;

		onRemoved(30, { windowId: 1, isWindowClosing: false });
		expect(store.state.tabOrder.get(1)).toEqual([10, 20]);

		onRemoved(10, { windowId: 1, isWindowClosing: false });
		expect(store.state.tabOrder.get(1)).toEqual([20]);
	});
});
