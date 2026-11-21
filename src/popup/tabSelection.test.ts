import { expect, test } from 'vite-plus/test';

import { clearSelection, selection, selectTabRange, toggleTabSelection } from './tabSelection';

test('manages tab selection and ranges', () => {
	const order = [10, 20, 30, 40, 50];

	// Toggle selection
	toggleTabSelection(20);
	expect(selection.selectedTabIds.has(20)).toBe(true);
	expect(selection.selectedTabIds.size).toBe(1);

	// Range select from 20 to 40
	selectTabRange(order, 40);
	expect(selection.selectedTabIds.has(20)).toBe(true);
	expect(selection.selectedTabIds.has(30)).toBe(true);
	expect(selection.selectedTabIds.has(40)).toBe(true);
	expect(selection.selectedTabIds.has(10)).toBe(false);
	expect(selection.selectedTabIds.size).toBe(3);

	// Clear selection
	clearSelection();
	expect(selection.selectedTabIds.size).toBe(0);
});
