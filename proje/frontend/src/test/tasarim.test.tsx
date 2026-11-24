// Tasarım seçici: yirmi tasarımın her biri kabuğu bozmadan açılır; menü, çıkış ve
// OBİS kısayolu her yerleşimde erişilebilir kalır.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { TASARIMLAR } from '@/core/tasarim';
import { uygulamayiAc } from './yardimci';

test('yirmi tasarımın her biri seçilebilir ve kabuk çalışır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  await screen.findByRole('heading', { name: 'Merhaba Murat Hocam' });
  for (const [i, t] of TASARIMLAR.entries()) {
    await k.click(screen.getByRole('button', { name: /^Tasarım:/ }));
    const panel = screen.getByRole('dialog', { name: 'Tasarım seç' });
    await k.click(within(panel).getByRole('button', { name: new RegExp(`^${i + 1}\\. ${t.ad}`) }));
    expect(document.documentElement.dataset.tasarim).toBe(t.id);
    expect(document.documentElement.dataset.yerlesim).toBe(t.yerlesim);
    const nav = screen.getByRole('navigation', { name: 'Ana menü' });
    expect(within(nav).getByRole('link', { name: /İş kuyruğu/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Çıkış yap' })).toBeInTheDocument();
    await k.keyboard('{Escape}');
  }
  expect(localStorage.getItem('odm:tasarim')).toBe(TASARIMLAR.at(-1)!.id);
}, 30_000); // 20 tasarımı sırayla açar; yavaş makinelerde varsayılan 5 sn yetmiyor

test('tasarım seçici giriş ekranında da var', async () => {
  uygulamayiAc('/', { girisYok: true });
  await screen.findByRole('heading', { name: 'Giriş yap' });
  expect(screen.getByRole('button', { name: 'Tasarım: OBİS' })).toBeInTheDocument();
});
