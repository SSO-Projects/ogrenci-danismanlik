// Sitenin kendi illüstrasyonları — elle çizilmiş satır içi SVG, yalnızca kurumsal palet
// (lacivert, mavi, sarı, açık mavi, beyaz) ve düz renk. Fotoğraf yerine illüstrasyon:
// telif sorunu yok, ağ isteği yok, her ekran boyutunda keskin, renkler token'lardan gelir.
// Hepsi dekoratiftir (aria-hidden); anlamı her zaman yanındaki metin taşır.

import type { ReactNode } from 'react';

const C = {
  lacivert: 'var(--lacivert)',
  koyu: 'var(--mavi-koyu)',
  mavi: 'var(--mavi)',
  acik: 'var(--mavi-acik)',
  sari: 'var(--sari)',
  beyaz: '#fff',
  cizgi: 'var(--cizgi-koyu)',
};

function Svg({ viewBox, className, children }: { viewBox: string; className?: string; children: ReactNode }) {
  return <svg viewBox={viewBox} className={className} aria-hidden="true" focusable="false">{children}</svg>;
}

// Sekiz köşeli Selçuklu yıldızı: iki kare, biri 45° döndürülmüş
export function Yildiz({ cx, cy, r, fill, stroke, strokeWidth = 0 }: { cx: number; cy: number; r: number; fill?: string; stroke?: string; strokeWidth?: number }) {
  const k = r * Math.SQRT1_2 * 2;
  return (
    <g fill={fill ?? 'none'} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
      <rect x={cx - k / 2} y={cy - k / 2} width={k} height={k} />
      <rect x={cx - k / 2} y={cy - k / 2} width={k} height={k} transform={`rotate(45 ${cx} ${cy})`} />
    </g>
  );
}

const Tik = ({ d, renk = C.lacivert, kalinlik = 4 }: { d: string; renk?: string; kalinlik?: number }) => (
  <path d={d} fill="none" stroke={renk} strokeWidth={kalinlik} strokeLinecap="round" strokeLinejoin="round" />
);

// ---------- Slider sahneleri (lacivert zemin üstünde) ----------

export function SahneTakvim({ className }: { className?: string }) {
  const hucreler = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const vurgu = i === 2 && j === 1;
    hucreler.push(<rect key={`${i}-${j}`} x={30 + i * 24} y={62 + j * 18} width={18} height={12} rx={3} fill={vurgu ? C.mavi : C.acik} />);
  }
  return (
    <Svg viewBox="0 0 160 140" className={className}>
      <Yildiz cx={138} cy={26} r={12} stroke={C.sari} strokeWidth={1.5} />
      <rect x={18} y={24} width={112} height={100} rx={10} fill={C.beyaz} />
      <path d="M18 34a10 10 0 0 1 10-10h92a10 10 0 0 1 10 10v16H18z" fill={C.sari} />
      <rect x={40} y={14} width={7} height={18} rx={3.5} fill={C.lacivert} />
      <rect x={101} y={14} width={7} height={18} rx={3.5} fill={C.lacivert} />
      {hucreler}
      <circle cx={128} cy={112} r={19} fill={C.sari} stroke={C.koyu} strokeWidth={4} />
      <Tik d="M119 112l6 6 11-12" />
    </Svg>
  );
}

export function SahneGorusme({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 160 140" className={className}>
      <circle cx={138} cy={24} r={12} fill="none" stroke={C.sari} strokeWidth={2.5} />
      <path d="M138 17v7l5 3" fill="none" stroke={C.sari} strokeWidth={2.5} strokeLinecap="round" />
      <rect x={58} y={12} width={44} height={26} rx={9} fill={C.beyaz} />
      <path d="M72 38l-4 9 11-9z" fill={C.beyaz} />
      <circle cx={70} cy={25} r={3} fill={C.mavi} /><circle cx={80} cy={25} r={3} fill={C.mavi} /><circle cx={90} cy={25} r={3} fill={C.mavi} />
      <circle cx={44} cy={62} r={14} fill={C.sari} />
      <path d="M20 112c0-24 10-34 24-34s24 10 24 34z" fill={C.beyaz} />
      <circle cx={116} cy={62} r={14} fill={C.beyaz} />
      <path d="M92 112c0-24 10-34 24-34s24 10 24 34z" fill={C.sari} />
      <rect x={10} y={110} width={140} height={10} rx={5} fill={C.acik} />
    </Svg>
  );
}

export function SahneGizlilik({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 160 140" className={className}>
      <Yildiz cx={26} cy={30} r={10} stroke={C.sari} strokeWidth={1.5} />
      <path d="M80 12l46 17v36c0 31-20 52-46 63-26-11-46-32-46-63V29z" fill={C.beyaz} />
      <path d="M80 94C60 80 54 70 54 60c0-8 6-14 13-14 6 0 10 3 13 8 3-5 7-8 13-8 7 0 13 6 13 14 0 10-6 20-26 34z" fill={C.sari} />
      <circle cx={124} cy={112} r={18} fill={C.sari} stroke={C.koyu} strokeWidth={4} />
      <rect x={116} y={111} width={16} height={11} rx={2} fill={C.lacivert} />
      <path d="M119 111v-4a5 5 0 0 1 10 0v4" fill="none" stroke={C.lacivert} strokeWidth={2.5} />
    </Svg>
  );
}

// ---------- "Nasıl çalışır" adım görselleri (beyaz kart üstünde) ----------

export function AdimYaz({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 120 90" className={className}>
      <rect x={8} y={10} width={80} height={50} rx={12} fill={C.acik} />
      <path d="M26 60l-6 14 18-14z" fill={C.acik} />
      <rect x={20} y={24} width={52} height={6} rx={3} fill={C.mavi} />
      <rect x={20} y={38} width={36} height={6} rx={3} fill={C.cizgi} />
      <g transform="rotate(-40 94 58)">
        <rect x={86} y={30} width={14} height={46} rx={3} fill={C.sari} />
        <path d="M86 76h14l-7 12z" fill={C.koyu} />
        <rect x={86} y={30} width={14} height={8} rx={3} fill={C.koyu} />
      </g>
    </Svg>
  );
}

export function AdimYonlendir({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 120 90" className={className}>
      <path d="M26 45C50 45 52 19 78 19" fill="none" stroke={C.cizgi} strokeWidth={2.5} />
      <path d="M26 45C50 45 52 71 78 71" fill="none" stroke={C.cizgi} strokeWidth={2.5} />
      <path d="M26 45h52" fill="none" stroke={C.mavi} strokeWidth={4} strokeLinecap="round" />
      <circle cx={20} cy={45} r={12} fill={C.sari} />
      <Yildiz cx={20} cy={45} r={5} fill={C.koyu} />
      <rect x={78} y={10} width={32} height={18} rx={6} fill={C.acik} />
      <rect x={78} y={36} width={32} height={18} rx={6} fill={C.mavi} />
      <rect x={78} y={62} width={32} height={18} rx={6} fill={C.acik} />
      <Tik d="M88 45l4 4 8-8" renk={C.beyaz} kalinlik={3} />
    </Svg>
  );
}

export function AdimTakip({ className }: { className?: string }) {
  const xs = [16, 44, 72];
  return (
    <Svg viewBox="0 0 120 90" className={className}>
      <rect x={16} y={42} width={88} height={6} rx={3} fill={C.acik} />
      <rect x={16} y={42} width={84} height={6} rx={3} fill={C.mavi} />
      {xs.map((x) => <circle key={x} cx={x} cy={45} r={8} fill={C.mavi} stroke={C.beyaz} strokeWidth={3} />)}
      <circle cx={100} cy={45} r={13} fill={C.sari} stroke={C.beyaz} strokeWidth={4} />
      <circle cx={100} cy={45} r={4} fill={C.koyu} />
      {xs.map((x) => <rect key={`e${x}`} x={x - 10} y={62} width={20} height={5} rx={2.5} fill={C.cizgi} />)}
      <rect x={86} y={62} width={28} height={5} rx={2.5} fill={C.koyu} />
      <rect x={70} y={12} width={46} height={18} rx={6} fill={C.koyu} />
      <path d="M96 30l4 6 4-6z" fill={C.koyu} />
      <rect x={77} y={19} width={30} height={4} rx={2} fill={C.sari} />
    </Svg>
  );
}

export function AdimCozum({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 120 90" className={className}>
      <rect x={22} y={8} width={56} height={72} rx={8} fill={C.acik} />
      <rect x={32} y={22} width={36} height={5} rx={2.5} fill={C.mavi} />
      <rect x={32} y={34} width={28} height={5} rx={2.5} fill={C.cizgi} />
      <rect x={32} y={46} width={32} height={5} rx={2.5} fill={C.cizgi} />
      <Yildiz cx={82} cy={62} r={21} fill={C.sari} />
      <circle cx={82} cy={62} r={12} fill={C.koyu} />
      <Tik d="M76 62l4 4 8-8" renk={C.sari} kalinlik={3} />
    </Svg>
  );
}

// ---------- Boş durumlar, başarı, 404 (beyaz zemin) ----------

export function BosKutu({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 160 110" className={className}>
      <ellipse cx={80} cy={98} rx={56} ry={7} fill={C.acik} />
      <path d="M30 56l14-30h72l14 30v30a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8z" fill={C.beyaz} stroke={C.cizgi} strokeWidth={2.5} />
      <path d="M30 56h32l6 12h24l6-12h32" fill="none" stroke={C.cizgi} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M32 58h29l6 12h26l6-12h29v28a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6z" fill={C.acik} />
      <Yildiz cx={80} cy={22} r={12} fill={C.sari} />
      <circle cx={50} cy={16} r={3} fill={C.mavi} />
      <circle cx={112} cy={26} r={4} fill={C.cizgi} />
    </Svg>
  );
}

export function TamamIllus({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 160 110" className={className}>
      <ellipse cx={80} cy={100} rx={48} ry={6} fill={C.acik} />
      <Yildiz cx={80} cy={50} r={40} fill={C.acik} />
      <circle cx={80} cy={50} r={27} fill={C.mavi} />
      <Tik d="M68 50l8 8 16-16" renk={C.beyaz} kalinlik={5} />
      <Yildiz cx={130} cy={20} r={7} fill={C.sari} />
      <Yildiz cx={30} cy={78} r={5} fill={C.sari} />
    </Svg>
  );
}

export function BasariIllus({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 220 150" className={className}>
      <ellipse cx={110} cy={138} rx={70} ry={8} fill={C.acik} />
      <path d="M40 38c30-22 70-26 96-12" fill="none" stroke={C.cizgi} strokeWidth={2.5} strokeDasharray="2 8" strokeLinecap="round" />
      <path d="M136 22l40-14-14 40-8-16z" fill={C.sari} />
      <path d="M154 32l22-24-30 22z" fill={C.koyu} />
      <rect x={50} y={60} width={120} height={72} rx={10} fill={C.acik} />
      <path d="M50 70l60 36 60-36" fill="none" stroke={C.mavi} strokeWidth={4} strokeLinejoin="round" />
      <path d="M50 66a10 10 0 0 1 10-6h100a10 10 0 0 1 10 6l-60 36z" fill={C.mavi} />
      <circle cx={166} cy={118} r={20} fill={C.sari} stroke={C.beyaz} strokeWidth={5} />
      <Tik d="M157 118l6 6 12-12" />
      <Yildiz cx={34} cy={96} r={7} fill={C.sari} />
      <Yildiz cx={196} cy={70} r={5} fill={C.mavi} />
    </Svg>
  );
}

export function KayipIllus({ className }: { className?: string }) {
  return (
    <Svg viewBox="0 0 220 150" className={className}>
      <ellipse cx={110} cy={138} rx={72} ry={8} fill={C.acik} />
      <rect x={104} y={30} width={12} height={108} rx={4} fill={C.koyu} />
      <path d="M58 40h78l16 14-16 14H58z" fill={C.sari} />
      <path d="M162 76H84L68 90l16 14h78z" fill={C.mavi} />
      <text x={96} y={60} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.lacivert} fontFamily="var(--font)">?</text>
      <text x={124} y={96} textAnchor="middle" fontSize={20} fontWeight={700} fill={C.beyaz} fontFamily="var(--font)">?</text>
      <Yildiz cx={110} cy={24} r={10} fill={C.sari} stroke={C.koyu} strokeWidth={2} />
    </Svg>
  );
}
