// Arayüzün veriye tek giriş kapısı. Bileşenler bunu doğrudan değil,
// hooks/sorgular.ts içindeki TanStack Query kancaları üzerinden kullanır.
// Hangi adaptörün (mock / http) çalıştığını hiçbir bileşen bilmez.
//
// Koşul doğrudan import.meta.env üzerinden yazıldı: Vite bunu derleme anında
// sabite çevirir, böylece üretim paketinde (http) mock adaptörü ve demo verisi
// hiç yer almaz (tree-shaking).

import type { DanismanlikApi } from '@/domain/tipler';
import { mockApi } from './adapters/mock';
import { httpApi } from './adapters/http';

export const api: DanismanlikApi = import.meta.env.VITE_API_MODU === 'http' ? httpApi : mockApi;
