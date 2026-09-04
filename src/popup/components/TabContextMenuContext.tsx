import React, { createContext, useContext, useMemo, useState } from 'react';

export interface TabContextMenuTarget {
	tabId: number;
	windowId: number;
	anchorY?: number;
}

interface TabContextMenuContextValue {
	target: TabContextMenuTarget | null;
	openContextMenu: (target: TabContextMenuTarget) => void;
	closeContextMenu: () => void;
}

const TabContextMenuContext = createContext<TabContextMenuContextValue | null>(null);

export function TabContextMenuProvider({ children }: { children: React.ReactNode }) {
	const [target, setTarget] = useState<TabContextMenuTarget | null>(null);

	const openContextMenu = React.useCallback((newTarget: TabContextMenuTarget) => {
		setTarget(newTarget);
	}, []);

	const closeContextMenu = React.useCallback(() => {
		setTarget(null);
	}, []);

	const value = useMemo(() => ({
		target,
		openContextMenu,
		closeContextMenu,
	}), [target, openContextMenu, closeContextMenu]);

	return (
		<TabContextMenuContext.Provider value={value}>
			{children}
		</TabContextMenuContext.Provider>
	);
}

export function useTabContextMenu() {
	const context = useContext(TabContextMenuContext);
	if (!context) {
		throw new Error('useTabContextMenu must be used within a TabContextMenuProvider');
	}
	return context;
}
