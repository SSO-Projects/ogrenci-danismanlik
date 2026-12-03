// Öğrencinin beyan bilgileri, burs kayıtları ve burs puanı kuralları. Saf fonksiyonlar:
// mock adaptör ve arayüz aynı kodu kullanır; .NET karşılığı Domain/Burs/BursKurallari.cs'tir.

import { IL_SECENEKLERI } from '@/data/iller';
import type {
  AileDurumu, BarinmaDurumu, BursAlani, BursGirdisi, BursKaydi, BursKriteri, BursPuani, EngelDurumu, KanGrubu,
  OgrenciProfili, ProfilGirdisi, StandartBurs,
} from './tipler';

export const KAN_GRUPLARI: KanGrubu[] = ['A Rh+', 'A Rh-', 'B Rh+', 'B Rh-', 'AB Rh+', 'AB Rh-', '0 Rh+', '0 Rh-'];
export const ENGEL_DURUMLARI: Record<EngelDurumu, string> = { yok: 'Yok', resmi: 'Var (raporlu)', beyan: 'Var (raporsuz, beyan)' };
export const BARINMA: Record<BarinmaDurumu, string> = { aile: 'Aile yanı', 'kyk-yurdu': 'KYK yurdu', 'ozel-yurt': 'Özel yurt', ev: 'Öğrenci evi', diger: 'Diğer' };
export const AILE_DURUMLARI: Record<AileDurumu, string> = { birlikte: 'Anne baba birlikte', ayri: 'Anne baba ayrı', 'biri-vefat': 'Anne ya da baba vefat etmiş', 'ikisi-vefat': 'Anne ve baba vefat etmiş' };

// Kriter alanları. secenekler varsa alan seçmelidir (kademe `deger` ile eşleşir), yoksa sayısaldır.
export const BURS_ALANLARI: Record<BursAlani, { ad: string; birim?: string; secenekler?: Record<string, string> }> = {
  'kisi-basi-gelir': { ad: 'Kişi başına aylık gelir', birim: 'TL' },
  gano: { ad: 'GANO' },
  'okuyan-kardes': { ad: 'Öğrenim gören kardeş sayısı' },
  barinma: { ad: 'Barınma', secenekler: BARINMA },
  'aile-durumu': { ad: 'Aile durumu', secenekler: AILE_DURUMLARI },
  'sehit-gazi-yakini': { ad: 'Şehit / gazi yakını', secenekler: { evet: 'Evet', hayir: 'Hayır' } },
  engel: { ad: 'Engel durumu', secenekler: { yok: 'Yok', resmi: 'Raporlu', beyan: 'Beyan (raporsuz)' } },
  'mevcut-burs': { ad: 'Aldığı karşılıksız burs (aylık)', birim: 'TL' },
};

// Özel nitelikli (KVKK Md. 6) alanlar: açık rıza olmadan kaydedilmez.
export const ozelAlanDoluMu = (p: Partial<OgrenciProfili>) => p.kanGrubu !== undefined || p.engel !== undefined || p.sehitGaziYakini !== undefined;

const tamSayi = (n: unknown, enAz: number, enCok: number) => typeof n === 'number' && Number.isInteger(n) && n >= enAz && n <= enCok;

// Boş bırakılan alan "belirtilmedi" sayılır ve kayıttan çıkarılır.
export function profilTemizle(g: ProfilGirdisi): ProfilGirdisi {
  const y: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(g)) if (v !== undefined && v !== null && v !== '' && !(typeof v === 'number' && Number.isNaN(v))) y[k] = v;
  return y as ProfilGirdisi;
}

export function profilHatasi(g: ProfilGirdisi): string | null {
  if (g.dogumYeri !== undefined && !IL_SECENEKLERI.includes(g.dogumYeri)) return 'Doğum yerini listeden seç.';
  if (g.aileIli !== undefined && !IL_SECENEKLERI.includes(g.aileIli)) return 'Ailenin yaşadığı ili listeden seç.';
  if (g.kanGrubu !== undefined && !KAN_GRUPLARI.includes(g.kanGrubu)) return 'Geçersiz kan grubu.';
  if (g.engel !== undefined && !(g.engel in ENGEL_DURUMLARI)) return 'Geçersiz engel durumu.';
  if (g.barinma !== undefined && !(g.barinma in BARINMA)) return 'Geçersiz barınma bilgisi.';
  if (g.aileDurumu !== undefined && !(g.aileDurumu in AILE_DURUMLARI)) return 'Geçersiz aile durumu.';
  if (g.haneGeliri !== undefined && !(typeof g.haneGeliri === 'number' && g.haneGeliri >= 0 && g.haneGeliri <= 10_000_000)) return 'Hane geliri 0 ile 10.000.000 TL arasında olmalı.';
  if (g.haneKisi !== undefined && !tamSayi(g.haneKisi, 1, 30)) return 'Hanedeki kişi sayısı 1 ile 30 arasında olmalı.';
  if (g.okuyanKardes !== undefined && !tamSayi(g.okuyanKardes, 0, 20)) return 'Öğrenim gören kardeş sayısı 0 ile 20 arasında olmalı.';
  if (ozelAlanDoluMu(g) && !g.riza) return 'Kan grubu, engel durumu ve şehit/gazi yakınlığı bilgisi yalnızca açık rızanla kaydedilir; onay kutusunu işaretle.';
  return null;
}

export const BURS_EN_FAZLA = 15;

// Girdiyi kayda çevirir: standart burs katalogdan, diğerleri öğrencinin yazdığından kurulur.
export function burslariKur(girdiler: BursGirdisi[], standartlar: StandartBurs[], kimlik: (i: number) => string): { burslar: BursKaydi[] } | { hata: string } {
  if (girdiler.length > BURS_EN_FAZLA) return { hata: `En fazla ${BURS_EN_FAZLA} burs kaydı girilebilir.` };
  const burslar: BursKaydi[] = [];
  for (const [i, g] of girdiler.entries()) {
    if (!(typeof g.aylikTutar === 'number' && g.aylikTutar >= 0 && g.aylikTutar <= 1_000_000)) return { hata: `${i + 1}. burs: aylık tutar 0 ile 1.000.000 TL arasında olmalı.` };
    if (g.standartId) {
      const s = standartlar.find((x) => x.id === g.standartId);
      if (!s) return { hata: `${i + 1}. burs: listede olmayan bir burs seçilmiş.` };
      if (burslar.some((b) => b.standartId === s.id)) return { hata: `${s.ad} iki kez eklenmiş.` };
      burslar.push({ id: kimlik(i), standartId: s.id, kurum: s.kurum, ad: s.ad, karsiliksiz: s.karsiliksiz, aylikTutar: g.aylikTutar });
    } else {
      const kurum = (g.kurum ?? '').trim();
      const ad = (g.ad ?? '').trim();
      if (kurum.length < 2 || kurum.length > 120) return { hata: `${i + 1}. burs: bursu veren kurumu yaz.` };
      if (ad.length < 2 || ad.length > 120) return { hata: `${i + 1}. burs: bursun adını yaz.` };
      burslar.push({ id: kimlik(i), kurum, ad, karsiliksiz: g.karsiliksiz !== false, aylikTutar: g.aylikTutar });
    }
  }
  return { burslar };
}

export const aylikBursToplami = (burslar: BursKaydi[] | undefined, yalnizKarsiliksiz = false) =>
  (burslar ?? []).filter((b) => !yalnizKarsiliksiz || b.karsiliksiz).reduce((a, b) => a + b.aylikTutar, 0);

// Kriterin okuduğu değer; bilgi girilmemişse undefined (kriter puanlanamaz, "eksik" sayılır).
export function bursDegeri(alan: BursAlani, profil: OgrenciProfili | undefined, burslar: BursKaydi[] | undefined, gano: number): number | string | undefined {
  const p = profil ?? {};
  switch (alan) {
    case 'kisi-basi-gelir': return p.haneGeliri !== undefined && p.haneKisi ? p.haneGeliri / p.haneKisi : undefined;
    case 'gano': return gano;
    case 'okuyan-kardes': return p.okuyanKardes;
    case 'barinma': return p.barinma;
    case 'aile-durumu': return p.aileDurumu;
    case 'sehit-gazi-yakini': return p.sehitGaziYakini === undefined ? undefined : p.sehitGaziYakini ? 'evet' : 'hayir';
    case 'engel': return p.engel;
    case 'mevcut-burs': return aylikBursToplami(burslar, true);
  }
}

// Burs puanı: her etkin kriterde İLK eşleşen kademenin puanı toplanır; 100 üzerinden
// puan = toplam / tavan (tavan: etkin kriterlerin en yüksek kademe puanlarının toplamı).
export function bursPuaniHesapla(kriterler: BursKriteri[], profil: OgrenciProfili | undefined, burslar: BursKaydi[] | undefined, gano: number): BursPuani {
  let toplam = 0;
  let tavan = 0;
  const eksik: string[] = [];
  const kalemler: BursPuani['kalemler'] = [];
  for (const k of kriterler.filter((x) => x.aktif)) {
    const enCok = Math.max(0, ...k.kademeler.map((x) => x.puan));
    tavan += enCok;
    const v = bursDegeri(k.alan, profil, burslar, gano);
    if (v === undefined) { eksik.push(k.ad); kalemler.push({ kriterId: k.id, ad: k.ad, puan: 0, enCok }); continue; }
    const kademe = k.kademeler.find((x) => typeof v === 'number'
      ? (x.enAz === undefined || v >= x.enAz) && (x.enCok === undefined || v <= x.enCok)
      : x.deger === v);
    toplam += kademe?.puan ?? 0;
    kalemler.push({ kriterId: k.id, ad: k.ad, ...(kademe ? { etiket: kademe.etiket } : {}), puan: kademe?.puan ?? 0, enCok });
  }
  return { puan: tavan > 0 ? Math.round((toplam / tavan) * 100) : 0, toplam, tavan, eksik, kalemler };
}

export function bursKriterleriHatasi(kriterler: BursKriteri[]): string | null {
  if (!kriterler.length) return 'En az bir kriter olmalı.';
  if (kriterler.length > 20) return 'En fazla 20 kriter tanımlanabilir.';
  if (!kriterler.some((k) => k.aktif)) return 'En az bir kriter etkin olmalı.';
  const idler = new Set<string>();
  for (const k of kriterler) {
    const ad = (k.ad ?? '').trim();
    if (!k.id || idler.has(k.id)) return 'Kriter kimlikleri boş olamaz ve yinelenemez.';
    idler.add(k.id);
    if (ad.length < 2 || ad.length > 80) return 'Kriter adı 2 ile 80 karakter arasında olmalı.';
    const alan = BURS_ALANLARI[k.alan];
    if (!alan) return `${ad}: geçersiz alan.`;
    if (!k.kademeler?.length) return `${ad}: en az bir kademe olmalı.`;
    if (k.kademeler.length > 12) return `${ad}: en fazla 12 kademe olabilir.`;
    const degerler = new Set<string>();
    for (const x of k.kademeler) {
      const etiket = (x.etiket ?? '').trim();
      if (!etiket || etiket.length > 60) return `${ad}: kademe adını yaz (en çok 60 karakter).`;
      if (!(typeof x.puan === 'number' && Number.isFinite(x.puan) && x.puan >= 0 && x.puan <= 1000)) return `${ad} → ${etiket}: puan 0 ile 1000 arasında olmalı.`;
      if (alan.secenekler) {
        if (!x.deger || !(x.deger in alan.secenekler)) return `${ad} → ${etiket}: geçersiz seçenek.`;
        if (degerler.has(x.deger)) return `${ad}: ${alan.secenekler[x.deger]} iki kademede kullanılmış.`;
        degerler.add(x.deger);
      } else {
        for (const s of [x.enAz, x.enCok]) if (s !== undefined && !(typeof s === 'number' && Number.isFinite(s) && s >= 0)) return `${ad} → ${etiket}: sınır değerleri 0 ya da daha büyük sayı olmalı.`;
        if (x.enAz !== undefined && x.enCok !== undefined && x.enAz > x.enCok) return `${ad} → ${etiket}: alt sınır üst sınırdan büyük olamaz.`;
      }
    }
  }
  return null;
}

// Kayda yazılacak biçim: metinler kırpılır, alanla ilgisiz sınır/değer atılır.
export const bursKriterleriniTemizle = (kriterler: BursKriteri[]): BursKriteri[] => kriterler.map((k) => {
  const secmeli = !!BURS_ALANLARI[k.alan]?.secenekler;
  return {
    id: k.id, ad: k.ad.trim(), alan: k.alan, aktif: !!k.aktif,
    kademeler: k.kademeler.map((x) => ({
      etiket: x.etiket.trim(), puan: x.puan,
      ...(secmeli ? { deger: x.deger } : { ...(x.enAz !== undefined ? { enAz: x.enAz } : {}), ...(x.enCok !== undefined ? { enCok: x.enCok } : {}) }),
    })),
  };
});
