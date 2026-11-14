import React, { useLayoutEffect } from 'react';
import { useSnapshot } from 'valtio';
import { useDndManager, useDroppable } from '../../lib/dnd';
import { useTabStore } from '../../lib/TabStoreContext';
import * as styles from '../popup.css';
import { dropTabs } from '../util/dropTabs';
import { Tab } from './Tab';

export { d as Window };
const d = React.memo(function Window({ id: windowId }: { id: number }) {
	const store = useTabStore();
	const { tabOrder } = useSnapshot(store.state);
	const manager = useDndManager();

	const currentOrder = tabOrder.get(windowId);

	useLayoutEffect(() => {
		manager.finishDrop();
	}, [currentOrder, manager]);

	const {
		onDragOver,
		onDragLeave,
		onDrop,
	} = useDroppable({
		onDrop: (payload, target) => dropTabs(store, payload, windowId, target, 0),
	});

	return (
		<div
			tabIndex={-1}
			className={styles.activeWindow}
			data-window={windowId}
			onDragOver={onDragOver}
			onDragLeave={onDragLeave}
			onDrop={onDrop}
		>
			{currentOrder?.toReversed().map((tabId, index) => (
				<Tab
					key={tabId}
					tabId={tabId}
					index={index}
					windowId={windowId}
				/>
			))}
		</div>
	);
});
