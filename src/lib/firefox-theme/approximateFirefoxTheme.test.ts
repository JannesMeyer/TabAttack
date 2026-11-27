import { readdirSync, readFileSync } from 'node:fs';

import { colord, extend } from 'colord';
import labPlugin from 'colord/plugins/lab';
import namesPlugin from 'colord/plugins/names';
import oklchPlugin from 'colord/plugins/oklch';
import { afterAll, describe, expect, test } from 'vite-plus/test';

import { resolveLightDark } from '../resolveLightDark';
import { approximateFirefoxTheme } from './approximateFirefoxTheme';
import { getThemeIconColor } from './getThemeIconColor';
import { parseThemeColor } from './parseThemeColor';

extend([labPlugin, namesPlugin, oklchPlugin]);

const fixtures = new URL('./fixtures/', import.meta.url);
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, fixtures), 'utf8'));

const themeManifests = readdirSync(fixtures)
	.filter(path => path.endsWith('.json'))
	.map(path => ({
		name: path.replace(/\.json$/, ''),
		manifest: readJson(path) as browser._manifest.ThemeManifest,
	}));
const pairedThemes = themeManifests.filter(({ manifest }) => manifest.dark_theme);

function parse(color: browser._manifest.ThemeColor) {
	const [r = NaN, g = NaN, b = NaN, a = 1] = Array.isArray(color) ? color : [];
	const parsed = colord(typeof color === 'string' ? color : { r, g, b, a });
	expect(parsed.isValid(), `Invalid fixture color: ${JSON.stringify(color)}`).toBe(true);
	return parsed;
}

// Source manifests can use OKLCH and named colors. Firefox normalizes these
// to RGB(A) arrays; normalize only the inputs consumed by our calculation.
function apiColor(color: browser._manifest.ThemeColor | undefined): browser._manifest.ThemeColor | undefined {
	if (color == null) {
		return undefined;
	}
	const { r, g, b, a } = parse(color).toRgb();
	return [r, g, b, a];
}

const results: {
	theme: string;
	deltaE: number;
}[] = [];

function normalized(theme: browser._manifest.ThemeType): browser._manifest.ThemeType {
	const light = theme.colors!;
	return {
		...theme,
		colors: {
			...light,
			icons: apiColor(light.icons),
			toolbar_text: apiColor(light.toolbar_text),
			toolbar: apiColor(light.toolbar),
			tab_line: apiColor(light.tab_line),
			frame: apiColor(light.frame),
		},
	};
}

function compare(name: string, value: string, light: browser._manifest.ThemeColor, expected: browser._manifest.ThemeColor, maxDeltaE: number) {
	const actual = parse(resolveLightDark(value, true));
	const target = parse(expected);
	// colord normalizes CIEDE2000 to [0, 1]; report the conventional scale.
	const deltaE = actual.delta(target) * 100;
	expect(parse(resolveLightDark(value, false)).toRgb()).toEqual(parse(light).toRgb());
	expect(deltaE, name).toBeLessThan(maxDeltaE);
	expect(actual.alpha()).toBe(target.alpha());
	results.push({
		theme: name,
		deltaE: Number(deltaE.toFixed(2)),
	});
}

describe('Firefox dark icon approximation', () => {
	test.each(pairedThemes)('$name', ({ name, manifest }) => {
		const icon = approximateFirefoxTheme(normalized(manifest.theme)).toolbar_text;
		compare(
			name,
			icon,
			getThemeIconColor(manifest.theme.colors)!,
			getThemeIconColor(manifest.dark_theme?.colors)!,
			name.startsWith('classic-') ? 3 : 4,
		);
	});
});

for (const panel of ['default', 'sidebar', 'popup'] as const) {
	describe(`Firefox ${panel} color approximation`, () => {
		test.each(pairedThemes)('$name', ({ name, manifest }) => {
			const colors = approximateFirefoxTheme(normalized(manifest.theme));
			const backgroundKey = panel === 'default' ? 'ntp_background' : panel;
			const textKey = panel === 'default' ? 'ntp_text' : (`${panel}_text` as const);
			for (const [key, value] of [
				[backgroundKey, colors[backgroundKey]],
				[textKey, colors[textKey]],
			] as const) {
				const light = manifest.theme.colors?.[key];
				const dark = manifest.dark_theme?.colors?.[key];
				if (light == null && dark == null) {
					expect(value).toBe(key === 'popup' ? 'light-dark(#f9f9fb, #2b2a32)' : '');
					continue;
				}
				if (key === 'ntp_background' && dark != null) {
					const palette = manifest.theme.colors;
					const source = palette?.ntp_text ?? palette?.toolbar_text;
					if (source != null && parse(source).toHex() === parse(dark).toHex()) {
						expect(parse(resolveLightDark(value, true)).toRgb()).toEqual(parse(dark).toRgb());
					}
				}
				compare(`${name} ${key}`, value, light!, dark!, 12);
			}
		});
	});
}

describe('Firefox single-palette themes', () => {
	test.each(themeManifests.filter(({ manifest }) => !manifest.dark_theme))('preserves $name icons with an explicit scheme', ({ manifest }) => {
		const theme = normalized(manifest.theme);
		const expected = parse(getThemeIconColor(theme.colors)!).toRgb();
		for (const scheme of ['light', 'dark'] as const) {
			const adapted = approximateFirefoxTheme({ ...theme, properties: { ...theme.properties, color_scheme: scheme } }).toolbar_text;
			for (const isDark of [false, true]) {
				expect(parse(resolveLightDark(adapted, isDark)).toRgb()).toEqual(expected);
			}
		}
	});
});

afterAll(() => {
	// Lower Delta E means a closer match to the manifest’s dark palette.
	console.table(results);
});

test('parses Firefox theme color formats', () => {
	expect(parseThemeColor([12, 34, 56])).toEqual([12, 34, 56, 1]);
	expect(parseThemeColor('#12345678')).toEqual([18, 52, 86, 0.47]);
	expect(parseThemeColor('rgb(100% 0% 50% / 25%)')).toEqual([255, 0, 128, 0.25]);
	expect(parseThemeColor('hsla(120, 100%, 50%, 0.123)')).toEqual([0, 255, 0, 0.123]);
	expect(parseThemeColor('rgb(1 2)')).toBeUndefined();
});
