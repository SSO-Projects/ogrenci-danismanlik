// Arayüz tasarımı seçimi (demo/karşılaştırma için). Seçilen tasarım <html data-tasarim>
// ve <html data-yerlesim> olarak yazılır; renkler ve yerleşim CSS'te bu iki niteliğe bağlıdır.
// Tercih tarayıcıda saklanır; ?tasarim=<id> adresiyle de açılabilir.

import { useSyncExternalStore } from 'react';
import { API } from '@/config';

export type Yerlesim = 'klasik' | 'kenar' | 'sekme' | 'ray' | 'hap';

export interface Tasarim {
  id: string;
  ad: string;
  aciklama: string;
  yerlesim: Yerlesim;
  renkler: [string, string, string]; // seçicideki küçük örnek: zemin, ana renk, vurgu
  grup: 'onceki' | 'yeni' | 'selcuk' | 'dunya';
}

export const TASARIMLAR: Tasarim[] = [
  { id: 'klasik', ad: 'Klasik', aciklama: 'İlk tasarımın üst menüsü ve bandı, yeni sayfalarla', yerlesim: 'klasik', renkler: ['#f8fafc', '#153165', '#ffc90d'], grup: 'onceki' },
  { id: 'kenar', ad: 'Sol menü', aciklama: 'Giriş sistemli ilk tasarım: lacivert sol menü', yerlesim: 'kenar', renkler: ['#f8fafc', '#153165', '#ffc90d'], grup: 'onceki' },
  { id: 'obis', ad: 'OBİS', aciklama: 'OBİS gibi simgeli yatay sekmeler ve kimlik tablosu', yerlesim: 'sekme', renkler: ['#f3f6fa', '#153165', '#1c458b'], grup: 'onceki' },
  { id: 'sade', ad: 'Sade', aciklama: 'Açık gri kenar menü, nötr renkler, yoğun ve sessiz', yerlesim: 'kenar', renkler: ['#ffffff', '#18181b', '#2563eb'], grup: 'yeni' },
  { id: 'gece', ad: 'Gece', aciklama: 'Koyu tema, göz yormayan lacivert zemin', yerlesim: 'sekme', renkler: ['#0b1220', '#16213a', '#ffc90d'], grup: 'yeni' },
  { id: 'modern', ad: 'Modern', aciklama: 'Simge şeridi, yuvarlak kartlar, uygulama hissi', yerlesim: 'ray', renkler: ['#eef3fb', '#1c458b', '#ffc90d'], grup: 'yeni' },
  { id: 'zarif', ad: 'Zarif', aciklama: 'Krem zemin, tırnaklı başlıklar, hap biçimli üst menü', yerlesim: 'hap', renkler: ['#f6f3ec', '#1f3a5f', '#b8862b'], grup: 'yeni' },
  { id: 'kurumsal', ad: 'Kurumsal', aciklama: 'e-Devlet tadında: köşeli, yoğun, lacivert sekme bandı', yerlesim: 'sekme', renkler: ['#eceff3', '#0d2d5e', '#c8102e'], grup: 'yeni' },
  // Selçuk sistemlerinden
  { id: 'obis-asil', ad: 'OBİS aslı', aciklama: 'OBİS\'in kendisi: açık mavi bant, Verdana, kutulu sekmeler', yerlesim: 'sekme', renkler: ['#ffffff', '#5b8fbf', '#3a7bbf'], grup: 'selcuk' },
  { id: 'bologna', ad: 'Bologna', aciklama: 'Bologna Bilgi Paketi: koyu arduvaz menü, sarı çizgi, mavi bağlantılar', yerlesim: 'klasik', renkler: ['#f8faff', '#2d3e50', '#ffc900'], grup: 'selcuk' },
  { id: 'selbis', ad: 'Merkezi Giriş', aciklama: 'SELBİS ve Merkezi Giriş: açık gri zemin, beyaz menü, yuvarlak kartlar', yerlesim: 'kenar', renkler: ['#eef2f6', '#ffffff', '#1c458b'], grup: 'selcuk' },
  { id: 'uzem', ad: 'UZEM', aciklama: 'Uzaktan eğitim (Moodle): beyaz üst menü, mavi vurgu', yerlesim: 'klasik', renkler: ['#f8f9fa', '#ffffff', '#0f6cbf'], grup: 'selcuk' },
  // Başka sitelerden
  { id: 'teams', ad: 'Teams', aciklama: 'Microsoft Teams / Office 365: gri uygulama şeridi, mor vurgu', yerlesim: 'ray', renkler: ['#f5f5f5', '#ebebeb', '#5b5fc7'], grup: 'dunya' },
  { id: 'github', ad: 'GitHub', aciklama: 'Koyu üst bant, yan yana sekmeler, turuncu alt çizgi', yerlesim: 'sekme', renkler: ['#ffffff', '#1f2328', '#fd8c73'], grup: 'dunya' },
  { id: 'notion', ad: 'Notion', aciklama: 'Sıcak beyaz, sade yan menü, büyük başlıklar', yerlesim: 'kenar', renkler: ['#ffffff', '#f7f7f5', '#37352f'], grup: 'dunya' },
  { id: 'apple', ad: 'Apple', aciklama: 'Buzlu cam üst menü, açık gri zemin, bol boşluk', yerlesim: 'hap', renkler: ['#f5f5f7', '#ffffff', '#0071e3'], grup: 'dunya' },
  { id: 'material', ad: 'Google', aciklama: 'Material 3 / Classroom: hap göstergeli şerit, yumuşak mavi', yerlesim: 'ray', renkler: ['#f0f4f9', '#d3e3fd', '#0b57d0'], grup: 'dunya' },
  { id: 'stripe', ad: 'Stripe', aciklama: 'Panel düzeni: beyaz yan menü, mor vurgu, ince gölgeli kartlar', yerlesim: 'kenar', renkler: ['#f6f9fc', '#ffffff', '#635bff'], grup: 'dunya' },
  { id: 'oyunsu', ad: 'Oyunsu', aciklama: 'Duolingo tadında: kalın kenarlar, basılan düğmeler, yeşil', yerlesim: 'hap', renkler: ['#ffffff', '#58cc02', '#1cb0f6'], grup: 'dunya' },
  { id: 'gazete', ad: 'Gazete', aciklama: 'Gazete sayfası: tırnaklı başlıklar, siyah çizgiler, köşesiz', yerlesim: 'klasik', renkler: ['#fbfaf7', '#111111', '#a50e0e'], grup: 'dunya' },
];

// Eski sürümlerin kendisi: arşivden derlenip public/surumler/ altına konmuştur, olduğu gibi açılır.
export interface EskiSurum { id: string; ad: string; aciklama: string; adres: string; renkler: [string, string, string] }
export const ESKI_SURUMLER: EskiSurum[] = [
  { id: 'ilk', ad: 'İlk sürüm', aciklama: '25 Eylül: düz HTML, tanıtım ana sayfası ve yönlendirme kutusu', adres: '/surumler/ilk/index.html', renkler: ['#f8fafc', '#0d2d5e', '#ffc90d'] },
  { id: 'v2', ad: 'İlk React sürümü', aciklama: '1 Ekim: form revizyonundan önceki site', adres: '/surumler/v2/index.html#/', renkler: ['#f8fafc', '#1c458b', '#ffc90d'] },
  { id: 'v3', ad: 'Formlu sürüm', aciklama: '3 Ekim: dijital formlar, Hızlı Menü, öğrenci/danışman anahtarı', adres: '/surumler/v3/index.html#/', renkler: ['#f8fafc', '#153165', '#ffc90d'] },
];

const ANAHTAR = 'odm:tasarim';
export const VARSAYILAN = 'obis';
const dinleyiciler = new Set<() => void>();

function oku(): string {
  if (API.mod === 'http') return VARSAYILAN; // gerçek sistemde tek tasarım
  try {
    const url = new URLSearchParams(window.location.search).get('tasarim');
    if (url && TASARIMLAR.some((t) => t.id === url)) return url;
    const kayit = localStorage.getItem(ANAHTAR);
    if (kayit && TASARIMLAR.some((t) => t.id === kayit)) return kayit;
  } catch { /* depolama kapalı olabilir */ }
  return VARSAYILAN;
}

let secili = typeof window === 'undefined' ? VARSAYILAN : oku();

export function tasarimBul(id: string): Tasarim {
  return TASARIMLAR.find((t) => t.id === id) ?? TASARIMLAR.find((t) => t.id === VARSAYILAN)!;
}

export function tasarimUygula(id: string = secili) {
  const t = tasarimBul(id);
  document.documentElement.dataset.tasarim = t.id;
  document.documentElement.dataset.yerlesim = t.yerlesim;
}

export function tasarimSec(id: string) {
  secili = tasarimBul(id).id;
  try { localStorage.setItem(ANAHTAR, secili); } catch { /* yok say */ }
  tasarimUygula(secili);
  dinleyiciler.forEach((f) => f());
}

export function useTasarim(): Tasarim {
  const id = useSyncExternalStore(
    (f) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; },
    () => secili,
    () => VARSAYILAN,
  );
  return tasarimBul(id);
}

// Testler için: varsayılana dön.
export function tasarimSifirla() { secili = VARSAYILAN; tasarimUygula(secili); }
