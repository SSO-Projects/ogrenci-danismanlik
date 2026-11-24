// "Ne yapmak istiyorsun?" Öğrencinin tek giriş kapısı. Yazdığı cümleye göre iki tür sonuç:
//  - Resmî dilekçe (dijital form) → /basvuru/:formId
//  - Danışmana soru (konu) → /talep?k=…&q=…
// Öğrenci "talep" ile "başvuru" arasındaki farkı bilmek zorunda değil; sistem söyler.
// Arama boşken bütün işlemler öğrencinin derdine göre gruplanmış katalog olarak görünür.

import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ACIL_HATLAR, PDR_URL, telLink } from '@/config';
import { normallestir } from '@/core/metin';
import { yonlendir } from '@/domain/yonlendirme';
import { useFormlar, useKategoriler } from '@/hooks/sorgular';
import { Ikon } from '@/components/Ikon';
import { Iskelet, Rozet } from '@/components/GeriBildirim';
import { DisBaglanti } from '@/components/Baglantilar';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { IslemKatalogu } from '@/components/IslemKatalogu';

const ORNEKLER = ['Sınava giremedim, raporum var', 'Ders eklemek istiyorum', 'Notuma itiraz', 'Kaydımı dondurmak istiyorum', 'Staj başvurusu', 'Burs ve harç'];

export default function YeniIslem() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const sorgu = useDeferredValue(q);
  const formlar = useFormlar();
  const kategoriler = useKategoriler();

  const sonuc = useMemo(() => {
    if (!formlar.data || !kategoriler.data) return null;
    const n = normallestir(sorgu);
    if (!n) return { formlar: [], konular: [], acil: false, bos: true };
    const kelime = n.split(' ').filter((k) => k.length > 2);
    const puan = (metin: string) => kelime.filter((k) => metin.includes(k)).length;
    const f = formlar.data
      .map((x) => ({ x, p: puan(normallestir(`${x.ad} ${x.ozet} ${x.kaynakFormlar.map((k) => k.ad).join(' ')}`)) * 2 + puan(normallestir(x.ad)) }))
      .filter((y) => y.p > 0).sort((a, b) => b.p - a.p).slice(0, 5).map((y) => y.x);
    const y = yonlendir(sorgu, kategoriler.data);
    return { formlar: f, konular: y.sonuclar.slice(0, 4).map((s) => s.kategori), acil: y.acil, bos: false };
  }, [sorgu, formlar.data, kategoriler.data]);

  const yaz = (v: string) => { setQ(v); setParams(v ? { q: v } : {}, { replace: true }); };
  const qp = encodeURIComponent(q.trim());

  return (
    <div className="kap sayfa-govde dar">
      <SayfaUst baslik="Ne yapmak istiyorsun?" aciklama="Kendi cümlenle yaz. Resmî bir dilekçe mi gerekiyor, yoksa danışmanına mı sormalısın, biz söyleyelim." />
      <div className="buyuk-arama">
        <Ikon ad="ara" />
        <label className="gizli-metin" htmlFor="yeni-ara">Ne yapmak istiyorsun?</label>
        <input id="yeni-ara" autoFocus value={q} onChange={(e) => yaz(e.target.value)} placeholder="Örn. hastaneye yattım, ara sınava giremedim" autoComplete="off" />
      </div>
      <div className="ornekler ornekler--acik">
        {ORNEKLER.map((o) => <button key={o} type="button" className="ornek-cip" onClick={() => yaz(o)}>{o}</button>)}
      </div>

      {!sonuc ? <Iskelet satir={6} /> : (
        <>
          {sonuc.acil ? (
            <div className="acil-panel" role="alert">
              <h2><Ikon ad="uyari" /> Şu an güvende değilsen beklemeden ara</h2>
              <p>Yazdıkların acil destek gerektirebilir. Yalnız değilsin.</p>
              <div className="acil-hatlar">
                {ACIL_HATLAR.map((h) => <a key={h.ad} href={telLink(h.numara)}><Ikon ad="telefon" />{h.ad}: {h.numara}</a>)}
                <DisBaglanti url={PDR_URL}><Ikon ad="kalp" />PDR Merkezi</DisBaglanti>
              </div>
            </div>
          ) : null}

          {sonuc.bos && formlar.data && kategoriler.data ? (
            <>
              <IslemKatalogu formlar={formlar.data} kategoriler={kategoriler.data} />
              <p className="soluk-metin dip-not"><Ikon ad="mesaj" /> Hiçbiri değil mi? <Link to="/talep">Danışmanına kendi cümlenle yaz</Link> ya da <Link to="/randevu">randevu al</Link>.</p>
            </>
          ) : (
          <>
          <section className="secenek-blok" aria-labelledby="dilekce-baslik">
            <div className="secenek-blok__bas">
              <span className="secenek-blok__ikon"><Ikon ad="dosya" /></span>
              <div>
                <h2 id="dilekce-baslik">Resmî bir dilekçe gerekiyorsa</h2>
                <p>Onaydan geçmesi gereken işlemler. Formu doldurursun, onaylar sistemden verilir.</p>
              </div>
            </div>
            {sonuc.formlar.length ? (
              <ul className="secenek-liste">
                {sonuc.formlar.map((f) => (
                  <li key={f.id}>
                    <Link to={`/basvuru/${f.id}`}>
                      <span><b>{f.ad}</b><small>{f.ozet}</small></span>
                      {f.yontem === 'harici' ? <Rozet ton="notr" duz>Başka sistemde</Rozet> : null}
                      <Ikon ad="sag" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="soluk-metin secenek-blok__bos">Bu cümleye uyan bir dilekçe bulamadık. Aşağıdan danışmanına sorabilirsin.</p>}
            <Link className="secenek-blok__tumu" to="/basvuru">Tüm dilekçe ve formlar <Ikon ad="ok" /></Link>
          </section>

          <section className="secenek-blok" aria-labelledby="soru-baslik">
            <div className="secenek-blok__bas">
              <span className="secenek-blok__ikon secenek-blok__ikon--mor"><Ikon ad="mesaj" /></span>
              <div>
                <h2 id="soru-baslik">Emin değilsen danışmanına sor</h2>
                <p>Bilgi, yönlendirme ya da çözüm gereken her şey. Konuya göre doğru birime gider, yanıt süresi söz verilir.</p>
              </div>
            </div>
            <div className="konu-cipleri">
              {sonuc.konular.map((k) => (
                <Link key={k.id} className="konu-cip" to={`/talep?k=${k.id}${qp ? `&q=${qp}` : ''}`}>
                  <Ikon ad={k.ikon} />{k.ad}{k.gizli ? <Ikon ad="kilit" className="ikon konu-cip__kilit" /> : null}
                </Link>
              ))}
              <Link className="konu-cip konu-cip--vurgu" to={`/talep${qp ? `?q=${qp}` : ''}`}><Ikon ad="mesaj" />Konuyu bilmiyorum, yine de yaz</Link>
            </div>
          </section>

          <p className="soluk-metin dip-not"><Ikon ad="takvim" /> Yüz yüze konuşmak mı istiyorsun? <Link to="/randevu">Danışmanından randevu al</Link>.</p>
          </>
          )}
        </>
      )}
    </div>
  );
}
