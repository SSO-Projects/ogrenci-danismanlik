// Dijital form kuralları: alan doğrulama, süre (son gün) hesabı, IBAN denetimi ve
// başvuru durum makinesi. .NET tarafındaki Domain/Basvurular/FormKurallari.cs ile aynı
// davranır; "tek doğru kaynak" backend'dir, buradaki kopya anlık geri bildirim ve
// mock adaptör içindir. İkisini birlikte değiştir.

import type {
  AdimDurumu, Basvuru, BasvuruDurumu, BasvuruKanali, FormAlani, FormDegeri, FormDegerleri, FormTanimi, OnayAdimi,
} from './tipler';
import type { Ton } from './talep';
import { isGunuEkle } from './takvim';

export const METIN_EN_FAZLA = 200;
export const UZUN_METIN_EN_FAZLA = 3000;
export const DOSYA_EN_FAZLA = 10 * 1024 * 1024;
export const DOSYA_TURLERI = ['application/pdf', 'image/jpeg', 'image/png'];
// Kâğıtla/e-postayla gelen başvurunun taranmış asıl dilekçesi bu ek kimliğiyle saklanır.
export const KAGIT_DILEKCE_EKI = 'dilekce';

export const BASVURU_DURUMLARI: Record<BasvuruDurumu, { ad: string; ton: Ton }> = {
  onayda: { ad: 'Onay sürecinde', ton: 'bilgi' },
  duzeltme: { ad: 'Düzeltme bekleniyor', ton: 'turuncu' },
  onaylandi: { ad: 'Onaylandı', ton: 'basari' },
  reddedildi: { ad: 'Reddedildi', ton: 'tehlike' },
  'geri-cekildi': { ad: 'Geri çekildi', ton: 'notr' },
};

export const ADIM_DURUMLARI: Record<AdimDurumu, { ad: string; ton: Ton }> = {
  sirada: { ad: 'Sırada', ton: 'notr' },
  bekliyor: { ad: 'Onay bekliyor', ton: 'uyari' },
  onaylandi: { ad: 'Onaylandı', ton: 'basari' },
  reddedildi: { ad: 'Reddedildi', ton: 'tehlike' },
  iade: { ad: 'Düzeltmeye iade', ton: 'turuncu' },
};

export const KANALLAR: Record<BasvuruKanali, string> = {
  sistem: 'Çevrim içi başvuru',
  kagit: 'Kâğıt dilekçe (taranarak kaydedildi)',
  eposta: 'E-posta ile geldi (kaydedildi)',
  'ice-aktarim': 'Toplu içe aktarım',
};

export const acikBasvuruMu = (b: Pick<Basvuru, 'durum'>) => b.durum === 'onayda' || b.durum === 'duzeltme';
export const aktifAdim = (b: Pick<Basvuru, 'adimlar'>) => b.adimlar.find((a) => a.durum === 'bekliyor' || a.durum === 'iade');

// Danışmanın kuyruğunda "sırada" mı: kendi (ya da vekâlet ettiği, bölüm başkanı olarak baktığı) kararı.
// Birim adına işlenen adımlar "birim kararı bekleyen" sayılır. Sunucu kararSifati vermezse (eski istemci) danışman adımına bakılır.
export const siradaBendeMi = (b: Pick<Basvuru, 'adimlar' | 'durum' | 'kararSifati'>) =>
  b.durum === 'onayda' && (b.kararSifati ? b.kararSifati !== 'birim-adina' : aktifAdim(b)?.rol === 'danisman');

// ---------- Değer yardımcıları ----------

export const bosMu = (v: FormDegeri | undefined) => (Array.isArray(v) ? v.every((x) => !x.trim()) : !v?.trim());

// Dersler alanı arayüzde tek metin kutusundadır (her satır bir ders).
export const satirlaraBol = (metin: string) => metin.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

export function degerMetni(alan: FormAlani, v: FormDegeri | undefined): string {
  if (v == null) return '';
  if (Array.isArray(v)) return v.join(', ');
  if (alan.tur === 'tarih' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, a, g] = v.split('-'); return `${g}.${a}.${y}`; }
  if (alan.tur === 'iban') return ibanBicimle(v);
  return v;
}

// ---------- IBAN ----------

export const ibanTemizle = (s: string) => s.replace(/\s+/g, '').toUpperCase();
export const ibanBicimle = (s: string) => ibanTemizle(s).replace(/(.{4})/g, '$1 ').trim();

// TR IBAN: "TR" + 24 hane, ISO 13616 mod-97 = 1
export function ibanGecerliMi(ham: string) {
  const s = ibanTemizle(ham);
  if (!/^TR\d{24}$/.test(s)) return false;
  const yeniden = s.slice(4) + s.slice(0, 4);
  let kalan = 0;
  for (const c of yeniden) {
    const d = c >= 'A' && c <= 'Z' ? String(c.charCodeAt(0) - 55) : c;
    for (const h of d) kalan = (kalan * 10 + Number(h)) % 97;
  }
  return kalan === 1;
}

// ---------- Doğrulama ----------

const tarihGecerliMi = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = new Date(`${s}T00:00:00`);
  return !Number.isNaN(t.getTime()) && s === `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};

// Alan kimliği → hata metni. Boş nesne: geçerli.
export function degerleriDogrula(form: FormTanimi, degerler: FormDegerleri): Record<string, string> {
  const h: Record<string, string> = {};
  const bilinen = new Set(form.alanlar.map((a) => a.id));
  for (const id of Object.keys(degerler)) if (!bilinen.has(id)) h[id] = `"${id}" bu formda tanımlı bir alan değil.`;

  for (const a of form.alanlar) {
    const v = degerler[a.id];
    if (bosMu(v)) {
      if (a.zorunlu) h[a.id] = `${a.etiket} zorunludur.`;
      continue;
    }
    if (a.tur === 'dersler') {
      if (!Array.isArray(v)) { h[a.id] = `${a.etiket} bir liste olmalı.`; continue; }
      const dolu = v.filter((x) => x.trim());
      if (a.enFazla && dolu.length > a.enFazla) h[a.id] = `En fazla ${a.enFazla} ders yazılabilir.`;
      else if (dolu.some((x) => x.length > METIN_EN_FAZLA)) h[a.id] = `Her satır en fazla ${METIN_EN_FAZLA} karakter olabilir.`;
      continue;
    }
    if (Array.isArray(v)) { h[a.id] = `${a.etiket} tek bir değer olmalı.`; continue; }
    const s = v!.trim();
    switch (a.tur) {
      case 'metin': if (s.length > METIN_EN_FAZLA) h[a.id] = `En fazla ${METIN_EN_FAZLA} karakter.`; break;
      case 'uzunMetin': if (s.length > UZUN_METIN_EN_FAZLA) h[a.id] = `En fazla ${UZUN_METIN_EN_FAZLA} karakter.`; break;
      case 'tarih': if (!tarihGecerliMi(s)) h[a.id] = 'Geçerli bir tarih seç.'; break;
      case 'sayi': if (!/^\d+([.,]\d{1,2})?$/.test(s)) h[a.id] = 'Pozitif bir sayı yaz (ör. 1250,50).'; break;
      case 'iban': if (!ibanGecerliMi(s)) h[a.id] = 'Geçerli bir TR IBAN yaz (TR ile başlayan 26 karakter).'; break;
      case 'secim': if (!a.secenekler?.includes(s)) h[a.id] = 'Listeden bir seçenek seç.'; break;
    }
  }
  return h;
}

// Zorunlu ekler yalnızca öğrencinin kendi çevrim içi başvurusunda aranır. Kâğıtla gelen
// başvuruda taranmış asıl dilekçe yeterlidir; toplu içe aktarımda dosya taşınmaz.
export function eksikEkler(form: FormTanimi, ekIdleri: string[], kanal: BasvuruKanali): string[] {
  if (kanal === 'ice-aktarim') return [];
  if (kanal === 'kagit' || kanal === 'eposta') return ekIdleri.includes(KAGIT_DILEKCE_EKI) ? [] : ['Taranmış dilekçe'];
  return form.ekler.filter((e) => e.zorunlu && !ekIdleri.includes(e.id)).map((e) => e.ad);
}

// ---------- Süre kuralları ----------

// Son başvuru günü (YYYY-MM-DD). 'sonra': tarihten itibaren N iş günü; 'once': tarihten N takvim günü önce.
export function sonTarihHesapla(form: Pick<FormTanimi, 'sure'>, degerler: FormDegerleri): string | undefined {
  const k = form.sure;
  const v = k ? degerler[k.alanId] : undefined;
  if (!k || typeof v !== 'string' || !tarihGecerliMi(v)) return undefined;
  const t = new Date(`${v}T00:00:00`);
  const son = k.yon === 'sonra' ? isGunuEkle(t, k.gun) : new Date(t.getFullYear(), t.getMonth(), t.getDate() - k.gun);
  return `${son.getFullYear()}-${String(son.getMonth() + 1).padStart(2, '0')}-${String(son.getDate()).padStart(2, '0')}`;
}

export interface SureUyarisi { ton: 'tehlike' | 'uyari' | 'bilgi'; metin: string }

// Süre geçmiş olsa bile başvuru engellenmez (yönetim kurulu mazereti kabul edebilir); öğrenci uyarılır.
export function sureUyarisi(sonTarih: string | undefined, bugun = new Date()): SureUyarisi | null {
  if (!sonTarih) return null;
  const gun = new Date(`${sonTarih}T23:59:59`).getTime() - bugun.getTime();
  const [y, a, g] = sonTarih.split('-');
  const tarih = `${g}.${a}.${y}`;
  if (gun < 0) return { ton: 'tehlike', metin: `Son başvuru günü ${tarih} idi; süre geçmiş görünüyor. Yine de gönderebilirsin, gecikme gerekçeni açıklamaya ekle.` };
  if (gun < 2 * 86400e3) return { ton: 'uyari', metin: `Son başvuru günü ${tarih}. Süre dolmak üzere.` };
  return { ton: 'bilgi', metin: `Son başvuru günü ${tarih}.` };
}

// ---------- Onay zinciri (durum makinesi) ----------
// Saf fonksiyonlar: yeni Basvuru kopyası döndürür. Mock adaptör ve testler kullanır.

export function adimlariKur(form: FormTanimi): OnayAdimi[] {
  return form.onayZinciri.map((a, i) => ({ sira: i, ad: a.ad, rol: a.rol, durum: i === 0 ? 'bekliyor' : 'sirada' }));
}

// Bir önceki adımı bu kişi mi onayladı? Aynı kişi ardışık iki adımı onaylayamaz (ör. danışman
// aynı zamanda bölüm başkanıysa bölüm adımı fakülte yöneticisine düşer).
export function oncekiAdimiOnayladiMi(b: Pick<Basvuru, 'adimlar'>, kisiId: string) {
  const i = b.adimlar.findIndex((a) => a.durum === 'bekliyor');
  const onceki = i > 0 ? b.adimlar[i - 1] : undefined;
  return !!onceki && onceki.durum === 'onaylandi' && onceki.karar?.yazarId === kisiId;
}

export function kararUygula(b: Basvuru, karar: 'onayla' | 'reddet' | 'iade', yazar: string, not: string, zaman: string, kararNo?: string, yazarId?: string): Basvuru {
  if (b.durum !== 'onayda') throw new Error('Yalnızca onay sürecindeki başvuruya karar verilebilir.');
  const adimlar = b.adimlar.map((a) => ({ ...a }));
  const i = adimlar.findIndex((a) => a.durum === 'bekliyor');
  if (i < 0) throw new Error('Onay bekleyen adım yok.');
  if (karar !== 'onayla' && !not.trim()) throw new Error('Ret ve iade için gerekçe yazılmalı.');
  const adim = adimlar[i]!;
  adim.karar = { yazar, zaman, not: not.trim(), ...(kararNo ? { kararNo } : {}), ...(yazarId ? { yazarId } : {}) };
  let durum: BasvuruDurumu = b.durum;
  let metin: string;
  if (karar === 'onayla') {
    adim.durum = 'onaylandi';
    const sonraki = adimlar[i + 1];
    if (sonraki) { sonraki.durum = 'bekliyor'; metin = `${adim.ad} onayladı; ${sonraki.ad} onayına geçti.`; }
    else { durum = 'onaylandi'; metin = `${adim.ad} onayladı; başvuru sonuçlandı.`; }
  } else if (karar === 'reddet') {
    adim.durum = 'reddedildi'; durum = 'reddedildi'; metin = `${adim.ad} reddetti: ${not.trim()}`;
  } else {
    adim.durum = 'iade'; durum = 'duzeltme'; metin = `${adim.ad} düzeltme için iade etti: ${not.trim()}`;
  }
  return { ...b, adimlar, durum, guncelleme: zaman, gecmis: [...b.gecmis, { zaman, metin, yazar }] };
}

// Öğrenci iade edilen başvuruyu düzeltip yeniden gönderir: iade eden adım tekrar onay bekler.
export function yenidenGonder(b: Basvuru, zaman: string, yazar: string): Basvuru {
  if (b.durum !== 'duzeltme') throw new Error('Yalnızca düzeltmeye iade edilen başvuru güncellenebilir.');
  const adimlar = b.adimlar.map((a) => (a.durum === 'iade' ? { ...a, durum: 'bekliyor' as const, karar: undefined } : a));
  return { ...b, adimlar, durum: 'onayda', guncelleme: zaman, gecmis: [...b.gecmis, { zaman, metin: 'Başvuru düzeltilip yeniden gönderildi.', yazar }] };
}

export function geriCek(b: Basvuru, zaman: string, yazar: string): Basvuru {
  if (!acikBasvuruMu(b)) throw new Error('Sonuçlanmış başvuru geri çekilemez.');
  return { ...b, durum: 'geri-cekildi', guncelleme: zaman, gecmis: [...b.gecmis, { zaman, metin: 'Öğrenci başvuruyu geri çekti.', yazar }] };
}

export const basvuruNoUret = (sira: number, yil = new Date().getFullYear()) => `BSV-${yil}-${String(sira).padStart(5, '0')}`;

// Basılı/PDF dilekçenin üzerindeki kısa kod; belgeyi sistemde sorgulamak için.
export function dogrulamaKoduUret() {
  const harf = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  return [...b].map((x) => harf[x % harf.length]).join('').replace(/(.{4})/, '$1-');
}
