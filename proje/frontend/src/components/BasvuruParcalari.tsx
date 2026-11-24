// Dijital başvuru ekranlarında (form doldurma, başvuru ayrıntısı, profil, danışman
// paneli, kâğıt belge kaydı) ortak kullanılan parçalar.

import { useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { tarih, tarihSaat } from '@/core/format';
import { dilekceHtml } from '@/core/dilekce';
import { basvuruZip, basvurularCsv, indir, paketJson, tarihliAd } from '@/core/disaAktar';
import {
  ADIM_DURUMLARI, BASVURU_DURUMLARI, DOSYA_EN_FAZLA, DOSYA_TURLERI, aktifAdim, satirlaraBol, sureUyarisi,
} from '@/domain/form';
import type { Basvuru, BasvuruEki, Dosya, FormAlani, FormDegerleri, FormEki, FormTanimi, OnayAdimi } from '@/domain/tipler';
import { api } from '@/services/api';
import { hataMesaji } from '@/services/hata';
import { useDosyaYukle } from '@/hooks/sorgular';
import { Ikon } from './Ikon';
import { NotKutusu, Rozet } from './GeriBildirim';
import { useToast } from './Toast';

export const BasvuruDurumRozeti = ({ b }: { b: Pick<Basvuru, 'durum'> }) =>
  <Rozet ton={BASVURU_DURUMLARI[b.durum].ton}>{BASVURU_DURUMLARI[b.durum].ad}</Rozet>;

export const boyutMetni = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB`);

// ---------- Alanlar ----------

interface AlanlarOzellik {
  alanlar: FormAlani[];
  degerler: FormDegerleri;
  hatalar: Record<string, string>;
  onDegis: (id: string, deger: string | string[]) => void;
  onek?: string; // aynı sayfada iki form olursa id çakışmasın
}

export function FormAlanlari({ alanlar, degerler, hatalar, onDegis, onek = 'f' }: AlanlarOzellik) {
  return (
    <>
      {alanlar.map((a) => {
        const id = `${onek}-${a.id}`;
        const hata = hatalar[a.id];
        const v = degerler[a.id];
        const ortak = { id, 'aria-invalid': !!hata, 'aria-describedby': `${id}-ipucu ${id}-hata` };
        let girdi: ReactNode;
        switch (a.tur) {
          case 'uzunMetin':
            girdi = <textarea className="metin-alani" maxLength={3000} value={typeof v === 'string' ? v : ''} onChange={(e) => onDegis(a.id, e.target.value)} {...ortak} />;
            break;
          case 'dersler':
            // Satırlar kullanıcı yazarken bölünmez; boş satır yazılabilsin diye ham metin tutulur.
            girdi = <textarea className="metin-alani metin-alani--kisa" value={Array.isArray(v) ? v.join('\n') : (v ?? '')}
              onChange={(e) => onDegis(a.id, e.target.value.split('\n'))} placeholder={'BİL301 Veri Tabanı Sistemleri\nMAT201 Olasılık ve İstatistik'} {...ortak} />;
            break;
          case 'secim':
            girdi = (
              <select className="secim" value={typeof v === 'string' ? v : ''} onChange={(e) => onDegis(a.id, e.target.value)} {...ortak}>
                <option value="">Seç…</option>
                {a.secenekler?.map((s) => <option key={s}>{s}</option>)}
              </select>
            );
            break;
          default:
            girdi = <input className="girdi" maxLength={a.tur === 'iban' ? 34 : 200}
              type={a.tur === 'tarih' ? 'date' : 'text'} inputMode={a.tur === 'sayi' ? 'decimal' : undefined}
              placeholder={a.tur === 'iban' ? 'TR00 0000 0000 0000 0000 0000 00' : undefined} autoComplete="off"
              value={typeof v === 'string' ? v : ''} onChange={(e) => onDegis(a.id, e.target.value)} {...ortak} />;
        }
        return (
          <div className="alan" key={a.id}>
            <label htmlFor={id}>{a.etiket}{a.zorunlu ? null : <span className="istege-bagli"> (isteğe bağlı)</span>}</label>
            {girdi}
            {a.ipucu || a.enFazla ? <span className="alan__ipucu" id={`${id}-ipucu`}>{a.ipucu}{a.enFazla ? ` En fazla ${a.enFazla} satır.` : ''}</span> : null}
            {hata ? <span className="alan__hata" id={`${id}-hata`}>{hata}</span> : null}
          </div>
        );
      })}
    </>
  );
}

// Arayüzdeki ham değerleri gönderilecek biçime getirir: ders satırları kırpılır, boşlar atılır.
export function degerleriTemizle(alanlar: FormAlani[], degerler: FormDegerleri): FormDegerleri {
  const sonuc: FormDegerleri = {};
  for (const a of alanlar) {
    const v = degerler[a.id];
    if (v == null) continue;
    if (a.tur === 'dersler') { const l = satirlaraBol((Array.isArray(v) ? v : [v]).join('\n')); if (l.length) sonuc[a.id] = l; }
    else if (typeof v === 'string' && v.trim()) sonuc[a.id] = a.tur === 'iban' ? v.replace(/\s+/g, '').toUpperCase() : v.trim();
  }
  return sonuc;
}

// ---------- Ek yükleme ----------
// Dosya seçilince hemen sunucuya yüklenir (multipart); başvuruya yalnızca kimliği eklenir.
// Böylece büyük dosyalar form gönderimini bekletmez ve yarıda kalan yükleme formu bozmaz.

interface EkYukleyiciOzellik {
  ek: FormEki;
  dosyalar: Dosya[];
  onEkle: (d: Dosya) => void;
  onKaldir: (id: string) => void;
  hata?: string;
  coklu?: boolean;
}

export function EkYukleyici({ ek, dosyalar, onEkle, onKaldir, hata, coklu = false }: EkYukleyiciOzellik) {
  const id = useId();
  const yukle = useDosyaYukle();
  const toast = useToast();
  const girdi = useRef<HTMLInputElement>(null);
  const [yukleniyor, setYukleniyor] = useState(0);

  const sec = async (e: ChangeEvent<HTMLInputElement>) => {
    const secilen = [...(e.target.files ?? [])];
    e.target.value = '';
    for (const f of secilen) {
      if (f.size > DOSYA_EN_FAZLA) { toast(`${f.name}: 10 MB'tan büyük`, 'hata'); continue; }
      if (!DOSYA_TURLERI.includes(f.type)) { toast(`${f.name}: yalnızca PDF, JPG ve PNG`, 'hata'); continue; }
      setYukleniyor((n) => n + 1);
      try { onEkle(await yukle.mutateAsync(f)); }
      catch (err) { toast(hataMesaji(err), 'hata'); }
      finally { setYukleniyor((n) => n - 1); }
    }
  };

  const doldu = !coklu && dosyalar.length > 0;
  return (
    <div className={`ek-satir${hata ? ' ek-satir--hata' : ''}`}>
      <div className="ek-satir__bas">
        <Ikon ad="dosya" />
        <div>
          <b>{ek.ad}</b> {ek.zorunlu ? <Rozet ton="sari" duz>Zorunlu</Rozet> : <span className="istege-bagli">isteğe bağlı</span>}
          {ek.aciklama ? <small>{ek.aciklama}</small> : null}
        </div>
        {!doldu ? (
          <>
            <input ref={girdi} id={id} type="file" className="gizli-metin" accept=".pdf,.jpg,.jpeg,.png" multiple={coklu} onChange={sec} aria-label={`${ek.ad} yükle`} />
            <button type="button" className="btn btn--cizgi btn--sm" onClick={() => girdi.current?.click()} disabled={yukleniyor > 0}>
              <Ikon ad="atac" /> {yukleniyor ? 'Yükleniyor…' : 'Dosya seç'}
            </button>
          </>
        ) : null}
      </div>
      {dosyalar.length ? (
        <ul className="ek-liste">
          {dosyalar.map((d) => (
            <li key={d.id}><Ikon ad="tik" />{d.ad} <small>({boyutMetni(d.boyut)})</small>
              <button type="button" onClick={() => onKaldir(d.id)} aria-label={`${d.ad} dosyasını kaldır`}>Kaldır</button></li>
          ))}
        </ul>
      ) : null}
      {hata ? <span className="alan__hata">{hata}</span> : null}
    </div>
  );
}

// ---------- Onay zinciri ----------

export function OnayZinciri({ adimlar, kucuk = false }: { adimlar: Pick<OnayAdimi, 'ad' | 'rol' | 'durum' | 'karar'>[]; kucuk?: boolean }) {
  return (
    <ol className={`onay-zinciri${kucuk ? ' onay-zinciri--kucuk' : ''}`} aria-label="Onay zinciri">
      {adimlar.map((a, i) => (
        <li key={i} data-durum={a.durum} aria-current={a.durum === 'bekliyor' ? 'step' : undefined}>
          <span className="onay-zinciri__nokta" aria-hidden="true">
            {a.durum === 'onaylandi' ? <Ikon ad="tik" /> : a.durum === 'reddedildi' ? <Ikon ad="kapat" /> : a.durum === 'iade' ? <Ikon ad="donus" /> : i + 1}
          </span>
          <div className="onay-zinciri__govde">
            <b>{a.ad}</b>
            {!kucuk ? <Rozet ton={ADIM_DURUMLARI[a.durum].ton} duz>{ADIM_DURUMLARI[a.durum].ad}</Rozet> : null}
            {a.karar ? (
              <small>{a.karar.yazar} · {tarihSaat(a.karar.zaman)}{a.karar.kararNo ? ` · Karar ${a.karar.kararNo}` : ''}{a.karar.not ? <q>{a.karar.not}</q> : null}</small>
            ) : a.rol === 'birim' && !kucuk ? <small>Birim kararı</small> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

// ---------- Dosya indirme ----------

export async function dosyaIndir(d: Pick<Dosya, 'id' | 'ad'>) {
  indir(await api.dosyaIndir(d.id), d.ad);
}

export function EkListesi({ ekler, form }: { ekler: BasvuruEki[]; form?: FormTanimi }) {
  const toast = useToast();
  if (!ekler.length) return <p className="soluk-metin">Ek yok.</p>;
  const ekAdi = (id: string) => form?.ekler.find((e) => e.id === id)?.ad ?? (id === 'dilekce' ? 'Taranmış dilekçe' : 'Ek belge');
  return (
    <ul className="dosya-liste">
      {ekler.map((e) => (
        <li key={e.dosya.id}>
          <span className="ikon-kutu"><Ikon ad="dosya" /></span>
          <div><b>{e.dosya.ad}</b><small>{ekAdi(e.ekId)} · {boyutMetni(e.dosya.boyut)} · {tarih(e.dosya.yukleme)}</small></div>
          <button type="button" className="btn btn--cizgi btn--sm" onClick={() => dosyaIndir(e.dosya).catch((x) => toast(hataMesaji(x), 'hata'))}
            aria-label={`${e.dosya.ad} indir`}><Ikon ad="asagi" /> İndir</button>
        </li>
      ))}
    </ul>
  );
}

// ---------- Dışa aktarım ----------

export function dilekceYazdir(html: string) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  f.srcdoc = html;
  f.onload = () => {
    f.contentWindow?.focus();
    f.contentWindow?.print();
    setTimeout(() => f.remove(), 1000);
  };
  document.body.append(f);
}

// Seçili başvuru listesi için CSV / JSON / ZIP. `menu` ile tek "İndir" düğmesinin altında açılır. Tek başvuruda dosya adı başvuru numarasıdır.
export function DisaAktarDugmeleri({ liste, formlar, adOneki = 'basvurular', menu = false }: { liste: Basvuru[]; formlar: FormTanimi[]; adOneki?: string; menu?: boolean }) {
  const toast = useToast();
  const [zipHazirlaniyor, setZip] = useState(false);
  const tek = liste.length === 1 ? liste[0]!.no : null;
  const ad = (uzanti: string) => (tek ? `${tek}.${uzanti}` : tarihliAd(adOneki, uzanti));
  const bos = liste.length === 0;

  const zip = async () => {
    setZip(true);
    try {
      indir(await basvuruZip(liste, formlar, api.dosyaIndir), ad('zip'));
      toast(`${liste.length} başvuru ve ekleri ZIP olarak indirildi`);
    } catch (e) { toast(hataMesaji(e), 'hata'); }
    finally { setZip(false); }
  };

  const dugmeler = (
    <>
      <button type="button" className="btn btn--cizgi btn--sm" disabled={bos || zipHazirlaniyor} onClick={zip}>
        <Ikon ad="katman" /> {zipHazirlaniyor ? 'Hazırlanıyor…' : 'ZIP (ekleriyle)'}
      </button>
      <button type="button" className="btn btn--cizgi btn--sm" disabled={bos} onClick={() => indir(basvurularCsv(liste, formlar), ad('csv'), 'text/csv;charset=utf-8')}>
        <Ikon ad="izgara" /> Excel (CSV)
      </button>
      <button type="button" className="btn btn--cizgi btn--sm" disabled={bos} onClick={() => indir(paketJson(liste), ad('json'), 'application/json')}>
        <Ikon ad="dosya" /> JSON
      </button>
    </>
  );
  if (!menu) return <div className="disa-aktar" role="group" aria-label="Dışa aktar">{dugmeler}</div>;
  return (
    <details className="acilir">
      <summary className="btn btn--cizgi btn--sm"><Ikon ad="asagi" /> İndir</summary>
      <div className="acilir__menu" role="group" aria-label="Dışa aktar"
        onClick={(e) => { if ((e.target as HTMLElement).closest('button')) (e.currentTarget.parentElement as HTMLDetailsElement).open = false; }}>{dugmeler}</div>
    </details>
  );
}

export function DilekceDugmeleri({ b, form }: { b: Basvuru; form?: FormTanimi }) {
  return (
    <button type="button" className="btn btn--mavi btn--sm" onClick={() => dilekceYazdir(dilekceHtml(b, form))}>
      <Ikon ad="dosya" /> Yazdır / PDF
    </button>
  );
}

// ---------- Liste satırı ----------

export function BasvuruSatiri({ b, ogrenciGoster = false }: { b: Basvuru; ogrenciGoster?: boolean }) {
  const adim = aktifAdim(b);
  return (
    <Link className="basvuru-satir" to={`/basvurular/${b.no}`}>
      <div className="basvuru-satir__ana">
        <span className="basvuru-satir__no">{b.no}</span>
        <b>{b.formAd}</b>
        {ogrenciGoster ? <small>{b.ogrenci.ad} · {b.ogrenci.no}</small> : null}
      </div>
      <div className="basvuru-satir__durum">
        <BasvuruDurumRozeti b={b} />
        {adim && b.durum === 'onayda' ? <small>{adim.ad} onayında</small> : null}
        {b.durum === 'duzeltme' ? <small>{ogrenciGoster ? 'Öğrenci düzeltiyor' : 'Senden düzeltme bekleniyor'}</small> : null}
      </div>
      <Ikon ad="sag" className="ikon basvuru-satir__ok" />
    </Link>
  );
}

export function SureNotu({ sonTarih }: { sonTarih?: string }) {
  const u = sureUyarisi(sonTarih);
  if (!u) return null;
  return <NotKutusu tur={u.ton === 'bilgi' ? 'bilgi' : u.ton === 'uyari' ? 'sari' : 'tehlike'} ikon="saat">{u.metin}</NotKutusu>;
}
