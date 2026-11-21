import React from 'react';

type KeyboardKey = ' ' | 'Enter' | 'ArrowUp' | 'ArrowDown' | 'ArrowRight' | 'Escape' | (string & {});

type ShortcutOptions = {
	enabled?: boolean;
	allowInInput?: boolean;
};

export function useShortcut(
	keys: KeyboardKey | readonly KeyboardKey[],
	callback: (event: KeyboardEvent) => boolean | undefined,
	options: ShortcutOptions = {},
) {
	const onKeyDown = React.useEffectEvent((ev: KeyboardEvent) => {
		if (ev.defaultPrevented || options.enabled === false) {
			return;
		}
		if (typeof keys === 'string' ? keys !== ev.key : !keys.includes(ev.key)) {
			return;
		}
		const target = ev.target;
		if (
			!options.allowInInput &&
			target instanceof HTMLElement &&
			(target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
		) {
			return;
		}
		const success = callback(ev);
		if (success) {
			ev.preventDefault();
		}
	});
	React.useEffect(() => {
		addEventListener('keydown', onKeyDown);
		return () => removeEventListener('keydown', onKeyDown);
	}, []);
}
