import React from 'react';
import { useSnapshot } from 'valtio';

import { CHROME_THEMES, type ChromeTheme } from '../../lib/chromeThemes';
import { syncPrefs } from '../../prefs';
import { CheckIcon } from '../../ui/icons/CheckIcon';

import styles from './ThemePicker.module.css';

export function ThemePicker() {
	const prefs = useSnapshot(syncPrefs.values);
	return (
		<div className={styles.themeGrid}>
			{CHROME_THEMES.map((theme, id) => {
				const isSelected = prefs.theme === id;
				return (
					<button key={id} type="button" onClick={() => (syncPrefs.values.theme = id)} className={styles.themeButton}>
						<Preview {...theme} />
						{isSelected && (
							<div className={styles.selectedThemeIndicator}>
								<CheckIcon />
							</div>
						)}
					</button>
				);
			})}
		</div>
	);
}

const Preview = ({ light, dark }: { light: ChromeTheme; dark: ChromeTheme }) => {
	const clipId = React.useId();
	return (
		<svg width={48} height={48} viewBox="0 0 48 48">
			<defs>
				<clipPath id={clipId}>
					<circle cx="24" cy="24" r="24" />
				</clipPath>
			</defs>
			<g clipPath={`url(#${clipId})`}>
				<rect x="0" y="0" width="48" height="24" fill={`light-dark(${light.frame}, ${dark.frame})`} />
				<rect x="0" y="24" width="24" height="24" fill={`light-dark(${light.activeTab}, ${dark.activeTab})`} />
				<rect x="24" y="24" width="24" height="24" fill={`light-dark(${light.accentSubtle}, ${dark.accentSubtle})`} />
			</g>
		</svg>
	);
};
