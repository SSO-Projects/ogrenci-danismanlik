// Uçtan uca kullanıcı akışları — gerçek bileşenler + mock adaptör, bellekte router.
// Kullanıcının gördüğü metinlerle ve rollerle sorgulanır (uygulama ayrıntısıyla değil).
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { mockApi } from '@/services/adapters/mock';
import { uygulamayiAc } from './yardimci';

test('giriş: oturum yoksa giriş ekranı açılır, danışman hesabıyla girilir ve çıkılır', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { girisYok: true });
  expect(await screen.findByRole('heading', { name: 'Giriş yap' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /TekSifre ile giriş yap/ })).toBeDisabled(); // demo: TekSifre bağlı değil
  await k.click(await screen.findByRole('tab', { name: /Danışman/ }));
  await k.click(await screen.findByRole('button', { name: /Dr\. Öğr\. Üyesi Murat Demir/ }));
  expect(await screen.findByRole('heading', { name: 'Merhaba Murat Hocam' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /İş kuyruğu/ })).toBeInTheDocument();
  // Öğrenci menüsü danışmanda yok
  expect(screen.queryByRole('link', { name: /Yeni işlem/ })).not.toBeInTheDocument();

  await k.click(screen.getByRole('button', { name: 'Çıkış yap' }));
  expect(await screen.findByRole('heading', { name: 'Giriş yap' })).toBeInTheDocument();
});

test('öğrenci başka bir hesapla girince kendi verisini görür', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { girisYok: true });
  await k.click(await screen.findByRole('button', { name: /Ahmet Yılmaz/ }));
  expect(await screen.findByRole('heading', { name: 'Merhaba Ahmet' })).toBeInTheDocument();
});

test('yeni işlem: yazılan cümleye göre dilekçe ve danışman konusu önerilir', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/yeni');
  await k.type(await screen.findByLabelText('Ne yapmak istiyorsun?'), 'Fizik final notuma itiraz etmek istiyorum');
  expect(await screen.findByRole('link', { name: /Sınav Sonucuna Maddi Hata İtirazı/ })).toHaveAttribute('href', '/basvuru/not-itirazi');
  expect(screen.getByRole('link', { name: /Not ve Sınav İtirazı/ })).toHaveAttribute('href', expect.stringContaining('/talep?k=not-itiraz'));
});

test('acil ifade acil yardım panelini gösterir', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/yeni');
  await k.type(await screen.findByLabelText('Ne yapmak istiyorsun?'), 'artık yaşamak istemiyorum');
  const panel = await screen.findByRole('alert');
  expect(within(panel).getByRole('link', { name: /112/ })).toHaveAttribute('href', 'tel:112');
});

test('talep sihirbazı doğrular, özet gösterir ve talebi oluşturur', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/talep?k=staj');
  expect(await screen.findByRole('radio', { name: /Staj ve İşyeri Eğitimi/ })).toBeChecked();
  await k.click(screen.getByRole('button', { name: /Devam/ }));
  await k.click(await screen.findByRole('button', { name: /Özeti gör/ }));
  expect(await screen.findByText('Başlık en az 5 karakter olmalı.')).toBeInTheDocument();
  expect(screen.getByLabelText('Kısa başlık')).toHaveFocus();
  await k.type(screen.getByLabelText('Kısa başlık'), 'Staj SGK girişi');
  await k.type(screen.getByLabelText(/Ne oldu/), 'Staj kabul yazım hazır, yarın son gün, SGK girişi için ne yapmalıyım?');
  expect(screen.getByRole('radio', { name: 'Yüksek' })).toBeChecked();
  await k.click(screen.getByRole('button', { name: /Özeti gör/ }));
  await k.click(await screen.findByRole('button', { name: /Talebi gönder/ }));
  expect(await screen.findByText(/onay kutusunu işaretlemelisin/)).toBeInTheDocument();
  await k.click(screen.getByRole('checkbox', { name: /kişisel verilerimin/ }));
  await k.click(screen.getByRole('button', { name: /Talebi gönder/ }));
  expect(await screen.findByRole('heading', { name: 'Talebin alındı' })).toBeInTheDocument();
  expect(screen.getByText(/^DNS-\d{4}-\d{5}$/)).toBeInTheDocument();
});

test('net cevap: öğrenci yanıt verince "senden yanıt bekleniyor" kalkar', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/talepler/DNS-2026-00041');
  const kart = await screen.findByRole('region', { name: 'Durum' });
  expect(within(kart).getByRole('heading', { name: 'Senden yanıt bekleniyor' })).toBeInTheDocument();
  // Danışmanın sorusu kartta alıntı olarak görünür
  expect(within(kart).getByText(/Staj takviminin bu dersle bağlantısını/)).toBeInTheDocument();
  await k.type(screen.getByLabelText('Yanıt'), 'Staj takvimim Temmuz başında, bu ders ön koşul.');
  await k.click(screen.getByRole('button', { name: /Gönder/ }));
  expect(await within(await screen.findByRole('region', { name: 'Durum' })).findByRole('heading', { name: 'Danışmanın inceliyor' })).toBeInTheDocument();
});

test('eski /taleplerim bağlantısı yeni soru sayfasına yönlenir', async () => {
  uygulamayiAc('/taleplerim/DNS-2026-00041');
  expect(await screen.findByRole('heading', { name: 'Veri Tabanı Sistemleri dersinin kontenjanı doldu', level: 1 })).toBeInTheDocument();
});

test('danışman iş kuyruğundan soruyu yan panelde açar ve birime yönlendirir', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  await k.click(await screen.findByRole('button', { name: /Fizik II final notuma itiraz/ }));
  const cekmece = await screen.findByRole('dialog');
  await within(cekmece).findByRole('heading', { name: 'Fizik II final notuma itiraz' });
  await k.click(within(cekmece).getByRole('button', { name: 'Yönlendir' }));
  expect(await within(cekmece).findByText(/birimine yönlendirildi\./)).toBeInTheDocument();
  // Gizli (PDR) talepler kuyrukta yok
  expect(screen.getByText(/gizlilik gereği bu listede yer almaz/)).toBeInTheDocument();
});

test('randevu: slot seçilir, konu URL\'den gelir, randevu listeye eklenir', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/randevu?k=ders-kaydi');
  const bos = await screen.findAllByRole('button', { name: /\d{2}:\d{2}$/ });
  await k.click(bos.find((b) => !(b as HTMLButtonElement).disabled)!);
  expect(screen.getByLabelText('Görüşme konusu')).toHaveValue('ders-kaydi');
  const once = screen.getAllByRole('button', { name: /randevusunu iptal et/ }).length;
  await k.click(screen.getByRole('button', { name: /Randevuyu onayla/ }));
  await waitFor(() => expect(screen.getAllByRole('button', { name: /randevusunu iptal et/ })).toHaveLength(once + 1));
});

test('rehber araması Türkçe karakterden bağımsız süzer', async () => {
  const k = userEvent.setup();
  uygulamayiAc('/rehber');
  await screen.findByText('Ders Kaydı ve Ders Seçimi');
  await k.type(screen.getByLabelText('Rehberde ara'), 'sifre');
  await waitFor(() => expect(screen.queryByText('Ders Kaydı ve Ders Seçimi')).not.toBeInTheDocument());
  expect(screen.getByText('OBS, E-posta ve Teknik Destek')).toBeInTheDocument();
});

test('çıkış yapınca önceki kullanıcının verisi yeniden istenmez', async () => {
  // Gerçek API'de bu istek 403 döner; casus render'dan ÖNCE kurulmalı.
  const casus = vi.spyOn(mockApi, 'danismanOgrencileri');
  const k = userEvent.setup();
  uygulamayiAc('/', { rol: 'danisman' });
  await screen.findByRole('heading', { name: 'Merhaba Murat Hocam' });
  const onceki = casus.mock.calls.length;
  await k.click(screen.getByRole('button', { name: 'Çıkış yap' }));
  await k.click(await screen.findByRole('button', { name: /Elif Kaya/ }));
  await screen.findByRole('heading', { name: 'Merhaba Elif' });
  expect(casus.mock.calls.length).toBe(onceki);
  casus.mockRestore();
});

test('konu rehberinde resmî Selçuk bağlantıları yeni sekmede ve güvenli açılır', async () => {
  uygulamayiAc('/rehber?k=degisim');
  const erasmus = await screen.findByRole('link', { name: /Erasmus\+/ });
  expect(erasmus).toHaveAttribute('href', 'https://selcuk.edu.tr/birim/index/5473');
  expect(erasmus).toHaveAttribute('target', '_blank');
  expect(erasmus).toHaveAttribute('rel', 'noopener noreferrer');
  // Kenar menüdeki OBİS kısayolu
  expect(screen.getAllByRole('link', { name: /OBİS/ })[0]).toHaveAttribute('href', 'https://obis.selcuk.edu.tr');
});

test('talep ilerleme göstergesi bulunulan adımı ve öğrenciden beklenen yanıtı gösterir', async () => {
  uygulamayiAc('/talepler/DNS-2026-00041');
  const iz = await screen.findByRole('list', { name: 'Talebin ilerleyişi' });
  const aktif = within(iz).getAllByRole('listitem').find((li) => li.getAttribute('aria-current') === 'step')!;
  expect(aktif).toHaveTextContent('İnceleniyor');
  expect(aktif).toHaveTextContent('senden yanıt bekleniyor');
});
