import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C} from './theme';
import {FONT} from './fonts';

export const usePop = (at: number, damping = 12) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: f - at, fps, config: {damping, stiffness: 180, mass: 0.6}});
};

/** الخلفية: تدرج أخضر ونقاط تتحرك ببطء */
export const Background: React.FC = () => {
	const f = useCurrentFrame();
	const shift = (f * 0.6) % 60;
	return (
		<AbsoluteFill style={{background: `radial-gradient(120% 80% at 50% 40%, ${C.bg2} 0%, ${C.bg} 70%)`}}>
			<AbsoluteFill
				style={{
					backgroundImage: `radial-gradient(${C.green}22 3px, transparent 3px)`,
					backgroundSize: '60px 60px',
					backgroundPosition: `${shift}px ${shift}px`,
				}}
			/>
		</AbsoluteFill>
	);
};

/** دخول المشهد بزوم سريع */
export const Punch: React.FC<{children: React.ReactNode}> = ({children}) => {
	const f = useCurrentFrame();
	const s = interpolate(f, [0, 7], [1.12, 1], {extrapolateRight: 'clamp'});
	const o = interpolate(f, [0, 4], [0, 1], {extrapolateRight: 'clamp'});
	return <AbsoluteFill style={{transform: `scale(${s})`, opacity: o}}>{children}</AbsoluteFill>;
};

export type Chunk = {t: string; at: number; color?: string; size?: number; box?: string};

/** كل مقطع يدخل لحاله (الشرطة «/» في السكريبت). الكلمة كاملة في عنصر واحد عشان الحروف تبقى متصلة */
export const Kinetic: React.FC<{items: Chunk[]; gap?: number; style?: React.CSSProperties}> = ({items, gap = 18, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	return (
		<div
			dir="rtl"
			style={{
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'center',
				gap,
				fontFamily: FONT,
				...style,
			}}
		>
			{items.map((it, i) => {
				const p = spring({frame: f - it.at, fps, config: {damping: 11, stiffness: 200, mass: 0.6}});
				if (f < it.at) return <div key={i} style={{height: (it.size ?? 120) * 1.35, visibility: 'hidden'}} />;
				return (
					<div
						key={i}
						style={{
							fontSize: it.size ?? 120,
							fontWeight: 900,
							lineHeight: 1.35,
							color: it.box ? C.ink : it.color ?? C.cream,
							background: it.box,
							padding: it.box ? '0 40px' : 0,
							borderRadius: 28,
							transform: `translateY(${(1 - p) * 60}px) scale(${0.6 + 0.4 * p})`,
							opacity: Math.min(1, p * 1.5),
							textShadow: it.box ? 'none' : '0 8px 30px rgba(0,0,0,0.35)',
							whiteSpace: 'nowrap',
						}}
					>
						{it.t}
					</div>
				);
			})}
		</div>
	);
};

export const Center: React.FC<{children: React.ReactNode; top?: number}> = ({children, top}) => (
	<AbsoluteFill style={{justifyContent: top === undefined ? 'center' : 'flex-start', alignItems: 'center', paddingTop: top}}>
		{children}
	</AbsoluteFill>
);

export const Star: React.FC<{size: number; color?: string}> = ({size, color = C.yellow}) => (
	<svg width={size} height={size} viewBox="0 0 24 24">
		<path fill={color} d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z" />
	</svg>
);

export const Check: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 48 48">
		<circle cx="24" cy="24" r="22" fill={C.green} />
		<path d="M14 25l7 7 13-15" stroke={C.cream} strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
	</svg>
);

export const Mug: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 100 100">
		<rect x="18" y="22" width="50" height="62" rx="8" fill={C.cream} />
		<path d="M68 36h8a10 10 0 0 1 0 20h-8" stroke={C.cream} strokeWidth="7" fill="none" />
		<rect x="18" y="40" width="50" height="14" fill={C.green} />
		<path d="M30 8c0 6-5 6-5 12M43 8c0 6-5 6-5 12M56 8c0 6-5 6-5 12" stroke={C.mint} strokeWidth="3" fill="none" strokeLinecap="round" />
	</svg>
);

export const Box: React.FC<{size: number; open?: number}> = ({size, open = 0}) => (
	<svg width={size} height={size} viewBox="0 0 100 100">
		<rect x="12" y="38" width="76" height="52" rx="4" fill="#C98B4B" />
		<rect x="44" y="38" width="12" height="52" fill="#E8C48E" />
		<g transform={`rotate(${-open * 35} 12 38)`}>
			<rect x="12" y="26" width="38" height="12" rx="2" fill="#B07535" />
		</g>
		<g transform={`rotate(${open * 35} 88 38)`}>
			<rect x="50" y="26" width="38" height="12" rx="2" fill="#B07535" />
		</g>
	</svg>
);

export const Truck: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size * 0.6} viewBox="0 0 100 60">
		<rect x="40" y="8" width="56" height="34" rx="4" fill={C.cream} />
		<path d="M40 18H20l-12 14v10h32z" fill={C.green} />
		<rect x="14" y="21" width="14" height="9" fill={C.mint} />
		<circle cx="24" cy="46" r="8" fill={C.ink} stroke={C.cream} strokeWidth="3" />
		<circle cx="78" cy="46" r="8" fill={C.ink} stroke={C.cream} strokeWidth="3" />
	</svg>
);

export const Hourglass: React.FC<{size: number}> = ({size}) => (
	<svg width={size} height={size} viewBox="0 0 60 80">
		<rect x="6" y="2" width="48" height="7" rx="3" fill={C.cream} />
		<rect x="6" y="71" width="48" height="7" rx="3" fill={C.cream} />
		<path d="M12 9h36c0 18-14 22-14 31s14 13 14 31H12c0-18 14-22 14-31S12 27 12 9z" fill="none" stroke={C.cream} strokeWidth="4" />
		<path d="M18 66h24c-3-8-9-10-12-14-3 4-9 6-12 14z" fill={C.yellow} />
	</svg>
);

export const Logo: React.FC<{size: number}> = ({size}) => (
	<div
		dir="rtl"
		style={{
			width: size,
			height: size,
			borderRadius: size * 0.26,
			background: C.green,
			display: 'flex',
			alignItems: 'center',
			justifyContent: 'center',
			fontFamily: FONT,
			fontWeight: 900,
			fontSize: size * 0.34,
			color: C.cream,
			boxShadow: `0 30px 80px ${C.green}66`,
		}}
	>
		رفيق
	</div>
);
