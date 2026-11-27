import React from 'react';

import { isFirefox, isSafari } from '../../lib/isFirefox';
import { DefaultIcon } from '../../ui/icons/DefaultIcon';
import { ExtensionIcon } from '../../ui/icons/ExtensionIcon';
import { LoadingIcon } from '../../ui/icons/LoadingIcon';

const faviconBaseUrl = chrome.runtime.getURL('/_favicon/');

type Props = {
	loading: boolean;
	favIconUrl: string | undefined;
	url: string;
	className?: string;
};

export { memo as TabIcon };
const memo = React.memo(function TabIcon({ loading, favIconUrl, url, ...props }: Props) {
	const [error, setError] = React.useState(false);
	if (error || isSafari) {
		return <DefaultIcon {...props} />;
	}
	if (loading) {
		return <LoadingIcon {...props} />;
	}
	if (favIconUrl === 'chrome://mozapps/skin/extensions/extension.svg' || url.startsWith('chrome://extensions/')) {
		return <ExtensionIcon {...props} />;
	}
	if (isFirefox) {
		if (favIconUrl) {
			return <img {...props} src={favIconUrl} onError={() => setError(true)} />;
		}
		return <span {...props} />;
	}
	if (url.startsWith('chrome://')) {
		return <DefaultIcon {...props} />;
	}
	const u = new URL(faviconBaseUrl);
	u.searchParams.set('pageUrl', url);
	u.searchParams.set('size', (16 * devicePixelRatio).toString());
	return <img {...props} src={u.toString()} onError={() => setError(true)} />;
});
