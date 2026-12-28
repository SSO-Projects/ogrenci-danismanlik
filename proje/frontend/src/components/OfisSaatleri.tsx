// Ofis saati satırları: yöneticinin öğretim elemanı formunda ve danışmanın kendi sayfasında ortak.

import type { OfisSaati } from '@/domain/tipler';
import { GUN_ADLARI } from '@/domain/yonetim';
import { Ikon } from './Ikon';

interface Ozellik { onek: string; saatler: OfisSaati[]; onDegis: (s: OfisSaati[]) => void; hata?: string }

export function OfisSaatleri({ onek, saatler, onDegis, hata }: Ozellik) {
  const degis = (i: number, s: Partial<OfisSaati>) => onDegis(saatler.map((x, j) => (j === i ? { ...x, ...s } : x)));
  return (
    <div className="ofis-saatleri" id={`${onek}-ofisSaatleri`} tabIndex={-1} aria-describedby={hata ? `${onek}-ofisSaatleri-hata` : undefined}>
      <span className="ofis-saatleri__baslik">Ofis saatleri</span>
      {saatler.map((s, i) => (
        <div className="ofis-saatleri__satir" key={i}>
          <label className="gizli-metin" htmlFor={`${onek}-gun-${i}`}>{i + 1}. ofis saati günü</label>
          <select className="secim" id={`${onek}-gun-${i}`} value={s.gun} onChange={(e) => degis(i, { gun: Number(e.target.value) })}>
            {Object.entries(GUN_ADLARI).map(([n, ad]) => <option key={n} value={n}>{ad}</option>)}
          </select>
          <label className="gizli-metin" htmlFor={`${onek}-bas-${i}`}>{i + 1}. ofis saati başlangıç</label>
          <input className="girdi" type="time" id={`${onek}-bas-${i}`} value={s.bas} step={600} onChange={(e) => degis(i, { bas: e.target.value })} />
          <span aria-hidden="true">–</span>
          <label className="gizli-metin" htmlFor={`${onek}-bit-${i}`}>{i + 1}. ofis saati bitiş</label>
          <input className="girdi" type="time" id={`${onek}-bit-${i}`} value={s.bit} step={600} onChange={(e) => degis(i, { bit: e.target.value })} />
          <button type="button" className="kapat" aria-label={`${i + 1}. ofis saatini sil`} onClick={() => onDegis(saatler.filter((_, j) => j !== i))}><Ikon ad="kapat" /></button>
        </div>
      ))}
      <button type="button" className="btn btn--cizgi btn--sm" onClick={() => onDegis([...saatler, { gun: 1, bas: '10:00', bit: '11:00' }])}><Ikon ad="arti" /> Ofis saati ekle</button>
      {hata ? <span className="alan__hata" id={`${onek}-ofisSaatleri-hata`}>{hata}</span> : null}
    </div>
  );
}
