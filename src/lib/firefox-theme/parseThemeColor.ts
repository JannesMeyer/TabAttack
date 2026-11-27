import { clampDouble, sanitizeDegreesDouble } from '@material/material-color-utilities';

const number = /[+-]?(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?/i.source;
const component = new RegExp(`^(${number})(%|deg|grad|rad|turn)?$`, 'i');
const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

function readComponent(token: string, scale: number, allowNumber = true) {
	const match = component.exec(token);
	if (match?.[2] === '%') {
		return (Number(match[1]) * scale) / 100;
	}
	return allowNumber && match && !match[2] ? Number(match[1]) : NaN;
}

function readHue(token: string) {
	const match = component.exec(token);
	const degrees: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
	return match ? Number(match[1]) * (degrees[match[2]?.toLowerCase() ?? 'deg'] ?? NaN) : NaN;
}

function hslToRgb(hue: number, saturation: number, lightness: number) {
	const h = sanitizeDegreesDouble(hue) / 30;
	const s = clampDouble(0, 1, saturation);
	const l = clampDouble(0, 1, lightness);
	const amplitude = s * Math.min(l, 1 - l);
	return [0, 8, 4].map(offset => {
		const k = (offset + h) % 12;
		return 255 * (l - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
	});
}

export function parseThemeColor(color: browser._manifest.ThemeColor | undefined | null): [number, number, number, number] | undefined {
	if (color == null) {
		return;
	}
	if (Array.isArray(color)) {
		const [r, g, b, a = 1] = color;
		return normalizeChannels(r, g, b, a);
	}

	const value = color.trim();
	const hexMatch = hex.exec(value);
	if (hexMatch) {
		const digits = value.slice(1);
		const pairs = digits.length < 5 ? Array.from(digits, digit => digit + digit) : digits.match(/../g)!;
		const [r = NaN, g = NaN, b = NaN, a = 255] = pairs.map(pair => Number.parseInt(pair, 16));
		return normalizeChannels(r, g, b, a / 255);
	}

	const functional = /^(rgb|hsl)a?\(([^()]*)\)$/i.exec(value);
	if (!functional) {
		return;
	}
	const [, model = '', body = ''] = functional;
	const legacy = body.includes(',');
	const [channels = '', alpha = '1', extra] = legacy ? [body, undefined, undefined] : body.split('/');
	const [x, y, z, legacyAlpha, extraChannel] = channels.trim().split(legacy ? /\s*,\s*/ : /\s+/);
	if (!x || !y || !z || extra !== undefined || extraChannel !== undefined || (!legacy && legacyAlpha !== undefined)) {
		return;
	}

	if (legacy && model.toLowerCase() === 'rgb' && [y, z].some(channel => channel.endsWith('%') !== x.endsWith('%'))) {
		return;
	}
	const opacity = readComponent((legacyAlpha ?? alpha).trim(), 1);
	const [r = NaN, g = NaN, b = NaN] =
		model.toLowerCase() === 'hsl'
			? hslToRgb(readHue(x), readComponent(y, 1, false), readComponent(z, 1, false))
			: [x, y, z].map(channel => readComponent(channel, 255));
	return normalizeChannels(r, g, b, opacity);
}

function normalizeChannels(r: number, g: number, b: number, a: number): [number, number, number, number] | undefined {
	if (![r, g, b, a].every(Number.isFinite)) {
		return;
	}
	const alpha = clampDouble(0, 1, a);
	const hundredths = Math.round(alpha * 100) / 100;
	const roundedAlpha = Math.round(hundredths * 255) === alpha * 255 ? hundredths : Math.round(alpha * 1000) / 1000;
	return [Math.round(clampDouble(0, 255, r)), Math.round(clampDouble(0, 255, g)), Math.round(clampDouble(0, 255, b)), roundedAlpha];
}
