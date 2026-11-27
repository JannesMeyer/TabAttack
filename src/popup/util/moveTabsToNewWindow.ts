export async function moveTabsToNewWindow(tabIds: readonly number[]) {
	const [tabId, ...remainingTabIds] = tabIds;
	if (tabId === undefined) {
		return;
	}

	const newWindow = await chrome.windows.create({ tabId });
	if (newWindow?.id && remainingTabIds.length > 0) {
		await chrome.tabs.move(remainingTabIds, { windowId: newWindow.id, index: -1 });
	}
}
