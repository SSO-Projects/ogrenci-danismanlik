// İçe ve dışa aktarım biçimleri. Hepsi veri kaynağından (mock ya da .NET) bağımsız,
// tarayıcıda çalışır; bu yüzden iki modda da aynı dosyalar üretilir.
//
//  - JSON paketi  : { tur: 'odm-basvuru-paketi', surum: 1, olusturma, basvurular[] }
//                   Yedek, başka sisteme taşıma ve geri içe aktarım için kayıpsız biçim.
//  - CSV          : Excel'de doğrudan açılır (UTF-8 BOM, ";" ayraç — Türkçe Excel ondalıkta
//                   virgül kullandığı için). Liste raporları ve toplu içe aktarım şablonu.
//  - ZIP          : JSON + CSV + her başvurunun dilekce.html'i + ekler/ klasörü.

import type { Basvuru, FormDegerleri, FormTanimi, IceAktarimSatiri } from '@/domain/tipler';
import { BASVURU_DURUMLARI, KANALLAR, aktifAdim, degerMetni } from '@/domain/form';
import { dilekceHtml } from './dilekce';
import { guvenliAd, zipOlustur, type ZipGirdisi } from './zip';
import { isoGun } from './format';

export const PAKET_TURU = 'odm-basvuru-paketi';
const BOM = '﻿';
const AYRAC = ';';
const DERS_AYRACI = ' | ';

// ---------- İndirme ----------

export function indir(icerik: Blob | string, dosyaAdi: string, tur = 'text/plain;charset=utf-8') {
  const blob = typeof icerik === 'string' ? new Blob([icerik], { type: tur }) : icerik;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const tarihliAd = (on: string, uzanti: string) => `${on}-${isoGun(new Date())}.${uzanti}`;

// ---------- CSV ----------

function csvHucre(v: unknown) {
  const s = String(v ?? '');
  // Formül enjeksiyonuna karşı (=, +, -, @ ile başlayan hücre Excel'de çalıştırılır)
  const guvenli = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(guvenli) ? `"${guvenli.replace(/"/g, '""')}"` : guvenli;
}

export const csvSatiri = (hucreler: unknown[]) => hucreler.map(csvHucre).join(AYRAC);
export const csvOlustur = (satirlar: unknown[][]) => BOM + satirlar.map(csvSatiri).join('\r\n') + '\r\n';

// RFC 4180 okuyucu; ";" ya da "," ayracını ilk satırdan sezer, BOM'u atar.
export function csvOku(metin: string): string[][] {
  const m = metin.replace(/^﻿/, '');
  const ilk = m.split(/\r?\n/, 1)[0] ?? '';
  const ayrac = (ilk.match(/;/g)?.length ?? 0) >= (ilk.match(/,/g)?.length ?? 0) ? ';' : ',';
  const sonuc: string[][] = [];
  let satir: string[] = [];
  let hucre = '';
  let tirnak = false;
  for (let i = 0; i < m.length; i++) {
    const c = m[i]!;
    if (tirnak) {
      if (c === '"' && m[i + 1] === '"') { hucre += '"'; i++; }
      else if (c === '"') tirnak = false;
      else hucre += c;
    } else if (c === '"') tirnak = true;
    else if (c === ayrac) { satir.push(hucre); hucre = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && m[i + 1] === '\n') i++;
      satir.push(hucre); hucre = '';
      if (satir.some((x) => x !== '')) sonuc.push(satir);
      satir = [];
    } else hucre += c;
  }
  satir.push(hucre);
  if (satir.some((x) => x !== '')) sonuc.push(satir);
  return sonuc;
}

// Liste raporu: başvuru başına bir satır, form alanları "Alan: değer" olarak tek sütunda.
export function basvurularCsv(liste: Basvuru[], formlar: FormTanimi[]) {
  const formBul = (id: string) => formlar.find((f) => f.id === id);
  const bas = ['Başvuru No', 'Form', 'Öğrenci No', 'Ad Soyad', 'Bölüm', 'Sınıf', 'Durum', 'Bekleyen makam', 'Kanal', 'Son gün', 'Oluşturma', 'Güncelleme', 'Ek sayısı', 'Bilgiler', 'Doğrulama kodu'];
  const satirlar = liste.map((b) => {
    const f = formBul(b.formId);
    const bilgiler = (f?.alanlar ?? []).filter((a) => b.degerler[a.id] != null)
      .map((a) => `${a.etiket}: ${degerMetni(a, b.degerler[a.id])}`).join(' · ');
    return [b.no, b.formAd, b.ogrenci.no, b.ogrenci.ad, b.ogrenci.bolum, b.ogrenci.sinif, BASVURU_DURUMLARI[b.durum].ad,
      aktifAdim(b)?.ad ?? '', KANALLAR[b.kanal], b.sonTarih ?? '', b.olusturma, b.guncelleme, b.ekler.length, bilgiler, b.dogrulamaKodu];
  });
  return csvOlustur([bas, ...satirlar]);
}

// Bir form için toplu içe aktarım şablonu: ilk iki sütun sabit, sonra form alanlarının kimlikleri.
export function iceAktarimSablonu(form: FormTanimi) {
  const bas = ['ogrenciNo', 'formId', ...form.alanlar.map((a) => a.id)];
  const aciklama = ['(öğrenci numarası)', form.id, ...form.alanlar.map((a) =>
    a.tur === 'dersler' ? `ders listesi; dersleri "${DERS_AYRACI.trim()}" ile ayır`
    : a.tur === 'secim' ? `şunlardan biri: ${a.secenekler?.join(' / ')}`
    : a.tur === 'tarih' ? 'YYYY-AA-GG' : a.etiket)];
  return csvOlustur([bas, aciklama]);
}

// ---------- JSON ----------

export interface BasvuruPaketi {
  tur: typeof PAKET_TURU;
  surum: 1;
  olusturma: string;
  basvurular: Basvuru[];
}

export const paketJson = (liste: Basvuru[]) =>
  JSON.stringify({ tur: PAKET_TURU, surum: 1, olusturma: new Date().toISOString(), basvurular: liste } satisfies BasvuruPaketi, null, 2);

// ---------- İçe aktarım çözümleme ----------

export interface CozumlemeSonucu {
  satirlar: IceAktarimSatiri[];
  hatalar: { satir: number; mesaj: string }[];
}

// JSON paketi (bu sistemin dışa aktarımı) ya da CSV şablonu → içe aktarım satırları.
// Doğrulama burada değil sunucuda yapılır; burada yalnızca biçim okunur.
export function iceAktarimCozumle(metin: string, formlar: FormTanimi[]): CozumlemeSonucu {
  const kirpik = metin.trim();
  if (kirpik.startsWith('{') || kirpik.startsWith('[')) return jsonCozumle(kirpik);
  return csvCozumle(metin, formlar);
}

function jsonCozumle(metin: string): CozumlemeSonucu {
  let veri: unknown;
  try { veri = JSON.parse(metin); } catch { return { satirlar: [], hatalar: [{ satir: 0, mesaj: 'Dosya geçerli bir JSON değil.' }] }; }
  const liste = Array.isArray(veri) ? veri : (veri as Partial<BasvuruPaketi>)?.basvurular;
  if (!Array.isArray(liste)) return { satirlar: [], hatalar: [{ satir: 0, mesaj: `"${PAKET_TURU}" biçiminde bir başvuru paketi bekleniyordu.` }] };
  const satirlar: IceAktarimSatiri[] = [];
  const hatalar: CozumlemeSonucu['hatalar'] = [];
  liste.forEach((x: Partial<Basvuru> & Partial<IceAktarimSatiri>, i) => {
    const ogrenciNo = x.ogrenciNo ?? x.ogrenci?.no;
    if (!ogrenciNo || !x.formId || typeof x.degerler !== 'object' || x.degerler === null) {
      hatalar.push({ satir: i + 1, mesaj: 'ogrenciNo, formId ve degerler alanları gerekli.' });
      return;
    }
    satirlar.push({ ogrenciNo: String(ogrenciNo), formId: String(x.formId), degerler: x.degerler as FormDegerleri });
  });
  return { satirlar, hatalar };
}

function csvCozumle(metin: string, formlar: FormTanimi[]): CozumlemeSonucu {
  const tablo = csvOku(metin);
  const bas = tablo[0]?.map((h) => h.trim());
  if (!bas || bas[0] !== 'ogrenciNo' || bas[1] !== 'formId') {
    return { satirlar: [], hatalar: [{ satir: 1, mesaj: 'İlk satır "ogrenciNo;formId;…" başlığıyla başlamalı. Şablonu indirip kullan.' }] };
  }
  const satirlar: IceAktarimSatiri[] = [];
  const hatalar: CozumlemeSonucu['hatalar'] = [];
  tablo.slice(1).forEach((h, i) => {
    const satirNo = i + 2;
    const [ogrenciNo = '', formId = ''] = h.map((x) => x.trim());
    if (ogrenciNo.startsWith('(')) return; // şablondaki açıklama satırı
    const form = formlar.find((f) => f.id === formId);
    if (!form) { hatalar.push({ satir: satirNo, mesaj: `Tanımsız form: "${formId}"` }); return; }
    const degerler: FormDegerleri = {};
    bas.slice(2).forEach((alanId, j) => {
      const ham = (h[j + 2] ?? '').trim();
      if (!ham) return;
      const alan = form.alanlar.find((a) => a.id === alanId);
      degerler[alanId] = alan?.tur === 'dersler' ? ham.split('|').map((s) => s.trim()).filter(Boolean) : ham;
    });
    satirlar.push({ ogrenciNo, formId, degerler });
  });
  return { satirlar, hatalar };
}

// ---------- ZIP paketi ----------

// ekGetir: ek dosyanın içeriğini indirir (api.dosyaIndir). Biri başarısız olursa paket
// yine oluşur; eksik dosya EKSIK_DOSYALAR.txt'de listelenir.
export async function basvuruZip(liste: Basvuru[], formlar: FormTanimi[], ekGetir: (id: string) => Promise<Blob>): Promise<Blob> {
  const girdiler: ZipGirdisi[] = [
    { ad: 'basvurular.json', veri: paketJson(liste) },
    { ad: 'basvurular.csv', veri: basvurularCsv(liste, formlar) },
  ];
  const eksik: string[] = [];
  for (const b of liste) {
    const klasor = liste.length === 1 ? '' : `${b.no}/`;
    girdiler.push({ ad: `${klasor}dilekce.html`, veri: dilekceHtml(b, formlar.find((f) => f.id === b.formId)) });
    const kullanilan = new Set<string>();
    for (const e of b.ekler) {
      let ad = guvenliAd(e.dosya.ad);
      for (let n = 2; kullanilan.has(ad); n++) ad = guvenliAd(e.dosya.ad.replace(/(\.[^.]*)?$/, ` (${n})$1`));
      kullanilan.add(ad);
      try {
        girdiler.push({ ad: `${klasor}ekler/${ad}`, veri: new Uint8Array(await (await ekGetir(e.dosya.id)).arrayBuffer()) });
      } catch {
        eksik.push(`${b.no}: ${e.dosya.ad}`);
      }
    }
  }
  if (eksik.length) girdiler.push({ ad: 'EKSIK_DOSYALAR.txt', veri: `İndirilemeyen ekler:\n${eksik.join('\n')}\n` });
  return zipOlustur(girdiler);
}
