import { expect, test, vi } from 'vite-plus/test';

import Preferences from './Preferences';

test('persists local changes without writing storage updates back', async () => {
	const defaults = { theme: 0, enabled: true };
	const get = vi.fn<(keys: typeof defaults, callback: (stored: typeof defaults) => void) => void>();
	const addListener = vi.fn<(listener: (changes: Record<string, chrome.storage.StorageChange>) => void) => void>();
	const set = vi.fn();
	const area = { get, onChanged: { addListener }, set } as unknown as chrome.storage.StorageArea;
	const prefs = new Preferences(defaults, area);
	const [, finishRead] = get.mock.calls[0]!;
	const [onChanged] = addListener.mock.calls[0]!;

	finishRead({ theme: 2, enabled: true });
	await Promise.resolve();
	expect(prefs.values.theme).toBe(2);
	expect(set).not.toHaveBeenCalled();

	onChanged({ theme: { newValue: 3 }, enabled: { newValue: false } });
	await Promise.resolve();
	expect(prefs.values).toEqual({ theme: 3, enabled: false });
	expect(set).not.toHaveBeenCalled();

	prefs.values.theme = 4;
	await Promise.resolve();
	expect(set).toHaveBeenCalledExactlyOnceWith({ theme: 4, enabled: false });
});
