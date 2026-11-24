// Dijital form kuralları ve içe/dışa aktarım biçimleri (saf fonksiyonlar).
import { describe, expect, test } from 'vitest';
import { FORMLAR } from '@/data/formlar';
import {
  adimlariKur, degerleriDogrula, eksikEkler, geriCek, ibanGecerliMi, kararUygula, sonTarihHesapla, sureUyarisi, yenidenGonder,
} from '@/domain/form';
import { crc32, zipOlustur } from '@/core/zip';
import { csvOku, iceAktarimCozumle, iceAktarimSablonu, paketJson } from '@/core/disaAktar';
import { dilekceHtml } from '@/core/dilekce';
import type { Basvuru } from '@/domain/tipler';

const form = (id: string) => FORMLAR.find((f) => f.id === id)!;

function ornekBasvuru(formId = 'mazeret-sinavi'): Basvuru {
  const f = form(formId);
  return {
    no: 'BSV-2026-00001', formId, formAd: f.ad,
    ogrenci: { no: '1', ad: 'Test Öğrenci', bolum: 'Bilgisayar', sinif: 3, gano: 2.5, eposta: 't@x', danismanAd: 'Dr. D' },
    degerler: {}, ekler: [], adimlar: adimlariKur(f), durum: 'onayda', kanal: 'sistem', gizli: false,
    dogrulamaKodu: 'ABCD-EFGH', olusturma: '2026-10-01T10:00:00Z', guncelleme: '2026-10-01T10:00:00Z', gecmis: [],
  };
}

describe('form kataloğu', () => {
  test('her form benzersiz kimlikli ve başvuru formlarının onay zinciri var', () => {
    const idler = FORMLAR.map((f) => f.id);
    expect(new Set(idler).size).toBe(idler.length);
    for (const f of FORMLAR.filter((x) => x.yontem === 'basvuru')) expect(f.onayZinciri.length, f.id).toBeGreaterThan(0);
    for (const f of FORMLAR.filter((x) => x.yontem === 'harici')) expect(f.hariciUrl, f.id).toMatch(/^https:\/\//);
  });

  test('kâğıt form arşivi dijital formlara eşlendi', () => {
    expect(form('mazeret-sinavi').kaynakFormlar.length).toBeGreaterThanOrEqual(5);
    expect(form('ders-kaydi-onay').yontem).toBe('harici'); // çifte onay kaldırıldı: OBİS tek kaynak
  });
});

describe('alan doğrulama', () => {
  test('zorunlu alanlar, seçenekler, tarih ve bilinmeyen alan', () => {
    const h = degerleriDogrula(form('not-itirazi'), { ders: 'FİZ102', sinavTuru: 'Quiz', ilanTarihi: '2026-02-30', uydurma: 'x' });
    expect(h.sinavTuru).toMatch(/Listeden/);
    expect(h.ilanTarihi).toMatch(/Geçerli bir tarih/);
    expect(h.gerekce).toMatch(/zorunludur/);
    expect(h.uydurma).toMatch(/tanımlı bir alan değil/);
  });

  test('ders listesi en fazla satırı aşamaz', () => {
    const h = degerleriDogrula(form('uc-ders'), { dersler: ['A', 'B', 'C', 'D'] });
    expect(h.dersler).toBe('En fazla 3 ders yazılabilir.');
  });

  test('IBAN mod-97 ile denetlenir', () => {
    expect(ibanGecerliMi('TR33 0006 1005 1978 6457 8413 26')).toBe(true);
    expect(ibanGecerliMi('TR33 0006 1005 1978 6457 8413 27')).toBe(false);
    expect(ibanGecerliMi('DE89370400440532013000')).toBe(false);
  });

  test('zorunlu ekler kanala göre aranır', () => {
    const f = form('kayit-dondurma');
    expect(eksikEkler(f, [], 'sistem')).toEqual(['Mazeret belgesi']);
    expect(eksikEkler(f, [], 'kagit')).toEqual(['Taranmış dilekçe']);
    expect(eksikEkler(f, ['dilekce'], 'eposta')).toEqual([]);
    expect(eksikEkler(f, [], 'ice-aktarim')).toEqual([]);
  });
});

describe('süre kuralları', () => {
  test('not itirazı: ilandan itibaren 5 iş günü (hafta sonu atlanır)', () => {
    // 2 Ekim 2026 Cuma → 5 iş günü sonra 9 Ekim Cuma
    expect(sonTarihHesapla(form('not-itirazi'), { ilanTarihi: '2026-10-02' })).toBe('2026-10-09');
  });
  test('staj: başlangıçtan en az 30 gün önce', () => {
    expect(sonTarihHesapla(form('staj-basvuru'), { baslangic: '2026-07-01' })).toBe('2026-06-01');
  });
  test('süresi geçmiş başvuru engellenmez, uyarılır', () => {
    expect(sureUyarisi('2026-10-01', new Date('2026-10-05T10:00:00'))?.ton).toBe('tehlike');
    expect(sureUyarisi('2026-10-10', new Date('2026-10-01T10:00:00'))?.ton).toBe('bilgi');
  });
});

describe('onay zinciri', () => {
  test('onaylar sırayla ilerler, son onayla başvuru sonuçlanır', () => {
    let b = ornekBasvuru();
    expect(b.adimlar.map((a) => a.durum)).toEqual(['bekliyor', 'sirada', 'sirada']);
    b = kararUygula(b, 'onayla', 'Danışman', '', '2026-10-01T11:00:00Z');
    expect(b.adimlar.map((a) => a.durum)).toEqual(['onaylandi', 'bekliyor', 'sirada']);
    b = kararUygula(b, 'onayla', 'Bölüm', '', '2026-10-01T12:00:00Z');
    b = kararUygula(b, 'onayla', 'YK', '', '2026-10-01T13:00:00Z', '2026/12');
    expect(b.durum).toBe('onaylandi');
    expect(b.adimlar[2]!.karar?.kararNo).toBe('2026/12');
    expect(() => kararUygula(b, 'onayla', 'x', '', 'z')).toThrow();
  });

  test('iade → öğrenci düzeltir → aynı makam tekrar onay bekler', () => {
    expect(() => kararUygula(ornekBasvuru(), 'iade', 'D', '  ', 'z')).toThrow(/gerekçe/);
    let b = kararUygula(ornekBasvuru(), 'iade', 'Danışman', 'Rapor okunmuyor', '2026-10-01T11:00:00Z');
    expect(b.durum).toBe('duzeltme');
    b = yenidenGonder(b, '2026-10-02T09:00:00Z', 'Öğrenci');
    expect(b.durum).toBe('onayda');
    expect(b.adimlar[0]).toMatchObject({ durum: 'bekliyor', karar: undefined });
    expect(b.gecmis.at(-1)?.metin).toMatch(/yeniden gönderildi/);
  });

  test('ret başvuruyu kapatır; kapalı başvuru geri çekilemez', () => {
    const b = kararUygula(ornekBasvuru(), 'reddet', 'Danışman', 'Koşul sağlanmıyor', 'z');
    expect(b.durum).toBe('reddedildi');
    expect(() => geriCek(b, 'z', 'Ö')).toThrow();
  });
});

describe('içe ve dışa aktarım', () => {
  test('ZIP: CRC32 doğru, imzalar yerinde', async () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    const zip = zipOlustur([{ ad: 'ekler/çağrı.txt', veri: 'merhaba' }]);
    const v = new DataView(await zip.arrayBuffer());
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint32(v.byteLength - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(v.byteLength - 22 + 10, true)).toBe(1);
  });

  test('CSV okuyucu tırnak, ayraç ve satır sonunu çözer', () => {
    expect(csvOku('﻿a;b\r\n"x;y";"satır\nsonu"\r\n')).toEqual([['a', 'b'], ['x;y', 'satır\nsonu']]);
  });

  test('CSV şablonu doldurulup geri okunur; dersler "|" ile ayrılır', () => {
    const f = form('ekle-birak');
    const sablon = iceAktarimSablonu(f);
    const doldurulmus = `${sablon}2023010112;ekle-birak;2026–2027 Güz;BİL203 Veri Yapıları | MAT201 Olasılık;;Ders yükünü dengelemek istiyorum\r\n`;
    const { satirlar, hatalar } = iceAktarimCozumle(doldurulmus, FORMLAR);
    expect(hatalar).toEqual([]);
    expect(satirlar).toEqual([{ ogrenciNo: '2023010112', formId: 'ekle-birak', degerler: {
      donem: '2026–2027 Güz', eklenecek: ['BİL203 Veri Yapıları', 'MAT201 Olasılık'], gerekce: 'Ders yükünü dengelemek istiyorum',
    } }]);
  });

  test('JSON paketi kayıpsız geri okunur', () => {
    const b = { ...ornekBasvuru(), degerler: { mazeret: 'Hastaneye yattım' } };
    const { satirlar } = iceAktarimCozumle(paketJson([b]), FORMLAR);
    expect(satirlar).toEqual([{ ogrenciNo: '1', formId: 'mazeret-sinavi', degerler: { mazeret: 'Hastaneye yattım' } }]);
    expect(iceAktarimCozumle('{"x":1}', FORMLAR).hatalar[0]?.mesaj).toMatch(/başvuru paketi/);
  });

  test('dilekçe çıktısında öğrenci metni HTML olarak çalışmaz', () => {
    const b = { ...ornekBasvuru(), degerler: { mazeret: '<script>alert(1)</script>' } };
    const html = dilekceHtml(b, form('mazeret-sinavi'));
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('ABCD-EFGH');
  });
});
