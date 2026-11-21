import { readdirSync, readFileSync } from 'node:fs';

import { colord, extend } from 'colord';
import labPlugin from 'colord/plugins/lab';
import namesPlugin from 'colord/plugins/names';
import oklchPlugin from 'colord/plugins/oklch';
import { afterAll, describe, expect, test, vi } from 'vite-plus/test';

import { resolveLightDark } from './resolveLightDark';
import { getThemeIconColor, Theme } from './Theme';

extend([labPlugin, namesPlugin, oklchPlugin]);

type ThemeColor = browser._manifest.ThemeColor;
type FirefoxTheme = browser._manifest.ThemeType;
type Manifest = browser._manifest.ThemeManifest;

const fixtures = new URL('./fixtures/', import.meta.url);
const readJson = (path: string) => JSON.parse(readFileSync(new URL(path, fixtures), 'utf8'));
const alpenglow: Manifest = readJson('alpenglow-manifest.json');
const apiTheme: FirefoxTheme = readJson('alpenglow-api-theme.json');

function loadTheme(theme: FirefoxTheme) {
	vi.stubGlobal('browser', {
		theme: {
			onUpdated: {
				addListener: (listener: (event: { theme: FirefoxTheme }) => void) => listener({ theme }),
			},
			getCurrent: async () => theme,
		},
	});
	try {
		return new Theme().colors;
	} finally {
		vi.unstubAllGlobals();
	}
}

test('uses Flame’s new tab background in both schemes when Firefox returns its light palette', () => {
	const flame: Manifest = readJson('acorn-nova-flame-manifest.json');
	const background = loadTheme(flame.theme).main_background;
	expect(resolveLightDark(background, false)).toBe(flame.theme.colors?.ntp_background);
	expect(resolveLightDark(background, true)).toBe(flame.dark_theme?.colors?.ntp_background);
});
const acorn = readdirSync(fixtures, { encoding: 'utf8' })
	.filter(path => path.startsWith('acorn-') && path.endsWith('-manifest.json'))
	.map(path => ({
		name: path.replace(/^acorn-/, '').replace(/-manifest\.json$/, ''),
		manifest: readJson(path) as Manifest,
	}));

function parse(color: ThemeColor) {
	const input = Array.isArray(color) ? { r: color[0], g: color[1], b: color[2], a: color[3] ?? 1 } : color;
	const parsed = colord(input);
	expect(parsed.isValid(), `Invalid fixture color: ${JSON.stringify(color)}`).toBe(true);
	return parsed;
}

// Source manifests can use OKLCH and named colors. Firefox normalizes these
// to RGB(A) arrays; normalize only the inputs consumed by our calculation.
function apiColor(color: ThemeColor | undefined): ThemeColor | undefined {
	if (color == null) return undefined;
	const { r, g, b, a } = parse(color).toRgb();
	return [r, g, b, a];
}

const results: {
	theme: string;
	light: string;
	expected: string;
	generated: string;
	deltaE: number;
}[] = [];

function normalized(theme: FirefoxTheme): FirefoxTheme {
	const light = theme.colors!;
	return {
		...theme,
		colors: {
			...light,
			icons: apiColor(light.icons),
			toolbar_text: apiColor(light.toolbar_text),
			toolbar: apiColor(light.toolbar),
			frame: apiColor(light.frame),
		},
	};
}

function compare(name: string, theme: FirefoxTheme, dark: browser._manifest._ThemeTypeColors) {
	const light = theme.colors!;
	const icon = getThemeIconColor(light);
	const expected = getThemeIconColor(dark);
	expect(icon).toBeDefined();
	expect(expected).toBeDefined();
	const adapted = loadTheme(normalized(theme)).toolbar_text;
	const actual = parse(resolveLightDark(adapted, true));
	const target = parse(expected!);
	// colord normalizes CIEDE2000 to [0, 1]; report the conventional scale.
	const deltaE = actual.delta(target) * 100;
	expect(Number.isFinite(deltaE)).toBe(true);
	expect(actual.alpha()).toBe(1);
	results.push({
		theme: name,
		light: parse(icon!).toHex(),
		expected: target.toHex(),
		generated: actual.toHex(),
		deltaE: Number(deltaE.toFixed(2)),
	});
	return adapted;
}

describe('Acorn dark icon approximation', () => {
	test.each(acorn)('$name', ({ name, manifest }) => {
		compare(name, manifest.theme, manifest.dark_theme?.colors!);
	});
});

test('Alpenglow API response produces the same result as its source manifest', () => {
	const fromApi = compare('alpenglow (API)', apiTheme, alpenglow.dark_theme?.colors!);
	const fromManifest = loadTheme(normalized(alpenglow.theme)).toolbar_text;

	expect(parse(resolveLightDark(fromApi, true)).toRgb()).toEqual(parse(getThemeIconColor(alpenglow.dark_theme?.colors)!).toRgb());
	expect(parse(resolveLightDark(fromApi, true)).toRgb()).toEqual(parse(resolveLightDark(fromManifest, true)).toRgb());
});

test.each(['light', 'dark'] as const)('preserves Activist icon colors with an explicit %s scheme', scheme => {
	const manifest: { theme: FirefoxTheme } = readJson('activist-balanced-manifest.json');
	const theme = normalized(manifest.theme);
	theme.properties = { ...theme.properties, color_scheme: scheme };
	const adapted = loadTheme(theme).toolbar_text;
	const expected = parse(getThemeIconColor(theme.colors)!).toRgb();
	for (const isDark of [false, true]) {
		expect(parse(resolveLightDark(adapted, isDark)).toRgb()).toEqual(expected);
	}
});

afterAll(() => {
	// This is an exploratory comparison, not an assertion of visual accuracy.
	// Lower Delta E means closer; no accuracy threshold has been chosen yet.
	console.table(results);
});
