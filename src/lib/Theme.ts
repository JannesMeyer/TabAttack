import { argbFromRgb, Hct, hexFromArgb, lstarFromArgb } from '@material/material-color-utilities';
import { colord } from 'colord';
import { proxy } from 'valtio/vanilla';

export type ActionType = 'default' | 'sidebar' | 'popup';

export class Theme {
	readonly colors = proxy({
		main_background: '',
		main_text: '',
		toolbar_text: '',
	});

	constructor(type: ActionType = 'default') {
		/**
		 * Important notes:
		 * - Assumes `browser.theme.native-theme` to be disabled.
		 * - `theme` doesn't expose `dark_theme` (https://bugzilla.mozilla.org/show_bug.cgi?id=1542044)
		 */
		const handleFirefoxTheme = (theme: browser._manifest.ThemeType) => {
			const { colors, properties } = theme;
			const colorScheme = properties?.color_scheme;
			if (type === 'sidebar') {
				this.colors.main_background = colors ? toCssColor(colors.sidebar, 'light-dark(#fff, #2d2d2d)') : 'light-dark(#fff, #1c1b22)';
				this.colors.main_text = colors ? toCssColor(colors?.sidebar_text, 'light-dark(#272727, #dfdfdf)') : 'light-dark(#272727, #dcdcdd)';
			} else if (type === 'popup') {
				this.colors.main_background = toCssColor(colors?.popup, 'light-dark(#f9f9fb, #2b2a32)');
				this.colors.main_text = toCssColor(colors?.popup_text);
			} else {
				const background = colors?.ntp_background;
				const surface = rgba(background);
				const toolbarText = rgba(colors?.toolbar_text);
				const alternate = surface && toolbarText?.[3] === 1 && isDarkColor(toolbarText) !== isDarkColor(surface)
					? colors?.toolbar_text
					: 'Canvas';
				this.colors.main_background = getThemeColor(background, {
					background,
					alternate,
					colorScheme,
					fallback: 'light-dark(#f9f9fb, #2b2a32)',
				});
				this.colors.main_text = getThemeColor(colors?.ntp_text, { background, alternate: 'CanvasText', colorScheme });
			}

			const icon = rgba(getThemeIconColor(colors));
			const frame = rgba(colors?.frame);
			const toolbar = opaqueBackground(rgba(colors?.toolbar), frame);
			const alpenglow = isAlpenglow(theme);
			const alternateFrame = toolbar && frame?.[3] === 1 && isDarkColor(frame) === isDarkColor(toolbar)
				? colors?.frame
				: undefined;
			this.colors.toolbar_text = getThemeColor(icon && [...icon], {
				background: alpenglow ? '#fff' : icon?.[3] === 1 ? toolbar : undefined,
				alternate: alpenglow ? 'hsla(271, 100%, 77%, 1)' : alternateFrame,
				colorScheme,
				fallback: 'light-dark(rgb(91, 91, 102), rgb(251, 251, 254))',
			});
		};

		try {
			browser.theme.onUpdated.addListener(({ theme }) => handleFirefoxTheme(theme));
			browser.theme.getCurrent().then(theme => handleFirefoxTheme(theme));
		} catch {
			// Chrome fallback
		}
	}
}

export function getThemeIconColor(colors: browser._manifest._ThemeTypeColors | undefined) {
	return colors?.icons ?? colors?.toolbar_text ?? colors?.bookmark_text;
}

type ThemeColor = browser._manifest.ThemeColor;

export function getThemeColor(
	color: ThemeColor | undefined,
	{ background, alternate, colorScheme, fallback = '' }: {
		background?: ThemeColor;
		alternate?: ThemeColor;
		colorScheme?: NonNullable<browser._manifest.ThemeType['properties']>['color_scheme'];
		fallback?: string;
	},
): string {
	const original = toCssColor(color, fallback);
	if (!color || colorScheme === 'light' || colorScheme === 'dark') return original;

	// Firefox can report the base palette while displaying its alternate variant.
	const surface = rgba(background);
	if (surface?.[3] !== 1) return original;
	const isDark = isDarkColor(surface);
	if (!alternate) {
		const source = rgba(color);
		if (!source) return original;
		const { hue, chroma } = Hct.fromInt(argbFromRgb(source[0], source[1], source[2]));
		alternate = hexFromArgb(Hct.from(hue, chroma, isDark ? 10 : 90).toInt());
	}
	const counterpart = toCssColor(alternate);
	return isDark ? `light-dark(${counterpart}, ${original})` : `light-dark(${original}, ${counterpart})`;
}

function isAlpenglow(theme: browser._manifest.ThemeType): boolean {
	const hasAsset = (name: string) =>
		theme.images?.additional_backgrounds?.some(bg => typeof bg === 'string' && (bg === name || bg.endsWith(`/${name}`)));
	return !!(hasAsset('background-noodles-right.svg') && hasAsset('background-noodles-left.svg'));
}

type Rgba = NonNullable<ReturnType<typeof rgba>>;

function opaqueBackground(surface: Rgba | undefined, frame: Rgba | undefined) {
	const background = surface ?? frame;
	if (!background || (background[3] < 1 && frame?.[3] !== 1)) {
		return;
	}
	const alpha = Math.min(background[3], 1);
	return background.slice(0, 3).map((channel, index) => Math.round(channel * alpha + (frame?.[index] ?? 0) * (1 - alpha))) as [
		number,
		number,
		number,
	];
}

function isDarkColor([r, g, b]: readonly [number, number, number, ...number[]]): boolean {
	return lstarFromArgb(argbFromRgb(r, g, b)) < 50;
}

function toCssColor(color: browser._manifest.ThemeColor | undefined | null, fallback = ''): string {
	if (!color) {
		return fallback;
	}
	if (Array.isArray(color)) {
		const [r, g, b, a = 1] = color;
		return `rgba(${r}, ${g}, ${b}, ${a})`;
	}
	return color;
}

function rgba(color: browser._manifest.ThemeColor | undefined | null) {
	if (color == null) {
		return;
	}
	const input = Array.isArray(color)
		? { r: color[0], g: color[1], b: color[2], a: color[3] ?? 1 }
		: color;
	const parsed = colord(input);
	if (!parsed.isValid()) {
		return;
	}
	const { r, g, b, a } = parsed.toRgb();
	return [r, g, b, a] as const;
}
