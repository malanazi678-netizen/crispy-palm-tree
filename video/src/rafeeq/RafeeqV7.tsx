import React from 'react';
import {
	AbsoluteFill,
	Audio,
	continueRender,
	delayRender,
	Easing,
	Img,
	interpolate,
	OffthreadVideo,
	Sequence,
	spring,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import {loadFont} from '@remotion/fonts';

/*
 * نسخة ٧ على نفس ستايل rfeeq_motion_v6:
 * خلفية بيج فاتحة وبقع زرقاء ضبابية، خط IBM Plex Sans Arabic، كحلي وصناديق تدرج أزرق،
 * سلّم الوسطاء، والرياكشنات من نفس الإعلان. السكريبت جديد عن التأخير في التوريد.
 */

const FONT = 'IBM Plex Sans Arabic';
const AR = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC';
const LAT = 'U+0000-00FF,U+2000-206F,U+2212';
const fontHandle = delayRender('IBM Plex Sans Arabic');
Promise.all(
	['500', '700'].flatMap((w) => [
		loadFont({family: FONT, url: staticFile(`fonts/ibm-plex-sans-arabic-arabic-${w}-normal.woff2`), weight: w, unicodeRange: AR}),
		loadFont({family: FONT, url: staticFile(`fonts/ibm-plex-sans-arabic-latin-${w}-normal.woff2`), weight: w, unicodeRange: LAT}),
	]),
).then(() => continueRender(fontHandle), () => continueRender(fontHandle));

const K = {
	bg: '#E7E1DA',
	blob: 'rgba(150,185,210,0.55)',
	navy: '#12244C',
	blue: '#3A78C0',
	boxA: '#2E58A3',
	boxB: '#5DB2DB',
};
const FF = `'${FONT}', sans-serif`;
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};

/* ---------- الخلفية ---------- */

const BLOBS = [
	{x: 70, y: 18, r: 520, sp: 0.7},
	{x: 15, y: 55, r: 600, sp: 1.1},
	{x: 80, y: 78, r: 560, sp: 0.9},
	{x: 40, y: 95, r: 420, sp: 1.3},
];

const Bg: React.FC<{f: number; mark?: string}> = ({f, mark}) => (
	<AbsoluteFill style={{background: K.bg, overflow: 'hidden'}}>
		{BLOBS.map((b, i) => (
			<div
				key={i}
				style={{
					position: 'absolute',
					left: `${b.x + Math.sin(f / 70 * b.sp + i) * 6}%`,
					top: `${b.y + Math.cos(f / 80 * b.sp + i) * 4}%`,
					width: b.r * 2,
					height: b.r * 2,
					marginLeft: -b.r,
					marginTop: -b.r,
					borderRadius: '50%',
					background: `radial-gradient(circle, ${K.blob} 0%, rgba(150,185,210,0) 65%)`,
				}}
			/>
		))}
		{mark && (
			<div
				dir="rtl"
				style={{
					position: 'absolute',
					top: 420,
					right: -120 + ((f * 1.2) % 400) - 200,
					fontFamily: FF,
					fontWeight: 700,
					fontSize: 620,
					whiteSpace: 'nowrap',
					color: 'transparent',
					WebkitTextStroke: '3px rgba(18,36,76,0.07)',
				}}
			>
				{mark}
			</div>
		)}
	</AbsoluteFill>
);

const TopLogo: React.FC = () => (
	<AbsoluteFill style={{alignItems: 'center', paddingTop: 66}}>
		<Img src={staticFile('rafeeq/logo.png')} style={{width: 270}} />
	</AbsoluteFill>
);

/* ---------- الكلام المتحرك ---------- */

type Line = {t: string; at: number; style?: 'plain' | 'box' | 'accent'; size?: number};

/** يدخل بانزلاق وضبابية حركة، والصندوق ينمسح من اليمين قبل الكلمة */
const TextLine: React.FC<{l: Line; f: number}> = ({l, f}) => {
	const local = f - l.at;
	const size = l.size ?? 120;
	if (local < 0) return <div style={{height: size * 1.55}} />;
	const p = interpolate(local, [0, 9], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const blur = interpolate(local, [0, 7], [14, 0], clamp);
	const x = (1 - p) * 140;
	if (l.style === 'box') {
		const w = interpolate(local, [0, 8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
		const tp = interpolate(local, [4, 12], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
		return (
			<div style={{position: 'relative', padding: `${size * 0.02}px ${size * 0.38}px`, borderRadius: size * 0.1}}>
				<div
					style={{
						position: 'absolute',
						inset: 0,
						borderRadius: size * 0.1,
						background: `linear-gradient(90deg, ${K.boxA}, ${K.boxB})`,
						transform: `scaleX(${w})`,
						transformOrigin: 'right',
						boxShadow: '0 18px 40px rgba(46,88,163,0.25)',
					}}
				/>
				<div
					style={{
						position: 'relative',
						fontSize: size,
						fontWeight: 700,
						color: 'white',
						lineHeight: 1.45,
						whiteSpace: 'nowrap',
						opacity: tp,
						transform: `translateX(${(1 - tp) * 60}px)`,
						filter: `blur(${(1 - tp) * 8}px)`,
					}}
				>
					{l.t}
				</div>
			</div>
		);
	}
	return (
		<div
			style={{
				fontSize: size,
				fontWeight: 700,
				lineHeight: 1.45,
				color: l.style === 'accent' ? K.blue : K.navy,
				whiteSpace: 'nowrap',
				opacity: p,
				transform: `translateX(${x}px)`,
				filter: `blur(${blur}px)`,
			}}
		>
			{l.t}
		</div>
	);
};

const Lines: React.FC<{lines: Line[]; f: number; top?: number; gap?: number}> = ({lines, f, top, gap = 20}) => (
	<AbsoluteFill style={{alignItems: 'center', justifyContent: top === undefined ? 'center' : 'flex-start', paddingTop: top}}>
		<div dir="rtl" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap, fontFamily: FF}}>
			{lines.map((l, i) => (
				<TextLine key={i} l={l} f={f} />
			))}
		</div>
	</AbsoluteFill>
);

/* ---------- المشاهد ---------- */

type SceneFn = React.FC<{f: number}>;

const text =
	(lines: Line[], mark?: string, gap?: number): SceneFn =>
	({f}) => (
		<>
			<Bg f={f} mark={mark} />
			<TopLogo />
			<Lines lines={lines} f={f} gap={gap} />
		</>
	);

const React_: (src: string) => SceneFn = (src) => () => (
	<AbsoluteFill>
		<OffthreadVideo src={staticFile(`rafeeq/${src}.mp4`)} style={{width: '100%', height: '100%'}} />
	</AbsoluteFill>
);

const Pill: React.FC<{t: string; filled?: boolean; f: number; at: number; crossed?: number; size?: number}> = ({t, filled, f, at, crossed = 0, size = 58}) => {
	const s = spring({frame: f - at, fps: 30, config: {damping: 12, stiffness: 200}});
	if (f < at) return <div style={{height: size * 1.9}} />;
	return (
		<div
			style={{
				position: 'relative',
				fontSize: size,
				fontWeight: 700,
				padding: `${size * 0.12}px ${size * 0.7}px`,
				borderRadius: 999,
				background: filled ? K.navy : 'rgba(255,255,255,0.35)',
				color: filled ? 'white' : K.navy,
				border: `5px solid ${K.navy}`,
				transform: `scale(${s})`,
				opacity: 1 - crossed * 0.55,
				whiteSpace: 'nowrap',
			}}
		>
			{t}
			{crossed > 0 && (
				<div style={{position: 'absolute', left: -20, right: -20, top: '50%', height: 7, background: K.navy, transform: `scaleX(${crossed})`, transformOrigin: 'right'}} />
			)}
		</div>
	);
};

const Stem: React.FC<{f: number; at: number; h?: number}> = ({f, at, h = 44}) => (
	<div style={{width: 6, height: h * interpolate(f, [at - 6, at], [0, 1], clamp), background: K.navy}} />
);

const Tag: React.FC<{n: string; sub: string; f: number; at: number}> = ({n, sub, f, at}) => {
	const s = spring({frame: f - at, fps: 30, config: {damping: 11, stiffness: 220}});
	return (
		<div
			style={{
				background: K.navy,
				color: 'white',
				borderRadius: 28,
				padding: '18px 34px 22px',
				textAlign: 'center',
				transform: `scale(${Math.max(0, s)})`,
				boxShadow: '0 20px 40px rgba(18,36,76,0.3)',
				minWidth: 230,
			}}
		>
			<div style={{fontSize: 130, fontWeight: 700, lineHeight: 1.1}}>{n}</div>
			<div style={{fontSize: 34, fontWeight: 500}}>{sub}</div>
		</div>
	);
};

// سلّم الوسطاء، بس هالمرة العداد بالأيام
const LADDER = ['وسيط', 'وسيط', 'شاحن'];
const DAYS = ['٧', '١٨', '٣٠', '٤٥'];
const Ladder: SceneFn = ({f}) => {
	const step = Math.min(3, Math.max(0, Math.floor((f - 24) / 26) + 1));
	return (
		<>
			<Bg f={f} />
			<TopLogo />
			<Lines lines={[{t: 'طلبيتك تمر على', at: 0, size: 80}]} f={f} top={250} />
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 430}}>
				<div dir="rtl" style={{display: 'flex', alignItems: 'flex-start', gap: 50, fontFamily: FF}}>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
						<Pill t="المصنع" filled f={f} at={14} />
						{LADDER.map((t, i) => (
							<React.Fragment key={i}>
								<Stem f={f} at={24 + i * 26} />
								<Pill t={t} f={f} at={24 + i * 26} />
							</React.Fragment>
						))}
						<Stem f={f} at={110} h={60} />
					</div>
					<div style={{paddingTop: 120 + step * 50}}>
						{f >= 18 && <Tag key={step} n={DAYS[step]} sub="يوم للتوصيل" f={f} at={step === 0 ? 18 : 24 + (step - 1) * 26} />}
					</div>
				</div>
			</AbsoluteFill>
		</>
	);
};

// من المصنع لك مباشرة: الوسطاء ينشطبون ويختفون
const Direct: SceneFn = ({f}) => {
	const cross = (i: number) => interpolate(f, [30 + i * 8, 40 + i * 8], [0, 1], clamp);
	const collapse = interpolate(f, [62, 76], [1, 0], {...clamp, easing: Easing.inOut(Easing.cubic)});
	return (
		<>
			<Bg f={f} />
			<TopLogo />
			<Lines lines={[{t: 'من المصنع لك', at: 0, size: 96}]} f={f} top={250} />
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 480}}>
				<div dir="rtl" style={{display: 'flex', alignItems: 'flex-start', gap: 50, fontFamily: FF}}>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
						<Pill t="المصنع" filled f={f} at={6} />
						<div style={{maxHeight: 520 * collapse, overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: collapse}}>
							{LADDER.map((t, i) => (
								<React.Fragment key={i}>
									<Stem f={f} at={10 + i * 4} />
									<Pill t={t} f={f} at={10 + i * 4} crossed={cross(i)} />
								</React.Fragment>
							))}
						</div>
						<Stem f={f} at={14} h={70} />
						<Pill t="أنت" f={f} at={16} size={66} />
					</div>
					<div style={{paddingTop: 80 + collapse * 300}}>
						{f >= 80 && <Tag n="مباشر" sub="بدون لف ودوران" f={f} at={80} />}
					</div>
				</div>
			</AbsoluteFill>
		</>
	);
};

const Solution: SceneFn = ({f}) => {
	const s = interpolate(f, [0, 10], [1.4, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const b = interpolate(f, [0, 8], [20, 0], clamp);
	return (
		<>
			<Bg f={f} mark="الحل" />
			<TopLogo />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<div dir="rtl" style={{fontFamily: FF, fontWeight: 700, fontSize: 240, color: K.navy, transform: `scale(${s})`, filter: `blur(${b}px)`}}>
					الحل؟
				</div>
			</AbsoluteFill>
		</>
	);
};

const LogoReveal: SceneFn = ({f}) => {
	const s = spring({frame: f, fps: 30, config: {damping: 13, stiffness: 150}});
	const b = interpolate(f, [0, 10], [24, 0], clamp);
	return (
		<>
			<Bg f={f} mark="رفيق" />
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 640}}>
				<Img src={staticFile('rafeeq/logo.png')} style={{width: 900, transform: `scale(${0.7 + 0.3 * s})`, filter: `blur(${b}px)`, opacity: Math.min(1, f / 6)}} />
			</AbsoluteFill>
			<Lines lines={[{t: 'توريدك من المصنع', at: 18, style: 'box', size: 100}]} f={f} top={1060} />
		</>
	);
};

const Steps: SceneFn = ({f}) => (
	<>
		<Bg f={f} />
		<TopLogo />
		<Lines
			f={f}
			gap={26}
			lines={[
				{t: '١  نختار المصنع', at: 0, size: 92},
				{t: '٢  نطلّع عرض السعر', at: 26, size: 92, style: 'accent'},
				{t: 'ونتابع شحنتك', at: 54, size: 110, style: 'box'},
			]}
		/>
	</>
);

const PRODUCTS = ['أكواب ورق', 'مقات', 'إلكترونيات', 'إكسسوارات جوالات', 'بطاريات متنقلة'];
const Products: SceneFn = ({f}) => (
	<>
		<Bg f={f} />
		<TopLogo />
		<Lines lines={[{t: 'طيّب', at: 0, size: 90}, {t: 'وش نورّد؟', at: 12, size: 120, style: 'accent'}]} f={f} top={420} gap={4} />
		<AbsoluteFill style={{alignItems: 'center', paddingTop: 830}}>
			<div dir="rtl" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, fontFamily: FF}}>
				{PRODUCTS.map((p, i) => (
					<Pill key={p} t={p} f={f} at={28 + i * 10} filled={i === PRODUCTS.length - 1} size={62} />
				))}
			</div>
		</AbsoluteFill>
	</>
);

const End: SceneFn = ({f}) => {
	const s = spring({frame: f, fps: 30, config: {damping: 12, stiffness: 140}});
	const link = interpolate(f, [50, 64], [0, 1], clamp);
	return (
		<>
			<Bg f={f} mark="رفيق" />
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 420}}>
				<Img src={staticFile('rafeeq/logo.png')} style={{width: 820, transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, f / 6)}} />
			</AbsoluteFill>
			<Lines
				f={f}
				top={820}
				gap={26}
				lines={[
					{t: 'تواصل معنا الحين', at: 16, size: 104, style: 'box'},
					{t: 'وخلّ التوريد علينا', at: 32, size: 92},
				]}
			/>
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 1330, opacity: link}}>
				<div style={{fontFamily: FF, fontWeight: 700, fontSize: 56, color: K.navy}}>salla.sa/rfyk</div>
				<div style={{fontFamily: FF, fontWeight: 500, fontSize: 50, color: K.blue, marginTop: 10}}>@rfeeqstore</div>
			</AbsoluteFill>
		</>
	);
};

/* ---------- التسلسل ---------- */

const SCENES: {S: SceneFn; d: number; react?: boolean}[] = [
	{S: text([{t: 'تسأل المورّد', at: 0}, {t: 'وينها بضاعتي؟', at: 22, style: 'box'}], 'المورد'), d: 75},
	{S: text([{t: 'يقول لك', at: 0}, {t: 'بكرة تطلع', at: 16, style: 'box', size: 140}]), d: 70},
	{S: React_('react_pray'), d: 72, react: true},
	{S: text([{t: 'وبكرة…', at: 0, size: 140}, {t: 'ما تجي', at: 20, style: 'accent', size: 150}], 'بكرة'), d: 64},
	{S: text([{t: 'طيّب', at: 0}, {t: 'لحظة', at: 14, style: 'box', size: 150}]), d: 56},
	{S: text([{t: 'التأخير يمكن', at: 0}, {t: 'مو منك', at: 20, style: 'box'}]), d: 70},
	{S: Ladder, d: 150},
	{S: text([{t: 'وكل يوم تأخير', at: 0, size: 110}, {t: 'زبون يروح', at: 22, style: 'accent', size: 150}], 'زبون'), d: 72},
	{S: React_('react_sigh'), d: 75, react: true},
	{S: Solution, d: 48},
	{S: LogoReveal, d: 84},
	{S: Steps, d: 110},
	{S: text([{t: 'بدل ما تسأل وينها؟', at: 0, size: 100}, {t: 'تعرف وين وصلت', at: 24, style: 'box', size: 110}]), d: 80},
	{S: React_('react_laugh'), d: 63, react: true},
	{S: Direct, d: 130},
	{S: text([{t: 'إذا عندك متجر', at: 0}, {t: 'أو محل', at: 18, style: 'accent'}, {t: 'أو مشروع', at: 36, style: 'box'}], undefined, 10), d: 86},
	{S: React_('react_mic'), d: 75, react: true},
	{S: Products, d: 110},
	{S: End, d: 120},
	{S: text([{t: 'تسأل المورّد', at: 0}, {t: 'وينها بضاعتي؟', at: 22, style: 'box'}], 'المورد'), d: 50},
];

export const V7_DURATION = SCENES.reduce((a, s) => a + s.d, 0);

const Whip: React.FC<{f: number; d: number; children: React.ReactNode}> = ({f, d, children}) => {
	// خروج سريع لليسار مع ضبابية، مثل انتقالات النسخة ٦
	const out = interpolate(f, [d - 6, d], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
	return (
		<AbsoluteFill style={{transform: `translateX(${-out * 260}px)`, filter: out > 0 ? `blur(${out * 16}px)` : undefined, opacity: 1 - out * 0.6}}>
			{children}
		</AbsoluteFill>
	);
};

const Scene: React.FC<{S: SceneFn; d: number}> = ({S, d}) => {
	const f = useCurrentFrame();
	return (
		<Whip f={f} d={d}>
			<S f={f} />
		</Whip>
	);
};

const sfx = (n: string) => staticFile(`sfx/${n}.wav`);

export const RafeeqV7: React.FC = () => {
	let from = 0;
	const seqs: React.ReactNode[] = [];
	SCENES.forEach(({S, d, react}, i) => {
		seqs.push(
			<Sequence key={`s${i}`} from={from} durationInFrames={d}>
				<Scene S={S} d={d} />
			</Sequence>,
		);
		seqs.push(
			<Sequence key={`w${i}`} from={Math.max(0, from - 4)} durationInFrames={20}>
				<Audio src={sfx('whoosh')} volume={react ? 0.35 : 0.55} />
			</Sequence>,
		);
		from += d;
	});
	return (
		<AbsoluteFill style={{background: K.bg}}>
			{seqs}
			<Sequence from={0} durationInFrames={V7_DURATION}>
				<Audio
					src={sfx('music2')}
					loop
					volume={(fr) => interpolate(fr, [0, 15, V7_DURATION - 40, V7_DURATION], [0, 0.14, 0.14, 0], clamp)}
				/>
			</Sequence>
		</AbsoluteFill>
	);
};
