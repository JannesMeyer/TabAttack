import { subscribe } from 'valtio/vanilla';

import Icon from './background/Icon';
import { prefersDark } from './lib/resolveLightDark';
import { TabStore } from './lib/TabStore';
import './background/commands';
import { Theme } from './lib/Theme';

// Firefox/Safari: per-window icon
if (typeof devicePixelRatio !== 'undefined') {
	const store = new TabStore();
	const theme = new Theme();
	const sizes = [16, 19, 32, 38];
	const icons = sizes.map(size => ({ size, icon: new Icon(size, theme) }));

	subscribe(store.state, render);
	subscribe(theme.colors, render);
	prefersDark?.addEventListener('change', render);
	render();

	function render() {
		for (const [id, { type }] of store.state.windows.entries()) {
			if (type !== 'normal') {
				continue;
			}
			const count = store.state.tabOrder.get(id)?.length ?? 0;

			const imageData: Record<number, ImageData> = {};
			for (const { size, icon } of icons) {
				imageData[size] = icon.render(count);
			}
			void browser.action.setIcon({ windowId: id, imageData });
		}
	}
}
