export function focusAdjacentControl(delta: number, root: ParentNode = document) {
	const controls = root.querySelectorAll<HTMLElement>('input:enabled, button:enabled');
	const index = Array.prototype.indexOf.call(controls, document.activeElement);
	const start = index < 0 && delta < 0 ? controls.length : index;
	const next = controls[(start + delta + controls.length) % controls.length];
	next?.focus();
	return !!next;
}
