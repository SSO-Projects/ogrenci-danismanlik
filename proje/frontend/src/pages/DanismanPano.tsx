// Danışmanın ana ekranı. Solda tek iş kuyruğu: onay bekleyen dilekçeler ve yanıt bekleyen
// sorular aynı listede, son günü en yakın olan en üstte; aranabilir, dilekçeler toplu
// onaylanabilir. Satıra tıklayınca sağdan panel açılır. Sağ sütunda günün işleri:
// bugünkü randevular (görüşme notuyla), takipler, ders kaydı dönemi, dikkat isteyen öğrenciler.

import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { gorece, saat, tarih } from '@/core/format';
import { normallestir } from '@/core/metin';
import { DERS_KAYDI } from '@/domain/danisman';
import { GORUSME_TURLERI } from '@/domain/randevu';
import { aktifAdim, siradaBendeMi, sureUyarisi } from '@/domain/form';
import { acikMi, slaDurumu } from '@/domain/talep';
import { riskHesapla } from '@/domain/risk';
import { takipEdilirMi } from '@/domain/yonetim';
import type { Basvuru, DanisanOgrenci, Kategori, Randevu, Talep } from '@/domain/tipler';
import { useBasvuru, useBasvurular, useDanismanOgrencileri, useFormlar, useGorusmeler, useKategoriler, useOturum, useRandevular, useTalep, useTalepler, useTopluOnay } from '@/hooks/sorgular';
import { Ikon } from '@/components/Ikon';
import { Cekmece } from '@/components/Katman';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { TamamIllus } from '@/components/Illustrasyonlar';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { RolKapisi } from '@/components/Sayfa';
import { TalepIslemleri } from '@/components/DanismanParcalari';
import { GorusmePenceresi, TakipKutusu } from '@/components/Gorusmeler';
import { DisBaglanti } from '@/components/Baglantilar';
import { useToast } from '@/components/Toast';
import { BasvuruCekmeceIcerigi } from './BasvuruDetay';

type Sekme = 'sende' | 'bekleyen' | 'biten';

interface KuyrukOgesi {
  tur: 'basvuru' | 'talep';
  id: string;
  baslik: string;
  ogrenci: string;
  ogrenciNo: string;
  ne: string;          // ne yapılacak: "Onay ver", "Yanıtla"
  nerede: string;      // başkasındaysa kimde
  sonGun?: string;     // ISO
  gecikti: boolean;
  zaman: string;
  sekme: Sekme;
}

function basvuruOgesi(b: Basvuru): KuyrukOgesi {
  const adim = aktifAdim(b);
  const sende = siradaBendeMi(b);
  const sure = sureUyarisi(b.sonTarih);
  return {
    tur: 'basvuru', id: b.no, baslik: b.formAd, ogrenci: b.ogrenci.ad, ogrenciNo: b.ogrenci.no,
    ne: 'Onay ver', nerede: b.durum === 'duzeltme' ? 'Öğrencide (düzeltme)' : b.durum === 'onayda' ? `${adim?.ad ?? ''} kararında` : '',
    sonGun: b.sonTarih, gecikti: sure?.ton === 'tehlike', zaman: b.guncelleme,
    sekme: sende ? 'sende' : b.durum === 'onayda' || b.durum === 'duzeltme' ? 'bekleyen' : 'biten',
  };
}

function talepOgesi(t: Talep): KuyrukOgesi {
  const sende = t.durum === 'alindi' || t.durum === 'inceleniyor';
  return {
    tur: 'talep', id: t.id, baslik: t.baslik, ogrenci: t.ogrenciAd, ogrenciNo: t.ogrenciNo,
    ne: t.durum === 'alindi' ? 'İlk yanıt' : 'Yanıtla', nerede: t.durum === 'yanit-bekleniyor' ? 'Öğrencinin yanıtında' : t.durum === 'yonlendirildi' ? `${t.atananBirim} biriminde` : '',
    sonGun: t.slaBitis, gecikti: acikMi(t) && slaDurumu(t).gecikti, zaman: t.guncelleme,
    sekme: sende ? 'sende' : acikMi(t) ? 'bekleyen' : 'biten',
  };
}

export default function DanismanPano() {
  return <RolKapisi rol="danisman"><Pano /></RolKapisi>;
}

function Pano() {
  const oturum = useOturum();
  const basvurular = useBasvurular();
  const talepler = useTalepler({ kapsam: 'danisman' });
  const ogrenciler = useDanismanOgrencileri();
  const randevular = useRandevular('danisman');
  const kategoriler = useKategoriler();
  const gorusmeler = useGorusmeler();
  const topluOnay = useTopluOnay();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [sekme, setSekme] = useState<Sekme>('sende');
  const [tur, setTur] = useState<'tumu' | 'basvuru' | 'talep'>('tumu');
  const [arama, setArama] = useState('');
  const q = normallestir(useDeferredValue(arama));
  const [secili, setSecili] = useState<Set<string>>(new Set());
  const [onayla, setOnayla] = useState(false);
  const [notPenceresi, setNotPenceresi] = useState<{ randevu?: Randevu } | null>(null);
  const acik = params.get('ac'); // "basvuru:BSV-…" | "talep:DNS-…"

  const ogeler = useMemo(() => [
    ...(basvurular.data ?? []).map(basvuruOgesi),
    ...(talepler.data ?? []).map(talepOgesi),
  ].sort((a, b) => Number(b.gecikti) - Number(a.gecikti) || (a.sonGun ?? '9').localeCompare(b.sonGun ?? '9') || +new Date(a.zaman) - +new Date(b.zaman)),
  [basvurular.data, talepler.data]);

  const hata = basvurular.error ?? talepler.error;
  if (hata) return <div className="kap sayfa-govde"><HataKutusu hata={hata} /></div>;
  if (!basvurular.data || !talepler.data) return <div className="kap sayfa-govde"><Iskelet satir={8} /></div>;

  const say = (s: Sekme) => ogeler.filter((x) => x.sekme === s).length;
  const liste = ogeler.filter((x) => x.sekme === sekme && (tur === 'tumu' || x.tur === tur)
    && (!q || normallestir(`${x.baslik} ${x.ogrenci} ${x.ogrenciNo} ${x.id}`).includes(q)));
  const secilebilir = (o: KuyrukOgesi) => o.sekme === 'sende' && o.tur === 'basvuru';
  const seciliListe = liste.filter((o) => secilebilir(o) && secili.has(o.id));
  const geciken = ogeler.filter((x) => x.sekme === 'sende' && x.gecikti).length;
  const yuksekRisk = (ogrenciler.data ?? []).filter((o) => takipEdilirMi(o.statu) && riskHesapla(o).duzey === 'yuksek').length;
  const gorevler = oturum.data?.gorevler;
  const ben = oturum.data?.danisman;
  const haftaRandevu = (randevular.data ?? []).filter((r) => { const z = +new Date(r.bas) - Date.now(); return z > 0 && z < 7 * 86400e3; }).length;
  const ac = (o: KuyrukOgesi | null) => setParams(o ? { ac: `${o.tur}:${o.id}` } : {}, { replace: true });
  const ad = oturum.data?.danisman?.ad.split(' ').at(-2) ?? '';
  const sec = (id: string) => setSecili((s) => { const y = new Set(s); if (y.has(id)) y.delete(id); else y.add(id); return y; });
  const tumunuSec = () => setSecili(seciliListe.length === liste.filter(secilebilir).length ? new Set() : new Set(liste.filter(secilebilir).map((o) => o.id)));
  const topluOnayla = () => topluOnay.mutate(seciliListe.map((o) => o.id), {
    onSuccess: (r) => { toast(r.hatali.length ? `${r.onaylanan} dilekçe onaylandı, ${r.hatali.length} tanesi onaylanamadı` : `${r.onaylanan} dilekçe onaylandı`, r.hatali.length ? 'hata' : undefined); setSecili(new Set()); setOnayla(false); },
  });

  return (
    <div className="kap sayfa-govde">
      <SayfaUst baslik={`Merhaba ${ad} Hocam`.replace('  ', ' ')}
        aciklama={say('sende') ? `Sıranda ${say('sende')} iş var${geciken ? `, ${geciken} tanesinin süresi geçti` : ''}.` : 'Sıranda bekleyen iş yok.'}
        aksiyon={<button type="button" className="btn btn--mavi" onClick={() => setNotPenceresi({})} disabled={!ogrenciler.data || !kategoriler.data}><Ikon ad="mesaj" /> Görüşme notu ekle</button>} />

      {ben && !ben.ofisSaatleri.length ? (
        <NotKutusu tur="sari" ikon="saat" style={{ marginBottom: 16 }}>Ofis saatin tanımlı değil; öğrencilerin senden randevu alamaz. <Link to="/randevularim">Ofis saatlerini gir</Link></NotKutusu>
      ) : null}
      {gorevler?.vekaletler.length ? (
        <NotKutusu tur="sari" ikon="kisiler" style={{ marginBottom: 16 }}>
          <b>Vekâlet:</b> {gorevler.vekaletler.map((v) => `${v.asilAd} (${v.bit.split('-').reverse().join('.')} tarihine kadar)`).join(', ')} yerine danışmanlık yürütüyorsun. Bu öğrencilerin onayları ve soruları kuyruğuna düşer; görüşme notlarını göremezsin.
        </NotKutusu>
      ) : null}
      {gorevler?.bolumBaskani ? (
        <NotKutusu tur="bilgi" ikon="katman" style={{ marginBottom: 16 }}>
          Bölüm başkanısın: bölüm onayı bekleyen dilekçeler de <b>Sıranda</b> sekmesine düşer. Toplu bakmak için <Link to="/bolum-onaylari">Bölüm onayları</Link> sayfasını kullan.
        </NotKutusu>
      ) : null}
      <div className="ozet-serit-dan">
        <button type="button" onClick={() => setSekme('sende')} className={`ozet-kutu${say('sende') ? ' ozet-kutu--vurgu' : ''}`}><b>{say('sende')}</b><span>Sıranda</span></button>
        <span className={`ozet-kutu${geciken ? ' ozet-kutu--tehlike' : ''}`}><b>{geciken}</b><span>Süresi geçen</span></span>
        <Link to="/randevularim" className="ozet-kutu"><b>{haftaRandevu}</b><span>7 gün içinde randevu</span></Link>
        <Link to="/ogrencilerim?risk=yuksek" className={`ozet-kutu${yuksekRisk ? ' ozet-kutu--uyari' : ''}`}><b>{yuksekRisk}</b><span>Yüksek riskli öğrenci</span></Link>
      </div>

      <div className="pano pano--danisman">
        <div className="kart kuyruk-kart">
          <div className="sekmeler" role="tablist" aria-label="Kuyruk">
            {([['sende', 'Sıranda'], ['bekleyen', 'Başkasında bekleyen'], ['biten', 'Sonuçlanan']] as const).map(([k, adi]) => (
              <button key={k} type="button" role="tab" className="sekme" aria-selected={sekme === k} onClick={() => { setSekme(k); setSecili(new Set()); }}>
                {adi} <span className={`sekme__sayi${k === 'sende' && say(k) ? ' sekme__sayi--vurgu' : ''}`}>{say(k)}</span>
              </button>
            ))}
          </div>
          <div className="kuyruk-arac">
            <div className="tur-filtre" role="group" aria-label="Tür">
              {([['tumu', 'Hepsi'], ['basvuru', 'Dilekçe onayları'], ['talep', 'Sorular']] as const).map(([k, adi]) => (
                <button key={k} type="button" aria-pressed={tur === k} onClick={() => setTur(k)}>{adi}</button>
              ))}
            </div>
            <label className="gizli-metin" htmlFor="kuyruk-ara">Kuyrukta ara</label>
            <input id="kuyruk-ara" className="girdi girdi--kucuk" type="search" placeholder="Öğrenci, numara ya da konu ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
          </div>
          {sekme === 'sende' && liste.some(secilebilir) ? (
            <div className={`toplu-cubuk${seciliListe.length ? ' toplu-cubuk--aktif' : ''}`}>
              <label className="toplu-cubuk__hepsi">
                <input type="checkbox" checked={seciliListe.length > 0 && seciliListe.length === liste.filter(secilebilir).length} onChange={tumunuSec} />
                {seciliListe.length ? `${seciliListe.length} dilekçe seçili` : 'Dilekçeleri seç'}
              </label>
              {seciliListe.length && !onayla ? <button type="button" className="btn btn--mavi btn--sm" onClick={() => setOnayla(true)}><Ikon ad="tik" /> Seçilenleri onayla</button> : null}
              {onayla ? (
                <span className="toplu-cubuk__onay" role="alert">
                  {seciliListe.length} dilekçeyi notsuz onaylıyorsun.
                  <button type="button" className="btn btn--mavi btn--sm" onClick={topluOnayla} disabled={topluOnay.isPending}>Onayla</button>
                  <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setOnayla(false)}>Vazgeç</button>
                </span>
              ) : null}
            </div>
          ) : null}
          {liste.length ? (
            <ul className="kuyruk">
              {liste.map((o) => (
                <li key={`${o.tur}${o.id}`} className={secilebilir(o) ? 'kuyruk__secilebilir' : undefined}>
                  {secilebilir(o) ? (
                    <input type="checkbox" className="kuyruk__sec" checked={secili.has(o.id)} onChange={() => sec(o.id)} aria-label={`${o.baslik}, ${o.ogrenci}: seç`} />
                  ) : null}
                  <button type="button" className={`kuyruk__oge${o.gecikti ? ' kuyruk__oge--gecikti' : ''}`} onClick={() => ac(o)}>
                    <Rozet ton={o.tur === 'basvuru' ? 'bilgi' : 'mor'} duz>{o.tur === 'basvuru' ? 'Dilekçe' : 'Soru'}</Rozet>
                    <span className="kuyruk__ana">
                      <b>{o.baslik}</b>
                      <small>{o.ogrenci} · {o.ogrenciNo} · {o.id} · {gorece(o.zaman)}</small>
                    </span>
                    <span className="kuyruk__sag">
                      {o.sekme === 'sende'
                        ? <span className="kuyruk__eylem">{o.ne}</span>
                        : o.nerede ? <span className="soluk-metin">{o.nerede}</span> : null}
                      {o.sonGun && o.sekme !== 'biten' ? <small className={o.gecikti ? 'tehlike-metin' : undefined}>{o.gecikti ? 'Süresi geçti · ' : 'Son gün '}{tarih(o.sonGun)}</small> : null}
                    </span>
                    <Ikon ad="sag" className="ikon kuyruk__ok" />
                  </button>
                </li>
              ))}
            </ul>
          ) : <Bos gorsel={<TamamIllus />} baslik={q ? 'Aramaya uyan iş yok' : sekme === 'sende' ? 'Sıranda iş kalmadı' : 'Burada kayıt yok'} metin={!q && sekme === 'sende' ? 'Yeni bir dilekçe ya da soru geldiğinde burada görünür.' : undefined} />}
          <div className="gizlilik-notu"><Ikon ad="kilit" /> Psikolojik destek, öğrenci hakları ve engelli öğrenci başvuruları gizlilik gereği bu listede yer almaz.</div>
        </div>

        <aside className="pano__yan">
          {randevular.data && kategoriler.data ? <BugunKutusu randevular={randevular.data} kategoriler={kategoriler.data} gorusmeVar={(id) => (gorusmeler.data ?? []).some((g) => g.randevuId === id)} onNot={(r) => setNotPenceresi({ randevu: r })} /> : null}
          {gorusmeler.data ? <TakipKutusu gorusmeler={gorusmeler.data} /> : null}
          {ogrenciler.data ? <DersKaydiKutusu ogrenciler={ogrenciler.data} /> : null}
          {ogrenciler.data ? <DikkatKutusu ogrenciler={ogrenciler.data} /> : null}
        </aside>
      </div>

      <IsCekmecesi acik={acik} onKapat={() => ac(null)} />
      {kategoriler.data && ogrenciler.data ? (
        <GorusmePenceresi acik={!!notPenceresi} onKapat={() => setNotPenceresi(null)} kategoriler={kategoriler.data} ogrenciler={ogrenciler.data.filter((o) => o.iliski !== 'vekil')} randevu={notPenceresi?.randevu} />
      ) : null}
    </div>
  );
}

// Bugünkü ve yarınki randevular; geçmiş olanlara görüşme notu eklenir.
function BugunKutusu({ randevular, kategoriler, gorusmeVar, onNot }: { randevular: Randevu[]; kategoriler: Kategori[]; gorusmeVar: (id: string) => boolean; onNot: (r: Randevu) => void }) {
  const simdi = Date.now();
  const gunSonu = new Date(); gunSonu.setHours(23, 59, 59, 999);
  const bugun = randevular.filter((r) => { const t = +new Date(r.bas); return t > simdi - 12 * 3600e3 && t <= +gunSonu; });
  const sonraki = randevular.filter((r) => +new Date(r.bas) > +gunSonu).sort((a, b) => +new Date(a.bas) - +new Date(b.bas))[0];
  const notsuz = randevular.filter((r) => { const t = +new Date(r.bas); return t < simdi && t > simdi - 14 * 86400e3 && !gorusmeVar(r.id); });
  return (
    <section className="kart yan-kutu" aria-labelledby="bugun-baslik">
      <div className="yan-kutu__bas"><h2 id="bugun-baslik"><Ikon ad="takvim" /> Bugün</h2><Link to="/randevularim" className="pano__tumu">Takvim <Ikon ad="ok" /></Link></div>
      {bugun.length ? (
        <ul className="bugun-liste">
          {bugun.map((r) => (
            <li key={r.id}>
              <span className="bugun-liste__saat">{saat(r.bas)}</span>
              <span className="bugun-liste__ana"><Link to={`/ogrenci/${r.ogrenciNo}`}><b>{r.ogrenciAd}</b></Link><small>{kategoriler.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel'} · {GORUSME_TURLERI[r.tur]}</small></span>
              {+new Date(r.bas) < simdi && !gorusmeVar(r.id) ? <button type="button" className="btn btn--cizgi btn--sm" onClick={() => onNot(r)}>Not ekle</button> : null}
            </li>
          ))}
        </ul>
      ) : <p className="soluk-metin yan-kutu__bos">Bugün randevun yok.{sonraki ? <> Sıradaki: <b>{tarih(sonraki.bas)} {saat(sonraki.bas)}</b>, {sonraki.ogrenciAd}.</> : null}</p>}
      {notsuz.length ? (
        <div className="yan-kutu__uyari">
          <Ikon ad="uyari" /> <span>{notsuz.length} geçmiş görüşmenin notu yok.</span>
          <button type="button" className="btn-baglanti" onClick={() => onNot(notsuz[0]!)}>{notsuz[0]!.ogrenciAd} için yaz</button>
        </div>
      ) : null}
    </section>
  );
}

// OBİS'teki ders kaydı onay durumu: dönem başında danışmanın en yoğun işi.
function DersKaydiKutusu({ ogrenciler: hepsi }: { ogrenciler: DanisanOgrenci[] }) {
  const ogrenciler = hepsi.filter((o) => o.dersKaydi); // kaynak ders kaydını bildirmiyorsa kutu görünmez
  if (!ogrenciler.length) return null;
  const bekleyen = ogrenciler.filter((o) => o.dersKaydi === 'onay-bekliyor');
  const yok = ogrenciler.filter((o) => o.dersKaydi === 'kayit-yok');
  const onayli = ogrenciler.length - bekleyen.length - yok.length;
  const yuzde = ogrenciler.length ? Math.round((onayli / ogrenciler.length) * 100) : 0;
  return (
    <section className="kart yan-kutu" aria-labelledby="dk-baslik">
      <div className="yan-kutu__bas"><h2 id="dk-baslik"><Ikon ad="kitap" /> Ders kaydı dönemi</h2><span className="soluk-metin">{onayli}/{ogrenciler.length}</span></div>
      <div className="ilerleme" role="img" aria-label={`Ders kayıtlarının yüzde ${yuzde}'i onaylı`}><span style={{ width: `${yuzde}%` }} /></div>
      <ul className="dk-liste">
        <li><Link to="/ogrencilerim?dk=onay-bekliyor"><span className={`nokta nokta--${DERS_KAYDI['onay-bekliyor'].ton}`} />{bekleyen.length} öğrenci onayını bekliyor</Link></li>
        <li><Link to="/ogrencilerim?dk=kayit-yok"><span className={`nokta nokta--${DERS_KAYDI['kayit-yok'].ton}`} />{yok.length} öğrenci kayıt yapmadı</Link></li>
      </ul>
      <DisBaglanti url="https://obis.selcuk.edu.tr" className="btn btn--cizgi btn--sm btn--blok"><Ikon ad="ekran" /> OBİS'te onayla</DisBaglanti>
    </section>
  );
}

// En riskli üç öğrenci ve nedenleri.
function DikkatKutusu({ ogrenciler }: { ogrenciler: DanisanOgrenci[] }) {
  const liste = ogrenciler.filter((o) => takipEdilirMi(o.statu)).map((o) => ({ o, r: riskHesapla(o) })).filter((x) => x.r.duzey !== 'dusuk').sort((a, b) => b.r.puan - a.r.puan).slice(0, 3);
  if (!liste.length) return null;
  return (
    <section className="kart yan-kutu" aria-labelledby="dikkat-baslik">
      <div className="yan-kutu__bas"><h2 id="dikkat-baslik"><Ikon ad="uyari" /> Dikkat isteyen öğrenciler</h2><Link to="/ogrencilerim?risk=yuksek" className="pano__tumu">Tümü <Ikon ad="ok" /></Link></div>
      <ul className="dikkat-liste">
        {liste.map(({ o, r }) => (
          <li key={o.no}>
            <Link to={`/ogrenci/${o.no}`}><b>{o.ad}</b></Link>
            <small>{r.nedenler.slice(0, 2).join(' · ')}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

function IsCekmecesi({ acik, onKapat }: { acik: string | null; onKapat: () => void }) {
  const [tur, id] = acik?.split(':') ?? [];
  const b = useBasvuru(tur === 'basvuru' ? id : null);
  const t = useTalep(tur === 'talep' ? id : null);
  const formlar = useFormlar();
  const kategoriler = useKategoriler();
  const baslik = tur === 'basvuru' ? b.data?.formAd : t.data?.baslik;
  const ust = tur === 'basvuru' ? (b.data ? `${b.data.no} · ${b.data.ogrenci.ad}` : '') : (t.data ? `${t.data.id} · ${t.data.ogrenciAd}` : '');
  return (
    <Cekmece acik={!!acik} onKapat={onKapat} baslik={baslik ?? 'Yükleniyor…'}
      ust={ust ? <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--sari)', fontWeight: 700 }}>{ust}</span> : null}>
      {tur === 'basvuru' && b.data && b.data.no === id ? <BasvuruCekmeceIcerigi key={id} b={b.data} form={formlar.data?.find((f) => f.id === b.data!.formId)} />
        : tur === 'talep' && t.data && t.data.id === id && kategoriler.data ? <TalepIslemleri key={id} t={t.data} kategoriler={kategoriler.data} />
        : <Iskelet satir={6} />}
    </Cekmece>
  );
}
