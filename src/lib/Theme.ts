import { proxy } from 'valtio/vanilla';

import { approximateFirefoxTheme } from './firefox-theme/approximateFirefoxTheme';

export type ActionType = 'default' | 'sidebar' | 'popup';

export class Theme {
	readonly colors = proxy({
		sidebar: '',
		sidebar_text: '',
		popup: '',
		popup_text: '',
		ntp_background: '',
		ntp_text: '',
		toolbar_text: '',
	});

	constructor() {
		if (typeof browser === 'undefined' || !browser.theme) {
			return;
		}

		const update = (theme: browser._manifest.ThemeType) => Object.assign(this.colors, approximateFirefoxTheme(theme));
		browser.theme.onUpdated.addListener(({ theme }) => update(theme));
		void browser.theme.getCurrent().then(update);
	}
}
