import { throwError } from '../lib/throwError';
import type { Command } from '../manifest';

chrome.commands.onCommand.addListener((c, tab) => commands[c as Command](tab));

const commands: Record<Command, (tab: chrome.tabs.Tab | undefined) => unknown> = {
	sidebar_action: tab => {
		if (!tab) {
			return;
		}
		void chrome.sidePanel.open({ windowId: tab.windowId });
	},
	pin_tab: async () => {
		for (const { id, pinned } of await chrome.tabs.query({ lastFocusedWindow: true, highlighted: true })) {
			if (id == null || id === chrome.tabs.TAB_ID_NONE) {
				continue;
			}
			void chrome.tabs.update(id, { pinned: !pinned });
		}
	},
	duplicate_tab: async () => {
		for (const { id } of await chrome.tabs.query({ lastFocusedWindow: true, highlighted: true })) {
			if (id == null || id === chrome.tabs.TAB_ID_NONE) {
				continue;
			}
			void chrome.tabs.duplicate(id);
		}
	},
	move_tab_left: () => moveHighlighted(-1),
	move_tab_right: () => moveHighlighted(+1),
};

/**
 * Move all highlighted tabs in a window to the left or to the right
 */
async function moveHighlighted(delta: number) {
	const { tabs } = await chrome.windows.getLastFocused({ populate: true });
	if (!tabs) {
		return;
	}
	const highlighted = tabs.filter(t => t.highlighted || t.active);
	if (delta > 0) {
		highlighted.reverse();
	}
	for (const tab of highlighted) {
		if (tab.id == null || tab.id === chrome.tabs.TAB_ID_NONE) {
			continue;
		}
		let index = tab.index;
		do {
			index = (tabs.length + index + delta) % tabs.length;
		} while (tab.pinned !== (tabs[index] ?? throwError()).pinned);
		void chrome.tabs.move(tab.id, { index });
	}
}
