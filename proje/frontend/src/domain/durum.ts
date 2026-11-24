// "Net cevap": öğrencinin her kaydı (dilekçe ya da soru) için tek bakışta okunacak durum.
//  - baslik   : şu an ne oldu ("Danışmanının onayında", "Cevaplandı")
//  - aciklama : senden ne bekleniyor / ne olacak, düz cümleyle
//  - cevap    : varsa verilen yanıt ya da karar metni (alıntı)
//  - eylem    : öğrencinin yapması gereken tek şey (yoksa yok)
// Teknik durum adları ("yanit-bekleniyor", "onayda") öğrenciye gösterilmez.

import { tarih } from '@/core/format';
import { aktifAdim } from './form';
import { acikMi, slaDurumu, type Ton } from './talep';
import type { Basvuru, Talep } from './tipler';

export interface DurumOzeti {
  ton: Ton;
  ikon: string;
  baslik: string;
  aciklama: string;
  cevap?: { yazar: string; metin: string };
  eylem?: { ad: string; yol: string };
  bekleyenSensin: boolean;
  bitti: boolean;
}

export function basvuruOzeti(b: Basvuru): DurumOzeti {
  const adim = aktifAdim(b);
  const kalan = b.adimlar.filter((a) => a.durum === 'sirada').length;
  const sonKarar = [...b.adimlar].reverse().find((a) => a.karar);
  switch (b.durum) {
    case 'duzeltme': {
      const iade = b.adimlar.find((a) => a.durum === 'iade');
      return {
        ton: 'turuncu', ikon: 'donus', baslik: 'Düzeltmen gerekiyor', bekleyenSensin: true, bitti: false,
        aciklama: `${iade?.ad ?? 'Onay makamı'} dilekçeni bir düzeltme için geri gönderdi. Düzeltip yeniden gönderdiğinde aynı yerden devam eder.`,
        cevap: iade?.karar ? { yazar: iade.ad, metin: iade.karar.not } : undefined,
        eylem: { ad: 'Düzelt ve yeniden gönder', yol: `/basvuru/${b.formId}?duzelt=${b.no}` },
      };
    }
    case 'onaylandi':
      return {
        ton: 'basari', ikon: 'onay', baslik: 'Onaylandı', bekleyenSensin: false, bitti: true,
        aciklama: `Dilekçen ${b.adimlar.length} makamın hepsinden onay aldı. Onaylı dilekçeyi PDF olarak indirebilirsin; kâğıt çıktıya gerek yok.`,
        cevap: sonKarar?.karar?.not ? { yazar: sonKarar.ad, metin: sonKarar.karar.not } : undefined,
      };
    case 'reddedildi': {
      const ret = b.adimlar.find((a) => a.durum === 'reddedildi');
      return {
        ton: 'tehlike', ikon: 'kapat', baslik: 'Kabul edilmedi', bekleyenSensin: false, bitti: true,
        aciklama: `${ret?.ad ?? 'Onay makamı'} dilekçeni kabul etmedi. Gerekçesi aşağıda. Sormak istediğin bir şey varsa danışmanına yazabilirsin.`,
        cevap: ret?.karar ? { yazar: ret.ad, metin: ret.karar.not } : undefined,
        eylem: { ad: 'Danışmana sor', yol: '/talep' },
      };
    }
    case 'geri-cekildi':
      return { ton: 'notr', ikon: 'kapat', baslik: 'Geri çektin', bekleyenSensin: false, bitti: true, aciklama: 'Bu dilekçe senin isteğinle durduruldu.' };
    default:
      return {
        ton: 'bilgi', ikon: 'saat', baslik: adim ? `${adim.ad} inceliyor` : 'İnceleniyor', bekleyenSensin: false, bitti: false,
        aciklama: `Senden bir şey beklenmiyor.${kalan ? ` Bu onaydan sonra ${kalan} makam daha var.` : ' Bu son onay.'} Her adımda sana bildirim gelir.`,
      };
  }
}

export function talepOzeti(t: Talep): DurumOzeti {
  const sonCevap = [...t.mesajlar].reverse().find((m) => m.yazar !== 'ogrenci');
  const cevap = sonCevap ? { yazar: sonCevap.yazarAd, metin: sonCevap.metin } : undefined;
  if (t.durum === 'yanit-bekleniyor') {
    return {
      ton: 'turuncu', ikon: 'zil', baslik: 'Senden yanıt bekleniyor', bekleyenSensin: true, bitti: false,
      aciklama: 'Danışmanın bir bilgi istedi. Yanıt verene kadar sorun beklemede kalır.', cevap,
      eylem: { ad: 'Yanıtla', yol: `/talepler/${t.id}` },
    };
  }
  if (!acikMi(t)) {
    return {
      ton: 'basari', ikon: 'onay', baslik: 'Cevaplandı', bekleyenSensin: false, bitti: true,
      aciklama: 'Sorunun sonuçlandı. Aynı konu devam ediyorsa yeni soru açabilirsin.', cevap,
    };
  }
  const sla = slaDurumu(t);
  const birim = t.durum === 'yonlendirildi' ? `${t.atananBirim} birimine iletildi` : t.durum === 'inceleniyor' ? 'Danışmanın inceliyor' : 'Alındı, sırada';
  return {
    ton: sla.gecikti ? 'tehlike' : 'bilgi', ikon: 'saat', baslik: birim, bekleyenSensin: false, bitti: false,
    aciklama: sla.gecikti
      ? `Söz verilen yanıt süresi geçti (${tarih(t.slaBitis)}). Danışmanının listesinde gecikmiş olarak en üstte duruyor.`
      : `Senden bir şey beklenmiyor. En geç ${tarih(t.slaBitis)} tarihine kadar yanıt alacaksın.`,
    cevap,
  };
}
