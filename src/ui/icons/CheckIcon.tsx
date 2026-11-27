import React from 'react';

export const CheckIcon = (props: React.SVGProps<SVGSVGElement>) => (
	<svg
		{...props}
		width={11}
		height={11}
		viewBox="0 0 16 16"
		fill="none"
		stroke="currentColor"
		strokeWidth={2.5}
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<path d="M3 8.5l3.5 3.5 6.5-7.5" />
	</svg>
);
