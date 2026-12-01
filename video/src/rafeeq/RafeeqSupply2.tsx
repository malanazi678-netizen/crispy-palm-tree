import React from 'react';
import {AbsoluteFill, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import './fonts';
import {FONT} from './fonts';
import {ar, C} from './theme';
import {Background, Box, Center, Check, Hourglass, Kinetic, Logo, Mug, Punch, Star, Truck, usePop} from './parts';

/* ---------- المشاهد ---------- */

// 1) طلبت بضاعة من الصور
const S1: React.FC = () => {
	const p = usePop(0);
	return (
		<Punch>
			<Center top={360}>
				<div
					style={{
						width: 460,
						height: 460,
						borderRadius: 40,
						background: C.bg2,
						border: `8px solid ${C.cream}`,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						transform: `rotate(${(1 - p) * -12 - 4}deg) scale(${p})`,
					}}
				>
					<Mug size={340} />
				</div>
			</Center>
			<Center top={980}>
				<Kinetic items={[{t: 'طلبت بضاعـــة', at: 4}, {t: 'من الصـــور', at: 32, color: C.yellow}]} />
			</Center>
		</Punch>
	);
};

// 2) ووصلتك شي ثاني
const S2: React.FC = () => {
	const f = useCurrentFrame();
	const shake = f > 20 && f < 40 ? Math.sin(f * 2.2) * 14 : 0;
	const open = interpolate(f, [18, 30], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const x = usePop(30, 9);
	return (
		<Punch>
			<Center top={380}>
				<div style={{position: 'relative', transform: `translateX(${shake}px)`}}>
					<Box size={460} open={open} />
					<div
						style={{
							position: 'absolute',
							top: -40,
							left: 140,
							fontFamily: FONT,
							fontWeight: 900,
							fontSize: 220,
							color: C.red,
							transform: `scale(${x}) rotate(${(1 - x) * 40}deg)`,
						}}
					>
						?!
					</div>
				</div>
			</Center>
			<Center top={980}>
				<Kinetic items={[{t: 'ووصلتـــك', at: 0}, {t: 'شي ثانـــي!', at: 26, color: C.red, size: 150}]} />
			</Center>
		</Punch>
	);
};

// 3) طيب… لحظة (تجميد)
const S3: React.FC = () => {
	const f = useCurrentFrame();
	const bars = interpolate(f, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{background: 'rgba(0,0,0,0.35)'}}>
			<Center top={420}>
				<div style={{display: 'flex', gap: 50, transform: `scale(${bars})`}}>
					<div style={{width: 70, height: 240, background: C.cream, borderRadius: 18}} />
					<div style={{width: 70, height: 240, background: C.cream, borderRadius: 18}} />
				</div>
			</Center>
			<Center top={900}>
				<Kinetic items={[{t: 'طيّـــب…', at: 0, size: 140}, {t: 'لحظـــة', at: 22, size: 170, color: C.yellow}]} />
			</Center>
		</AbsoluteFill>
	);
};

// 4) الغلط يمكن مو فيك
const S4: React.FC = () => (
	<Punch>
		<Center>
			<Kinetic items={[{t: 'الغلط يمكـــن', at: 0}, {t: 'مو فيـــك', at: 26, box: C.yellow, size: 160}]} gap={36} />
		</Center>
	</Punch>
);

// 5) السلسلة الطويلة + عداد الأيام
const CHAIN = ['مورّد', 'وسيط', 'شحن', 'جمارك'];
const S5: React.FC = () => {
	const f = useCurrentFrame();
	const days = Math.round(interpolate(f, [20, 100], [7, 45], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
	return (
		<Punch>
			<Center top={250}>
				<Kinetic items={[{t: 'طلبيتك تلف على…', at: 0, size: 100}]} />
			</Center>
			<Center top={560}>
				<div dir="rtl" style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0}}>
					{CHAIN.map((c, i) => {
						const at = 14 + i * 20;
						const on = f >= at;
						const s = spring({frame: f - at, fps: 30, config: {damping: 10, stiffness: 200}});
						return (
							<React.Fragment key={c}>
								{i > 0 && (
									<div style={{width: 10, height: 50 * (on ? 1 : 0), background: C.red, borderRadius: 5}} />
								)}
								<div
									style={{
										fontFamily: FONT,
										fontWeight: 900,
										fontSize: 80,
										padding: '6px 60px',
										borderRadius: 999,
										background: on ? C.cream : 'transparent',
										color: C.ink,
										opacity: on ? 1 : 0,
										transform: `scale(${on ? s : 0})`,
									}}
								>
									{c}
								</div>
							</React.Fragment>
						);
					})}
				</div>
			</Center>
			<Center top={1400}>
				<div dir="rtl" style={{fontFamily: FONT, fontWeight: 900, fontSize: 130, color: C.red}}>
					{ar(days)} <span style={{fontSize: 80, color: C.cream}}>يوم</span>
				</div>
			</Center>
		</Punch>
	);
};

// 6) وبضاعتك؟ للحين في الطريق
const S6: React.FC = () => {
	const f = useCurrentFrame();
	const rot = interpolate(f, [8, 26, 44, 62], [0, 180, 180, 360], {extrapolateRight: 'clamp'});
	return (
		<Punch>
			<Center top={360}>
				<div style={{transform: `rotate(${rot}deg)`}}>
					<Hourglass size={360} />
				</div>
			</Center>
			<Center top={940}>
				<Kinetic items={[{t: 'وبضاعتـــك؟', at: 0}, {t: 'للحين في الطريق', at: 26, color: C.red, size: 110}]} />
			</Center>
		</Punch>
	);
};

// 7) الحل؟
const S7: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<Punch>
			<Center>
				<Kinetic items={[{t: 'الحـــل؟', at: 0, size: 190, color: C.green}]} />
				<div style={{display: 'flex', gap: 34, marginTop: 40}}>
					{[0, 1, 2].map((i) => (
						<div
							key={i}
							style={{width: 44, height: 44, borderRadius: 22, background: C.cream, opacity: f > 14 + i * 10 ? 1 : 0.15}}
						/>
					))}
				</div>
			</Center>
		</Punch>
	);
};

// 8) رفيق يوصلك بالمصنع
const S8: React.FC = () => {
	const f = useCurrentFrame();
	const p = usePop(0, 8);
	const shake = f > 4 && f < 18 ? Math.sin(f * 3) * 10 : 0;
	return (
		<AbsoluteFill>
			<Center top={330}>
				<div style={{transform: `scale(${p}) rotate(${shake}deg)`}}>
					<Logo size={440} />
				</div>
			</Center>
			<Center top={940}>
				<Kinetic items={[{t: 'توريدك من المصنع', at: 24, size: 92}, {t: 'لباب محلّـــك', at: 46, color: C.yellow, size: 130}]} />
			</Center>
		</AbsoluteFill>
	);
};

// 9) الخطوات
const STEPS = ['نختار لك المصنع', 'نطلّع عرض السعر', 'نتابع الشحنة', 'وتوصلك بضاعتك'];
const S9: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<Punch>
			<Center top={300}>
				<Kinetic items={[{t: 'وش نسوي؟', at: 0, size: 110, color: C.green}]} />
			</Center>
			<Center top={620}>
				<div dir="rtl" style={{display: 'flex', flexDirection: 'column', gap: 56, width: 1000}}>
					{STEPS.map((s, i) => {
						const at = 16 + i * 22;
						const p = spring({frame: f - at, fps: 30, config: {damping: 12, stiffness: 200}});
						return (
							<div
								key={s}
								style={{
									display: 'flex',
									alignItems: 'center',
									gap: 36,
									opacity: f >= at ? 1 : 0,
									transform: `translateX(${(1 - p) * -120}px)`,
								}}
							>
								<div style={{transform: `scale(${p})`}}>
									<Check size={110} />
								</div>
								<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 76, color: C.cream, whiteSpace: 'nowrap'}}>{s}</div>
							</div>
						);
					})}
				</div>
			</Center>
		</Punch>
	);
};

// 10) خط واحد بدون لف ودوران
const S10: React.FC = () => {
	const f = useCurrentFrame();
	const line = interpolate(f, [8, 40], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const node = (t: string, bg: string) => (
		<div style={{fontFamily: FONT, fontWeight: 900, fontSize: 70, padding: '10px 44px', borderRadius: 30, background: bg, color: C.ink}}>
			{t}
		</div>
	);
	return (
		<Punch>
			<Center top={420}>
				<div dir="rtl" style={{display: 'flex', alignItems: 'center', width: 960, justifyContent: 'space-between'}}>
					{node('المصنع', C.cream)}
					{node('محلّك', C.yellow)}
				</div>
				<div style={{position: 'relative', width: 760, height: 220, marginTop: 30}}>
					<div style={{position: 'absolute', top: 170, right: 0, height: 14, width: 760 * line, background: C.green, borderRadius: 6}} />
					<div style={{position: 'absolute', top: 0, right: 760 * line - 130}}>
						<Truck size={260} />
					</div>
				</div>
			</Center>
			<Center top={1000}>
				<Kinetic items={[{t: 'خط واحـــد', at: 30, size: 130}, {t: 'بدون لف ودوران', at: 52, color: C.green, size: 110}]} />
			</Center>
		</Punch>
	);
};

// 11) إذا عندك متجر أو محل أو مشروع
const S11: React.FC = () => (
	<Punch>
		<Center>
			<Kinetic
				items={[
					{t: 'إذا عندك متجـــر', at: 0},
					{t: 'أو محـــل', at: 22, color: C.yellow},
					{t: 'أو مشـــروع', at: 44, color: C.green},
				]}
				gap={30}
			/>
		</Center>
	</Punch>
);

// 12) وش نورّد؟ المنتجات
const PRODUCTS = ['أكواب ورق', 'مقات', 'إلكترونيات', 'إكسسوارات جوالات', 'بطاريات متنقلة'];
const S12: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<Punch>
			<Center top={300}>
				<Kinetic items={[{t: 'وش نورّد؟', at: 0, size: 130}]} />
			</Center>
			<Center top={640}>
				<div dir="rtl" style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 34, width: 960}}>
					{PRODUCTS.map((p, i) => {
						const at = 18 + i * 14;
						const s = spring({frame: f - at, fps: 30, config: {damping: 10, stiffness: 220}});
						return (
							<div
								key={p}
								style={{
									fontFamily: FONT,
									fontWeight: 700,
									fontSize: 70,
									padding: '18px 46px',
									borderRadius: 999,
									background: i % 2 ? C.cream : C.green,
									color: C.ink,
									transform: `scale(${f >= at ? s : 0})`,
								}}
							>
								{p}
							</div>
						);
					})}
				</div>
			</Center>
		</Punch>
	);
};

// 13) توريد مضبوط ★★★★★
const S13: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<Punch>
			<Center>
				<Kinetic items={[{t: 'توريـــد', at: 0, size: 150, box: C.green}, {t: 'مضبـــوط', at: 16, size: 150}]} gap={30} />
				<div style={{display: 'flex', gap: 18, marginTop: 50}}>
					{[0, 1, 2, 3, 4].map((i) => {
						const s = spring({frame: f - (30 + i * 6), fps: 30, config: {damping: 8, stiffness: 240}});
						return (
							<div key={i} style={{transform: `scale(${f >= 30 + i * 6 ? s : 0})`}}>
								<Star size={120} />
							</div>
						);
					})}
				</div>
			</Center>
		</Punch>
	);
};

// 14) النهاية
const S14: React.FC = () => {
	const f = useCurrentFrame();
	const p = usePop(0, 10);
	const pulse = 1 + Math.sin(f / 6) * 0.03;
	const link = interpolate(f, [56, 70], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill>
			<Center top={260}>
				<div style={{transform: `scale(${p * pulse})`}}>
					<Logo size={380} />
				</div>
			</Center>
			<Center top={780}>
				<Kinetic
					items={[
						{t: 'تواصل معنا الحين', at: 18, size: 100, box: C.yellow},
						{t: 'وخلّ التوريد علينا', at: 38, size: 100},
					]}
					gap={34}
				/>
			</Center>
			<Center top={1330}>
				<div
					style={{
						fontFamily: FONT,
						fontWeight: 700,
						fontSize: 62,
						color: C.mint,
						opacity: link,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: 16,
					}}
				>
					<div>salla.sa/rfyk</div>
					<div>@rfeeqstore</div>
				</div>
			</Center>
		</AbsoluteFill>
	);
};

/* ---------- التسلسل ---------- */

export const SCENES: [React.FC, number][] = [
	[S1, 90],
	[S2, 90],
	[S3, 60],
	[S4, 90],
	[S5, 120],
	[S6, 90],
	[S7, 60],
	[S8, 90],
	[S9, 120],
	[S10, 90],
	[S11, 90],
	[S12, 120],
	[S13, 75],
	[S14, 105],
	[S1, 60], // يرجع للبداية عشان يلف كأنه لوب
];

export const RAFEEQ_DURATION = SCENES.reduce((a, [, d]) => a + d, 0);

export const RafeeqSupply2: React.FC = () => {
	let from = 0;
	return (
		<AbsoluteFill style={{backgroundColor: C.bg}}>
			<Background />
			{SCENES.map(([Scene, d], i) => {
				const el = (
					<Sequence key={i} from={from} durationInFrames={d}>
						<Scene />
					</Sequence>
				);
				from += d;
				return el;
			})}
		</AbsoluteFill>
	);
};
