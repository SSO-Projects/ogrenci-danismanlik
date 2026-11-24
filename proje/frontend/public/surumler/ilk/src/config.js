// Kurumsal ayarlar ve veri kaynağı seçimi.
// Başka bir üniversiteye uyarlamak için yalnızca bu dosya değişir.

export const KURUM = {
  universite: 'Üniversite Adı',
  merkez: 'Öğrenci Danışmanlık Merkezi',
  kisaAd: 'ÖDM',
  eposta: 'danisma@universite.edu.tr',
  telefon: '0 (000) 000 00 00',
  adres: 'Kampüs, Rektörlük Binası Zemin Kat',
  calismaSaatleri: 'Hafta içi 08:30 – 17:30',
};

// mod: 'mock' → tarayıcıda localStorage ile çalışan sahte backend
//      'http' → gerçek REST API (src/services/adapters/http.js)
export const API = {
  mod: 'mock',
  tabanUrl: '/api/v1',
  mockGecikmeMs: 150,
};

export const ACIL_HATLAR = [
  { ad: 'Acil Çağrı', numara: '112' },
  { ad: 'Kampüs Güvenlik', numara: '0 (000) 000 00 01' },
  { ad: 'PDR Merkezi', numara: '0 (000) 000 00 02' },
];
