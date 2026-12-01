import React from 'react';
import {
	AbsoluteFill,
	Audio,
	Easing,
	interpolate,
	Sequence,
	spring,
	staticFile,
	useCurrentFrame,
} from 'remotion';
import './fonts';
import {FONT} from './fonts';
import {C} from './theme';
import {Kinetic, Logo, Truck} from './parts';

/*
 * فكرة الإعلان: «كل تاجر عنده هالمحادثة»
 * الإعلان كله محادثة جوال: المورّد يرد بنفس الجملة، يرسل فويس طويل، يرسل بضاعة غلط ويختفي.
 * بعدها التاجر يفتح محادثة رفيق، وكل شي يمشي. والنهاية ترجع للمورّد بنفس الجملة (لوب).
 */

const FF = `${FONT}, 'Noto Color Emoji', sans-serif`;
const W = {
	bg: '#0B141A',
	head: '#1F2C34',
	inc: '#1F2C34',
	out: '#005C4B',
	text: '#E9EDEF',
	sub: '#8696A0',
	blue: '#53BDEB',
	green: '#00A884',
};

export const CHAT_AD_DURATION = 1320;

/* ---------- التوقيت (فريمات، ٣٠ في الثانية) ---------- */

type Ev =
	| {at: number; k: 'date'; t: string}
	| {at: number; k: 'msg'; me?: boolean; t: string; time: string; seen?: 'blue' | 'gray' | 'one'}
	| {at: number; k: 'typing'; until: number}
	| {at: number; k: 'voice'; time: string}
	| {at: number; k: 'photo'; t: string; time: string}
	| {at: number; k: 'factories'; time: string}
	| {at: number; k: 'pdf'; time: string}
	| {at: number; k: 'track'; time: string};

const SUPPLIER: Ev[] = [
	{at: 48, k: 'date', t: 'اليوم'},
	{at: 58, k: 'msg', me: true, t: 'السلام عليكم 👋 وش صار على طلبيتي؟', time: '٩:١٤ ص', seen: 'blue'},
	{at: 88, k: 'typing', until: 124},
	{at: 124, k: 'msg', t: 'أبشر طال عمرك، بكرة تطلع 🙏', time: '٩:٤٠ ص'},
	{at: 165, k: 'date', t: 'بعد ٣ أيام'},
	{at: 178, k: 'msg', me: true, t: 'وين وصلت الطلبية؟', time: '١١:٠٢ ص', seen: 'blue'},
	{at: 204, k: 'typing', until: 238},
	{at: 238, k: 'msg', t: 'أبشر طال عمرك، بكرة تطلع 🙏', time: '٤:٥٥ م'},
	{at: 305, k: 'date', t: 'بعد ١٠ أيام'},
	{at: 318, k: 'msg', me: true, t: '؟', time: '٨:٣٠ م', seen: 'blue'},
	{at: 329, k: 'msg', me: true, t: '؟؟', time: '٨:٣٠ م', seen: 'blue'},
	{at: 339, k: 'msg', me: true, t: '؟؟؟', time: '٨:٣١ م', seen: 'blue'},
	{at: 395, k: 'voice', time: '١١:٥٨ م'},
	{at: 475, k: 'date', t: 'بعد ٢٠ يوم'},
	{at: 488, k: 'photo', t: 'وصلت بضاعتك 📦', time: '٢:١٠ م'},
	{at: 536, k: 'msg', me: true, t: 'هذا مو اللي طلبتهههه 😭', time: '٢:١١ م', seen: 'gray'},
	{at: 566, k: 'msg', me: true, t: 'رد علي', time: '٢:١٤ م', seen: 'one'},
];

const RAFEEQ: Ev[] = [
	{at: 742, k: 'date', t: 'اليوم'},
	{at: 752, k: 'msg', me: true, t: 'أبي أورّد أكواب ورق لمحلي ☕', time: '١٠:٠٠ ص', seen: 'blue'},
	{at: 768, k: 'typing', until: 786},
	{at: 786, k: 'msg', t: 'حيّاك 🤝 اخترنا لك ٣ مصانع', time: '١٠:٠١ ص'},
	{at: 812, k: 'factories', time: '١٠:٠١ ص'},
	{at: 862, k: 'pdf', time: '١٠:٠٣ ص'},
	{at: 898, k: 'msg', me: true, t: 'تمام، اعتمد ✅', time: '١٠:٠٥ ص', seen: 'blue'},
	{at: 922, k: 'track', time: '١٠:٠٦ ص'},
	{at: 1018, k: 'msg', t: 'بضاعتك وصلت 🎉', time: '٩:٢٠ ص'},
	{at: 1040, k: 'msg', me: true, t: 'رهيييييب 🔥', time: '٩:٢١ ص', seen: 'blue'},
];

type Ov = {from: number; to: number; items: {t: string; at: number; color?: string; size?: number; box?: string}[]};
const OVERLAYS: Ov[] = [
	{from: 0, to: 46, items: [{t: 'كل تاجر عنده', at: 0, size: 110}, {t: 'هالمحادثة 👇', at: 12, size: 130, color: C.yellow}]},
	{from: 252, to: 300, items: [{t: 'نفس الـــرد', at: 0, size: 150}, {t: 'حرفيـــاً 🙂', at: 14, size: 120, color: C.yellow}]},
	{from: 408, to: 470, items: [{t: 'فويس دقيقتين ونص', at: 0, size: 100}, {t: 'وما قال شي', at: 20, size: 140, box: C.yellow}]},
	{from: 596, to: 652, items: [{t: 'واختفـــى.', at: 0, size: 190, color: C.red}]},
	{from: 672, to: 724, items: [{t: 'خلاص.', at: 0, size: 150}, {t: 'غيّر المحادثة', at: 16, size: 130, color: C.green}]},
	{from: 1056, to: 1108, items: [{t: 'هذا', at: 0, size: 130}, {t: 'الفـــرق.', at: 10, size: 200, box: C.green}]},
];

/* ---------- قطع الواجهة ---------- */

const Ticks: React.FC<{seen?: 'blue' | 'gray' | 'one'}> = ({seen}) => {
	if (!seen) return null;
	const col = seen === 'blue' ? W.blue : W.sub;
	return (
		<svg width={seen === 'one' ? 22 : 32} height={20} viewBox={seen === 'one' ? '0 0 22 20' : '0 0 32 20'}>
			<path d="M2 11l5 5L19 3" stroke={col} strokeWidth="2.6" fill="none" strokeLinecap="round" />
			{seen !== 'one' && <path d="M12 15l1.5 1.5L28 3" stroke={col} strokeWidth="2.6" fill="none" strokeLinecap="round" />}
		</svg>
	);
};

const Meta: React.FC<{time: string; seen?: 'blue' | 'gray' | 'one'}> = ({time, seen}) => (
	<div style={{display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', marginTop: 6}}>
		<span style={{fontSize: 22, color: W.sub, fontWeight: 500}}>{time}</span>
		<Ticks seen={seen} />
	</div>
);

const Bubble: React.FC<{me?: boolean; children: React.ReactNode; width?: number; pad?: number}> = ({me, children, width, pad = 18}) => (
	<div
		style={{
			alignSelf: me ? 'flex-end' : 'flex-start',
			maxWidth: 600,
			width,
			background: me ? W.out : W.inc,
			color: W.text,
			borderRadius: 24,
			borderTopLeftRadius: me ? 6 : 24,
			borderTopRightRadius: me ? 24 : 6,
			padding: `${pad}px ${pad + 6}px ${pad - 6}px`,
			boxShadow: '0 2px 2px rgba(0,0,0,0.25)',
		}}
	>
		{children}
	</div>
);

/** يكبر من صفر عشان الرسائل اللي فوق تنزاح بنعومة */
const Grow: React.FC<{f: number; at: number; me?: boolean; center?: boolean; children: React.ReactNode}> = ({f, at, me, center, children}) => {
	if (f < at) return null;
	const p = spring({frame: f - at, fps: 30, config: {damping: 14, stiffness: 190, mass: 0.7}});
	const h = interpolate(f - at, [0, 9], [0, 900], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
	return (
		<div style={{maxHeight: h, display: 'flex', flexDirection: 'column', flexShrink: 0}}>
			<div
				style={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: center ? 'center' : me ? 'flex-end' : 'flex-start',
					transform: `scale(${0.6 + 0.4 * p}) translateY(${(1 - p) * 30}px)`,
					transformOrigin: center ? 'center' : me ? 'bottom left' : 'bottom right',
					opacity: Math.min(1, p * 2),
				}}
			>
				{children}
			</div>
		</div>
	);
};

const Typing: React.FC<{f: number}> = ({f}) => (
	<Bubble pad={22}>
		<div style={{display: 'flex', gap: 10, padding: '4px 6px 10px'}}>
			{[0, 1, 2].map((i) => (
				<div
					key={i}
					style={{
						width: 16,
						height: 16,
						borderRadius: 8,
						background: W.sub,
						transform: `translateY(${Math.sin((f - i * 4) / 3.2) * 6}px)`,
					}}
				/>
			))}
		</div>
	</Bubble>
);

const BARS = Array.from({length: 34}, (_, i) => 10 + Math.abs(Math.sin(i * 1.7) * 26 + Math.cos(i * 0.6) * 14));
const Voice: React.FC<{time: string}> = ({time}) => (
	<Bubble width={580}>
		<div style={{display: 'flex', alignItems: 'center', gap: 16}}>
			<div style={{width: 76, height: 76, borderRadius: 38, background: '#3B4A54', flexShrink: 0, fontSize: 40, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				📦
			</div>
			<svg width="34" height="40" viewBox="0 0 34 40">
				<path d="M30 4L6 20l24 16z" fill={W.sub} />
			</svg>
			<div style={{display: 'flex', alignItems: 'center', gap: 4, flex: 1}}>
				{BARS.map((h, i) => (
					<div key={i} style={{width: 6, height: h, borderRadius: 3, background: i > 28 ? W.sub : '#AEBAC1'}} />
				))}
			</div>
		</div>
		<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
			<span style={{fontSize: 24, color: W.sub, marginRight: 96}}>٢:٤٧</span>
			<Meta time={time} />
		</div>
	</Bubble>
);

/** صورة البضاعة الغلط: كوب أحمر مكسور بدل الكوب اللي في الصورة */
const Photo: React.FC<{t: string; time: string}> = ({t, time}) => (
	<Bubble width={560} pad={10}>
		<div
			style={{
				height: 420,
				borderRadius: 16,
				background: 'linear-gradient(160deg,#3a3f44,#24282c)',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			<svg width="300" height="300" viewBox="0 0 100 100">
				<ellipse cx="46" cy="86" rx="34" ry="6" fill="rgba(0,0,0,0.35)" />
				<path d="M20 28h52l-6 56H26z" fill="#D9534F" />
				<path d="M20 28h52" stroke="#F2A09D" strokeWidth="3" />
				<path d="M40 30l6 14-5 9 8 12-4 12" stroke="#2a1a1a" strokeWidth="2.2" fill="none" strokeLinejoin="round" />
				<path d="M72 40c10 0 12 14 2 18" stroke="#D9534F" strokeWidth="6" fill="none" strokeDasharray="14 40" />
				<path d="M80 70l6 3M83 64l7-1" stroke="#D9534F" strokeWidth="4" strokeLinecap="round" />
			</svg>
		</div>
		<div style={{fontSize: 38, fontWeight: 500, padding: '12px 10px 0'}}>{t}</div>
		<Meta time={time} />
	</Bubble>
);

const FactoryIcon: React.FC = () => (
	<svg width="64" height="64" viewBox="0 0 48 48">
		<rect width="48" height="48" rx="12" fill={W.green} />
		<path d="M10 36V22l8 5v-5l8 5v-5l8 5V12h4v24z" fill={C.cream} />
	</svg>
);

const Factories: React.FC<{f: number; at: number; time: string}> = ({f, at, time}) => (
	<Bubble width={600}>
		<div style={{fontSize: 34, fontWeight: 700, marginBottom: 14}}>مصانع مختارة لك</div>
		{['مصنع أ', 'مصنع ب', 'مصنع ج'].map((n, i) => {
			const p = spring({frame: f - at - 6 - i * 7, fps: 30, config: {damping: 12, stiffness: 220}});
			return (
				<div
					key={n}
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: 18,
						background: '#2A3942',
						borderRadius: 18,
						padding: '12px 16px',
						marginBottom: 12,
						transform: `translateX(${(1 - p) * 60}px)`,
						opacity: Math.max(0, Math.min(1, p)),
					}}
				>
					<FactoryIcon />
					<div style={{flex: 1}}>
						<div style={{fontSize: 32, fontWeight: 700}}>{n}</div>
						<div style={{fontSize: 24, color: W.sub}}>أكواب ورق</div>
					</div>
					<div style={{fontSize: 24, fontWeight: 700, color: W.green}}>عرض سعر ←</div>
				</div>
			);
		})}
		<Meta time={time} />
	</Bubble>
);

const Pdf: React.FC<{time: string}> = ({time}) => (
	<Bubble width={560}>
		<div style={{display: 'flex', alignItems: 'center', gap: 18, background: '#2A3942', borderRadius: 16, padding: 16}}>
			<div style={{width: 72, height: 88, borderRadius: 10, background: '#E5534B', color: 'white', fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 10, fontFamily: FF}}>
				PDF
			</div>
			<div>
				<div style={{fontSize: 34, fontWeight: 700}}>عرض السعر</div>
				<div style={{fontSize: 24, color: W.sub, marginTop: 4}}>٣ صفحات - PDF</div>
			</div>
		</div>
		<Meta time={time} />
	</Bubble>
);

const Track: React.FC<{f: number; at: number; time: string}> = ({f, at, time}) => {
	const pr = interpolate(f, [at + 12, at + 88], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
	const stages = ['تأكيد الطلب', 'في الطريق', 'وصلت'];
	const L = 460;
	return (
		<Bubble width={600}>
			<div style={{fontSize: 34, fontWeight: 700, marginBottom: 10}}>تتبّع الشحنة</div>
			<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 28, fontWeight: 700}}>
				<span>المصنع</span>
				<span style={{color: C.yellow}}>محلّك</span>
			</div>
			<div style={{position: 'relative', height: 130, margin: '0 30px'}}>
				<div style={{position: 'absolute', top: 96, right: 0, width: L, height: 10, borderRadius: 5, background: '#2A3942'}} />
				<div style={{position: 'absolute', top: 96, right: 0, width: L * pr, height: 10, borderRadius: 5, background: W.green}} />
				<div style={{position: 'absolute', top: 6, right: L * pr - 70}}>
					<Truck size={140} />
				</div>
			</div>
			<div style={{display: 'flex', justifyContent: 'space-between', marginTop: 6}}>
				{stages.map((s, i) => {
					const on = pr >= i / 2 - 0.001;
					return (
						<div key={s} style={{display: 'flex', alignItems: 'center', gap: 8, opacity: on ? 1 : 0.35}}>
							<div style={{width: 22, height: 22, borderRadius: 11, background: on ? W.green : W.sub}} />
							<span style={{fontSize: 26, fontWeight: 500}}>{s}</span>
						</div>
					);
				})}
			</div>
			<Meta time={time} />
		</Bubble>
	);
};

const Header: React.FC<{name: string; status: string; statusColor?: string; avatar: React.ReactNode; verified?: boolean}> = ({name, status, statusColor, avatar, verified}) => (
	<div style={{background: W.head, paddingTop: 54}}>
		<div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '14px 24px 18px'}}>
			<svg width="34" height="34" viewBox="0 0 24 24">
				<path d="M9 5l7 7-7 7" stroke={W.text} strokeWidth="2.5" fill="none" strokeLinecap="round" />
			</svg>
			{avatar}
			<div style={{flex: 1}}>
				<div style={{fontSize: 38, fontWeight: 700, color: W.text, display: 'flex', alignItems: 'center', gap: 10}}>
					{name}
					{verified && (
						<svg width="34" height="34" viewBox="0 0 24 24">
							<circle cx="12" cy="12" r="11" fill={W.green} />
							<path d="M7 12.5l3.2 3.2L17 9" stroke="white" strokeWidth="2.4" fill="none" strokeLinecap="round" />
						</svg>
					)}
				</div>
				<div style={{fontSize: 26, color: statusColor ?? W.sub, marginTop: 2}}>{status}</div>
			</div>
			<svg width="40" height="40" viewBox="0 0 24 24">
				<path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.6 3.6a1 1 0 01-.25 1z" fill={W.text} />
			</svg>
		</div>
	</div>
);

const InputBar: React.FC = () => (
	<div style={{display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px 34px', background: W.bg}}>
		<div style={{flex: 1, height: 84, borderRadius: 42, background: W.head, display: 'flex', alignItems: 'center', padding: '0 30px', fontSize: 32, color: W.sub}}>
			اكتب رسالة
		</div>
		<div style={{width: 84, height: 84, borderRadius: 42, background: W.green, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
			<svg width="36" height="36" viewBox="0 0 24 24">
				<rect x="9" y="3" width="6" height="11" rx="3" fill="white" />
				<path d="M5 11a7 7 0 0014 0M12 18v3" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" />
			</svg>
		</div>
	</div>
);

const DateChip: React.FC<{t: string}> = ({t}) => (
	<div style={{alignSelf: 'center', background: '#182229', color: W.sub, fontSize: 26, fontWeight: 500, padding: '8px 26px', borderRadius: 14, margin: '10px 0'}}>{t}</div>
);

const ChatBody: React.FC<{f: number; events: Ev[]}> = ({f, events}) => (
	<div
		style={{
			flex: 1,
			overflow: 'hidden',
			display: 'flex',
			flexDirection: 'column',
			justifyContent: 'flex-end',
			gap: 14,
			padding: '0 22px 10px',
			backgroundColor: W.bg,
			backgroundImage: 'radial-gradient(rgba(255,255,255,0.035) 2px, transparent 2px)',
			backgroundSize: '34px 34px',
		}}
	>
		{events.map((e, i) => {
			if (e.k === 'typing') {
				if (f < e.at || f >= e.until) return null;
				return (
					<Grow key={i} f={f} at={e.at}>
						<Typing f={f} />
					</Grow>
				);
			}
			if (e.k === 'date') return <Grow key={i} f={f} at={e.at} center><DateChip t={e.t} /></Grow>;
			const me = e.k === 'msg' && e.me;
			let body: React.ReactNode = null;
			if (e.k === 'msg')
				body = (
					<Bubble me={me}>
						<div style={{fontSize: 40, fontWeight: 500, lineHeight: 1.45}}>{e.t}</div>
						<Meta time={e.time} seen={e.seen} />
					</Bubble>
				);
			if (e.k === 'voice') body = <Voice time={e.time} />;
			if (e.k === 'photo') body = <Photo t={e.t} time={e.time} />;
			if (e.k === 'factories') body = <Factories f={f} at={e.at} time={e.time} />;
			if (e.k === 'pdf') body = <Pdf time={e.time} />;
			if (e.k === 'track') body = <Track f={f} at={e.at} time={e.time} />;
			return (
				<Grow key={i} f={f} at={e.at} me={me}>
					{body}
				</Grow>
			);
		})}
	</div>
);

const SupplierAvatar = (
	<div style={{width: 80, height: 80, borderRadius: 40, background: '#3B4A54', fontSize: 42, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>📦</div>
);
const RafeeqAvatar = (
	<div style={{width: 80, height: 80, borderRadius: 40, background: C.green, color: C.cream, fontSize: 30, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>رفيق</div>
);

const supplierStatus = (f: number): [string, string?] => {
	if ((f >= 88 && f < 124) || (f >= 204 && f < 238)) return ['يكتب…', W.green];
	if (f >= 350 && f < 395) return ['يسجّل مقطع صوتي…', W.green];
	if (f >= 588) return ['آخر ظهور قبل أسبوع', C.red];
	return ['متصل'];
};

/* ---------- الجوال والكاميرا ---------- */

const PHONE_W = 820;
const PHONE_H = 1660;

const Phone: React.FC<{f: number}> = ({f}) => {
	// السحب من محادثة المورّد لمحادثة رفيق
	const sw = interpolate(f, [722, 742], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
	const [st, stc] = supplierStatus(f);
	const rStatus: [string, string?] = f >= 768 && f < 786 ? ['يكتب…', W.green] : ['متصل الحين', W.green];
	// قلتش لما يختفي المورّد
	const g = f >= 650 && f < 668;
	const gx = g ? Math.sin(f * 7.3) * 22 : 0;
	return (
		<div
			dir="rtl"
			style={{
				width: PHONE_W,
				height: PHONE_H,
				borderRadius: 96,
				background: '#111',
				padding: 18,
				boxShadow: '0 60px 120px rgba(0,0,0,0.55), inset 0 0 0 3px #2c2c2c',
				fontFamily: FF,
				transform: `translateX(${gx}px)`,
				filter: g ? `hue-rotate(${(f * 47) % 360}deg) contrast(1.4)` : undefined,
			}}
		>
			<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 80, overflow: 'hidden', background: W.bg}}>
				{[0, 1].map((idx) => {
					const x = idx === 0 ? sw * PHONE_W : (sw - 1) * PHONE_W;
					if ((idx === 0 && sw >= 1) || (idx === 1 && sw <= 0)) return null;
					return (
						<div key={idx} style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', transform: `translateX(${-x}px)`}}>
							{idx === 0 ? (
								<Header name="المورّد" status={st} statusColor={stc} avatar={SupplierAvatar} />
							) : (
								<Header name="رفيق ستور" status={rStatus[0]} statusColor={rStatus[1]} avatar={RafeeqAvatar} verified />
							)}
							<ChatBody f={f} events={idx === 0 ? SUPPLIER : RAFEEQ} />
							<InputBar />
						</div>
					);
				})}
				{/* الكاميرا الأمامية */}
				<div style={{position: 'absolute', top: 20, left: '50%', width: 150, height: 40, marginLeft: -75, borderRadius: 20, background: '#000'}} />
			</div>
		</div>
	);
};

const ease = {easing: Easing.inOut(Easing.cubic), extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
const KF = [0, 14, 40, 244, 258, 298, 312, 400, 414, 466, 480, 586, 600, 648, 666, 1044, 1058, 1100, 1116];
const camera = (f: number) => {
	const s = interpolate(f, KF, [0.86, 0.86, 0.9, 0.9, 1.28, 1.28, 0.9, 0.9, 1.28, 1.28, 0.9, 0.9, 1.15, 1.15, 0.9, 0.9, 1.22, 1.22, 0.7], ease);
	const y = interpolate(f, KF, [1500, 1500, 70, 70, -360, -360, 70, 70, -360, -360, 70, 70, -260, -260, 70, 70, -330, -330, 2300], ease);
	return {s, y};
};

/* ---------- الطبقات الكبيرة فوق الجوال ---------- */

const Overlay: React.FC<{f: number; ov: Ov}> = ({f, ov}) => {
	if (f < ov.from || f >= ov.to) return null;
	const local = f - ov.from;
	const out = interpolate(f, [ov.to - 6, ov.to], [1, 0], {extrapolateLeft: 'clamp'});
	const dim = interpolate(local, [0, 5], [0, 0.6], {extrapolateRight: 'clamp'}) * out;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: `rgba(5,15,11,${dim})`}} />
			<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: out}}>
				<Sequence from={ov.from} layout="none">
					<Kinetic items={ov.items} gap={26} style={{fontFamily: FF}} />
				</Sequence>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ---------- كرت النهاية + نكتة اللوب ---------- */

const EndCard: React.FC<{f: number}> = ({f}) => {
	if (f < 1100) return null;
	const local = f - 1100;
	const bg = interpolate(local, [0, 14], [0, 1], {extrapolateRight: 'clamp'});
	const lp = spring({frame: local - 12, fps: 30, config: {damping: 9, stiffness: 160}});
	const link = interpolate(local, [58, 72], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	// إشعار المورّد يرجع بنفس الجملة
	const nIn = spring({frame: f - 1250, fps: 30, config: {damping: 13, stiffness: 160}});
	const nOut = interpolate(f, [1296, 1310], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic)});
	const wink = f >= 1300 ? spring({frame: f - 1300, fps: 30, config: {damping: 8}}) : 0;
	return (
		<AbsoluteFill style={{opacity: bg, background: `radial-gradient(110% 70% at 50% 35%, ${C.bg2} 0%, ${C.bg} 75%)`, fontFamily: FF}}>
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 300}}>
				<div style={{transform: `scale(${Math.max(0, lp)}) rotate(${(1 - lp) * -20 + wink * 6}deg)`}}>
					<Logo size={400} />
				</div>
			</AbsoluteFill>
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 800}}>
				<Sequence from={1100} layout="none">
					<Kinetic
						items={[
							{t: 'توريدك من المصنع', at: 30, size: 92},
							{t: 'لباب محلّـــك', at: 42, size: 120, color: C.yellow},
						]}
						gap={20}
						style={{fontFamily: FF}}
					/>
				</Sequence>
			</AbsoluteFill>
			<AbsoluteFill style={{alignItems: 'center', paddingTop: 1250, opacity: link}}>
				<div dir="rtl" style={{fontSize: 64, fontWeight: 900, color: C.ink, background: C.green, padding: '14px 56px', borderRadius: 999}}>تواصل معنا الحين</div>
				<div style={{fontSize: 52, fontWeight: 700, color: C.mint, marginTop: 40}}>salla.sa/rfyk · @rfeeqstore</div>
			</AbsoluteFill>
			{f >= 1250 && (
				<div
					dir="rtl"
					style={{
						position: 'absolute',
						top: 70,
						left: 40,
						right: 40,
						transform: `translateY(${(1 - nIn) * -300}px) translateX(${-nOut * 1200}px)`,
						background: 'rgba(40,46,50,0.96)',
						borderRadius: 40,
						padding: '26px 30px',
						display: 'flex',
						gap: 22,
						alignItems: 'center',
						boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
					}}
				>
					<div style={{width: 90, height: 90, borderRadius: 24, background: '#3B4A54', fontSize: 50, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>📦</div>
					<div style={{flex: 1}}>
						<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 32, fontWeight: 700, color: W.text}}>
							<span>المورّد</span>
							<span style={{fontSize: 26, color: W.sub, fontWeight: 500}}>الحين</span>
						</div>
						<div style={{fontSize: 36, color: W.text, marginTop: 6}}>أبشر طال عمرك، بكرة تطلع 🙏</div>
					</div>
				</div>
			)}
		</AbsoluteFill>
	);
};

/* ---------- الصوت ---------- */

const S = (name: string) => staticFile(`sfx/${name}.wav`);
const Sfx: React.FC<{at: number; name: string; vol?: number}> = ({at, name, vol = 0.8}) => (
	<Sequence from={at} durationInFrames={40}>
		<Audio src={S(name)} volume={vol} />
	</Sequence>
);

const SoundTrack: React.FC = () => {
	const cues: {at: number; name: string; vol?: number}[] = [];
	for (const e of [...SUPPLIER, ...RAFEEQ]) {
		if (e.k === 'typing') cues.push({at: e.at + 2, name: 'type', vol: 0.5});
		else if (e.k === 'date') continue;
		else cues.push({at: e.at, name: e.k === 'msg' && e.me ? 'send' : 'recv', vol: 0.55});
	}
	for (const o of OVERLAYS) cues.push({at: o.from, name: 'hit', vol: 0.9});
	cues.push({at: 650, name: 'glitch', vol: 0.7}, {at: 718, name: 'whoosh', vol: 0.9}, {at: 1098, name: 'whoosh', vol: 0.9}, {at: 1112, name: 'hit', vol: 1}, {at: 1250, name: 'notif', vol: 0.8}, {at: 1294, name: 'whoosh', vol: 0.7});
	return (
		<>
			<Sequence from={0} durationInFrames={600}>
				<Audio src={S('music1')} volume={(fr) => interpolate(fr, [0, 10, 560, 596], [0, 0.32, 0.32, 0], {extrapolateRight: 'clamp'})} />
			</Sequence>
			<Sequence from={724} durationInFrames={CHAT_AD_DURATION - 724}>
				<Audio src={S('music2')} volume={(fr) => interpolate(fr, [0, 6, 560, 590], [0, 0.36, 0.36, 0.1], {extrapolateRight: 'clamp'})} />
			</Sequence>
			{cues.map((c, i) => (
				<Sfx key={i} {...c} />
			))}
		</>
	);
};

/* ---------- التجميع ---------- */

export const ChatAd: React.FC = () => {
	const f = useCurrentFrame();
	const {s, y} = camera(f);
	const sway = Math.sin(f / 45) * 3;
	return (
		<AbsoluteFill style={{background: `radial-gradient(120% 80% at 50% 40%, ${C.bg2} 0%, ${C.bg} 70%)`}}>
			<AbsoluteFill
				style={{
					backgroundImage: `radial-gradient(${C.green}1f 3px, transparent 3px)`,
					backgroundSize: '60px 60px',
					backgroundPosition: `${(f * 0.5) % 60}px ${(f * 0.5) % 60}px`,
				}}
			/>
			<AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', perspective: 2400}}>
				<div style={{transform: `translateY(${y}px) scale(${s}) rotateY(${sway}deg) rotateX(4deg)`}}>
					<Phone f={f} />
				</div>
			</AbsoluteFill>
			{OVERLAYS.map((o, i) => (
				<Overlay key={i} f={f} ov={o} />
			))}
			<EndCard f={f} />
			<SoundTrack />
		</AbsoluteFill>
	);
};
