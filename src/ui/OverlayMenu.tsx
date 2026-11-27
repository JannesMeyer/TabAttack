import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { focusAdjacentControl } from '../util/focusAdjacentControl';

import styles from './OverlayMenu.module.css';

type Props = {
	children: ReactNode;
	label: string;
	anchorY?: number;
	viewKey?: string;
	onBack?: () => void;
	onClose: () => void;
};

export function OverlayMenu({ children, label, anchorY, viewKey, onBack, onClose }: Props) {
	const [cardHeight, setCardHeight] = useState<number>(0);
	const menuCardRef = useRef<HTMLDivElement>(null);

	// Measure card height for clamping
	useLayoutEffect(() => {
		if (menuCardRef.current) {
			setCardHeight(menuCardRef.current.offsetHeight);
		}
	}, [viewKey, children]);

	const topPosition = useMemo(() => {
		if (anchorY == null) {
			return undefined;
		}

		const margin = 8;
		const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 600;
		const height = cardHeight > 0 ? cardHeight : 180;
		const maxTop = Math.max(margin, viewportHeight - height - margin);
		return Math.max(margin, Math.min(anchorY, maxTop));
	}, [anchorY, cardHeight]);

	// Focus the first action when the menu opens or changes view.
	useEffect(() => {
		menuCardRef.current?.querySelector('button')?.focus();
	}, [viewKey]);

	const handleKeyDown = (ev: React.KeyboardEvent) => {
		ev.stopPropagation();
		if (ev.key === 'Tab' || ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
			const backwards = ev.key === 'ArrowUp' || (ev.key === 'Tab' && ev.shiftKey);
			if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && focusAdjacentControl(backwards ? -1 : 1, ev.currentTarget)) {
				ev.preventDefault();
			}
			return;
		}

		if (ev.key === 'Escape') {
			ev.preventDefault();
			(onBack ?? onClose)();
			return;
		}

		if (ev.key === 'ArrowLeft' && onBack) {
			ev.preventDefault();
			onBack();
		}
	};

	return (
		<div
			className={styles.overlay}
			onClick={ev => {
				if (ev.target === ev.currentTarget) {
					onClose();
				}
			}}
			onContextMenu={ev => {
				ev.preventDefault();
				onClose();
			}}
			onKeyDown={handleKeyDown}
			role={'dialog'}
			aria-modal={'true'}
			aria-label={label}
		>
			<div className={styles.overlayCard} ref={menuCardRef} style={topPosition != null ? { position: 'absolute', top: topPosition } : undefined}>
				{children}
			</div>
		</div>
	);
}
