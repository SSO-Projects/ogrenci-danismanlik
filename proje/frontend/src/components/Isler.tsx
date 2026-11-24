// Öğrencinin "işleri": dijital dilekçeler (başvuru) ve danışmana sorular (talep) tek listede.
// Öğrenci iki ayrı kavramla uğraşmaz; her satırda "şu an ne oldu" cümlesi görünür.

import { Link } from 'react-router';
import { gorece } from '@/core/format';
import { basvuruOzeti, talepOzeti, type DurumOzeti } from '@/domain/durum';
import type { Basvuru, Talep } from '@/domain/tipler';
import { Ikon } from './Ikon';

export type Is =
  | { tur: 'basvuru'; id: string; baslik: string; zaman: string; ozet: DurumOzeti; yol: string; b: Basvuru }
  | { tur: 'talep'; id: string; baslik: string; zaman: string; ozet: DurumOzeti; yol: string; t: Talep };

export function isleriBirlestir(basvurular: Basvuru[], talepler: Talep[]): Is[] {
  return [
    ...basvurular.map((b): Is => ({ tur: 'basvuru', id: b.no, baslik: b.formAd, zaman: b.guncelleme, ozet: basvuruOzeti(b), yol: `/basvurular/${b.no}`, b })),
    ...talepler.map((t): Is => ({ tur: 'talep', id: t.id, baslik: t.baslik, zaman: t.guncelleme, ozet: talepOzeti(t), yol: `/talepler/${t.id}`, t })),
  ].sort((a, b) => Number(b.ozet.bekleyenSensin) - Number(a.ozet.bekleyenSensin) || +new Date(b.zaman) - +new Date(a.zaman));
}

// Kaydın en üstündeki büyük kart: "şu an ne oldu, senden ne bekleniyor, cevap ne".
export function CevapKarti({ ozet, kucuk = false }: { ozet: DurumOzeti; kucuk?: boolean }) {
  return (
    <section className={`cevap-karti cevap-karti--${ozet.ton}${kucuk ? ' cevap-karti--kucuk' : ''}`} aria-label="Durum">
      <div className="cevap-karti__bas">
        <span className="cevap-karti__ikon" aria-hidden="true"><Ikon ad={ozet.ikon} /></span>
        <div>
          <h2>{ozet.baslik}</h2>
          <p>{ozet.aciklama}</p>
        </div>
      </div>
      {ozet.cevap?.metin ? (
        <blockquote className="cevap-karti__cevap">
          <span>{ozet.cevap.yazar}</span>
          {ozet.cevap.metin}
        </blockquote>
      ) : null}
      {ozet.eylem ? <Link className="btn btn--sari" to={ozet.eylem.yol}>{ozet.eylem.ad} <Ikon ad="ok" /></Link> : null}
    </section>
  );
}

export function IsSatiri({ is }: { is: Is }) {
  return (
    <Link className={`is-satiri${is.ozet.bekleyenSensin ? ' is-satiri--sende' : ''}`} to={is.yol}>
      <span className={`is-satiri__ikon is-satiri__ikon--${is.ozet.ton}`} aria-hidden="true"><Ikon ad={is.ozet.ikon} /></span>
      <span className="is-satiri__ana">
        <b>{is.baslik}</b>
        <small>{is.tur === 'basvuru' ? 'Dilekçe' : 'Soru'} · {is.id} · {gorece(is.zaman)}</small>
      </span>
      <span className={`is-satiri__durum is-satiri__durum--${is.ozet.ton}`}>{is.ozet.baslik}</span>
      {is.ozet.bekleyenSensin ? <span className="is-satiri__sende">Sıra sende</span> : null}
      <Ikon ad="sag" className="ikon is-satiri__ok" />
    </Link>
  );
}
