// İşlerim: öğrencinin bütün dilekçeleri ve soruları tek listede. Sekmeler öğrencinin
// sorduğu soruya göre: "Sıra bende ne var?", "Ne bekliyorum?", "Ne sonuçlandı?".

import { useState } from 'react';
import { Link } from 'react-router';
import { useBasvurular, useTalepler } from '@/hooks/sorgular';
import { Ikon } from '@/components/Ikon';
import { Bos, HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { BosKutu } from '@/components/Illustrasyonlar';
import { SayfaUst } from '@/components/UygulamaKabugu';
import { IsSatiri, isleriBirlestir, type Is } from '@/components/Isler';

type Sekme = 'sende' | 'surecte' | 'sonuc' | 'tumu';
type Tur = 'tumu' | 'basvuru' | 'talep';

const SEKMELER: { id: Sekme; ad: string; filtre: (x: Is) => boolean }[] = [
  { id: 'sende', ad: 'Sıra sende', filtre: (x) => x.ozet.bekleyenSensin },
  { id: 'surecte', ad: 'Süreçte', filtre: (x) => !x.ozet.bekleyenSensin && !x.ozet.bitti },
  { id: 'sonuc', ad: 'Sonuçlanan', filtre: (x) => x.ozet.bitti },
  { id: 'tumu', ad: 'Tümü', filtre: () => true },
];

export default function Islerim() {
  const basvurular = useBasvurular();
  const talepler = useTalepler({ kapsam: 'benim' });
  const [secim, setSecim] = useState<Sekme | null>(null);
  const [tur, setTur] = useState<Tur>('tumu');

  const hata = basvurular.error ?? talepler.error;
  if (hata) return <div className="kap sayfa-govde"><HataKutusu hata={hata} /></div>;
  if (!basvurular.data || !talepler.data) return <div className="kap sayfa-govde"><Iskelet satir={8} /></div>;

  const isler = isleriBirlestir(basvurular.data, talepler.data);
  const sende = isler.filter(SEKMELER[0]!.filtre).length;
  const sekme = secim ?? (sende ? 'sende' : 'surecte');
  const liste = isler.filter(SEKMELER.find((s) => s.id === sekme)!.filtre).filter((x) => tur === 'tumu' || x.tur === tur);

  return (
    <div className="kap sayfa-govde">
      <SayfaUst baslik="İşlerim" aciklama="Dilekçelerin ve danışmanına sorduğun her şey, şu anki durumuyla."
        aksiyon={<Link className="btn btn--sari" to="/yeni"><Ikon ad="arti" /> Yeni işlem</Link>} />
      <div className="kart">
        <div className="sekmeler" role="tablist" aria-label="Durum">
          {SEKMELER.map((s) => {
            const n = isler.filter(s.filtre).length;
            return (
              <button key={s.id} type="button" role="tab" className="sekme" aria-selected={sekme === s.id} onClick={() => setSecim(s.id)}>
                {s.ad} <span className={`sekme__sayi${s.id === 'sende' && n ? ' sekme__sayi--vurgu' : ''}`}>{n}</span>
              </button>
            );
          })}
        </div>
        <div className="tur-filtre" role="group" aria-label="Tür">
          {([['tumu', 'Hepsi'], ['basvuru', 'Dilekçeler'], ['talep', 'Sorular']] as const).map(([k, ad]) => (
            <button key={k} type="button" aria-pressed={tur === k} onClick={() => setTur(k)}>{ad}</button>
          ))}
        </div>
        <div>
          {liste.length ? <div className="is-liste is-liste--gomulu">{liste.map((x) => <IsSatiri key={x.id} is={x} />)}</div> : (
            <Bos gorsel={<BosKutu />} baslik={sekme === 'sende' ? 'Senden beklenen bir şey yok' : 'Burada kayıt yok'}
              metin={sekme === 'sende' ? 'Bir şey istendiğinde burada ve ana sayfada görürsün.' : undefined}>
              <Link className="btn btn--mavi btn--sm" to="/yeni">Yeni işlem başlat</Link>
            </Bos>
          )}
        </div>
      </div>
    </div>
  );
}
