// İşlem kataloğu: veri bütünlüğü (her hedef gerçekten var, hiçbir form dışarıda kalmıyor)
// ve Yeni işlem ekranında derde göre gruplu gezinme.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { FORMLAR } from '@/data/formlar';
import { KATEGORILER } from '@/data/kategoriler';
import { ISLEM_GRUPLARI } from '@/data/islemler';
import { uygulamayiAc } from './yardimci';

test('katalogdaki her hedef var ve her form ile her konu bir derde bağlı', () => {
  const hedefler = ISLEM_GRUPLARI.flatMap((g) => g.islemler.map((i) => i.hedef));
  const formlar = new Set(hedefler.flatMap((h) => (h.tur === 'form' ? [h.id] : [])));
  const konular = new Set(hedefler.flatMap((h) => (h.tur === 'talep' ? [h.kategori] : [])));
  for (const id of formlar) expect(FORMLAR.some((f) => f.id === id), id).toBe(true);
  for (const id of konular) expect(KATEGORILER.some((k) => k.id === id), id).toBe(true);
  expect(FORMLAR.filter((f) => !formlar.has(f.id)).map((f) => f.id)).toEqual([]);
  expect(KATEGORILER.filter((k) => !konular.has(k.id)).map((k) => k.id)).toEqual([]);
  expect(new Set(ISLEM_GRUPLARI.map((g) => g.id)).size).toBe(ISLEM_GRUPLARI.length);
});

test('yeni işlem: dert seçilince o derdin işlemleri doğru yerlere götürür', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/yeni');
  const kart = await screen.findByRole('button', { name: /Sınava giremedim, notuma itirazım var/ });
  expect(kart).toHaveAttribute('aria-expanded', 'false');
  await k.click(kart);
  expect(kart).toHaveAttribute('aria-expanded', 'true');
  const liste = document.getElementById('grup-sinav')!;
  expect(within(liste).getByRole('link', { name: /Mazeret sınavı/ })).toHaveAttribute('href', '/basvuru/mazeret-sinavi');
  expect(within(liste).getByRole('link', { name: /Devamsızlık, rapor ve mazeret/ })).toHaveAttribute('href', '/talep?k=devamsizlik');
  // Başka bir derde geçince önceki kapanır
  await k.click(screen.getByRole('button', { name: /Belge ya da kimlik kartı lazım/ }));
  expect(kart).toHaveAttribute('aria-expanded', 'false');
});
