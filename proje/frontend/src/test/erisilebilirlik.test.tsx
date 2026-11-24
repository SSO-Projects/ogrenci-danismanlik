// Erişilebilirlik menüsü: sol kenardan açılır, tercihler <html>'e uygulanır, saklanır, sıfırlanır.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { uygulamayiAc } from './yardimci';

const kok = document.documentElement;

test('menü açılır, seçenekler sayfaya uygulanır ve sıfırlanır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/');
  await k.click(await screen.findByRole('button', { name: 'Erişilebilirlik menüsünü aç' }));
  const panel = await screen.findByRole('dialog', { name: 'Erişilebilirlik Menüsü' });

  const linkler = within(panel).getByRole('switch', { name: /Linkleri Vurgula/ });
  expect(linkler).toHaveAttribute('aria-checked', 'false');
  await k.click(linkler);
  expect(linkler).toHaveAttribute('aria-checked', 'true');
  expect(kok).toHaveClass('a11y-linkler');

  await k.click(within(panel).getByRole('radio', { name: /Koyu Yüksek Kontrast/ }));
  expect(kok.dataset.a11yKontrast).toBe('koyu');

  // Yazı boyutu iki adım büyür; satır aralığı sekmesinde ayrı değer tutulur
  await k.click(within(panel).getByRole('button', { name: 'Yazı tipi boyutu: artır' }));
  await k.click(within(panel).getByRole('button', { name: 'Yazı tipi boyutu: artır' }));
  expect(kok.style.fontSize).toBe('120%');
  await k.click(within(panel).getByRole('tab', { name: 'Satır aralığı' }));
  expect(within(panel).getByText('Normal', { selector: 'output' })).toBeInTheDocument();
  await k.click(within(panel).getByRole('button', { name: 'Satır aralığı: artır' }));
  expect(kok).toHaveClass('a11y-satir');

  // Tercihler saklanır
  expect(JSON.parse(localStorage.getItem('odm:erisilebilirlik')!)).toMatchObject({ linkler: true, kontrast: 'koyu', yazi: 120, satir: 110 });

  await k.click(within(panel).getByRole('button', { name: /Sıfırla/ }));
  expect(kok).not.toHaveClass('a11y-linkler');
  expect(kok.dataset.a11yKontrast).toBeUndefined();
  expect(kok.style.fontSize).toBe('');
});

test('okunabilir mod ve sesli oku düğmeleri', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/');
  await k.click(await screen.findByRole('button', { name: 'Erişilebilirlik menüsünü aç' }));
  const panel = await screen.findByRole('dialog', { name: 'Erişilebilirlik Menüsü' });
  await k.click(within(panel).getByRole('button', { name: /Okunabilir Mod/ }));
  expect(kok).toHaveClass('a11y-okunabilir');
  // jsdom'da konuşma sentezi yok: düğme devre dışı kalır, hata vermez
  expect(within(panel).getByRole('button', { name: /Metni Sesli Oku/ })).toBeDisabled();
});

test('üst bantta Selçuk logosu var', async () => {
  uygulamayiAc('/');
  const marka = await screen.findAllByRole('link', { name: /Selçuk Üniversitesi Öğrenci Danışmanlık Merkezi: ana sayfa/ });
  expect(marka[0]!.querySelector('img')).toHaveAttribute('src', '/logo/selcuk-amblem.png');
});
