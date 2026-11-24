// Rehber: her konunun sorumlu birimi, adımları, belgeleri + SSS.
// Talep açmadan önce öğrencinin kendi sorununu çözebilmesi için var;
// danışman yükünü azaltan ilk savunma hattı budur.

import { useDeferredValue, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { normallestir } from '@/core/metin';
import type { Kategori } from '@/domain/tipler';
import { useKategoriler, useOturum, useSss } from '@/hooks/sorgular';
import { Ikon } from '@/components/Ikon';
import { SayfaBasligi } from '@/components/Sayfa';
import { DisBaglanti, ResmiBaglantilar } from '@/components/Baglantilar';
import { DESTEK_KANALLARI } from '@/config';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';

export default function Rehber() {
  const kategoriler = useKategoriler();
  const sss = useSss();
  const { data: oturum } = useOturum();
  const [params] = useSearchParams();
  const acilacak = params.get('k');
  const [arama, setArama] = useState('');
  const gecikmeliArama = useDeferredValue(arama);
  const ogrenci = oturum?.rol === 'ogrenci';

  // ?k= ile gelindiyse o konuya kaydır
  useEffect(() => {
    if (acilacak && kategoriler.data) document.getElementById(`konu-${acilacak}`)?.scrollIntoView({ block: 'start' });
  }, [acilacak, kategoriler.data]);

  const q = normallestir(gecikmeliArama);
  const eslesir = (metin: string) => !q || normallestir(metin).includes(q);
  const konular = (kategoriler.data ?? []).filter((k) => eslesir(`${k.ad} ${k.birim} ${k.ozet} ${k.anahtar.join(' ')} ${k.adimlar.join(' ')}`));
  const sorular = (sss.data ?? []).filter((s) => eslesir(`${s.soru} ${s.cevap}`));

  return (
    <>
      <SayfaBasligi baslik="Rehber ve Sık Sorulanlar" kirinti="Rehber & SSS" aciklama="Her konunun kime gittiğini, adımlarını ve gereken belgeleri önceden öğren." />
      <div className="kap sayfa-govde">
        <div className="rehber-arama" style={{ marginBottom: 28 }}>
          <form className="soru-kutu" role="search" onSubmit={(e) => e.preventDefault()}>
            <Ikon ad="ara" />
            <label htmlFor="rehber-ara" className="gizli-metin">Rehberde ara</label>
            <input id="rehber-ara" type="search" autoComplete="off" value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Konu, birim veya soru ara… (örn. staj, transkript, itiraz)" />
          </form>
        </div>
        {kategoriler.error ? <HataKutusu hata={kategoriler.error} /> : null}
        <div className="rehber-izgara">
          <section aria-labelledby="konu-baslik">
            <h2 className="bolum__baslik" id="konu-baslik" style={{ marginBottom: 20 }}>Konular</h2>
            {!kategoriler.data ? <Iskelet satir={6} /> : konular.length ? konular.map((k) => (
              <KonuAkordeonu key={k.id} k={k} acik={k.id === acilacak || (!!q && konular.length <= 3)} ogrenci={ogrenci} />
            )) : <div className="kart"><Bos ikon="ara" baslik="Eşleşen konu yok" metin="Farklı bir kelime dene ya da talep oluştur." /></div>}
          </section>
          <aside aria-labelledby="sss-baslik">
            <h2 className="bolum__baslik" id="sss-baslik" style={{ marginBottom: 20 }}>Sık Sorulanlar</h2>
            {!sss.data ? <Iskelet /> : sorular.length ? sorular.map((s) => (
              <details className="akordeon" key={s.id}>
                <summary><span>{s.soru}</span><span className="ok"><Ikon ad="asagi" /></span></summary>
                <div className="akordeon__govde"><p style={{ margin: 0 }}>{s.cevap}</p></div>
              </details>
            )) : <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--metin-ince)' }}>Eşleşen soru yok.</p>}
            <div className="kart" style={{ marginTop: 20 }}><div className="kart__govde">
              <h3 style={{ fontSize: 'var(--fs-md)' }}>Resmî kanallar</h3>
              <ul className="tikli tikli--baglanti">
                {DESTEK_KANALLARI.map((b) => <li key={b.url}><Ikon ad="dis" /><DisBaglanti url={b.url}>{b.ad}</DisBaglanti></li>)}
              </ul>
            </div></div>
            {ogrenci ? (
              <div className="kart" style={{ marginTop: 20, borderTop: '4px solid var(--sari)' }}><div className="kart__govde">
                <h3 style={{ fontSize: 'var(--fs-md)' }}>Aradığını bulamadın mı?</h3>
                <p style={{ fontSize: 'var(--fs-sm)' }}>Sorununu yaz, seni doğru birime yönlendirelim.</p>
                <Link className="btn btn--mavi btn--blok" to="/talep">Talep oluştur</Link>
              </div></div>
            ) : null}
          </aside>
        </div>
      </div>
    </>
  );
}

function KonuAkordeonu({ k, acik, ogrenci }: { k: Kategori; acik: boolean; ogrenci: boolean }) {
  // `key` ile yeniden oluşturmak yerine arama sonucu değişince açıklık güncellenir;
  // kullanıcı elle açıp kapattıysa <details> kendi durumunu korur.
  return (
    <details className="akordeon" id={`konu-${k.id}`} open={acik || undefined}>
      <summary>
        <span className="ikon-kutu"><Ikon ad={k.ikon} /></span>
        <span><span style={{ display: 'block' }}>{k.ad}</span><small style={{ fontWeight: 500, color: 'var(--metin-ince)' }}>{k.birim}</small></span>
        <span className="ok"><Ikon ad="asagi" /></span>
      </summary>
      <div className="akordeon__govde">
        <p>{k.ozet}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
          <Rozet ton="bilgi" duz>En geç {k.slaGun} iş günü</Rozet>
          {k.gizli ? <Rozet ton="mor" duz>Gizlilik esaslı</Rozet> : null}
        </div>
        {k.selfServis ? <NotKutusu tur="sari" style={{ marginBottom: 18 }}>{k.selfServis}</NotKutusu> : null}
        <div className="rehber-detay">
          <div><h4>Adımlar</h4><ol className="sirali">{k.adimlar.map((a) => <li key={a}>{a}</li>)}</ol></div>
          <div><h4>Gerekli belgeler</h4>{k.belgeler.length ? <ul className="tikli">{k.belgeler.map((b) => <li key={b}><Ikon ad="tik" />{b}</li>)}</ul> : <p>Belge gerekmez.</p>}</div>
        </div>
        <ResmiBaglantilar baglantilar={k.baglantilar} />
        {ogrenci ? (
          <div className="sonuc-aksiyon">
            <Link className="btn btn--mavi btn--sm" to={`/talep?k=${k.id}`}>Bu konuda talep oluştur</Link>
            {!k.gizli ? <Link className="btn btn--cizgi btn--sm" to={`/randevu?k=${k.id}`}>Randevu al</Link> : null}
          </div>
        ) : null}
      </div>
    </details>
  );
}
