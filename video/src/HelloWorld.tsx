import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export const HelloWorld: React.FC<{title: string}> = ({title}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const scale = spring({frame, fps, config: {damping: 200}});
	const opacity = interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'});

	return (
		<AbsoluteFill style={{backgroundColor: '#0f3d2e', justifyContent: 'center', alignItems: 'center'}}>
			{/* النص العربي في عنصر واحد مع dir="rtl" حتى لا تتفكك الحروف */}
			<div
				dir="rtl"
				style={{
					color: 'white',
					fontSize: 110,
					fontWeight: 700,
					fontFamily: 'sans-serif',
					textAlign: 'center',
					opacity,
					transform: `scale(${scale})`,
				}}
			>
				{title}
			</div>
		</AbsoluteFill>
	);
};
