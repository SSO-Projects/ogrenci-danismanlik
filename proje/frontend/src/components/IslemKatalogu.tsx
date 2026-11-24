// Bütün öğrenci işlemleri, öğrencinin derdine göre gruplanmış katalog (data/islemler.ts).
// Kart seçilince altında o derdin işlemleri açılır; her işlem tek bir yere götürür:
// dijital dilekçe, danışmana soru, randevu ya da işlemin zaten yapıldığı resmî sistem.

import { Link, useSearchParams } from 'react-router';
import { ISLEM_GRUPLARI, type Islem } from '@/data/islemler';
import type { FormTanimi, Kategori } from '@/domain/tipler';
import { Ikon } from './Ikon';
import { DisBaglanti } from './Baglantilar';

function IslemSatiri({ islem, formlar, kategoriler, q }: { islem: Islem; formlar: FormTanimi[]; kategoriler: Kategori[]; q: string }) {
  const h = islem.hedef;
  const icerik = (etiket: string, ton: string, ek?: string) => (
    <>
      <span className="islem__ana"><b>{islem.ad}</b><small>{islem.aciklama}</small></span>
      <span className="islem__sag">
        <span className={`islem__etiket islem__etiket--${ton}`}>{etiket}</span>
        {ek ? <small>{ek}</small> : null}
      </span>
      <Ikon ad={h.tur === 'harici' ? 'dis' : 'sag'} className="ikon islem__ok" />
    </>
  );
  if (h.tur === 'form') {
    const f = formlar.find((x) => x.id === h.id);
    if (!f) return null;
    const danisman = f.onayZinciri.some((a) => a.rol === 'danisman');
    return <Link className="islem" to={`/basvuru/${f.id}`}>{icerik(f.yontem === 'harici' ? 'Başka sistemde' : 'Dilekçe', f.yontem === 'harici' ? 'notr' : 'mavi', f.yontem === 'basvuru' && danisman ? 'Danışman onaylı' : undefined)}</Link>;
  }
  if (h.tur === 'talep') {
    const k = kategoriler.find((x) => x.id === h.kategori);
    if (!k) return null;
    return <Link className="islem" to={`/talep?k=${k.id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}>{icerik('Danışmana sor', 'mor', k.gizli ? 'Gizli' : k.birim)}</Link>;
  }
  if (h.tur === 'sayfa') return <Link className="islem" to={h.yol}>{icerik('Randevu al', 'yesil')}</Link>;
  return <DisBaglanti url={h.url} className="islem">{icerik(h.sistem, 'notr')}</DisBaglanti>;
}

export function IslemKatalogu({ formlar, kategoriler }: { formlar: FormTanimi[]; kategoriler: Kategori[] }) {
  const [params, setParams] = useSearchParams();
  const secili = params.get('g');
  const sec = (id: string) => setParams(secili === id ? {} : { g: id }, { replace: true, preventScrollReset: true });

  return (
    <section className="katalog" aria-labelledby="katalog-baslik">
      <h2 id="katalog-baslik" className="katalog__baslik">Ya da derdini seç</h2>
      <div className="katalog__izgara">
        {ISLEM_GRUPLARI.map((g) => {
          const acik = secili === g.id;
          return (
            <div key={g.id} className={`katalog__grup${acik ? ' katalog__grup--acik' : ''}`}>
              <button type="button" className="katalog__kart" aria-expanded={acik} aria-controls={`grup-${g.id}`} onClick={() => sec(g.id)}>
                <span className="katalog__ikon"><Ikon ad={g.ikon} /></span>
                <span className="katalog__yazi"><b>{g.ad}</b><small>{g.ornek}</small></span>
                <span className="katalog__sayi">{g.islemler.length}</span>
                <Ikon ad="asagi" className="ikon katalog__ok" />
              </button>
              {acik ? (
                <div className="katalog__liste" id={`grup-${g.id}`}>
                  {g.islemler.map((i) => <IslemSatiri key={i.ad} islem={i} formlar={formlar} kategoriler={kategoriler} q="" />)}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
