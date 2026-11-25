// Kurum takvimi: iş günü hesabı. Hafta sonu ve resmî tatiller iş günü sayılmaz; talep yanıt
// süresi (SLA), dilekçe son günü (ör. 5 iş günü) ve randevu slotları bu hesabı kullanır.
// .NET'teki TalepKurallari ve SlotUretici aynı listeyi kullanmalı (tek kaynak: bu dosya → katalog:aktar).
//
// Dinî bayram tarihleri Diyanet takvimine göre her yıl doğrulanmalı. Arife günleri yarım gündür;
// basitlik için iş günü sayılır. Liste her yıl başında bir sonraki yıl için genişletilir.

export const TATILLER: Record<string, string> = {
  // 2026
  '2026-01-01': 'Yılbaşı',
  '2026-03-20': 'Ramazan Bayramı', '2026-03-21': 'Ramazan Bayramı', '2026-03-22': 'Ramazan Bayramı',
  '2026-04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '2026-05-01': 'Emek ve Dayanışma Günü',
  '2026-05-19': 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı',
  '2026-05-27': 'Kurban Bayramı', '2026-05-28': 'Kurban Bayramı', '2026-05-29': 'Kurban Bayramı', '2026-05-30': 'Kurban Bayramı',
  '2026-07-15': 'Demokrasi ve Millî Birlik Günü',
  '2026-08-30': 'Zafer Bayramı',
  '2026-10-29': 'Cumhuriyet Bayramı',
  // 2027
  '2027-01-01': 'Yılbaşı',
  '2027-03-09': 'Ramazan Bayramı', '2027-03-10': 'Ramazan Bayramı', '2027-03-11': 'Ramazan Bayramı',
  '2027-04-23': 'Ulusal Egemenlik ve Çocuk Bayramı',
  '2027-05-01': 'Emek ve Dayanışma Günü',
  '2027-05-16': 'Kurban Bayramı', '2027-05-17': 'Kurban Bayramı', '2027-05-18': 'Kurban Bayramı', '2027-05-19': 'Kurban Bayramı; Atatürk\'ü Anma, Gençlik ve Spor Bayramı',
  '2027-07-15': 'Demokrasi ve Millî Birlik Günü',
  '2027-08-30': 'Zafer Bayramı',
  '2027-10-29': 'Cumhuriyet Bayramı',
};

const yerelGun = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

export const tatilAdi = (t: Date): string | undefined => TATILLER[yerelGun(t)];
export const isGunuMu = (t: Date) => t.getDay() !== 0 && t.getDay() !== 6 && !tatilAdi(t);

// Başlangıçtan sonraki N. iş gününe ilerler (saat korunur).
export function isGunuEkle(baslangic: Date, gun: number) {
  const t = new Date(baslangic);
  let kalan = gun;
  while (kalan > 0) {
    t.setDate(t.getDate() + 1);
    if (isGunuMu(t)) kalan--;
  }
  return t;
}
