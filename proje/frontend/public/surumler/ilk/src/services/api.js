// Arayüzün veriye tek giriş kapısı. Sayfalar yalnızca buradan içe aktarır;
// hangi adaptörün (mock / http) çalıştığını bilmezler.

import { API } from '../config.js';
import * as mock from './adapters/mock.js';
import * as http from './adapters/http.js';

const adaptor = API.mod === 'http' ? http : mock;

// Sözleşme: iki adaptör de bu adların hepsini sağlamak zorunda.
const SOZLESME = [
  'oturum', 'rolDegistir',
  'kategoriler', 'sss', 'duyurular',
  'talepListele', 'talepGetir', 'talepOlustur', 'talepMesajEkle', 'talepDurumGuncelle', 'talepYonlendir',
  'randevuSlotlari', 'randevuOlustur', 'randevuListele', 'randevuIptal',
  'danismanOgrencileri', 'istatistikler', 'demoSifirla',
];

const eksik = SOZLESME.filter((ad) => typeof adaptor[ad] !== 'function');
if (eksik.length) throw new Error(`API adaptörü eksik: ${eksik.join(', ')}`);

export const api = Object.freeze(Object.fromEntries(SOZLESME.map((ad) => [ad, adaptor[ad]])));
