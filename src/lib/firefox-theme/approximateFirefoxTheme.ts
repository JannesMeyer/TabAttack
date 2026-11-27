import {
	argbFromRgb,
	blueFromArgb,
	clampInt,
	differenceDegrees,
	greenFromArgb,
	Hct,
	hexFromArgb,
	lerp,
	lstarFromArgb,
	redFromArgb,
} from '@material/material-color-utilities';

import { getThemeIconColor } from './getThemeIconColor';
import { parseThemeColor } from './parseThemeColor';

type Rgba = [number, number, number, number];

// browser.nova.enabled
// browser.theme.native-theme: false

/**
 * Firefox exposes the base palette even when its dark variant is displayed.
 * https://bugzilla.mozilla.org/show_bug.cgi?id=1542044.
 */
export function approximateFirefoxTheme(theme: browser._manifest.ThemeType) {
	const { colors, properties } = theme;
	const colorScheme = properties?.color_scheme;

	const iconColor = getThemeIconColor(colors);
	const icon = parseThemeColor(iconColor);
	const frame = parseThemeColor(colors?.frame);
	const frameDark = frame && isDarkColor(frame);
	// A translucent toolbar gets its visible brightness from the frame behind it.
	const toolbarLayer = parseThemeColor(colors?.toolbar);
	const toolbar = opaqueBackground(toolbarLayer, frame);
	const toolbarDark = toolbar && isDarkColor(toolbar);
	// An explicit icon and a frame on the same side of light/dark as the toolbar
	// make the frame a useful alternate foreground. Text-only themes can be neutral grays.
	const useFrame = colors?.icons != null && isOpaque(frame) && toolbarDark === frameDark;
	const accent = parseThemeColor(colors?.tab_line);
	const estimate = useFrame && !frameDark && isOpaque(toolbarLayer) && isOpaque(accent) ? estimateDarkIcon(toolbarLayer, frame, accent) : undefined;
	const alternate = estimate ?? (useFrame ? colors.frame : icon && alternateIconColor(icon, accent));
	// A light base palette can declare its scheme even when Firefox displays its alternate ramp.
	const paletteScheme = estimate && colorScheme === 'light' ? undefined : colorScheme;
	const resolveToolbar = createColorResolver(toolbarDark, paletteScheme);
	const toolbarText = resolveToolbar(icon && iconColor, {
		parsed: icon,
		alternate,
		fallback: 'light-dark(rgb(91, 91, 102), rgb(251, 251, 254))',
	});
	const sidebar = parseThemeColor(colors?.sidebar);
	const popup = parseThemeColor(colors?.popup);
	const matchesIcon = (text: Rgba | undefined) => icon && text?.every((channel, i) => channel === icon[i]);

	// A contrasting panel already supplies colors chosen by the author for the opposite scheme.
	const sidebarDark = sidebar && isDarkColor(sidebar);
	const popupDark = popup && isDarkColor(popup);
	const contrastingPanels = sidebarDark !== undefined && popupDark !== undefined && sidebarDark !== popupDark;
	const usePopup = contrastingPanels && isOpaque(popup);
	const useSidebar = contrastingPanels && isOpaque(sidebar);

	// A dark popup on a light toolbar already belongs to the reported base palette.
	const panelScheme = (dark: boolean | undefined) =>
		toolbarDark !== undefined && dark !== undefined && toolbarDark !== dark ? (dark ? 'dark' : 'light') : paletteScheme;

	const resolveSidebar = createColorResolver(isOpaque(sidebar) ? sidebarDark : undefined, panelScheme(sidebarDark));
	const resolvePopup = createColorResolver(isOpaque(popup) ? popupDark : undefined, panelScheme(popupDark));
	const sidebarText = parseThemeColor(colors?.sidebar_text);
	const popupText = parseThemeColor(colors?.popup_text);

	// Text that matches the toolbar icon can use its alternate estimate on a neutral surface.
	const neutralSurface = (dark: boolean | undefined) => hexFromArgb(Hct.from(0, 0, dark ? 95 : 8).toInt());
	const textAlternate = (text: Rgba | undefined, dark: boolean | undefined) =>
		matchesIcon(text) ? alternate : isOpaque(frame) && frameDark === dark ? colors?.frame : undefined;

	const sidebarBackground = resolveSidebar(colors?.sidebar, {
		parsed: sidebar,
		alternate: usePopup
			? colors?.popup
			: matchesIcon(sidebarText)
				? neutralSurface(sidebarDark)
				: sidebar && isOpaque(sidebarText) && isDarkColor(sidebarText) !== sidebarDark
					? colors?.sidebar_text
					: sidebarDark
						? '#fff'
						: '#2d2d2d',
		fallback: colors ? 'light-dark(#fff, #2d2d2d)' : 'light-dark(#fff, #1c1b22)',
	});
	const sidebarForeground = resolveSidebar(colors?.sidebar_text, {
		parsed: sidebarText,
		alternate: usePopup ? colors?.popup_text : textAlternate(sidebarText, sidebarDark),
		fallback: colors ? 'light-dark(#272727, #dfdfdf)' : 'light-dark(#272727, #dcdcdd)',
	});
	const popupBackground = resolvePopup(colors?.popup, {
		parsed: popup,
		alternate: useSidebar ? colors?.sidebar : matchesIcon(popupText) ? neutralSurface(popupDark) : popupDark ? '#f9f9fb' : '#2b2a32',
		fallback: 'light-dark(#f9f9fb, #2b2a32)',
	});
	const popupForeground = resolvePopup(colors?.popup_text, {
		parsed: popupText,
		alternate: useSidebar ? colors?.sidebar_text : textAlternate(popupText, popupDark),
	});

	const background = colors?.ntp_background;
	const surface = parseThemeColor(background);
	const text = colors?.ntp_text;
	const foreground = parseThemeColor(text);
	const dark = surface && isDarkColor(surface);
	// A tinted page often reuses its foreground as the opposite background.
	// Themes that omit page text can still supply that shade as toolbar text.
	const candidate = text ?? colors?.toolbar_text;
	const candidateColor = text != null ? foreground : candidate === iconColor ? icon : parseThemeColor(candidate);
	const opposite = isOpaque(candidateColor) && surface && isDarkColor(candidateColor) !== dark;
	const neutralPage = surface && foreground && !estimate && toHct(surface).chroma < 10;
	const alternateBackground = neutralPage ? (dark ? '#f9f9fb' : '#2b2a32') : opposite ? candidate : 'Canvas';
	const sameAsIcon = matchesIcon(foreground);
	const alternateText = sameAsIcon
		? alternate
		: surface && isOpaque(popup) && popupDark !== dark
			? colors?.popup_text
			: surface && isOpaque(frame) && frameDark === dark
				? colors?.frame
				: undefined;
	const resolveNewTab = createColorResolver(isOpaque(surface) ? dark : undefined, paletteScheme);
	const ntpBackground = resolveNewTab(background, {
		parsed: surface,
		alternate: alternateBackground,
		fallback: 'light-dark(#f9f9fb, #2b2a32)',
	});
	const ntpText = resolveNewTab(text, {
		parsed: foreground,
		alternate: alternateText ?? 'CanvasText',
	});

	return {
		toolbar_text: toolbarText,
		sidebar: sidebarBackground,
		sidebar_text: sidebarForeground,
		popup: popupBackground,
		popup_text: popupForeground,
		ntp_background: ntpBackground,
		ntp_text: ntpText,
	};
}

function createColorResolver(dark: boolean | undefined, colorScheme: NonNullable<browser._manifest.ThemeType['properties']>['color_scheme']) {
	// Firefox can report the base palette while displaying its alternate variant.
	const useAlternate = dark !== undefined && colorScheme !== 'light' && colorScheme !== 'dark';

	return (
		color: browser._manifest.ThemeColor | undefined,
		{ parsed, alternate, fallback = '' }: { parsed: Rgba | undefined; alternate?: browser._manifest.ThemeColor; fallback?: string },
	): string => {
		const original = toCssColor(color, fallback);
		if (!color || !useAlternate) {
			return original;
		}

		if (!alternate) {
			if (!parsed) {
				return original;
			}
			const { hue, chroma } = toHct(parsed);
			alternate = hexFromArgb(Hct.from(hue, chroma, dark ? 10 : 90).toInt());
		}
		const counterpart = toCssColor(alternate);
		return dark ? `light-dark(${counterpart}, ${original})` : `light-dark(${original}, ${counterpart})`;
	};
}

function toHct([r, g, b]: Rgba) {
	return Hct.fromInt(argbFromRgb(r, g, b));
}

function alternateIconColor(icon: Rgba, accent: Rgba | undefined): browser._manifest.ThemeColor {
	const source = toHct(icon);
	// Inverting a gray gives a useful opposite shade. Inverting a colorful icon
	// would change its hue, so use the theme's related accent when one is available.
	if (source.chroma < 10) {
		return [255 - icon[0], 255 - icon[1], 255 - icon[2], icon[3]];
	}
	const tint = isOpaque(accent) ? toHct(accent) : undefined;
	const palette = tint && tint.chroma >= 10 && differenceDegrees(source.hue, tint.hue) <= 45 ? tint : source;
	const rgb = Hct.from(palette.hue, palette.chroma, 100 - source.tone).toInt();
	return [redFromArgb(rgb), greenFromArgb(rgb), blueFromArgb(rgb), icon[3]];
}

function estimateDarkIcon(toolbar: Rgba, frame: Rgba, accent: Rgba): browser._manifest.ThemeColor | undefined {
	const toolbarHct = toHct(toolbar);
	const frameHct = toHct(frame);
	const accentHct = toHct(accent);
	if (toolbarHct.tone <= frameHct.tone || frameHct.tone <= accentHct.tone) {
		return;
	}

	// Hue is unstable near gray. Require two chromatic samples and allow for hue
	// drift between tints, so an unrelated accent cannot pull the estimate off-ramp.
	const hues = [toolbarHct, frameHct, accentHct].filter(color => color.chroma >= 10).map(color => color.hue);
	if (hues.length < 2 || hues.some(hue => hues.some(other => differenceDegrees(hue, other) > 45))) {
		return;
	}

	// Approximate the missing shade using the spacing observed in Firefox's ramps:
	// a quadratic through stops 0, 10 and 30 gives frame + (accent - toolbar) / 3 at stop 20.
	const estimateChannel = (i: 0 | 1 | 2) => {
		const estimate = frame[i] + (accent[i] - toolbar[i]) / 3;
		return clampInt(0, 255, Math.round(estimate));
	};
	return [estimateChannel(0), estimateChannel(1), estimateChannel(2)];
}

function opaqueBackground(surface: Rgba | undefined, frame: Rgba | undefined): Rgba | undefined {
	const background = surface ?? frame;
	if (!background || (background[3] < 1 && !isOpaque(frame))) {
		return;
	}
	const alpha = Math.min(background[3], 1);
	const blendChannel = (i: 0 | 1 | 2) => Math.round(lerp(frame?.[i] ?? 0, background[i], alpha));
	return [blendChannel(0), blendChannel(1), blendChannel(2), 1];
}

function isOpaque(color: Rgba | undefined): color is Rgba & { 3: 1 } {
	return color?.[3] === 1;
}

function isDarkColor([r, g, b]: Rgba): boolean {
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
