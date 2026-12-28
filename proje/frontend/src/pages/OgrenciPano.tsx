// Öğrencinin ana sayfası (giriş sonrası). Üç soruya cevap verir:
//  1) Senden ne bekleniyor?  2) Süreçteki işlerin nerede?  3) Yeni bir şey mi var?
// Ayrıntı İşlerim'de; burada yalnızca bugün bilinmesi gerekenler.

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ayKisa, gunNo, saat, tarih } from '@/core/format';
import { basHarfler } from '@/core/metin';
import { GORUSME_TURLERI } from '@/domain/randevu';
import { useBasvurular, useDuyurular, useOturum, useRandevular, useTalepler } from '@/hooks/sorgular';
import { Ikon } from '@/components/Ikon';
import { HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { CevapKarti, IsSatiri, isleriBirlestir } from '@/components/Isler';

export default function OgrenciPano() {
  const oturum = useOturum();
  const basvurular = useBasvurular();
  const talepler = useTalepler({ kapsam: 'benim' });
  const hata = basvurular.error ?? talepler.error;
  const o = oturum.data?.ogrenci;

  if (hata) return <div className="kap sayfa-govde"><HataKutusu hata={hata} /></div>;
  if (!o || !basvurular.data || !talepler.data) return <div className="kap sayfa-govde"><Iskelet satir={8} /></div>;

  const isler = isleriBirlestir(basvurular.data, talepler.data);
  const sende = isler.filter((x) => x.ozet.bekleyenSensin);
  const surecte = isler.filter((x) => !x.ozet.bekleyenSensin && !x.ozet.bitti);
  const sonuclanan = isler.filter((x) => x.ozet.bitti).slice(0, 3);

  return (
    <div className="kap sayfa-govde">
      <SayfaUst
        baslik={`Merhaba ${o.ad.split(' ')[0]}`}
        aciklama={sende.length ? `Senden beklenen ${sende.length} iş var. Önce onlara bak.` : 'Şu an senden beklenen bir iş yok.'}
      />
      <div className="pano">
        <div className="pano__ana">
          <KimlikKarti />
          {sende.length ? (
            <section aria-labelledby="sende-baslik">
              <h2 className="pano__baslik" id="sende-baslik">Senden beklenenler</h2>
              <div className="sende-liste">
                {sende.map((x) => (
                  <div key={x.id} className="sende-kart">
                    <div className="sende-kart__ust"><span>{x.tur === 'basvuru' ? 'Dilekçe' : 'Soru'} · {x.id}</span><b>{x.baslik}</b></div>
                    <CevapKarti ozet={x.ozet} kucuk />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="surec-baslik">
            <div className="pano__baslik-satir">
              <h2 className="pano__baslik" id="surec-baslik">Süreçteki işlerin</h2>
              <Link to="/islerim" className="pano__tumu">Tümünü gör <Ikon ad="ok" /></Link>
            </div>
            {surecte.length ? (
              <div className="is-liste">{surecte.slice(0, 5).map((x) => <IsSatiri key={x.id} is={x} />)}</div>
            ) : <p className="soluk-metin bos-satir">Süreçte bir işin yok.</p>}
          </section>

          {sonuclanan.length ? (
            <section aria-labelledby="sonuc-baslik">
              <h2 className="pano__baslik" id="sonuc-baslik">Son sonuçlananlar</h2>
              <div className="is-liste">{sonuclanan.map((x) => <IsSatiri key={x.id} is={x} />)}</div>
            </section>
          ) : null}
        </div>

        <aside className="pano__yan">
          <YeniIslemKutusu />
          <DanismanKarti />
          <YaklasanRandevu />
          <Takvim />
        </aside>
      </div>
    </div>
  );
}

// OBİS ana sayfasındaki kimlik tablosu: öğrenci kendini ve danışmanını tek bakışta görür.
function KimlikKarti() {
  const { data } = useOturum();
  const o = data?.ogrenci;
  if (!o) return null;
  const satirlar: [string, string][] = [
    ['Öğrenci no', o.no],
    ['Ad soyad', o.ad],
    ['Bölüm', o.bolum],
    ['Sınıf', `${o.sinif}. sınıf`],
    ['Danışman', data.danisman?.ad ?? 'Atanmamış'],
    ['E-posta', o.eposta],
  ];
  return (
    <section className="kimlik" aria-label="Öğrenci bilgileri">
      <div className="kimlik__foto" aria-hidden="true">{basHarfler(o.ad)}</div>
      <dl className="kimlik__tablo">
        {satirlar.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <div className="kimlik__aksiyon">
        <Link className="btn btn--mavi btn--sm" to="/talep"><Ikon ad="mesaj" /> Danışmanıma soru sor</Link>
        <Link className="btn btn--cizgi btn--sm" to="/randevu"><Ikon ad="takvim" /> Randevu al</Link>
        <Link className="btn btn--cizgi btn--sm" to="/yeni"><Ikon ad="dosya" /> Dilekçe ver</Link>
      </div>
    </section>
  );
}

function YeniIslemKutusu() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const git = (e: FormEvent) => { e.preventDefault(); navigate(q.trim() ? `/yeni?q=${encodeURIComponent(q.trim())}` : '/yeni'); };
  return (
    <form className="kart yeni-kutu" onSubmit={git} role="search">
      <h2><Ikon ad="arti" /> Yeni bir şey mi var?</h2>
      <p className="soluk-metin">Ne yaşadığını yaz; dilekçe mi gerekiyor, danışmana mı sormalısın, söyleyelim.</p>
      <label className="gizli-metin" htmlFor="pano-ara">Ne yapmak istiyorsun?</label>
      <div className="yeni-kutu__satir">
        <input id="pano-ara" className="girdi" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Örn. sınava giremedim, raporum var" />
        <button className="btn btn--sari" type="submit" aria-label="Ara"><Ikon ad="ok" /></button>
      </div>
    </form>
  );
}

function DanismanKarti() {
  const { data } = useOturum();
  const d = data?.danisman;
  if (!d) return null;
  const gunler = ['', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum'];
  return (
    <section className="kart danisman-mini" aria-label="Danışmanın">
      <div className="danisman-mini__bas">
        <span className="avatar avatar--sm" aria-hidden="true">{basHarfler(d.ad)}</span>
        <div><small>Danışmanın</small><b>{d.ad}</b></div>
      </div>
      <ul className="danisman-mini__bilgi">
        <li><Ikon ad="konum" />{d.ofis || 'Ofis bilgisi girilmedi'}</li>
        {d.ofisSaatleri.length ? <li><Ikon ad="saat" />{d.ofisSaatleri.map((x) => `${gunler[x.gun]} ${x.bas}–${x.bit}`).join(' · ')}</li> : null}
      </ul>
      {data?.vekilDanisman ? (
        <p className="danisman-mini__vekil"><Ikon ad="bilgi" /> Danışmanın {data.vekilDanisman.bit.split('-').reverse().join('.')} tarihine kadar izinde. Bu sürede onaylar ve randevular için muhatabın <b>{data.vekilDanisman.ad}</b> ({data.vekilDanisman.ofis || data.vekilDanisman.eposta}).</p>
      ) : null}
      <div className="danisman-mini__aksiyon">
        <a className="btn btn--cizgi btn--sm" href={`mailto:${d.eposta}`}><Ikon ad="eposta" /> E-posta gönder</a>
      </div>
    </section>
  );
}

function YaklasanRandevu() {
  const { data } = useRandevular('benim');
  const r = (data ?? []).filter((x) => new Date(x.bas) > new Date()).sort((a, b) => +new Date(a.bas) - +new Date(b.bas))[0];
  if (!r) return null;
  return (
    <Link className="kart randevu-mini" to="/randevu">
      <span className="tarih-kutu" aria-hidden="true"><span className="tarih-kutu__gun">{gunNo(r.bas)}</span><span className="tarih-kutu__ay">{ayKisa(r.bas)}</span></span>
      <span><small>Yaklaşan randevu</small><b>{tarih(r.bas)}, {saat(r.bas)}</b><small>{GORUSME_TURLERI[r.tur]}</small></span>
    </Link>
  );
}

function Takvim() {
  const { data } = useDuyurular();
  const liste = (data ?? []).filter((d) => d.tur === 'takvim').slice(0, 3);
  if (!liste.length) return null;
  return (
    <section className="kart takvim-mini" aria-labelledby="takvim-baslik">
      <h2 id="takvim-baslik">Akademik takvim</h2>
      <ul>
        {liste.map((d) => <li key={d.id}><span>{gunNo(d.tarih)} {ayKisa(d.tarih)}</span><b>{d.baslik}</b></li>)}
      </ul>
    </section>
  );
}
