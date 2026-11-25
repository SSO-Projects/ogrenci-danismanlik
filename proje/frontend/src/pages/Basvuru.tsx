// "Başvuru Yap": öğrencinin resmî işlemleri için tek kapı.
//  /basvuru            → form kataloğu (gruplu, aranabilir) + "dilekçesi olmayan sorun" için talep
//  /basvuru/:formId    → dijital form: OBİS bilgileri hazır, alanlar, ekler, onay zinciri
//  /basvuru/:formId?duzelt=BSV-… → iade edilen başvuruyu düzeltip yeniden gönderme
// İşlem zaten başka bir resmî sistemde dijitalse (OBİS onayı, e-Devlet belgesi) form
// açılmaz; öğrenci o sisteme yönlendirilir. Aynı veri iki yerde girilmez.

import { useDeferredValue, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ondalik } from '@/core/format';
import { normallestir } from '@/core/metin';
import { degerleriDogrula, eksikEkler, sonTarihHesapla } from '@/domain/form';
import type { Basvuru, Dosya, FormDegerleri, FormTanimi, Oturum } from '@/domain/tipler';
import { FORM_GRUPLARI } from '@/data/formlar';
import { STATULER, statuKapaliMi } from '@/domain/yonetim';
import { useBasvuru, useBasvuruGuncelle, useBasvuruOlustur, useFormlar, useOturum } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { DisBaglanti } from '@/components/Baglantilar';
import { useToast } from '@/components/Toast';
import { BasariIllus } from '@/components/Illustrasyonlar';
import { EkYukleyici, FormAlanlari, OnayZinciri, SureNotu, degerleriTemizle } from '@/components/BasvuruParcalari';

export default function Basvuru() {
  const { formId } = useParams();
  const formlar = useFormlar();
  const form = formlar.data?.find((f) => f.id === formId);
  return (
    <>
      <SayfaBasligi
        baslik={form?.ad ?? 'Başvuru Yap'}
        kirinti={form ? 'Başvuru Yap / ' + form.ad : 'Başvuru Yap'}
        aciklama={form?.ozet ?? 'Fakültelerin kâğıt dilekçeleri artık burada. Formu doldur, belgeni yükle; ıslak imza yerine onaylar sistemden verilsin.'}
      />
      <div className="kap sayfa-govde">
        {formlar.error ? <HataKutusu hata={formlar.error} />
          : !formlar.data ? <div className="kart"><Iskelet satir={6} /></div>
          : formId ? (form ? <RolKapisi rol="ogrenci"><FormSayfasi form={form} /></RolKapisi> : <HataKutusu hata={new Error('Böyle bir form yok.')} />)
          : <Katalog formlar={formlar.data} />}
      </div>
    </>
  );
}

// ---------- Katalog ----------

function Katalog({ formlar }: { formlar: FormTanimi[] }) {
  const [arama, setArama] = useState('');
  const q = normallestir(useDeferredValue(arama));
  const eslesen = formlar.filter((f) => !q || normallestir(`${f.ad} ${f.ozet} ${f.grup} ${f.kaynakFormlar.map((k) => k.ad).join(' ')}`).includes(q));
  const kagitSayisi = formlar.reduce((a, f) => a + f.kaynakFormlar.length, 0);

  return (
    <>
      <div className="katalog-ust">
        <div className="katalog-ara">
          <Ikon ad="ara" />
          <label className="gizli-metin" htmlFor="form-ara">Form ara</label>
          <input id="form-ara" type="search" className="girdi" placeholder="Ara: kayıt dondurma, mazeret, staj, harç iadesi…" value={arama} onChange={(e) => setArama(e.target.value)} />
        </div>
        <p className="katalog-ozet"><b>{formlar.filter((f) => f.yontem === 'basvuru').length} dijital başvuru</b>, {kagitSayisi} kâğıt formun yerini alıyor.</p>
      </div>

      <Link className="talep-bant" to="/talep">
        <span className="ikon-kutu ikon-kutu--sari"><Ikon ad="mesaj" /></span>
        <span><b>Aradığın işlem listede yok mu ya da önce danışmak mı istiyorsun?</b><small>Danışmanlık talebi aç; konuya göre doğru birime yönlendirilsin.</small></span>
        <Ikon ad="ok" />
      </Link>

      {FORM_GRUPLARI.map((g) => {
        const liste = eslesen.filter((f) => f.grup === g);
        if (!liste.length) return null;
        return (
          <section key={g} className="form-grubu" aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className="form-grubu__baslik">{g}</h2>
            <div className="form-izgara">{liste.map((f) => <FormKarti key={f.id} f={f} />)}</div>
          </section>
        );
      })}
      {!eslesen.length ? <NotKutusu>"{arama}" için form bulunamadı. <Link to={`/talep?q=${encodeURIComponent(arama)}`}>Talep olarak yaz</Link>.</NotKutusu> : null}
    </>
  );
}

function FormKarti({ f }: { f: FormTanimi }) {
  const icerik = (
    <>
      <span className="form-kart__ust">
        {f.yontem === 'harici' ? <Rozet ton="notr" duz>Başka sistemde</Rozet> : <Rozet ton="bilgi" duz>Dijital başvuru</Rozet>}
        {f.gizli ? <Rozet ton="mor" duz>Gizli</Rozet> : null}
      </span>
      <b>{f.ad}</b>
      <small>{f.ozet}</small>
      <span className="form-kart__alt">
        {f.yontem === 'basvuru' ? <span><Ikon ad="kisiler" />{f.onayZinciri.length} onay</span> : <span><Ikon ad="dis" />Resmî sisteme git</span>}
        {f.kaynakFormlar.length ? <span><Ikon ad="dosya" />{f.kaynakFormlar.length} kâğıt formun yerine</span> : null}
      </span>
    </>
  );
  return <Link className="form-kart" to={`/basvuru/${f.id}`}>{icerik}</Link>;
}

// ---------- Form ----------

const taslakAnahtari = (id: string) => `odm:basvuru-taslak:${id}`;
interface Taslak { degerler: FormDegerleri; ekler: { ekId: string; dosya: Dosya }[] }

function FormSayfasi({ form }: { form: FormTanimi }) {
  const [params] = useSearchParams();
  const duzeltNo = params.get('duzelt');
  const oturum = useOturum();
  const duzeltilen = useBasvuru(duzeltNo);
  // Başarı ekranı burada tutulur: gönderimden sonra başvuru yeniden çekilir ve durumu
  // "onayda" olur; ekran aşağıdaki "düzeltme beklemiyor" denetimine takılmamalı.
  const [sonuc, setSonuc] = useState<Basvuru | null>(null);

  if (sonuc) return <BasariEkrani b={sonuc} duzeltme={!!duzeltNo} />;
  if (form.yontem === 'harici') return <HariciForm form={form} />;
  if (!oturum.data) return <div className="kart"><Iskelet satir={6} /></div>;
  if (oturum.data.rol === 'ogrenci' && statuKapaliMi(oturum.data.ogrenci?.statu)) {
    return <NotKutusu tur="bilgi" ikon="kilit">Kaydın kapalı görünüyor ({STATULER[oturum.data.ogrenci!.statu!].ad}); bu sistemden yeni başvuru yapamazsın. Mezuniyet ve ilişik kesme işlemleri için Öğrenci İşleri'ne başvur.</NotKutusu>;
  }
  if (duzeltNo) {
    if (duzeltilen.error) return <HataKutusu hata={duzeltilen.error} />;
    if (!duzeltilen.data) return <div className="kart"><Iskelet satir={6} /></div>;
    if (duzeltilen.data.durum !== 'duzeltme') return <NotKutusu>Bu başvuru düzeltme beklemiyor. <Link to={`/basvurular/${duzeltNo}`}>Başvuruya dön</Link></NotKutusu>;
  }
  return <BasvuruFormu key={duzeltNo ?? form.id} form={form} oturum={oturum.data} duzeltilen={duzeltilen.data} onTamam={setSonuc} />;
}

function HariciForm({ form }: { form: FormTanimi }) {
  return (
    <div className="iki-sutun">
      <div className="kart"><div className="kart__govde harici">
        <span className="ikon-kutu ikon-kutu--sari"><Ikon ad="dis" /></span>
        <h2>Bu işlem için ayrıca form doldurmana gerek yok</h2>
        <p>{form.hariciNot}</p>
        <div className="sonuc-aksiyon">
          {form.hariciUrl ? <DisBaglanti url={form.hariciUrl} className="btn btn--mavi">Resmî sisteme git <Ikon ad="dis" /></DisBaglanti> : null}
          <Link className="btn btn--cizgi" to="/talep">Yine de danışmana sor</Link>
        </div>
      </div></div>
      <aside className="yapiskan"><KaynakFormlar form={form} /></aside>
    </div>
  );
}

function BasvuruFormu({ form, oturum, duzeltilen, onTamam }: { form: FormTanimi; oturum: Oturum; duzeltilen?: Basvuru; onTamam: (b: Basvuru) => void }) {
  const toast = useToast();
  const olustur = useBasvuruOlustur();
  const guncelle = useBasvuruGuncelle(duzeltilen?.no ?? '');
  const [gonderildi, setGonderildi] = useState(false);
  const [taslak, setTaslak] = useState<Taslak>(() => {
    if (duzeltilen) return { degerler: duzeltilen.degerler, ekler: duzeltilen.ekler };
    try { return JSON.parse(sessionStorage.getItem(taslakAnahtari(form.id)) ?? '') as Taslak; } catch { return { degerler: {}, ekler: [] }; }
  });
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [kvkk, setKvkk] = useState(false);
  // ÇAP / yan dal öğrencisi: dilekçe hangi programla ilgili? Danışman adımı o programın danışmanına gider.
  const [program, setProgram] = useState('');
  // Yalnızca başarısız gönderimde ilk hatalı alana odaklanılır; yazarken hata silinince odak yerinde kalır.
  const [odakTuru, setOdakTuru] = useState(0);

  // Gönderilmemiş taslak sekme kapanana kadar korunur (yüklenen dosya kimlikleri dahil).
  useEffect(() => {
    if (duzeltilen || gonderildi) return;
    try { sessionStorage.setItem(taslakAnahtari(form.id), JSON.stringify(taslak)); } catch { /* yok say */ }
  }, [taslak, form.id, duzeltilen, gonderildi]);
  useEffect(() => { if (odakTuru) document.querySelector<HTMLElement>('.basvuru-formu [aria-invalid="true"]')?.focus(); }, [odakTuru]);

  const temiz = useMemo(() => degerleriTemizle(form.alanlar, taslak.degerler), [form.alanlar, taslak.degerler]);
  const sonTarih = sonTarihHesapla(form, temiz);
  const o = oturum.ogrenci!;
  const kosulTutmuyor = form.kosul && o.gano < form.kosul.ganoEnAz;
  const gonderiliyor = olustur.isPending || guncelle.isPending;

  const degis = (id: string, deger: string | string[]) => {
    setTaslak((t) => ({ ...t, degerler: { ...t.degerler, [id]: deger } }));
    setHatalar((h) => { const { [id]: _s, ...kalan } = h; void _s; return kalan; });
  };

  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    const h = degerleriDogrula(form, temiz);
    for (const ad of eksikEkler(form, taslak.ekler.map((x) => x.ekId), 'sistem')) {
      const ek = form.ekler.find((x) => x.ad === ad);
      if (ek) h[`ek:${ek.id}`] = `${ad} yüklenmeli.`;
    }
    if (!kvkk) h.kvkk = 'Göndermek için onay kutusunu işaretlemelisin.';
    setHatalar(h);
    if (Object.keys(h).length) { setOdakTuru((n) => n + 1); return; }
    const girdi = { degerler: temiz, ekler: taslak.ekler.map((x) => ({ ekId: x.ekId, dosyaId: x.dosya.id })) };
    try {
      const b = duzeltilen ? await guncelle.mutateAsync(girdi) : await olustur.mutateAsync({ formId: form.id, ...girdi, ...(program ? { program } : {}) });
      setGonderildi(true);
      try { sessionStorage.removeItem(taslakAnahtari(form.id)); } catch { /* yok say */ }
      onTamam(b);
      window.scrollTo({ top: 0 });
    } catch (err) { toast(hataMesaji(err), 'hata'); }
  };

  return (
    <div className="iki-sutun">
      <form className="kart basvuru-formu" onSubmit={gonder} noValidate>
        <div className="kart__govde">
          {duzeltilen ? (
            <NotKutusu tur="sari" ikon="donus" style={{ marginBottom: 20 }}>
              <b>Düzeltme istendi:</b> {duzeltilen.adimlar.find((a) => a.durum === 'iade')?.karar?.not}
            </NotKutusu>
          ) : null}

          <fieldset className="obis-kutu">
            <legend><Ikon ad="ekran" /> OBİS'ten gelen bilgiler</legend>
            <dl>
              <div><dt>Ad Soyad</dt><dd>{o.ad}</dd></div>
              <div><dt>Öğrenci No</dt><dd>{o.no}</dd></div>
              <div><dt>Bölüm / Sınıf</dt><dd>{o.bolum} · {o.sinif}. sınıf</dd></div>
              <div><dt>GANO</dt><dd>{ondalik(o.gano)}</dd></div>
              <div><dt>Danışman</dt><dd>{oturum.danisman?.ad ?? 'Atanmamış'}</dd></div>
            </dl>
            <p>Bu bilgileri tekrar yazmana gerek yok; dilekçeye otomatik eklenir.</p>
          </fieldset>

          {!duzeltilen && o.ekDanismanlar?.length ? (
            <div className="alan">
              <label htmlFor="b-program">Dilekçe hangi programınla ilgili?</label>
              <select id="b-program" className="secim" value={program} onChange={(e) => setProgram(e.target.value)}>
                <option value="">Ana program: {o.bolum}</option>
                {o.ekDanismanlar.map((e) => <option key={e.program} value={e.program}>{e.tur === 'cap' ? 'Çift ana dal' : 'Yan dal'}: {e.program}</option>)}
              </select>
              <span className="alan__ipucu">Seçtiğin programın danışmanı onaylar. Ana programla ilgili dilekçelerde değiştirme.</span>
            </div>
          ) : null}

          {kosulTutmuyor ? (
            <NotKutusu tur="tehlike" ikon="uyari" style={{ marginBottom: 16 }}>
              <b>Koşul:</b> {form.kosul!.metin} OBİS'teki GANO'n {ondalik(o.gano)}. Başvurabilirsin ama büyük olasılıkla kabul edilmez; önce danışmanınla konuş.
            </NotKutusu>
          ) : null}

          <h2 className="form-bolum">Başvuru bilgileri</h2>
          <FormAlanlari alanlar={form.alanlar} degerler={taslak.degerler} hatalar={hatalar} onDegis={degis} />
          <SureNotu sonTarih={sonTarih} />

          {form.ekler.length ? (
            <>
              <h2 className="form-bolum">Belgeler</h2>
              <p className="soluk-metin">PDF, JPG ya da PNG · en fazla 10 MB. Islak imzalı aslı yerine taranmış ya da fotoğraflanmış kopyası yeterli.</p>
              {form.ekler.map((ek) => (
                <EkYukleyici key={ek.id} ek={ek}
                  dosyalar={taslak.ekler.filter((x) => x.ekId === ek.id).map((x) => x.dosya)}
                  hata={hatalar[`ek:${ek.id}`]}
                  onEkle={(dosya) => { setTaslak((t) => ({ ...t, ekler: [...t.ekler.filter((x) => x.ekId !== ek.id), { ekId: ek.id, dosya }] })); setHatalar((h) => { const { [`ek:${ek.id}`]: _s, ...k } = h; void _s; return k; }); }}
                  onKaldir={(id) => setTaslak((t) => ({ ...t, ekler: t.ekler.filter((x) => x.dosya.id !== id) }))} />
              ))}
            </>
          ) : null}

          <label className="onay" style={{ marginTop: 20 }}>
            <input type="checkbox" checked={kvkk} onChange={(e) => { setKvkk(e.target.checked); setHatalar(({ kvkk: _k, ...h }) => { void _k; return h; }); }}
              aria-invalid={!!hatalar.kvkk} />
            <span>Bilgilerin doğru olduğunu beyan ediyorum; başvurumun değerlendirilmesi için kişisel verilerimin onay zincirindeki makamlarla paylaşılmasını kabul ediyorum.</span>
          </label>
          {hatalar.kvkk ? <span className="alan__hata">{hatalar.kvkk}</span> : null}

          <div className="form-alt">
            <Link className="btn btn--cizgi" to={duzeltilen ? `/basvurular/${duzeltilen.no}` : '/basvuru'}><Ikon ad="sol" /> Vazgeç</Link>
            <button type="submit" className="btn btn--sari" disabled={gonderiliyor}>
              <Ikon ad="gonder" /> {gonderiliyor ? 'Gönderiliyor…' : duzeltilen ? 'Düzeltip yeniden gönder' : 'Başvuruyu gönder'}
            </button>
          </div>
        </div>
      </form>
      <aside className="yapiskan">
        <div className="kart">
          <div className="kart__bas"><h3>Kimler onaylayacak?</h3></div>
          <div className="kart__govde">
            <OnayZinciri adimlar={form.onayZinciri.map((a) => ({ ...a, durum: 'sirada' as const }))} kucuk />
            <p className="soluk-metin" style={{ marginTop: 12 }}>Islak imza ve kaşe yerine her makam onayını sistemden verir. Başvurunun nerede olduğunu İşlerim'den izlersin.</p>
            {form.sure ? <p className="sure-kurali"><Ikon ad="saat" />{form.sure.metin}</p> : null}
            {form.dayanak ? <p className="dayanak"><b>Dayanak:</b> {form.dayanak}</p> : null}
          </div>
        </div>
        <KaynakFormlar form={form} />
      </aside>
    </div>
  );
}

// Hangi fakültenin hangi kâğıt formunun yerine geçtiği — belgeler/katalog.json'dan.
function KaynakFormlar({ form }: { form: FormTanimi }) {
  if (!form.kaynakFormlar.length) return null;
  return (
    <details className="kart kaynak-formlar">
      <summary><Ikon ad="dosya" /> {form.kaynakFormlar.length} kâğıt formun yerine geçer <Ikon ad="asagi" className="ikon ok" /></summary>
      <ul>
        {form.kaynakFormlar.map((k) => (
          <li key={`${k.birim}-${k.ad}`}>
            <DisBaglanti url={k.url}>{k.kod ? `${k.kod} ` : ''}{k.ad}</DisBaglanti>
            <small>{k.birim}{k.danismanImzasi ? ' · danışman imzası istiyordu' : ''}</small>
          </li>
        ))}
      </ul>
    </details>
  );
}

function BasariEkrani({ b, duzeltme }: { b: Basvuru; duzeltme: boolean }) {
  const ilk = b.adimlar.find((a) => a.durum === 'bekliyor');
  return (
    <div className="kart"><div className="basari-ekrani">
      <BasariIllus className="basari-ekrani__gorsel" />
      <h2>{duzeltme ? 'Başvurun yeniden gönderildi' : 'Başvurun alındı'}</h2>
      <p>Başvuru numaran:</p>
      <div className="talep-no">{b.no}</div>
      <p style={{ maxWidth: '54ch', marginInline: 'auto' }}>
        Başvurun <b>{ilk?.ad}</b> onayında. Her onay ya da iade sonrası durumunu İşlerim'den görürsün.
        Kâğıt çıktı gerekmez; gerekirse dilekçeyi PDF olarak indirebilirsin.
      </p>
      <div className="sonuc-aksiyon" style={{ justifyContent: 'center' }}>
        <Link className="btn btn--mavi" to={`/basvurular/${b.no}`}>Başvurumu görüntüle</Link>
        <Link className="btn btn--cizgi" to="/islerim">İşlerime git</Link>
      </div>
    </div></div>
  );
}
