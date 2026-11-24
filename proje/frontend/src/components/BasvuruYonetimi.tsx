// Danışman panelindeki "Başvurular" sekmesi:
//  - onay bekleyen / birimdeki / düzeltmedeki / sonuçlanan başvuruların listesi
//  - Dışa aktar: görünen liste CSV, JSON ya da ekleriyle ZIP
//  - İçe aktar : JSON paketi ya da CSV şablonu → önizleme → toplu kayıt
//  - Kâğıt belge kaydet: elden/e-postayla gelen dilekçeyi taranmış haliyle öğrenci adına sisteme alır
// Böylece geçiş döneminde kâğıtla gelen başvurular da aynı listede ve aynı onay zincirinde izlenir.

import { useDeferredValue, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router';
import { tarih } from '@/core/format';
import { normallestir } from '@/core/metin';
import { iceAktarimCozumle, iceAktarimSablonu, indir, type CozumlemeSonucu } from '@/core/disaAktar';
import { KAGIT_DILEKCE_EKI, KANALLAR, acikBasvuruMu, aktifAdim, degerleriDogrula, sureUyarisi } from '@/domain/form';
import type { Basvuru, BasvuruKanali, DanisanOgrenci, Dosya, FormDegerleri, FormTanimi, IceAktarimSonucu } from '@/domain/tipler';
import { useBasvuruIceAktar, useBasvuruOlustur, useBasvurular, useDanismanOgrencileri, useFormlar } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from './Ikon';
import { Modal } from './Katman';
import { Bos, HataKutusu, Iskelet, NotKutusu, Rozet } from './GeriBildirim';
import { useToast } from './Toast';
import { TamamIllus } from './Illustrasyonlar';
import { BasvuruDurumRozeti, DisaAktarDugmeleri, EkYukleyici, FormAlanlari, degerleriTemizle } from './BasvuruParcalari';

type Filtre = 'onayimda' | 'birimde' | 'duzeltme' | 'acik' | 'kapali' | 'tumu';
const FILTRELER: Record<Filtre, string> = {
  onayimda: 'Onayımı bekleyen',
  birimde: 'Birim kararı bekleyen',
  duzeltme: 'Öğrencide düzeltmede',
  acik: 'Tüm açık başvurular',
  kapali: 'Sonuçlanan',
  tumu: 'Tümü',
};

function filtreUygula(b: Basvuru, f: Filtre) {
  const adim = aktifAdim(b);
  switch (f) {
    case 'onayimda': return b.durum === 'onayda' && adim?.rol === 'danisman';
    case 'birimde': return b.durum === 'onayda' && adim?.rol === 'birim';
    case 'duzeltme': return b.durum === 'duzeltme';
    case 'acik': return acikBasvuruMu(b);
    case 'kapali': return !acikBasvuruMu(b);
    case 'tumu': return true;
  }
}

export function BasvuruYonetimi() {
  const basvurular = useBasvurular();
  const formlar = useFormlar();
  const [filtre, setFiltre] = useState<Filtre>('tumu');
  const [formId, setFormId] = useState('');
  const [arama, setArama] = useState('');
  const [pencere, setPencere] = useState<'ice' | 'kagit' | null>(null);
  const q = normallestir(useDeferredValue(arama));

  const liste = useMemo(() => (basvurular.data ?? [])
    .filter((b) => filtreUygula(b, filtre))
    .filter((b) => !formId || b.formId === formId)
    .filter((b) => !q || normallestir(`${b.no} ${b.formAd} ${b.ogrenci.ad} ${b.ogrenci.no}`).includes(q))
    // Önce son günü yaklaşanlar, sonra en eski bekleyen (FIFO)
    .sort((a, b) => (a.sonTarih ?? '9999').localeCompare(b.sonTarih ?? '9999') || +new Date(a.guncelleme) - +new Date(b.guncelleme)),
  [basvurular.data, filtre, formId, q]);

  if (basvurular.error ?? formlar.error) return <div className="kart__govde"><HataKutusu hata={basvurular.error ?? formlar.error} /></div>;
  if (!basvurular.data || !formlar.data) return <Iskelet satir={5} />;
  const say = (f: Filtre) => basvurular.data.filter((b) => filtreUygula(b, f)).length;

  return (
    <>
      <div className="arac-cubugu">
        <label className="gizli-metin" htmlFor="b-ara">Ara</label>
        <input className="girdi" id="b-ara" type="search" placeholder="Öğrenci, numara ya da başvuru ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
        <label className="gizli-metin" htmlFor="b-durum">Durum</label>
        <select className="secim" id="b-durum" value={filtre} onChange={(e) => setFiltre(e.target.value as Filtre)}>
          {(Object.keys(FILTRELER) as Filtre[]).map((f) => <option key={f} value={f}>{FILTRELER[f]} ({say(f)})</option>)}
        </select>
        <label className="gizli-metin" htmlFor="b-form">Form</label>
        <select className="secim" id="b-form" value={formId} onChange={(e) => setFormId(e.target.value)}>
          <option value="">Tüm formlar</option>
          {formlar.data.filter((f) => f.yontem === 'basvuru' && !f.gizli).map((f) => <option key={f.id} value={f.id}>{f.ad}</option>)}
        </select>
      </div>
      <div className="arac-cubugu arac-cubugu--ikincil">
        <button type="button" className="btn btn--sari btn--sm" onClick={() => setPencere('kagit')}><Ikon ad="dosya" /> Kâğıt belge kaydet</button>
        <button type="button" className="btn btn--cizgi btn--sm" onClick={() => setPencere('ice')}><Ikon ad="yenile" /> İçe aktar</button>
        <span className="arac-cubugu__ayrac" />
        <span className="soluk-metin">{liste.length} başvuru</span>
        <DisaAktarDugmeleri liste={liste} formlar={formlar.data} menu />
      </div>

      {liste.length ? (
        <div className="tablo-sar"><table className="tablo">
          <thead><tr><th>Başvuru</th><th>Öğrenci</th><th>Bekleyen makam</th><th>Son gün</th><th>Durum</th></tr></thead>
          <tbody>
            {liste.map((b) => {
              const adim = aktifAdim(b);
              const sure = acikBasvuruMu(b) ? sureUyarisi(b.sonTarih) : null;
              return (
                <tr key={b.no}>
                  <td>
                    <Link className="tablo__ana" to={`/basvurular/${b.no}`}>{b.formAd}</Link>
                    <div className="tablo__alt">{b.no}{b.kanal !== 'sistem' ? ` · ${KANALLAR[b.kanal]}` : ''}</div>
                  </td>
                  <td><Link className="tablo__ana" to={`/ogrenci/${b.ogrenci.no}`}>{b.ogrenci.ad}</Link><div className="tablo__alt">{b.ogrenci.no}</div></td>
                  <td>{adim && b.durum === 'onayda' ? <>{adim.ad}{adim.rol === 'danisman' ? <> <Rozet ton="uyari" duz>Sende</Rozet></> : null}</> : '—'}</td>
                  <td>{b.sonTarih ? <span className={sure?.ton === 'tehlike' ? 'tehlike-metin' : undefined}>{tarih(b.sonTarih)}</span> : '—'}</td>
                  <td><BasvuruDurumRozeti b={b} /></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      ) : <Bos gorsel={<TamamIllus />} baslik="Bu filtrede başvuru yok" metin={filtre === 'onayimda' ? 'Onayını bekleyen başvuru kalmadı.' : undefined} />}
      <div className="gizlilik-notu"><Ikon ad="kilit" /> Gizli başvurular (ör. Engelli Öğrenci Birimi) yalnızca ilgili birime gider; bu listede görünmez.</div>

      <IceAktarPenceresi acik={pencere === 'ice'} onKapat={() => setPencere(null)} formlar={formlar.data} />
      <KagitKayitPenceresi acik={pencere === 'kagit'} onKapat={() => setPencere(null)} formlar={formlar.data} />
    </>
  );
}

// ---------- İçe aktarım ----------

interface OnizlemeSatiri { satir: number; ogrenci?: DanisanOgrenci; form?: FormTanimi; hata?: string }

function IceAktarPenceresi({ acik, onKapat, formlar }: { acik: boolean; onKapat: () => void; formlar: FormTanimi[] }) {
  const ogrenciler = useDanismanOgrencileri();
  const iceAktar = useBasvuruIceAktar();
  const toast = useToast();
  const [dosyaAdi, setDosyaAdi] = useState('');
  const [cozum, setCozum] = useState<CozumlemeSonucu | null>(null);
  const [sonuc, setSonuc] = useState<IceAktarimSonucu | null>(null);
  const [sablonFormu, setSablonFormu] = useState('');
  const basvuruFormlari = formlar.filter((f) => f.yontem === 'basvuru');

  const kapat = () => { setCozum(null); setSonuc(null); setDosyaAdi(''); onKapat(); };

  const oku = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast('İçe aktarım dosyası en fazla 5 MB olabilir', 'hata'); return; }
    setDosyaAdi(f.name);
    setSonuc(null);
    setCozum(iceAktarimCozumle(await f.text(), formlar));
  };

  // Sunucu yine doğrular; bu önizleme, hatalı satırları göndermeden önce göstermek için.
  const onizleme: OnizlemeSatiri[] = (cozum?.satirlar ?? []).map((s, i) => {
    const ogrenci = ogrenciler.data?.find((o) => o.no === s.ogrenciNo);
    const form = formlar.find((f) => f.id === s.formId);
    let hata: string | undefined;
    if (!ogrenci) hata = 'Danışanların arasında yok';
    else if (!form || form.yontem !== 'basvuru') hata = `Tanımsız form: ${s.formId}`;
    else hata = Object.values(degerleriDogrula(form, s.degerler))[0];
    return { satir: i + 1, ogrenci, form, hata };
  });
  const gecerli = onizleme.filter((s) => !s.hata).map((s) => cozum!.satirlar[s.satir - 1]!);

  const gonder = () => iceAktar.mutate(gecerli, {
    onSuccess: (r) => { setSonuc(r); toast(`${r.eklenen.length} başvuru içe aktarıldı`); },
    onError: (err) => toast(hataMesaji(err), 'hata'),
  });

  return (
    <Modal acik={acik} onKapat={kapat} baslik="Başvuruları içe aktar">
      <div className="ice-aktar">
        <p className="soluk-metin">Bu sistemden dışa aktarılmış <b>JSON paketi</b> ya da <b>CSV şablonu</b> (Excel'de doldurulmuş) yükle. Dosyalar (ekler) içe aktarılmaz; gerekiyorsa başvuruya sonradan eklenir.</p>
        <div className="ice-aktar__sablon">
          <label htmlFor="sablon-form">CSV şablonu indir:</label>
          <select id="sablon-form" className="secim" value={sablonFormu} onChange={(e) => setSablonFormu(e.target.value)}>
            <option value="">Form seç…</option>
            {basvuruFormlari.map((f) => <option key={f.id} value={f.id}>{f.ad}</option>)}
          </select>
          <button type="button" className="btn btn--cizgi btn--sm" disabled={!sablonFormu}
            onClick={() => { const f = formlar.find((x) => x.id === sablonFormu)!; indir(iceAktarimSablonu(f), `sablon-${f.id}.csv`, 'text/csv;charset=utf-8'); }}>
            <Ikon ad="asagi" /> Şablon
          </button>
        </div>
        <label className="dosya-birak">
          <input type="file" accept=".json,.csv,application/json,text/csv" onChange={oku} className="gizli-metin" aria-label="İçe aktarılacak dosya" />
          <Ikon ad="atac" /> {dosyaAdi || 'JSON ya da CSV dosyası seç'}
        </label>

        {cozum?.hatalar.length ? <NotKutusu tur="tehlike" ikon="uyari">{cozum.hatalar.map((h) => `Satır ${h.satir}: ${h.mesaj}`).join(' · ')}</NotKutusu> : null}

        {onizleme.length && !sonuc ? (
          <>
            <div className="tablo-sar ice-aktar__tablo"><table className="tablo">
              <thead><tr><th>#</th><th>Öğrenci</th><th>Form</th><th>Kontrol</th></tr></thead>
              <tbody>
                {onizleme.map((s) => (
                  <tr key={s.satir}>
                    <td>{s.satir}</td>
                    <td>{s.ogrenci?.ad ?? cozum!.satirlar[s.satir - 1]!.ogrenciNo}</td>
                    <td>{s.form?.ad ?? cozum!.satirlar[s.satir - 1]!.formId}</td>
                    <td>{s.hata ? <span className="tehlike-metin">{s.hata}</span> : <Rozet ton="basari" duz>Hazır</Rozet>}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <div className="form-alt">
              <span className="soluk-metin">{gecerli.length} / {onizleme.length} satır aktarılabilir</span>
              <button type="button" className="btn btn--mavi" disabled={!gecerli.length || iceAktar.isPending} onClick={gonder}>
                {iceAktar.isPending ? 'Aktarılıyor…' : `${gecerli.length} başvuruyu içe aktar`}
              </button>
            </div>
          </>
        ) : null}

        {sonuc ? (
          <NotKutusu tur={sonuc.hatalar.length ? 'sari' : 'bilgi'} ikon="onay">
            <b>{sonuc.eklenen.length} başvuru eklendi</b> ({sonuc.eklenen.join(', ') || '—'}).
            {sonuc.hatalar.length ? ` Sunucu ${sonuc.hatalar.length} satırı reddetti: ${sonuc.hatalar.map((h) => `${h.satir}. ${h.mesaj}`).join(' · ')}` : ''}
          </NotKutusu>
        ) : null}
      </div>
    </Modal>
  );
}

// ---------- Kâğıt belge kaydı ----------

function KagitKayitPenceresi({ acik, onKapat, formlar }: { acik: boolean; onKapat: () => void; formlar: FormTanimi[] }) {
  return (
    <Modal acik={acik} onKapat={onKapat} baslik="Kâğıt / e-posta ile gelen başvuruyu kaydet">
      {acik ? <KagitKayitFormu formlar={formlar} onTamam={onKapat} /> : null}
    </Modal>
  );
}

function KagitKayitFormu({ formlar, onTamam }: { formlar: FormTanimi[]; onTamam: () => void }) {
  const ogrenciler = useDanismanOgrencileri();
  const olustur = useBasvuruOlustur();
  const toast = useToast();
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [formId, setFormId] = useState('');
  const [kanal, setKanal] = useState<BasvuruKanali>('kagit');
  const [degerler, setDegerler] = useState<FormDegerleri>({});
  const [ekler, setEkler] = useState<{ ekId: string; dosya: Dosya }[]>([]);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const form = formlar.find((f) => f.id === formId);
  const secilebilir = formlar.filter((f) => f.yontem === 'basvuru' && !f.gizli);

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    const temiz = form ? degerleriTemizle(form.alanlar, degerler) : {};
    const h: Record<string, string> = {};
    if (!ogrenciNo) h.ogrenci = 'Öğrenci seç.';
    if (!form) h.form = 'Form seç.';
    else Object.assign(h, degerleriDogrula(form, temiz));
    if (!ekler.some((x) => x.ekId === KAGIT_DILEKCE_EKI)) h[`ek:${KAGIT_DILEKCE_EKI}`] = 'Dilekçenin taranmış halini yükle.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    try {
      const b = await olustur.mutateAsync({ formId, ogrenciNo, kanal, degerler: temiz, ekler: ekler.map((x) => ({ ekId: x.ekId, dosyaId: x.dosya.id })) });
      toast(`${b.no} kaydedildi`);
      onTamam();
    } catch (err) { toast(hataMesaji(err), 'hata'); }
  };

  const ekEkle = (ekId: string) => (dosya: Dosya) => setEkler((l) => [...l.filter((x) => x.ekId !== ekId), { ekId, dosya }]);
  const ekKaldir = (id: string) => setEkler((l) => l.filter((x) => x.dosya.id !== id));
  const dosyalari = (ekId: string) => ekler.filter((x) => x.ekId === ekId).map((x) => x.dosya);

  return (
    <form className="kagit-kayit" onSubmit={gonder} noValidate>
      <NotKutusu ikon="bilgi">Geçiş döneminde elden ya da e-postayla gelen dilekçeyi tarayıp burada kaydet; başvuru öğrencinin profiline düşer ve aynı onay zincirinden geçer.</NotKutusu>
      <div className="kagit-kayit__ust">
        <div className="alan">
          <label htmlFor="kk-ogrenci">Öğrenci</label>
          <select id="kk-ogrenci" className="secim" value={ogrenciNo} onChange={(e) => setOgrenciNo(e.target.value)} aria-invalid={!!hatalar.ogrenci}>
            <option value="">Seç…</option>
            {ogrenciler.data?.map((o) => <option key={o.no} value={o.no}>{o.ad} · {o.no}</option>)}
          </select>
          {hatalar.ogrenci ? <span className="alan__hata">{hatalar.ogrenci}</span> : null}
        </div>
        <div className="alan">
          <label htmlFor="kk-form">Form</label>
          <select id="kk-form" className="secim" value={formId} onChange={(e) => { setFormId(e.target.value); setDegerler({}); setHatalar({}); }} aria-invalid={!!hatalar.form}>
            <option value="">Seç…</option>
            {secilebilir.map((f) => <option key={f.id} value={f.id}>{f.ad}</option>)}
          </select>
          {hatalar.form ? <span className="alan__hata">{hatalar.form}</span> : null}
        </div>
        <div className="alan">
          <span className="alan__etiket" id="kk-kanal">Nasıl geldi?</span>
          <div className="secenek-grup" role="radiogroup" aria-labelledby="kk-kanal">
            {(['kagit', 'eposta'] as const).map((k) => (
              <label className="secenek" key={k}><input type="radio" name="kanal" checked={kanal === k} onChange={() => setKanal(k)} /><span>{k === 'kagit' ? 'Elden (kâğıt)' : 'E-posta'}</span></label>
            ))}
          </div>
        </div>
      </div>

      <EkYukleyici ek={{ id: KAGIT_DILEKCE_EKI, ad: 'Taranmış dilekçe', zorunlu: true, aciklama: 'Öğrencinin imzalı dilekçesinin PDF ya da fotoğrafı.' }}
        dosyalar={dosyalari(KAGIT_DILEKCE_EKI)} onEkle={ekEkle(KAGIT_DILEKCE_EKI)} onKaldir={ekKaldir} hata={hatalar[`ek:${KAGIT_DILEKCE_EKI}`]} />

      {form ? (
        <>
          <h3 className="form-bolum">Dilekçedeki bilgiler</h3>
          <FormAlanlari onek="kk" alanlar={form.alanlar} degerler={degerler} hatalar={hatalar}
            onDegis={(id, v) => setDegerler((d) => ({ ...d, [id]: v }))} />
          {form.ekler.map((ek) => (
            <EkYukleyici key={ek.id} ek={{ ...ek, zorunlu: false }} dosyalar={dosyalari(ek.id)} onEkle={ekEkle(ek.id)} onKaldir={ekKaldir} />
          ))}
        </>
      ) : null}

      <div className="form-alt">
        <button type="button" className="btn btn--cizgi" onClick={onTamam}>Vazgeç</button>
        <button type="submit" className="btn btn--mavi" disabled={olustur.isPending}><Ikon ad="onay" /> {olustur.isPending ? 'Kaydediliyor…' : 'Kaydet ve onaya gönder'}</button>
      </div>
    </form>
  );
}
