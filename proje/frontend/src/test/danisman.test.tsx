// Danışman işlevleri: görüşme notu, takip, toplu onay, ders kaydı filtresi ve toplu e-posta.
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { mockApi, mockOturumAc } from '@/services/adapters/mock';
import { mezuniyetDurumu } from '@/domain/danisman';
import { uygulamayiAc } from './yardimci';

test('görüşme notu profilden eklenir, geçmişte görünür ve son görüşme sıfırlanır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrenci/2023010270/gorusmeler', { rol: 'danisman' }); // Selin: 200 gündür görüşülmedi
  expect(await screen.findByText(/200 gün önce/)).toBeInTheDocument();
  expect(screen.getByText('Henüz görüşme kaydı yok')).toBeInTheDocument();
  await k.click(screen.getAllByRole('button', { name: /Görüşme notu ekle/ })[0]!);
  const pencere = await screen.findByRole('dialog', { name: /Görüşme notu: Selin Aydın/ });
  await k.click(within(pencere).getByRole('button', { name: 'Kaydet' }));
  expect(within(pencere).getByRole('alert')).toHaveTextContent(/birkaç kelimeyle/);
  await k.type(within(pencere).getByLabelText('Görüşme notu'), 'Erasmus başvurusu için ders eşleştirmesini konuştuk.');
  await k.selectOptions(within(pencere).getByLabelText(/Yönlendirilen birim/), 'Dış İlişkiler Ofisi');
  await k.click(within(pencere).getByRole('button', { name: 'Kaydet' }));
  // Liste tazelenirken düğümler yeniden çizilir; bağlı kalan düğümü bekle.
  await waitFor(() => expect(screen.getByText('Erasmus başvurusu için ders eşleştirmesini konuştuk.')).toBeInTheDocument());
  expect(screen.getByText(/Dış İlişkiler Ofisi: sonuç bekleniyor/)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText(/0 gün önce/)).toBeInTheDocument());
});

test('iş kuyruğunda takip tamamlanır ve listeden düşer', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  const kutu = await screen.findByRole('region', { name: 'Takip edilecekler' });
  await within(kutu).findAllByRole('link', { name: 'Ahmet Yılmaz' });
  const satir = within(kutu).getAllByRole('listitem').find((li) => li.textContent?.includes('Ahmet Yılmaz') && li.textContent.includes('Takip'))!;
  // Ahmet'in iki kaydı var: günü geçmiş takip ve sonucu gelmemiş PDR yönlendirmesi
  expect(within(kutu).getAllByRole('link', { name: 'Ahmet Yılmaz' })).toHaveLength(2);
  await k.click(within(satir).getByRole('button', { name: /Tamamlandı/ }));
  await waitFor(() => expect(within(kutu).getAllByRole('link', { name: 'Ahmet Yılmaz' })).toHaveLength(1));
});

test('kuyrukta seçilen dilekçeler onayla denince toplu onaylanır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  await screen.findByRole('heading', { name: 'Merhaba Murat Hocam' });
  await k.click(screen.getByRole('checkbox', { name: /Mazeret Sınavı \(Ara Sınav\), Elif Kaya: seç/ }));
  await k.click(screen.getByRole('checkbox', { name: /Ders Ekleme \/ Bırakma, Ahmet Yılmaz: seç/ }));
  expect(screen.getByText('2 dilekçe seçili')).toBeInTheDocument();
  await k.click(screen.getByRole('button', { name: /Seçilenleri onayla/ }));
  await k.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Onayla' }));
  await waitFor(() => expect(screen.queryByRole('checkbox', { name: /Ders Ekleme \/ Bırakma, Ahmet Yılmaz/ })).not.toBeInTheDocument());
  expect(screen.queryByRole('checkbox', { name: /Mazeret Sınavı \(Ara Sınav\), Elif Kaya/ })).not.toBeInTheDocument();
});

test('öğrencilerim: ders kaydı filtresi ve seçililere toplu e-posta', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrencilerim?dk=onay-bekliyor', { rol: 'danisman' });
  const tablo = await screen.findByRole('table');
  const satirlar = within(tablo).getAllByRole('row').slice(1);
  expect(satirlar.map((r) => r.querySelector('.tablo__ana')!.textContent)).toEqual(expect.arrayContaining(['Ahmet Yılmaz', 'Mehmet Öztürk', 'Selin Aydın']));
  expect(satirlar).toHaveLength(3);
  await k.click(within(tablo).getByRole('checkbox', { name: 'Listedeki tüm öğrencileri seç' }));
  const cubuk = screen.getByRole('region', { name: 'Seçili öğrenciler' });
  expect(within(cubuk).getByRole('link', { name: /Toplu e-posta yaz/ }).getAttribute('href')).toMatch(/^mailto:\?bcc=.*ahmet\.yilmaz@.*selin\.aydin@/);
});

test('görüşme kayıtları öğrenciye kapalı', async () => {
  mockOturumAc('ogrenci');
  await expect(mockApi.gorusmeListele()).rejects.toMatchObject({ durum: 403 });
});

test('mezuniyet denetimi engelleri sayar', () => {
  expect(mezuniyetDurumu({ akts: 96, gano: 1.78, basarisizDers: 3, sinif: 3 })).toMatchObject({ kalan: 144, yolunda: false, engeller: ['GANO 2,00 altında', '3 başarısız ders', 'Beklenenden 54 AKTS geride'] });
  expect(mezuniyetDurumu({ akts: 132, gano: 3.41, basarisizDers: 0, sinif: 3 }).yolunda).toBe(true);
});

test('danışman öğrenci için kalıcı not tutar; not listede ve aramada görünür', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrenci/2023010245', { rol: 'danisman' });
  const kart = await screen.findByRole('region', { name: 'Notlarım' });
  await k.click(within(kart).getByRole('button', { name: /Bu öğrenci için not ekle/ }));
  await k.type(within(kart).getByLabelText(/Elif Kaya hakkında notun/), 'Staj sonrası yüksek lisans düşünüyor.');
  await k.click(within(kart).getByRole('button', { name: 'Kaydet' }));
  await waitFor(() => expect(within(screen.getByRole('region', { name: 'Notlarım' })).getByText('Staj sonrası yüksek lisans düşünüyor.')).toBeInTheDocument());
  // Öğrenci tarafına hiçbir uçta dönmez
  mockOturumAc('ogrenci');
  await expect(mockApi.danismanNotuKaydet('2023010245', 'x')).rejects.toMatchObject({ durum: 403 });
});

test('öğrencilerim aramasında danışman notları da taranır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/ogrencilerim', { rol: 'danisman' });
  await screen.findByRole('table');
  await k.type(screen.getByLabelText('Öğrenci ara'), 'almanya');
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2));
  expect(screen.getByRole('link', { name: 'Selin Aydın' })).toBeInTheDocument();
});
