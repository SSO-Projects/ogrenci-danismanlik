// Danışmanın "Öğrencilerim" listesindeki özellik süzgeci. Saf fonksiyon: liste ve Excel aktarımı
// aynı sonucu kullanır. Bir özelliğe göre süzülürken o bilgiyi hiç girmemiş öğrenci eşleşmez
// ("bilinmiyor", "hayır" demek değildir).

import type { DanisanOgrenci, KanGrubu } from './tipler';

export interface OzellikSuzgeci {
  ganoEnAz?: number;
  ganoEnCok?: number;
  dogumYeri?: string;
  aileIli?: string;
  kanGrubu?: KanGrubu;
  sehitGazi?: 'evet' | 'hayir';
  engel?: 'var' | 'resmi' | 'beyan' | 'yok'; // var: raporlu ya da beyan
  burs?: 'alan' | 'almayan';
  bursPuaniEnAz?: number;
}

export const suzgecDoluMu = (s: OzellikSuzgeci) => Object.values(s).some((v) => v !== undefined && v !== '');
export const suzgecSayisi = (s: OzellikSuzgeci) => Object.values(s).filter((v) => v !== undefined && v !== '').length;

export function ozellikUyuyor(o: DanisanOgrenci, s: OzellikSuzgeci): boolean {
  const p = o.profil ?? {};
  if (s.ganoEnAz !== undefined && !(o.gano >= s.ganoEnAz)) return false;
  if (s.ganoEnCok !== undefined && !(o.gano <= s.ganoEnCok)) return false;
  if (s.dogumYeri && p.dogumYeri !== s.dogumYeri) return false;
  if (s.aileIli && p.aileIli !== s.aileIli) return false;
  if (s.kanGrubu && p.kanGrubu !== s.kanGrubu) return false;
  if (s.sehitGazi && p.sehitGaziYakini !== (s.sehitGazi === 'evet')) return false;
  if (s.engel && !(s.engel === 'var' ? p.engel === 'resmi' || p.engel === 'beyan' : p.engel === s.engel)) return false;
  // Burs bilgisi sunucudan gelmediyse (vekâleten bakılan öğrenci) "almıyor" sayılmaz.
  if (s.burs && (!o.burslar || (o.burslar.length > 0) !== (s.burs === 'alan'))) return false;
  if (s.bursPuaniEnAz !== undefined && !(o.bursPuani && o.bursPuani.puan >= s.bursPuaniEnAz)) return false;
  return true;
}
