// Katalog verisinin (konular + SSS) tek kaynağı frontend/src/data/*.ts'tir.
// Bu betik onu backend'in ilk kurulum tohumuna (gömülü JSON) aktarır:
//   npm run katalog:aktar
// Node 22.6+ TypeScript tiplerini doğrudan ayıklar; ek araç gerekmez.
import { writeFileSync } from 'node:fs';
import { KATEGORILER } from '../src/data/kategoriler.ts';
import { SSS } from '../src/data/sss.ts';

const hedef = new URL('../../backend/src/OgrenciDanismanlik.Infrastructure/Tohum/', import.meta.url);
const kategoriler = KATEGORILER.map((k, i) => ({ sira: i + 1, gizli: false, selfServis: null, baglantilar: [], ...k }));
writeFileSync(new URL('kategoriler.json', hedef), JSON.stringify(kategoriler, null, 2) + '\n');
writeFileSync(new URL('sss.json', hedef), JSON.stringify(SSS.map((s, i) => ({ sira: i + 1, ...s })), null, 2) + '\n');
console.log(`${kategoriler.length} konu, ${SSS.length} soru aktarıldı → ${hedef.pathname}`);
