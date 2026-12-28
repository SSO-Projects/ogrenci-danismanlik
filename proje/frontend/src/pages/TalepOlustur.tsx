// Talep oluşturma sihirbazı: 1) Konu  2) Ayrıntılar  3) Özet ve onay
// Form durumu tek bir reducer'da; doğrulama saf fonksiyon (formuDogrula) olarak ayrı,
// böylece testte doğrudan çağrılabilir. Gönderilmemiş taslak sessionStorage'da tutulur.

import { useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { tarihSaat } from '@/core/format';
import { KVKK_URL } from '@/config';
import { DOSYA_EN_FAZLA, DOSYA_TURLERI } from '@/domain/form';
import { yonlendir } from '@/domain/yonlendirme';
import { ONCELIKLER, oncelikOner, slaBitisHesapla } from '@/domain/talep';
import type { Ek, IletisimTercihi, Kategori, Oncelik, Talep } from '@/domain/tipler';
import { useDosyaYukle, useKategoriler, useTalepOlustur } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import { ResmiBaglantilar } from '@/components/Baglantilar';
import { BasariIllus } from '@/components/Illustrasyonlar';

const TASLAK = 'odm:talep-taslak';
const ADIMLAR = ['Konu', 'Ayrıntılar', 'Özet ve onay'];
const ILETISIM: Record<IletisimTercihi, string> = { sistem: 'Yalnızca sistem bildirimi', eposta: 'Kurumsal e-posta', telefon: 'Telefon' };
const MAKS_EK = 5;

export interface FormDurumu {
  adim: 1 | 2 | 3;
  kategoriId: string;
  baslik: string;
  aciklama: string;
  oncelik: Oncelik;
  oncelikElle: boolean;
  iletisim: IletisimTercihi;
  gizli: boolean;
  ekler: Ek[];
  kvkk: boolean;
  hatalar: Partial<Record<'kategoriId' | 'baslik' | 'aciklama' | 'kvkk', string>>;
}

type Eylem =
  | { tur: 'alan'; alan: 'kategoriId' | 'baslik' | 'iletisim'; deger: string }
  | { tur: 'aciklama'; deger: string; oneri: Oncelik }
  | { tur: 'oncelik'; deger: Oncelik }
  | { tur: 'isaret'; alan: 'gizli' | 'kvkk'; deger: boolean }
  | { tur: 'ekEkle'; ekler: Ek[] }
  | { tur: 'ekSil'; indeks: number }
  | { tur: 'ileri' }
  | { tur: 'geri' };

const BOS: FormDurumu = {
  adim: 1, kategoriId: '', baslik: '', aciklama: '', oncelik: 'normal', oncelikElle: false,
  iletisim: 'sistem', gizli: false, ekler: [], kvkk: false, hatalar: {},
};

export function formuDogrula(d: FormDurumu): FormDurumu['hatalar'] {
  const h: FormDurumu['hatalar'] = {};
  if (d.adim === 1 && !d.kategoriId) h.kategoriId = 'Devam etmek için bir konu seç.';
  if (d.adim === 2) {
    if (d.baslik.trim().length < 5) h.baslik = 'Başlık en az 5 karakter olmalı.';
    if (d.aciklama.trim().length < 20) h.aciklama = 'Durumu biraz daha açıklar mısın? (en az 20 karakter)';
  }
  if (d.adim === 3 && !d.kvkk) h.kvkk = 'Göndermek için onay kutusunu işaretlemelisin.';
  return h;
}

function azalt(d: FormDurumu, e: Eylem): FormDurumu {
  switch (e.tur) {
    case 'alan': return { ...d, [e.alan]: e.deger, hatalar: {} };
    // Öğrenci önceliği elle seçmediyse metin değiştikçe öneri güncellenir.
    case 'aciklama': return { ...d, aciklama: e.deger, oncelik: d.oncelikElle ? d.oncelik : e.oneri };
    case 'oncelik': return { ...d, oncelik: e.deger, oncelikElle: true };
    case 'isaret': return { ...d, [e.alan]: e.deger, hatalar: {} };
    case 'ekEkle': return { ...d, ekler: [...d.ekler, ...e.ekler].slice(0, MAKS_EK) };
    case 'ekSil': return { ...d, ekler: d.ekler.filter((_, i) => i !== e.indeks) };
    case 'geri': return { ...d, adim: Math.max(1, d.adim - 1) as FormDurumu['adim'], hatalar: {} };
    case 'ileri': {
      const hatalar = formuDogrula(d);
      if (Object.keys(hatalar).length) return { ...d, hatalar };
      return { ...d, adim: Math.min(3, d.adim + 1) as FormDurumu['adim'], hatalar: {} };
    }
  }
}

function taslakOku(): Partial<FormDurumu> {
  try {
    const t = JSON.parse(sessionStorage.getItem(TASLAK) ?? '{}') as Partial<FormDurumu>;
    return { ...t, ekler: (t.ekler ?? []).filter((e) => e.dosyaId) };
  } catch { return {}; }
}
const taslakYaz = (d: FormDurumu) => { try { sessionStorage.setItem(TASLAK, JSON.stringify({ ...d, hatalar: {} })); } catch { /* yok say */ } };
const taslakSil = () => { try { sessionStorage.removeItem(TASLAK); } catch { /* yok say */ } };

export default function TalepOlustur() {
  return (
    <>
      <SayfaBasligi baslik="Talep Oluştur" aciklama="Üç kısa adımda talebini oluştur; yetkili birime otomatik olarak iletilsin." />
      <RolKapisi rol="ogrenci">
        <div className="kap sayfa-govde"><SihirbazYukleyici /></div>
      </RolKapisi>
    </>
  );
}

function SihirbazYukleyici() {
  const { data, error } = useKategoriler();
  if (error) return <HataKutusu hata={error} />;
  if (!data) return <div className="kart"><Iskelet satir={5} /></div>;
  return <Sihirbaz kategoriler={data} />;
}

function Sihirbaz({ kategoriler }: { kategoriler: Kategori[] }) {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const k = params.get('k');
  const oneri = useMemo(() => (q ? yonlendir(q, kategoriler) : null), [q, kategoriler]);

  const [d, gonder] = useReducer(azalt, null, (): FormDurumu => {
    const baslangic: FormDurumu = { ...BOS, ...taslakOku(), hatalar: {} };
    if (k && kategoriler.some((x) => x.id === k)) { baslangic.kategoriId = k; baslangic.adim = q ? 2 : 1; }
    if (q) {
      if (!baslangic.aciklama) baslangic.aciklama = q;
      const ilk = oneri?.sonuclar[0];
      if (!baslangic.kategoriId && ilk?.guven === 'yuksek') baslangic.kategoriId = ilk.kategori.id;
      baslangic.oncelik = oncelikOner(oneri);
    }
    return baslangic;
  });

  const olustur = useTalepOlustur();
  const toast = useToast();
  const formRef = useRef<HTMLDivElement>(null);
  const kat = kategoriler.find((x) => x.id === d.kategoriId);

  useEffect(() => { taslakYaz(d); }, [d]);
  // Adım değişince formun başına kaydır (ilk açılışta değil)
  const ilkAdim = useRef(d.adim);
  useEffect(() => {
    if (d.adim !== ilkAdim.current) formRef.current?.scrollIntoView({ block: 'start' });
    ilkAdim.current = d.adim;
  }, [d.adim]);
  // Doğrulama hatası çıkınca ilk hatalı alana odaklan
  useEffect(() => { formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); }, [d.hatalar]);

  if (olustur.data) return <BasariEkrani talep={olustur.data} kategori={kategoriler.find((x) => x.id === olustur.data.kategoriId)!} />;

  const ilerle = async (e: FormEvent) => {
    e.preventDefault();
    if (d.adim < 3) { gonder({ tur: 'ileri' }); return; }
    const hatalar = formuDogrula(d);
    if (Object.keys(hatalar).length) { gonder({ tur: 'ileri' }); return; }
    try {
      await olustur.mutateAsync({
        kategoriId: d.kategoriId, baslik: d.baslik, aciklama: d.aciklama,
        oncelik: d.oncelik, iletisim: d.iletisim, gizli: d.gizli, ekler: d.ekler,
      });
      taslakSil();
      window.scrollTo({ top: 0 });
    } catch (err) { toast(hataMesaji(err), 'hata'); }
  };

  return (
    <div className="iki-sutun">
      <div className="kart" ref={formRef}>
        <div className="kart__govde">
          <ol className="adimlar">
            {ADIMLAR.map((a, i) => (
              <li key={a} data-durum={i + 1 < d.adim ? 'tamam' : i + 1 === d.adim ? 'aktif' : ''} aria-current={i + 1 === d.adim ? 'step' : undefined}><span>{a}</span></li>
            ))}
          </ol>
          <form onSubmit={ilerle} noValidate>
            {d.adim === 1 ? <Adim1 d={d} gonder={gonder} kategoriler={kategoriler} oneri={oneri?.sonuclar.map((s) => s.kategori) ?? []} /> : null}
            {d.adim === 2 && kat ? <Adim2 d={d} gonder={gonder} kategori={kat} kategoriler={kategoriler} /> : null}
            {d.adim === 3 && kat ? <Adim3 d={d} gonder={gonder} kategori={kat} gonderiliyor={olustur.isPending} /> : null}
          </form>
        </div>
      </div>
      <aside className="yapiskan"><YanPanel kategori={kat} /></aside>
    </div>
  );
}

type AdimOzellik = { d: FormDurumu; gonder: (e: Eylem) => void };

const AlanHatasi = ({ id, mesaj }: { id: string; mesaj?: string }) => (mesaj ? <span className="alan__hata" id={id}>{mesaj}</span> : null);

function Adim1({ d, gonder, kategoriler, oneri }: AdimOzellik & { kategoriler: Kategori[]; oneri: Kategori[] }) {
  return (
    <>
      <h2 style={{ fontSize: 'var(--fs-lg)' }}>Talebin hangi konuyla ilgili?</h2>
      {oneri.length ? (
        <div className="oneri-bant">
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 600 }}><Ikon ad="yildiz" /> Yazdığına göre önerimiz:</span>
          {oneri.slice(0, 3).map((k) => (
            <button key={k.id} type="button" className={`btn btn--sm ${k.id === d.kategoriId ? 'btn--mavi' : 'btn--cizgi'}`} onClick={() => gonder({ tur: 'alan', alan: 'kategoriId', deger: k.id })}>{k.ad}</button>
          ))}
        </div>
      ) : null}
      <fieldset style={{ border: 0, padding: 0, margin: 0 }} aria-describedby="kategori-hata">
        <legend className="gizli-metin">Konu seç</legend>
        <div className="kat-secim">
          {kategoriler.map((k) => (
            <div className="kat-secenek" key={k.id}>
              <input type="radio" name="kategori" id={`k-${k.id}`} value={k.id} checked={k.id === d.kategoriId}
                onChange={() => gonder({ tur: 'alan', alan: 'kategoriId', deger: k.id })} aria-invalid={!!d.hatalar.kategoriId} />
              <label htmlFor={`k-${k.id}`}>
                {k.gizli ? <span className="kilit" title="Gizlilik esaslı"><Ikon ad="kilit" /></span> : null}
                <span className="ikon-kutu"><Ikon ad={k.ikon} /></span>
                <span>{k.ad}{k.gizli ? <span className="gizli-metin"> (gizli)</span> : null}</span>
              </label>
            </div>
          ))}
        </div>
      </fieldset>
      <AlanHatasi id="kategori-hata" mesaj={d.hatalar.kategoriId} />
      <div className="form-alt">
        <Link className="btn btn--cizgi" to="/">Vazgeç</Link>
        <button type="submit" className="btn btn--mavi">Devam <Ikon ad="ok" /></button>
      </div>
    </>
  );
}

function oncelikIpucu(o: Oncelik) {
  if (o === 'acil') return 'Acil talepler 4 saat içinde ele alınır. Hayati bir tehlike varsa 112\'yi ara.';
  if (o === 'yuksek') return 'Yanıt süresi yarıya iner. Süre baskısı olan durumlar için seç.';
  return 'Çoğu talep için uygundur.';
}

function Adim2({ d, gonder, kategori, kategoriler }: AdimOzellik & { kategori: Kategori; kategoriler: Kategori[] }) {
  const toast = useToast();
  const yukle = useDosyaYukle();
  const [yukleniyor, setYukleniyor] = useState(false);
  // Dosya seçilince hemen yüklenir; talebe yalnızca yüklenen dosyanın kimliği eklenir.
  const dosyaSec = async (e: ChangeEvent<HTMLInputElement>) => {
    const secilen = [...(e.target.files ?? [])];
    e.target.value = '';
    const yer = MAKS_EK - d.ekler.length;
    if (secilen.length > yer) toast(`En fazla ${MAKS_EK} dosya eklenebilir`, 'hata');
    setYukleniyor(true);
    for (const f of secilen.slice(0, yer)) {
      if (f.size > DOSYA_EN_FAZLA) { toast(`${f.name}: 10 MB'tan büyük`, 'hata'); continue; }
      if (!DOSYA_TURLERI.includes(f.type)) { toast(`${f.name}: yalnızca PDF, JPG ve PNG`, 'hata'); continue; }
      try {
        const y = await yukle.mutateAsync(f);
        gonder({ tur: 'ekEkle', ekler: [{ ad: y.ad, boyut: y.boyut, tur: y.tur, dosyaId: y.id }] });
      } catch (err) { toast(`${f.name}: ${hataMesaji(err)}`, 'hata'); }
    }
    setYukleniyor(false);
  };
  return (
    <>
      <h2 style={{ fontSize: 'var(--fs-lg)' }}>Ayrıntıları anlat</h2>
      <div className="alan">
        <label htmlFor="baslik">Kısa başlık</label>
        <input className="girdi" id="baslik" maxLength={120} value={d.baslik} placeholder="Örn. BİL301 dersinin kontenjanı doldu"
          onChange={(e) => gonder({ tur: 'alan', alan: 'baslik', deger: e.target.value })}
          aria-invalid={!!d.hatalar.baslik} aria-describedby="baslik-hata" />
        <AlanHatasi id="baslik-hata" mesaj={d.hatalar.baslik} />
      </div>
      <div className="alan">
        <label htmlFor="aciklama">Ne oldu? Ne istiyorsun?</label>
        <textarea className="metin-alani" id="aciklama" maxLength={3000} value={d.aciklama}
          placeholder="Durumu, tarihleri ve beklentini yaz. Ders kodu, sınav türü gibi bilgiler süreci hızlandırır."
          onChange={(e) => gonder({ tur: 'aciklama', deger: e.target.value, oneri: oncelikOner(yonlendir(e.target.value, kategoriler)) })}
          aria-invalid={!!d.hatalar.aciklama} aria-describedby="aciklama-ipucu aciklama-hata" />
        <span className="alan__ipucu" id="aciklama-ipucu">{d.aciklama.length} / 3000 karakter · en az 20 karakter</span>
        <AlanHatasi id="aciklama-hata" mesaj={d.hatalar.aciklama} />
      </div>
      <div className="alan">
        <span className="alan__etiket" id="oncelik-etiket">Öncelik</span>
        <div className="secenek-grup" role="radiogroup" aria-labelledby="oncelik-etiket">
          {(Object.keys(ONCELIKLER) as Oncelik[]).map((o) => (
            <label className="secenek" key={o}>
              <input type="radio" name="oncelik" value={o} checked={d.oncelik === o} onChange={() => gonder({ tur: 'oncelik', deger: o })} />
              <span>{ONCELIKLER[o].ad}</span>
            </label>
          ))}
        </div>
        <span className="alan__ipucu">{oncelikIpucu(d.oncelik)}</span>
      </div>
      <div className="alan">
        <span className="alan__etiket" id="iletisim-etiket">Sana nasıl ulaşalım?</span>
        <div className="secenek-grup" role="radiogroup" aria-labelledby="iletisim-etiket">
          {(Object.keys(ILETISIM) as IletisimTercihi[]).map((i) => (
            <label className="secenek" key={i}>
              <input type="radio" name="iletisim" value={i} checked={d.iletisim === i} onChange={() => gonder({ tur: 'alan', alan: 'iletisim', deger: i })} />
              <span>{ILETISIM[i]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="alan">
        <label htmlFor="ekler">Belge ekle <span style={{ fontWeight: 400, color: 'var(--metin-ince)' }}>(isteğe bağlı · PDF, JPG, PNG · en fazla {MAKS_EK} dosya)</span></label>
        <input className="girdi" type="file" id="ekler" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={dosyaSec} disabled={yukleniyor || d.ekler.length >= MAKS_EK} />
        {yukleniyor ? <span className="alan__ipucu" role="status">Yükleniyor…</span> : null}
        {d.ekler.length ? (
          <ul className="ek-liste">
            {d.ekler.map((e, i) => (
              <li key={`${e.ad}-${i}`}><Ikon ad="atac" />{e.ad} <small>({Math.ceil(e.boyut / 1024)} KB)</small>
                <button type="button" onClick={() => gonder({ tur: 'ekSil', indeks: i })}>Kaldır</button></li>
            ))}
          </ul>
        ) : null}
      </div>
      <label className="onay" style={{ marginBottom: 8 }}>
        <input type="checkbox" checked={d.gizli || !!kategori.gizli} disabled={!!kategori.gizli} onChange={(e) => gonder({ tur: 'isaret', alan: 'gizli', deger: e.target.checked })} />
        <span><b>Gizli talep</b> — yalnızca yetkili birim görsün.{kategori.gizli ? ' Bu konu zaten gizlilik esaslıdır.' : ''}</span>
      </label>
      {d.gizli || kategori.gizli ? <BirimUyarisi kategori={kategori} /> : null}
      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={() => gonder({ tur: 'geri' })}><Ikon ad="sol" /> Geri</button>
        <button type="submit" className="btn btn--mavi" disabled={yukleniyor}>Özeti gör <Ikon ad="ok" /></button>
      </div>
    </>
  );
}

// Gizli talebi yalnızca birim görür. Birim sisteme bağlı değilse talebi kimse okumaz: öğrenci
// gönderdiğini sanıp beklemesin diye açıkça söylenir ve birimin kendi sayfasına yönlendirilir.
function BirimUyarisi({ kategori: k }: { kategori: Kategori }) {
  if (k.birimBagli) return null;
  const sayfa = k.baglantilar?.[0];
  return (
    <NotKutusu tur="sari" ikon="uyari">
      <b>{k.birim} henüz bu sisteme bağlı değil.</b> Gizli talebin kaydedilir ama birime kendiliğinden ulaşmaz. Beklemeden birime doğrudan başvur{sayfa ? <>: <a href={sayfa.url} target="_blank" rel="noreferrer">{sayfa.ad}</a></> : null}.
    </NotKutusu>
  );
}

function Adim3({ d, gonder, kategori, gonderiliyor }: AdimOzellik & { kategori: Kategori; gonderiliyor: boolean }) {
  const sla = slaBitisHesapla(new Date(), kategori.slaGun, d.oncelik);
  const satirlar: [string, string][] = [
    ['Konu', kategori.ad],
    ['İletilecek birim', kategori.birim],
    ['Başlık', d.baslik],
    ['Açıklama', d.aciklama],
    ['Öncelik', ONCELIKLER[d.oncelik].ad],
    ['İletişim', ILETISIM[d.iletisim]],
    ['Ekler', d.ekler.length ? d.ekler.map((e) => e.ad).join(', ') : '—'],
    ['Gizlilik', d.gizli || kategori.gizli ? 'Gizli — yalnızca yetkili birim' : 'Danışman ve yetkili birim'],
    ['Tahmini en geç yanıt', tarihSaat(sla)],
  ];
  return (
    <>
      <h2 style={{ fontSize: 'var(--fs-lg)' }}>Göndermeden önce kontrol et</h2>
      <table className="ozet-tablo"><tbody>{satirlar.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}</tbody></table>
      <label className="onay" style={{ marginTop: 20 }}>
        <input type="checkbox" checked={d.kvkk} onChange={(e) => gonder({ tur: 'isaret', alan: 'kvkk', deger: e.target.checked })} aria-invalid={!!d.hatalar.kvkk} aria-describedby="kvkk-hata" />
        <span>Talebimin çözümü amacıyla kişisel verilerimin yetkili birimlerle paylaşılmasını kabul ediyorum. (<a href={KVKK_URL} target="_blank" rel="noreferrer">KVKK Aydınlatma Metni</a>)</span>
      </label>
      {d.gizli || kategori.gizli ? <BirimUyarisi kategori={kategori} /> : null}
      <AlanHatasi id="kvkk-hata" mesaj={d.hatalar.kvkk} />
      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={() => gonder({ tur: 'geri' })}><Ikon ad="sol" /> Düzenle</button>
        <button type="submit" className="btn btn--sari" disabled={gonderiliyor}><Ikon ad="gonder" /> {gonderiliyor ? 'Gönderiliyor…' : 'Talebi gönder'}</button>
      </div>
    </>
  );
}

function YanPanel({ kategori: k }: { kategori?: Kategori }) {
  if (!k) {
    return (
      <div className="kart"><div className="kart__govde">
        <h3 style={{ fontSize: 'var(--fs-md)' }}>İyi bir talep nasıl yazılır?</h3>
        <ul className="tikli">
          <li><Ikon ad="tik" />Ne olduğunu ve ne istediğini ayrı ayrı yaz.</li>
          <li><Ikon ad="tik" />Ders kodu, tarih, sınav türü gibi somut bilgileri ekle.</li>
          <li><Ikon ad="tik" />Varsa ekran görüntüsü veya belgeyi yükle.</li>
        </ul>
      </div></div>
    );
  }
  return (
    <>
      <div className="kart">
        <div className="kart__bas"><h3>{k.ad}</h3>{k.gizli ? <Rozet ton="mor">Gizli</Rozet> : null}</div>
        <div className="kart__govde">
          <div className="meta" style={{ flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            <span><Ikon ad="kisiler" />{k.birim}</span>
            <span><Ikon ad="saat" />En geç {k.slaGun} iş günü içinde yanıt</span>
          </div>
          <p style={{ fontSize: 'var(--fs-sm)' }}>{k.ozet}</p>
          {k.belgeler.length ? (
            <>
              <h4 style={{ fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--metin-ince)' }}>Hazırlaman gerekenler</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {k.belgeler.map((b) => <label className="onay" key={b}><input type="checkbox" /><span>{b}</span></label>)}
              </div>
            </>
          ) : null}
          <ResmiBaglantilar baglantilar={k.baglantilar} baslik="İlgili sayfalar" />
        </div>
      </div>
      {k.selfServis ? <NotKutusu tur="sari">{k.selfServis}</NotKutusu> : null}
      {k.gizli ? <NotKutusu ikon="kilit">Bu talebi akademik danışmanın dahil yalnızca {k.birim} görür.</NotKutusu> : null}
    </>
  );
}

function BasariEkrani({ talep, kategori }: { talep: Talep; kategori: Kategori }) {
  return (
    <div className="kart"><div className="basari-ekrani">
      <BasariIllus className="basari-ekrani__gorsel" />
      <h2>Talebin alındı</h2>
      <p>Takip numaran:</p>
      <div className="talep-no">{talep.id}</div>
      <p style={{ maxWidth: '52ch', marginInline: 'auto' }}>
        {talep.gizli && !kategori.birimBagli ? 'Talebin kaydedildi.' : <>Talebin <b>{kategori.birim}</b> birimine iletildi. En geç <b>{tarihSaat(talep.slaBitis)}</b> tarihine kadar yanıt alacaksın. Her durum değişikliğinde bildirim gönderilir.</>}
      </p>
      {talep.gizli ? <BirimUyarisi kategori={kategori} /> : null}
      <div className="sonuc-aksiyon" style={{ justifyContent: 'center' }}>
        <Link className="btn btn--mavi" to={`/talepler/${talep.id}`}>Talebimi takip et</Link>
        {!kategori.gizli ? <Link className="btn btn--cizgi" to={`/randevu?k=${kategori.id}`}>Danışmanla randevu al</Link> : null}
      </div>
    </div></div>
  );
}
