// Öğrenci profili: öğrencinin bu sistemdeki her şeyi tek sayfada.
//  - Öğrenci kendi profilini görür:   /profil/:sekme?  (Bilgiler, Belgeler; işleri İşlerim'de)
//  - Danışman danışanını görür:        /ogrenci/:no/:sekme?
// Üstte OBİS kimliği ve danışman; altında sekmeler: Özet · Başvurular · Talepler ·
// Randevular · Belgeler. Önceden ayrı sayfalara dağılmış talepler, randevular ve
// dilekçeler burada toplanır; "Seni bekleyenler" yapılacakları tek listede gösterir.

import { useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ayKisa, gunNo, gorece, ondalik, saat, tarih, tarihSaat } from '@/core/format';
import { basHarfler } from '@/core/metin';
import { indir, tarihliAd } from '@/core/disaAktar';
import { acikBasvuruMu, aktifAdim, sureUyarisi } from '@/domain/form';
import { acikMi } from '@/domain/talep';
import { RISK_DUZEYLERI, ganoYok, riskHesapla } from '@/domain/risk';
import { GORUSME_TURLERI } from '@/domain/randevu';
import type { Basvuru, Danisman, DanisanOgrenci, FormTanimi, Gorusme, Kategori, Ogrenci, Randevu, Talep } from '@/domain/tipler';
import { DERS_KAYDI, MEZUNIYET_AKTS, mezuniyetDurumu } from '@/domain/danisman';
import { DanismanNotuKarti, GorusmeGecmisi, GorusmePenceresi } from '@/components/Gorusmeler';
import { BeyanBilgileri } from '@/components/BeyanBilgileri';
import {
  useBasvurular, useDanismanOgrencileri, useFormlar, useGorusmeler, useKategoriler, useOturum, useRandevular, useTalepler,
} from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { Bos, DurumRozeti, HataKutusu, Iskelet, NotKutusu, Rozet, SlaRozeti } from '@/components/GeriBildirim';
import { BosKutu } from '@/components/Illustrasyonlar';
import { useToast } from '@/components/Toast';
import { BasvuruSatiri, DisaAktarDugmeleri, boyutMetni, dosyaIndir } from '@/components/BasvuruParcalari';
import { sonBilgiFormu } from './Ogrencilerim';
import { Randevularim } from './Randevu';

type Sekme = 'ozet' | 'gorusmeler' | 'bilgiler' | 'basvurular' | 'talepler' | 'randevular' | 'belgeler';
const SEKMELER: { id: Sekme; ad: string }[] = [
  { id: 'ozet', ad: 'Özet' },
  { id: 'gorusmeler', ad: 'Görüşmeler' },
  { id: 'bilgiler', ad: 'Bilgiler' },
  { id: 'basvurular', ad: 'Başvurular' },
  { id: 'talepler', ad: 'Talepler' },
  { id: 'randevular', ad: 'Randevular' },
  { id: 'belgeler', ad: 'Belgeler' },
];
const sekmeMi = (s?: string): s is Sekme => SEKMELER.some((x) => x.id === s);

// Profilin göstereceği her şey; iki rol farklı kaynaklardan aynı şekli doldurur.
interface ProfilVerisi {
  ogrenci: Ogrenci;
  danisman: Danisman;
  basvurular: Basvuru[];
  talepler: Talep[];
  randevular: Randevu[];
  kategoriler: Kategori[];
  formlar: FormTanimi[];
  danisan?: DanisanOgrenci; // yalnızca danışman görünümünde (risk bilgisi)
  gorusmeler?: Gorusme[];   // yalnızca danışman görünümünde
}

// ---------- Öğrencinin kendi profili ----------

export default function Profil() {
  return (
    <>
      <SayfaBasligi baslik="Profilim" aciklama="OBİS bilgilerin, iletişim bilgilerin ve yüklediğin belgeler." />
      <RolKapisi rol="ogrenci"><div className="kap sayfa-govde"><OgrenciProfili /></div></RolKapisi>
    </>
  );
}

function OgrenciProfili() {
  const { sekme } = useParams();
  const oturum = useOturum();
  const basvurular = useBasvurular();
  const talepler = useTalepler({ kapsam: 'benim' });
  const randevular = useRandevular('benim');
  const kategoriler = useKategoriler();
  const formlar = useFormlar();

  const hata = basvurular.error ?? talepler.error ?? randevular.error ?? kategoriler.error ?? formlar.error;
  if (hata) return <HataKutusu hata={hata} />;
  if (!oturum.data?.ogrenci || !oturum.data.danisman || !basvurular.data || !talepler.data || !randevular.data || !kategoriler.data || !formlar.data) {
    return <div className="kart"><Iskelet satir={8} /></div>;
  }
  const veri: ProfilVerisi = {
    ogrenci: oturum.data.ogrenci, danisman: oturum.data.danisman, basvurular: basvurular.data,
    talepler: talepler.data, randevular: randevular.data, kategoriler: kategoriler.data, formlar: formlar.data,
  };
  return <ProfilDuzeni veri={veri} sekme={sekme === 'belgeler' ? 'belgeler' : 'bilgiler'} temelYol="/profil" ben />;
}

// ---------- Danışmanın gördüğü öğrenci profili ----------

export function DanisanProfili() {
  const { no = '', sekme } = useParams();
  const ogrenciler = useDanismanOgrencileri();
  const o = ogrenciler.data?.find((x) => x.no === no);
  return (
    <>
      <SayfaBasligi baslik={o?.ad ?? 'Öğrenci profili'} kirinti={`Danışman Paneli / ${o?.ad ?? no}`} aciklama="Danışanının başvuruları, talepleri, randevuları ve belgeleri." />
      <RolKapisi rol="danisman"><div className="kap sayfa-govde"><DanisanProfilIcerik no={no} sekme={sekmeMi(sekme) ? sekme : 'ozet'} /></div></RolKapisi>
    </>
  );
}

function DanisanProfilIcerik({ no, sekme }: { no: string; sekme: Sekme }) {
  const oturum = useOturum();
  const ogrenciler = useDanismanOgrencileri();
  const basvurular = useBasvurular({ ogrenciNo: no });
  const talepler = useTalepler({ kapsam: 'danisman' });
  const randevular = useRandevular('danisman');
  const kategoriler = useKategoriler();
  const formlar = useFormlar();
  const gorusmeler = useGorusmeler(no);

  const hata = ogrenciler.error ?? basvurular.error ?? talepler.error ?? randevular.error;
  if (hata) return <HataKutusu hata={hata} />;
  if (!oturum.data?.danisman || !ogrenciler.data || !basvurular.data || !talepler.data || !randevular.data || !kategoriler.data || !formlar.data) {
    return <div className="kart"><Iskelet satir={8} /></div>;
  }
  const o = ogrenciler.data.find((x) => x.no === no);
  if (!o) return <HataKutusu hata={new Error('Bu öğrenci danışanların arasında değil.')} />;
  const veri: ProfilVerisi = {
    ogrenci: o, danisan: o, danisman: oturum.data.danisman, basvurular: basvurular.data,
    talepler: talepler.data.filter((t) => t.ogrenciNo === no), randevular: randevular.data.filter((r) => r.ogrenciNo === no),
    kategoriler: kategoriler.data, formlar: formlar.data, gorusmeler: gorusmeler.data ?? [],
  };
  return <ProfilDuzeni veri={veri} sekme={sekme} temelYol={`/ogrenci/${no}`} ben={false} />;
}

// ---------- Ortak düzen ----------

function ProfilDuzeni({ veri, sekme, temelYol, ben }: { veri: ProfilVerisi; sekme: Sekme; temelYol: string; ben: boolean }) {
  const navigate = useNavigate();
  // Öğrencinin kendi profilinde yalnızca kişisel bilgiler ve belgeler var; işleri İşlerim'de.
  // Vekil danışman görüşme notlarını ve danışman notunu görmez (yalnızca işleri yürütür).
  const vekil = veri.danisan?.iliski === 'vekil';
  const sekmeler = ben ? SEKMELER.filter((s) => s.id === 'bilgiler' || s.id === 'belgeler') : vekil ? SEKMELER.filter((s) => s.id !== 'gorusmeler') : SEKMELER;
  const ilk = sekmeler[0]!.id;
  const sayilar: Record<Sekme, number | null> = {
    ozet: null,
    gorusmeler: veri.gorusmeler?.length ?? null,
    bilgiler: null,
    basvurular: veri.basvurular.filter(acikBasvuruMu).length,
    talepler: veri.talepler.filter(acikMi).length,
    randevular: veri.randevular.filter((r) => new Date(r.bas) > new Date()).length,
    belgeler: veri.basvurular.reduce((a, b) => a + b.ekler.length, 0),
  };
  return (
    <>
      <ProfilBasligi veri={veri} ben={ben} />
      {!ben && veri.danisan && vekil ? (
        <NotKutusu tur="sari" ikon="bilgi" style={{ marginBottom: 16 }}>
          Bu öğrencinin danışmanına <b>vekâleten</b> bakıyorsun{veri.danisan.vekaletBit ? ` (${veri.danisan.vekaletBit.split('-').reverse().join('.')} tarihine kadar)` : ''}. Onayları ve talepleri yürütürsün; görüşme notları ve danışman notu asıl danışmanda kalır.
        </NotKutusu>
      ) : null}
      {!ben && veri.danisan && !vekil ? <DanismanNotuKarti key={veri.danisan.no} ogrenci={veri.danisan} /> : null}
      <div className="kart profil-sekmeler">
        <div className="sekmeler" role="tablist" aria-label="Profil bölümleri">
          {sekmeler.map((s) => (
            <button key={s.id} type="button" role="tab" className="sekme" aria-selected={sekme === s.id}
              onClick={() => navigate(s.id === ilk ? temelYol : `${temelYol}/${s.id}`, { replace: true })}>
              {s.ad}{sayilar[s.id] ? <span className="sekme__sayi">{sayilar[s.id]}</span> : null}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel" className="profil-panel">
        {sekme === 'ozet' ? <Ozet veri={veri} ben={ben} temelYol={temelYol} /> : null}
        {sekme === 'gorusmeler' && !ben && !vekil ? <ProfilGorusmeleri veri={veri} /> : null}
        {sekme === 'bilgiler' ? <Bilgiler veri={veri} ben={ben} /> : null}
        {sekme === 'basvurular' ? <Basvurular veri={veri} ben={ben} /> : null}
        {sekme === 'talepler' ? <DanisanTalepleri veri={veri} /> : null}
        {sekme === 'randevular' ? (ben ? <OgrenciRandevulari kategoriler={veri.kategoriler} /> : <RandevuListesi liste={veri.randevular} kategoriler={veri.kategoriler} />) : null}
        {sekme === 'belgeler' ? <Belgeler veri={veri} ben={ben} /> : null}
      </div>
    </>
  );
}

function ProfilBasligi({ veri, ben }: { veri: ProfilVerisi; ben: boolean }) {
  const { ogrenci: o, danisman: d, danisan } = veri;
  const risk = danisan ? riskHesapla(danisan) : null;
  const ofis = d.ofisSaatleri.map((x) => `${['', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum'][x.gun]} ${x.bas}–${x.bit}`).join(' · ');
  return (
    <div className="profil-bas">
      <div className="kart profil-kimlik">
        <span className="avatar avatar--lg" aria-hidden="true">{basHarfler(o.ad)}</span>
        <div className="profil-kimlik__ad">
          <h2>{o.ad}</h2>
          <p>{o.no} · {o.bolum} · {o.sinif}. sınıf</p>
          <div className="meta"><span><Ikon ad="eposta" />{o.eposta}</span></div>
        </div>
        <dl className="profil-gosterge">
          <div><dt>GANO</dt><dd className={o.gano < 2 && !ganoYok(o) ? 'tehlike-metin' : undefined}>{ganoYok(o) ? '—' : ondalik(o.gano)}</dd></div>
          <div><dt>AKTS</dt><dd>{o.akts}</dd></div>
          <div><dt>Başarısız ders</dt><dd>{o.basarisizDers ?? '—'}</dd></div>
          {risk ? <div><dt>Risk</dt><dd><Rozet ton={RISK_DUZEYLERI[risk.duzey].ton}>{RISK_DUZEYLERI[risk.duzey].ad}</Rozet></dd></div> : null}
        </dl>
        <p className="profil-kaynak"><Ikon ad="ekran" /> Kimlik ve akademik bilgiler OBİS'ten gelir; burada değiştirilmez.</p>
      </div>
      <div className="kart profil-danisman">
        {ben ? (
          <>
            <span className="profil-danisman__etiket">Akademik danışmanın</span>
            <b>{d.ad}</b>
            <div className="meta" style={{ flexDirection: 'column', gap: 6 }}>
              <span><Ikon ad="konum" />{d.ofis || 'Ofis bilgisi girilmedi'}</span>
              <span><Ikon ad="saat" />{ofis}</span>
              <span><Ikon ad="eposta" />{d.eposta}</span>
            </div>
            <div className="profil-danisman__aksiyon">
              <Link className="btn btn--sari btn--sm" to="/randevu"><Ikon ad="takvim" /> Randevu al</Link>
              <Link className="btn btn--cizgi btn--sm" to="/talep"><Ikon ad="mesaj" /> Soru sor</Link>
            </div>
          </>
        ) : (
          <>
            <span className="profil-danisman__etiket">Erken uyarı</span>
            {risk?.nedenler.length ? <ul className="risk-nedenler risk-nedenler--dikey">{risk.nedenler.map((n) => <li key={n}>{n}</li>)}</ul> : <p className="soluk-metin">Risk göstergesi yok.</p>}
            <span className="soluk-metin">{o.sonGorusmeGun == null ? 'Görüşme kaydı yok' : `Son görüşme ${o.sonGorusmeGun} gün önce`}{danisan?.dersKaydi ? <> · Ders kaydı: <b>{DERS_KAYDI[danisan.dersKaydi].ad}</b></> : null}</span>
            {danisan ? <DanismanAksiyonlari danisan={danisan} kategoriler={veri.kategoriler} /> : null}
          </>
        )}
      </div>
    </div>
  );
}

// Danışmanın profil başlığındaki kısayolları: görüşme notu, e-posta, randevu takvimi.
function DanismanAksiyonlari({ danisan, kategoriler }: { danisan: DanisanOgrenci; kategoriler: Kategori[] }) {
  const [acik, setAcik] = useState(false);
  return (
    <div className="profil-danisman__aksiyon">
      {danisan.iliski !== 'vekil' ? <button type="button" className="btn btn--sari btn--sm" onClick={() => setAcik(true)}><Ikon ad="mesaj" /> Görüşme notu ekle</button> : null}
      <a className="btn btn--cizgi btn--sm" href={`mailto:${danisan.eposta}`}><Ikon ad="eposta" /> E-posta yaz</a>
      <GorusmePenceresi acik={acik} onKapat={() => setAcik(false)} kategoriler={kategoriler} ogrenciler={[danisan]} ogrenciNo={danisan.no} />
    </div>
  );
}

// ---------- Görüşmeler (yalnızca danışman) ----------

function ProfilGorusmeleri({ veri }: { veri: ProfilVerisi }) {
  const [acik, setAcik] = useState(false);
  const d = veri.danisan!;
  return (
    <section className="kart">
      <div className="kart__govde">
        <div className="profil-gorusme__bas">
          <p><Ikon ad="kilit" /> Görüşme notları yalnızca sana görünür. Danışman değişirse yeni danışmana geçer.</p>
          <button type="button" className="btn btn--mavi btn--sm" onClick={() => setAcik(true)}><Ikon ad="mesaj" /> Görüşme notu ekle</button>
        </div>
        <GorusmeGecmisi liste={veri.gorusmeler ?? []} kategoriler={veri.kategoriler} />
      </div>
      <GorusmePenceresi acik={acik} onKapat={() => setAcik(false)} kategoriler={veri.kategoriler} ogrenciler={[d]} ogrenciNo={d.no} />
    </section>
  );
}

// Mezuniyet denetimi: Yönerge Md. 7/d'deki "mezuniyet koşullarını izler" görevi için.
function MezuniyetKarti({ o }: { o: DanisanOgrenci }) {
  const m = mezuniyetDurumu(o);
  return (
    <section className="kart">
      <div className="kart__bas"><h3>Mezuniyet denetimi</h3><Rozet ton={m.yolunda ? 'basari' : 'uyari'}>{m.yolunda ? 'Yolunda' : 'Dikkat'}</Rozet></div>
      <div className="kart__govde mezuniyet">
        <div className="mezuniyet__ust"><span><b>{o.akts}</b> / {MEZUNIYET_AKTS} AKTS</span><span className="soluk-metin">{m.kalan} AKTS kaldı{o.kayitliAkts == null ? '' : ` · bu dönem ${o.kayitliAkts} AKTS kayıtlı`}</span></div>
        <div className="ilerleme" role="img" aria-label={`Mezuniyet için gereken AKTS'nin yüzde ${m.yuzde}'i tamam`}><span style={{ width: `${m.yuzde}%` }} /></div>
        <ul>
          {ganoYok(o) ? <li data-notr><Ikon ad="bilgi" /> GANO henüz oluşmadı</li> : <li data-ok={o.gano >= 2 || undefined}><Ikon ad={o.gano >= 2 ? 'tik' : 'uyari'} /> GANO {ondalik(o.gano)} {o.gano >= 2 ? '(en az 2,00 sağlanıyor)' : '(mezuniyet için en az 2,00 gerekir)'}</li>}
          <li data-ok={o.basarisizDers === 0 || undefined} data-notr={o.basarisizDers == null || undefined}><Ikon ad={o.basarisizDers === 0 ? 'tik' : o.basarisizDers == null ? 'bilgi' : 'uyari'} /> {o.basarisizDers == null ? 'Başarısız ders bilgisi yok; OBİS transkriptinden bak' : o.basarisizDers === 0 ? 'Başarısız ders yok' : `${o.basarisizDers} başarısız ders tekrar edilmeli`}</li>
          <li data-ok={m.geride < 30 || undefined}><Ikon ad={m.geride < 30 ? 'tik' : 'uyari'} /> {m.geride < 30 ? 'AKTS ilerlemesi sınıfına uygun' : `Sınıfına göre ${m.geride} AKTS geride`}</li>
        </ul>
      </div>
    </section>
  );
}

// ---------- Özet ----------

interface Yapilacak { anahtar: string; ton: 'tehlike' | 'sari' | 'bilgi'; ikon: string; metin: ReactNode; link: string; linkMetin: string }

function Ozet({ veri, ben, temelYol }: { veri: ProfilVerisi; ben: boolean; temelYol: string }) {
  const yapilacaklar = useMemo<Yapilacak[]>(() => {
    const l: Yapilacak[] = [];
    for (const b of veri.basvurular) {
      if (b.durum === 'duzeltme') {
        const iade = b.adimlar.find((a) => a.durum === 'iade');
        l.push({ anahtar: b.no, ton: 'sari', ikon: 'donus', link: ben ? `/basvuru/${b.formId}?duzelt=${b.no}` : `/basvurular/${b.no}`,
          linkMetin: ben ? 'Düzelt' : 'Gör', metin: <><b>{b.formAd}</b> düzeltme bekliyor: {iade?.karar?.not}</> });
      }
      if (!ben && b.durum === 'onayda' && aktifAdim(b)?.rol === 'danisman') {
        l.push({ anahtar: `${b.no}-onay`, ton: 'sari', ikon: 'onay', link: `/basvurular/${b.no}`, linkMetin: 'Karar ver', metin: <><b>{b.formAd}</b> onayını bekliyor.</> });
      }
      const sure = acikBasvuruMu(b) ? sureUyarisi(b.sonTarih) : null;
      if (sure && sure.ton !== 'bilgi') l.push({ anahtar: `${b.no}-sure`, ton: sure.ton === 'tehlike' ? 'tehlike' : 'sari', ikon: 'saat', link: `/basvurular/${b.no}`, linkMetin: 'Aç', metin: <><b>{b.formAd}:</b> {sure.metin}</> });
    }
    for (const t of veri.talepler) {
      if (ben && t.durum === 'yanit-bekleniyor') {
        l.push({ anahtar: t.id, ton: 'sari', ikon: 'zil', link: `/talepler/${t.id}`, linkMetin: 'Yanıtla', metin: <><b>{t.baslik}</b> için senden yanıt bekleniyor.</> });
      }
    }
    const yakin = veri.randevular.filter((r) => { const z = +new Date(r.bas) - Date.now(); return z > 0 && z < 3 * 86400e3; });
    for (const r of yakin) {
      l.push({ anahtar: r.id, ton: 'bilgi', ikon: 'takvim', link: `${temelYol}/randevular`, linkMetin: 'Gör',
        metin: <>Randevu: <b>{tarih(r.bas)} {saat(r.bas)}</b> · {GORUSME_TURLERI[r.tur]}</> });
    }
    return l;
  }, [veri, ben, temelYol]);

  const surecte = [
    ...veri.basvurular.filter((b) => b.durum === 'onayda').map((b) => ({ tur: 'basvuru' as const, zaman: b.guncelleme, b })),
    ...veri.talepler.filter(acikMi).map((t) => ({ tur: 'talep' as const, zaman: t.guncelleme, t })),
  ].sort((x, y) => +new Date(y.zaman) - +new Date(x.zaman));

  return (
    <div className="profil-ozet">
      {!ben && veri.danisan ? <MezuniyetKarti o={veri.danisan} /> : null}
      <section className="kart">
        <div className="kart__bas"><h3>{ben ? 'Seni bekleyenler' : 'Dikkat gerektirenler'}</h3>{yapilacaklar.length ? <Rozet ton="sari">{yapilacaklar.length}</Rozet> : null}</div>
        <div className="kart__govde">
          {yapilacaklar.length ? (
            <ul className="yapilacaklar">
              {yapilacaklar.map((y) => (
                <li key={y.anahtar} data-ton={y.ton}>
                  <Ikon ad={y.ikon} /><span>{y.metin}</span>
                  <Link className="btn btn--cizgi btn--sm" to={y.link}>{y.linkMetin}</Link>
                </li>
              ))}
            </ul>
          ) : <p className="soluk-metin"><Ikon ad="onay" /> {ben ? 'Şu an senden beklenen bir şey yok.' : 'Bekleyen bir iş yok.'}</p>}
        </div>
      </section>

      <section className="kart">
        <div className="kart__bas"><h3>Süreçte olanlar</h3></div>
        <div className="kart__govde surecte">
          {surecte.length ? surecte.map((x) => x.tur === 'basvuru' ? (
            <BasvuruSatiri key={x.b.no} b={x.b} />
          ) : (
            <Link key={x.t.id} className="basvuru-satir" to={ben ? `/talepler/${x.t.id}` : `/?ac=talep:${x.t.id}`}>
              <div className="basvuru-satir__ana"><span className="basvuru-satir__no">{x.t.id} · talep</span><b>{x.t.baslik}</b></div>
              <div className="basvuru-satir__durum"><DurumRozeti durum={x.t.durum} /><small>{gorece(x.t.guncelleme)}</small></div>
              <Ikon ad="sag" className="ikon basvuru-satir__ok" />
            </Link>
          )) : <p className="soluk-metin">Açık başvuru ya da talep yok.</p>}
        </div>
      </section>

    </div>
  );
}

// ---------- Bilgiler ----------
// İki kaynak yan yana: OBİS kaydı (salt okunur) ve öğrencinin Öğrenci Bilgi Formu'nda
// verdiği iletişim/destek bilgileri. Form güncellenince bu sekme de güncellenir; bilgi
// ikinci bir yerde ayrıca girilmez.

function Bilgiler({ veri, ben }: { veri: ProfilVerisi; ben: boolean }) {
  const { ogrenci: o, danisman: d } = veri;
  const form = veri.formlar.find((f) => f.id === 'ogrenci-bilgi');
  const bilgi = sonBilgiFormu(veri.basvurular, o.no);
  const satir = (etiket: string, deger: ReactNode) => <div key={etiket}><dt>{etiket}</dt><dd>{deger || '—'}</dd></div>;
  return (
    <div className="profil-iki">
      <div className="kart">
        <div className="kart__bas"><h3>OBİS kaydı</h3><Rozet ton="notr" duz>Salt okunur</Rozet></div>
        <div className="kart__govde">
          <dl className="bilgi-izgara">
            {satir('Ad Soyad', o.ad)}
            {satir('Öğrenci No', o.no)}
            {satir('Bölüm', o.bolum)}
            {satir('Sınıf', `${o.sinif}. sınıf`)}
            {satir('GANO', ganoYok(o) ? 'Henüz yok' : ondalik(o.gano))}
            {satir('Tamamlanan AKTS', o.akts)}
            {satir('Başarısız ders', o.basarisizDers ?? 'Bilinmiyor')}
            {satir('Devamsızlık uyarısı', o.devamsizlikUyari == null ? 'Bilinmiyor' : `${o.devamsizlikUyari} ders`)}
            {satir('Kurumsal e-posta', <a href={`mailto:${o.eposta}`}>{o.eposta}</a>)}
            {satir('Akademik danışman', d.ad)}
            {satir('Son danışman görüşmesi', o.sonGorusmeGun == null ? 'Kayıt yok' : `${o.sonGorusmeGun} gün önce`)}
            {o.obisDurumu ? satir('Öğrenim durumu', o.obisDurumu) : null}
          </dl>
          <p className="profil-kaynak"><Ikon ad="ekran" /> Bu bilgiler OBİS'ten okunur. Hata varsa Öğrenci İşleri'ne bildirilir.</p>
        </div>
      </div>
      <div className="kart">
        <div className="kart__bas">
          <h3>İletişim ve destek bilgileri</h3>
          {ben ? <Link className="btn btn--cizgi btn--sm" to="/basvuru/ogrenci-bilgi"><Ikon ad="yenile" /> {bilgi ? 'Güncelle' : 'Doldur'}</Link> : null}
        </div>
        <div className="kart__govde">
          {bilgi && form ? (
            <>
              <dl className="bilgi-izgara">
                {form.alanlar.map((a) => satir(a.etiket, (() => { const v = bilgi.degerler[a.id]; return Array.isArray(v) ? v.join(', ') : v; })()))}
              </dl>
              <p className="profil-kaynak"><Ikon ad="dosya" /> Öğrenci Bilgi Formu, {tarih(bilgi.guncelleme)} · <Link to={`/basvurular/${bilgi.no}`}>{bilgi.no}</Link></p>
            </>
          ) : (
            <Bos ikon="kisi" baslik="Bilgi formu doldurulmamış"
              metin={ben ? 'Telefon, dönem içi adres ve acil durum kişisi danışmanının sana ulaşabilmesi için gerekli.' : 'Öğrenci henüz Öğrenci Bilgi Formu göndermedi. Yalnızca kurumsal e-posta biliniyor.'}>
              {ben ? <Link className="btn btn--mavi btn--sm" to="/basvuru/ogrenci-bilgi">Formu doldur</Link> : <a className="btn btn--cizgi btn--sm" href={`mailto:${o.eposta}`}><Ikon ad="eposta" /> E-posta gönder</a>}
            </Bos>
          )}
        </div>
      </div>
      {!ben && veri.danisan && veri.danisan.iliski !== 'vekil' ? <BeyanBilgileri ogrenci={veri.danisan} /> : null}
      {ben ? (
        <div className="kart">
          <div className="kart__bas"><h3>Kişisel bilgiler ve burslar</h3><Link className="btn btn--cizgi btn--sm" to="/bilgilerim"><Ikon ad="yenile" /> Görüntüle ve güncelle</Link></div>
          <div className="kart__govde"><p className="soluk-metin">Doğum yeri, ailenin yaşadığı il, hane geliri ve aldığın burslar gibi kendi beyan ettiğin bilgiler. Yalnızca danışmanın görür.</p></div>
        </div>
      ) : null}
    </div>
  );
}

// ---------- Başvurular ----------

function Basvurular({ veri, ben }: { veri: ProfilVerisi; ben: boolean }) {
  const acik = veri.basvurular.filter(acikBasvuruMu);
  const kapali = veri.basvurular.filter((b) => !acikBasvuruMu(b));
  return (
    <div className="kart">
      <div className="kart__bas">
        <h3>Başvurular</h3>
        <div className="disa-aktar">
          <DisaAktarDugmeleri liste={veri.basvurular} formlar={veri.formlar} adOneki={`basvurular-${veri.ogrenci.no}`} menu />
          {ben ? <Link className="btn btn--sari btn--sm" to="/basvuru"><Ikon ad="dosya" /> Yeni başvuru</Link> : null}
        </div>
      </div>
      <div className="kart__govde">
        {veri.basvurular.length ? (
          <>
            {acik.length ? <><h4 className="liste-baslik">Süreçte ({acik.length})</h4>{acik.map((b) => <BasvuruSatiri key={b.no} b={b} ogrenciGoster={!ben} />)}</> : null}
            {kapali.length ? <><h4 className="liste-baslik">Sonuçlanan ({kapali.length})</h4>{kapali.map((b) => <BasvuruSatiri key={b.no} b={b} ogrenciGoster={!ben} />)}</> : null}
          </>
        ) : (
          <Bos gorsel={<BosKutu />} baslik="Henüz başvuru yok" metin="Fakültelerin kâğıt dilekçeleri artık dijital; ilk başvurunu buradan yapabilirsin.">
            {ben ? <Link className="btn btn--mavi" to="/basvuru">Başvuru yap</Link> : null}
          </Bos>
        )}
      </div>
    </div>
  );
}

// ---------- Talepler (danışman görünümü) ----------

function DanisanTalepleri({ veri }: { veri: ProfilVerisi }) {
  if (!veri.talepler.length) return <div className="kart"><Bos gorsel={<BosKutu />} baslik="Talep yok" metin="Gizli talepler (PDR, öğrenci hakları) burada görünmez." /></div>;
  return (
    <div className="kart"><div className="tablo-sar"><table className="tablo">
      <thead><tr><th>Talep</th><th>Konu</th><th>Durum</th><th>Yanıt süresi</th></tr></thead>
      <tbody>
        {veri.talepler.map((t) => (
          <tr key={t.id}>
            <td><Link className="tablo__ana" to={`/?ac=talep:${t.id}`}>{t.baslik}</Link><div className="tablo__alt">{t.id}</div></td>
            <td>{veri.kategoriler.find((k) => k.id === t.kategoriId)?.ad}</td>
            <td><DurumRozeti durum={t.durum} /></td>
            <td><SlaRozeti talep={t} /></td>
          </tr>
        ))}
      </tbody>
    </table></div></div>
  );
}

// ---------- Randevular ----------

function OgrenciRandevulari({ kategoriler }: { kategoriler: Kategori[] }) {
  return (
    <div className="profil-iki">
      <Randevularim kategoriler={kategoriler} />
      <div className="kart"><div className="kart__govde">
        <Bos ikon="takvim" baslik="Yeni randevu" metin="Danışmanının ofis saatlerinden boş olanı seç.">
          <Link className="btn btn--mavi" to="/randevu">Randevu al</Link>
        </Bos>
      </div></div>
    </div>
  );
}

function RandevuListesi({ liste, kategoriler }: { liste: Randevu[]; kategoriler: Kategori[] }) {
  if (!liste.length) return <div className="kart"><Bos gorsel={<BosKutu />} baslik="Randevu yok" /></div>;
  return (
    <div className="kart"><div className="kart__govde">
      {liste.map((r) => (
        <div className="randevu-oge" key={r.id}>
          <div className="tarih-kutu" aria-hidden="true"><span className="tarih-kutu__gun">{gunNo(r.bas)}</span><span className="tarih-kutu__ay">{ayKisa(r.bas)}</span></div>
          <div className="randevu-oge__bilgi">
            <b>{tarihSaat(r.bas)} · {kategoriler.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel'}</b>
            <small>{GORUSME_TURLERI[r.tur]}{r.not ? ` · “${r.not}”` : ''}</small>
          </div>
        </div>
      ))}
    </div></div>
  );
}

// ---------- Belgeler ----------
// Başvurulara eklenmiş tüm dosyalar tek listede; KVKK Md. 11 kapsamında tüm verilerin indirilmesi.

function Belgeler({ veri, ben }: { veri: ProfilVerisi; ben: boolean }) {
  const toast = useToast();
  const dosyalar = veri.basvurular.flatMap((b) => b.ekler.map((e) => ({ e, b })))
    .sort((x, y) => +new Date(y.e.dosya.yukleme) - +new Date(x.e.dosya.yukleme));
  const ekAdi = (b: Basvuru, ekId: string) => veri.formlar.find((f) => f.id === b.formId)?.ekler.find((x) => x.id === ekId)?.ad ?? 'Ek belge';

  const tumVeri = () => {
    const paket = {
      tur: 'odm-ogrenci-verisi', surum: 1, olusturma: new Date().toISOString(),
      ogrenci: veri.ogrenci, danisman: { ad: veri.danisman.ad, eposta: veri.danisman.eposta },
      basvurular: veri.basvurular, talepler: veri.talepler, randevular: veri.randevular,
    };
    indir(JSON.stringify(paket, null, 2), tarihliAd(`verilerim-${veri.ogrenci.no}`, 'json'), 'application/json');
    toast('Tüm verilerin indirildi');
  };

  return (
    <div className="profil-iki profil-iki--genis">
      <div className="kart">
        <div className="kart__bas"><h3>Yüklenen belgeler</h3><span className="soluk-metin">{dosyalar.length} dosya</span></div>
        {dosyalar.length ? (
          <div className="tablo-sar"><table className="tablo">
            <thead><tr><th>Dosya</th><th>Başvuru</th><th>Tarih</th><th /></tr></thead>
            <tbody>
              {dosyalar.map(({ e, b }) => (
                <tr key={e.dosya.id}>
                  <td><div className="tablo__ana">{e.dosya.ad}</div><div className="tablo__alt">{ekAdi(b, e.ekId)} · {boyutMetni(e.dosya.boyut)}</div></td>
                  <td><Link to={`/basvurular/${b.no}`}>{b.formAd}</Link><div className="tablo__alt">{b.no}</div></td>
                  <td>{tarih(e.dosya.yukleme)}</td>
                  <td><button type="button" className="btn btn--cizgi btn--sm" aria-label={`${e.dosya.ad} indir`}
                    onClick={() => dosyaIndir(e.dosya).catch((x) => toast(hataMesaji(x), 'hata'))}><Ikon ad="asagi" /> İndir</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <div className="kart__govde"><Bos gorsel={<BosKutu />} baslik="Henüz belge yok" metin="Başvurularına eklediğin belgeler burada toplanır." /></div>}
      </div>
      <div className="kart">
        <div className="kart__bas"><h3>Dışa aktar</h3></div>
        <div className="kart__govde">
          <p className="soluk-metin">Başvuruların dilekçe ve ekleriyle birlikte tek pakette. Excel için CSV, başka bir sisteme taşımak için JSON.</p>
          <DisaAktarDugmeleri liste={veri.basvurular} formlar={veri.formlar} adOneki={`basvurular-${veri.ogrenci.no}`} />
          {ben ? (
            <>
              <hr className="ayrac" />
              <p className="soluk-metin">KVKK md. 11 gereği bu sistemde hakkında tutulan tüm kayıtlar (başvurular, talepler, yazışmalar, randevular):</p>
              <button type="button" className="btn btn--mavi btn--sm" onClick={tumVeri}><Ikon ad="asagi" /> Tüm verilerimi indir (JSON)</button>
            </>
          ) : null}
          <NotKutusu style={{ marginTop: 16 }}>Kimlik ve not bilgileri OBİS'te tutulur; transkript için e-Devlet'i kullan.</NotKutusu>
        </div>
      </div>
    </div>
  );
}
