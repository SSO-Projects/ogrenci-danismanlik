// Saf iş kuralı testleri — React/DOM gerekmez.
import { test, expect } from 'vitest';

import { KATEGORILER } from '@/data/kategoriler';
import { yonlendir } from '@/domain/yonlendirme';
import { slaBitisHesapla, slaDurumu, oncelikOner, talepNoUret } from '@/domain/talep';
import { riskHesapla } from '@/domain/risk';
import { slotlariUret } from '@/domain/randevu';
import { normallestir } from '@/core/metin';

const ilk = (metin: string) => yonlendir(metin, KATEGORILER).sonuclar[0]?.kategori.id;

test('Türkçe normalleştirme büyük İ ve aksanları düzler', () => {
  expect(normallestir('NOT İTİRAZI, Öğrenci Şikâyeti!')).toBe('not itirazi ogrenci sikayeti');
});

test.each([
  ['Ders kaydında kontenjan doldu', 'ders-kaydi'],
  ['Fizik final notuma itiraz etmek istiyorum', 'not-itiraz'],
  ['Staj için SGK girişi nasıl yapılıyor', 'staj'],
  ['OBS şifremi unuttum', 'teknik'],
  ['Sınav kaygısı yaşıyorum, uyuyamıyorum', 'psikolojik'],
  ['KYK bursum yatmadı', 'burs'],
  ['yurtta kalacak yer bulamadım', 'barinma'],
  ['transkript lazım', 'belge'],
])('yönlendirme: "%s" → %s', (metin, beklenen) => {
  expect(ilk(metin)).toBe(beklenen);
});

test('acil ifadeler acil bayrağını kaldırır ve PDR öne çıkar', () => {
  const s = yonlendir('artık yaşamak istemiyorum', KATEGORILER);
  expect(s.acil).toBe(true);
  expect(s.sonuclar[0]?.kategori.id).toBe('psikolojik');
  expect(oncelikOner(s)).toBe('acil');
});

test('süre baskısı yüksek öncelik önerir', () => {
  expect(oncelikOner(yonlendir('itiraz için bugün son gün', KATEGORILER))).toBe('yuksek');
  expect(oncelikOner(yonlendir('ders seçimi hakkında soru', KATEGORILER))).toBe('normal');
});

test('boş ve anlamsız metin sonuç döndürmez', () => {
  expect(yonlendir('', KATEGORILER).sonuclar).toEqual([]);
  expect(yonlendir('qwxz', KATEGORILER).sonuclar).toEqual([]);
});

test('SLA hafta sonunu atlar; acil 4 saat', () => {
  const cuma = new Date('2026-09-25T10:00:00');
  expect(slaBitisHesapla(cuma, 2, 'normal').getDay()).toBe(2); // Salı
  expect(slaBitisHesapla(cuma, 2, 'acil').getTime() - cuma.getTime()).toBe(4 * 3600e3);
});

test('SLA durumu gecikmeyi işaretler', () => {
  const t = { durum: 'alindi' as const, slaBitis: new Date(Date.now() - 3600e3).toISOString() };
  expect(slaDurumu(t).gecikti).toBe(true);
  expect(slaDurumu({ ...t, durum: 'cozuldu' }).gecikti).toBe(false);
});

test('talep numarası biçimi', () => {
  expect(talepNoUret(7, 2026)).toBe('DNS-2026-00007');
});

test('risk puanı', () => {
  expect(riskHesapla({ gano: 1.8, basarisizDers: 3, devamsizlikUyari: 2, sonGorusmeGun: 120, acikTalep: 0 }).duzey).toBe('yuksek');
  expect(riskHesapla({ gano: 3.4, basarisizDers: 0, devamsizlikUyari: 0, sonGorusmeGun: 10, acikTalep: 0 }).duzey).toBe('dusuk');
});

test('randevu slotları yalnızca ofis saatlerinde ve dolu olanlar işaretli', () => {
  const pzt = new Date('2030-01-07T00:00:00'); // Pazartesi, gelecekte
  const ofis = [{ gun: 1, bas: '10:00', bit: '11:00' }];
  const gunler = slotlariUret({ ofisSaatleri: ofis, baslangic: pzt, gunSayisi: 5 });
  expect(gunler).toHaveLength(5);
  expect(gunler[0]!.slotlar).toHaveLength(3);
  expect(gunler[1]!.slotlar).toHaveLength(0);
  const dolu = new Set([gunler[0]!.slotlar[1]!.bas]);
  const tekrar = slotlariUret({ ofisSaatleri: ofis, baslangic: pzt, gunSayisi: 1, dolu });
  expect(tekrar[0]!.slotlar.map((x) => x.dolu)).toEqual([false, true, false]);
});
