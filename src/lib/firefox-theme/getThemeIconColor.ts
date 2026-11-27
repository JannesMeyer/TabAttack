export function getThemeIconColor(colors: browser._manifest._ThemeTypeColors | undefined) {
	return colors?.icons ?? colors?.toolbar_text ?? colors?.bookmark_text;
}
