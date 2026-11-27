import { proxy } from 'valtio/vanilla';
import { proxyMap } from 'valtio/vanilla/utils';

import { throwError } from '../lib/throwError';

type Window = Required<Pick<chrome.windows.Window, 'id' | 'type' | 'incognito'>>;
type Tab = ReturnType<typeof createTab>;

const properties = [
	'url',
	'status',
	'title',
	'mutedInfo',
	'discarded',
	'audible',
	'favIconUrl',
	'pinned',
	'attention',
] satisfies (keyof browser.tabs.Tab)[];

function createTab(tab: Pick<browser.tabs.Tab, (typeof properties)[number]>) {
	return {
		url: tab.url ?? throwError('missing url'),
		status: tab.status ?? throwError('missing status'),
		title: tab.title ?? throwError('missing title'),
		mutedInfo: tab.mutedInfo,
		discarded: tab.discarded,
		audible: tab.audible,
		favIconUrl: tab.favIconUrl,
		pinned: tab.pinned,
		attention: tab.attention,
	};
}

export class TabStore {
	state = proxy({
		initialWindowId: undefined as number | undefined,
		windows: proxyMap<number, Window>(),
		tabs: proxyMap<number, Tab>(),
		tabOrder: proxyMap<number, (number | undefined)[]>(),
		activeTabs: proxyMap<number, number>(),
	});

	constructor() {
		if (typeof chrome !== 'undefined') {
			void chrome.windows.getCurrent().then(({ id }) => (this.state.initialWindowId = id));
			void this.initialize();
		}
	}

	private async initialize() {
		const windows = await chrome.windows.getAll({ populate: true });
		for (const { id = throwError(), type = throwError(), incognito, tabs = [] } of windows) {
			this.state.windows.set(id, { id, type, incognito });
			this.state.tabOrder.set(
				id,
				tabs.map(t => t.id),
			);
			for (const t of tabs) {
				const tabId = t.id ?? throwError();
				const tab = createTab(t);
				this.state.tabs.set(tabId, tab);
				if (t.active) {
					this.state.activeTabs.set(id, tabId);
				}
			}
		}

		chrome.windows.onCreated.addListener(({ id = throwError(), type = throwError(), incognito, tabs }) => {
			// console.debug('window created', id);
			this.state.windows.set(id, { id, type, incognito });
			if (tabs) {
				this.state.tabOrder.set(
					id,
					tabs.map(t => t.id),
				);
			}
		});

		chrome.windows.onRemoved.addListener(id => {
			// console.debug('window removed', id);
			this.state.windows.delete(id);
			this.state.activeTabs.delete(id);
			this.state.tabOrder.delete(id);
		});

		chrome.tabs.onCreated.addListener(tab => {
			const id = tab.id ?? throwError();
			// console.debug('tab created', id);
			this.state.tabs.set(id, createTab(tab));
			getOrInsert(this.state.tabOrder, tab.windowId, []).splice(tab.index, 0, id);
		});

		chrome.tabs.onRemoved.addListener((tabId, info) => {
			// console.debug('tab removed', tabId, info);
			this.state.tabs.delete(tabId);
			const tabOrder = this.state.tabOrder.get(info.windowId);
			if (info.isWindowClosing) {
				this.state.windows.delete(info.windowId);
				this.state.tabOrder.delete(info.windowId);
			} else if (tabOrder) {
				const index = tabOrder.indexOf(tabId);
				if (index !== -1) {
					tabOrder.splice(index, 1);
				}
			}
		});

		chrome.tabs.onDetached.addListener((tabId, info) => {
			// console.debug('tab detached', tabId, info);
			const tabOrder = this.state.tabOrder.get(info.oldWindowId) ?? throwError();
			this.state.tabOrder.set(
				info.oldWindowId,
				tabOrder.filter(id => id !== tabId),
			);
		});

		chrome.tabs.onAttached.addListener((tabId, info) => {
			// console.debug('tab attached', tabId, info);
			const tabOrder = this.state.tabOrder.get(info.newWindowId) ?? [];
			this.state.tabOrder.set(info.newWindowId, tabOrder.toSpliced(info.newPosition, 0, tabId));
		});

		chrome.tabs.onMoved.addListener((_, info) => {
			// console.debug('tab moved', _, info);
			this.state.tabOrder.set(info.windowId, moveItem(this.state.tabOrder.get(info.windowId) ?? throwError(), info.fromIndex, info.toIndex));
		});

		chrome.tabs.onActivated.addListener(({ windowId, tabId }) => {
			this.state.activeTabs.set(windowId, tabId);
		});

		chrome.tabs.onUpdated.addListener((tabId, info) => {
			const tab = this.state.tabs.get(tabId);
			if (!tab) {
				return;
			}
			for (const [key, value] of Object.entries(info)) {
				if (Object.hasOwn(tab, key)) {
					(tab as any)[key] = value;
				}
			}
		});
	}
}

// Native getOrInsert is not supported by valtio yet
function getOrInsert<K, V>(map: Map<K, V>, key: K, defaultValue: V) {
	let value = map.get(key);
	if (value == null) {
		map.set(key, (value = defaultValue));
	}
	return value;
}

function moveItem<T>(array: readonly T[], fromIndex: number, toIndex: number) {
	const copy = array.slice();
	const removed = copy.splice(fromIndex, 1);
	if (removed.length === 0) {
		throw new Error(`No item at index ${fromIndex}`);
	}
	copy.splice(toIndex, 0, removed[0]!);
	return copy;
}
