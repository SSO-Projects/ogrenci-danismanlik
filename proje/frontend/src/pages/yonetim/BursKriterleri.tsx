// Süper yöneticinin "Burs kriterleri" sayfası: burs puanının hangi bilgilerden, kaç puanla
// hesaplanacağı burada belirlenir. Kriter eklenir, kapatılır, kademeleri ve puanları değiştirilir;
// kaydedilince bütün öğrencilerin burs puanı yeni kurallarla yeniden hesaplanır (kod değişmez).

import { useState } from 'react';
import { tarihSaat } from '@/core/format';
import { VARSAYILAN_BURS_KRITERLERI } from '@/data/burs';
import { BURS_ALANLARI, bursKriterleriHatasi } from '@/domain/burs';
import type { BursAlani, BursKademesi, BursKriteri, BursKriterleri as Kriterler } from '@/domain/tipler';
import { useBursKriterleri, useBursKriterleriKaydet } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { HataKutusu, Iskelet, NotKutusu, Rozet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { useToast } from '@/components/Toast';
import { YonetimSayfasi } from './ortak';

export default function BursKriterleri() {
  const kriterler = useBursKriterleri();
  return (
    <YonetimSayfasi baslik="Burs kriterleri" aciklama="Burs puanının hangi bilgilerden ve kaç puanla hesaplanacağını belirle.">
      {kriterler.error ? <HataKutusu hata={kriterler.error} />
        : !kriterler.data ? <div className="kart"><Iskelet satir={8} /></div>
          : <Duzenleyici key={kriterler.data.guncelleme ?? 'ilk'} veri={kriterler.data} />}
    </YonetimSayfasi>
  );
}

const sayiOku = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));
const ilkKademe = (alan: BursAlani): BursKademesi => {
  const sec = BURS_ALANLARI[alan].secenekler;
  return sec ? { etiket: Object.values(sec)[0]!, deger: Object.keys(sec)[0]!, puan: 0 } : { etiket: '', puan: 0 };
};

function Duzenleyici({ veri }: { veri: Kriterler }) {
  const kaydet = useBursKriterleriKaydet();
  const toast = useToast();
  const [liste, setListe] = useState<BursKriteri[]>(() => structuredClone(veri.kriterler));
  const [hata, setHata] = useState('');
  const kriterDegis = (i: number, y: Partial<BursKriteri>) => setListe((l) => l.map((k, j) => (j === i ? { ...k, ...y } : k)));
  const kademeDegis = (i: number, n: number, y: Partial<BursKademesi>) =>
    kriterDegis(i, { kademeler: liste[i]!.kademeler.map((x, j) => (j === n ? { ...x, ...y } : x)) });
  const tavan = liste.filter((k) => k.aktif).reduce((a, k) => a + Math.max(0, ...k.kademeler.map((x) => x.puan || 0)), 0);

  const gonder = () => {
    const h = bursKriterleriHatasi(liste);
    setHata(h ?? '');
    if (h) return;
    kaydet.mutate(liste, { onSuccess: () => toast('Burs kriterleri güncellendi'), onError: (err) => setHata(hataMesaji(err)) });
  };

  return (
    <div className="burs-kriterleri">
      <NotKutusu tur="bilgi" ikon="bilgi">
        Her etkin kriterde öğrencinin durumuna uyan <b>ilk kademenin</b> puanı alınır. Burs puanı, toplanan puanın en yüksek olası toplama ({tavan}) oranıdır ve 100 üzerinden gösterilir.
        {veri.guncelleme ? ` Son değişiklik: ${tarihSaat(veri.guncelleme)}, ${veri.guncelleyen}.` : ' Şu an başlangıç (örnek) değerler geçerli.'}
      </NotKutusu>

      {liste.map((k, i) => {
        const alan = BURS_ALANLARI[k.alan];
        return (
          <section className="kart" key={k.id} aria-label={k.ad || 'Yeni kriter'}>
            <div className="kart__bas">
              <h3>{k.ad || 'Yeni kriter'}</h3>
              <Rozet ton={k.aktif ? 'basari' : 'notr'} duz>{k.aktif ? `En çok ${Math.max(0, ...k.kademeler.map((x) => x.puan || 0))} puan` : 'Kapalı'}</Rozet>
            </div>
            <div className="kart__govde hoca-form">
              <div className="form-izgara">
                <div className="alan"><label htmlFor={`bk-ad-${i}`}>Kriter adı</label><input className="girdi" id={`bk-ad-${i}`} maxLength={80} value={k.ad} onChange={(e) => kriterDegis(i, { ad: e.target.value })} /></div>
                <div className="alan">
                  <label htmlFor={`bk-alan-${i}`}>Hangi bilgiye bakılır</label>
                  <select className="secim" id={`bk-alan-${i}`} value={k.alan} onChange={(e) => { const a = e.target.value as BursAlani; kriterDegis(i, { alan: a, kademeler: [ilkKademe(a)] }); }}>
                    {(Object.keys(BURS_ALANLARI) as BursAlani[]).map((a) => <option key={a} value={a}>{BURS_ALANLARI[a].ad}</option>)}
                  </select>
                </div>
                <label className="onay burs-kriterleri__aktif"><input type="checkbox" checked={k.aktif} onChange={(e) => kriterDegis(i, { aktif: e.target.checked })} /><span>Puanlamaya dahil</span></label>
              </div>

              <div className="tablo-sar"><table className="tablo kademe-tablo">
                <caption className="gizli-metin">{k.ad} kademeleri</caption>
                <thead><tr><th>Kademe adı</th>{alan.secenekler ? <th>Seçenek</th> : <><th>En az{alan.birim ? ` (${alan.birim})` : ''}</th><th>En çok{alan.birim ? ` (${alan.birim})` : ''}</th></>}<th>Puan</th><th /></tr></thead>
                <tbody>
                  {k.kademeler.map((x, n) => (
                    <tr key={n}>
                      <td><input className="girdi" aria-label={`${k.ad}: ${n + 1}. kademe adı`} maxLength={60} value={x.etiket} onChange={(e) => kademeDegis(i, n, { etiket: e.target.value })} /></td>
                      {alan.secenekler ? (
                        <td>
                          <select className="secim" aria-label={`${k.ad}: ${n + 1}. kademe seçeneği`} value={x.deger ?? ''} onChange={(e) => kademeDegis(i, n, { deger: e.target.value })}>
                            {Object.entries(alan.secenekler).map(([d, ad]) => <option key={d} value={d}>{ad}</option>)}
                          </select>
                        </td>
                      ) : (
                        <>
                          <td><input className="girdi" inputMode="decimal" placeholder="sınırsız" aria-label={`${k.ad}: ${n + 1}. kademe alt sınırı`} value={x.enAz ?? ''} onChange={(e) => kademeDegis(i, n, { enAz: sayiOku(e.target.value) })} /></td>
                          <td><input className="girdi" inputMode="decimal" placeholder="sınırsız" aria-label={`${k.ad}: ${n + 1}. kademe üst sınırı`} value={x.enCok ?? ''} onChange={(e) => kademeDegis(i, n, { enCok: sayiOku(e.target.value) })} /></td>
                        </>
                      )}
                      <td><input className="girdi kademe-tablo__puan" inputMode="numeric" aria-label={`${k.ad}: ${n + 1}. kademe puanı`} value={Number.isNaN(x.puan) ? '' : x.puan} onChange={(e) => kademeDegis(i, n, { puan: sayiOku(e.target.value) ?? NaN })} /></td>
                      <td><button type="button" className="btn-baglanti" disabled={k.kademeler.length < 2} onClick={() => kriterDegis(i, { kademeler: k.kademeler.filter((_, j) => j !== n) })}>Sil</button></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
              <div className="burs-alt">
                <button type="button" className="btn btn--cizgi btn--sm" onClick={() => kriterDegis(i, { kademeler: [...k.kademeler, ilkKademe(k.alan)] })}><Ikon ad="arti" /> Kademe ekle</button>
                <button type="button" className="btn btn--tehlike btn--sm" disabled={liste.length < 2} onClick={() => setListe((l) => l.filter((_, j) => j !== i))}>Kriteri kaldır</button>
              </div>
            </div>
          </section>
        );
      })}

      {hata ? <div className="not-kutu not-kutu--tehlike" role="alert"><Ikon ad="uyari" /><p>{hata}</p></div> : null}
      <div className="kart burs-kriterleri__kaydet">
        <button type="button" className="btn btn--cizgi" onClick={() => setListe((l) => [...l, { id: `k-${Date.now().toString(36)}`, ad: '', alan: 'gano', aktif: true, kademeler: [ilkKademe('gano')] }])}><Ikon ad="arti" /> Kriter ekle</button>
        <button type="button" className="btn-baglanti" onClick={() => { setListe(structuredClone(VARSAYILAN_BURS_KRITERLERI)); setHata(''); }}>Başlangıç değerlerine dön</button>
        <span className="arac-cubugu__ayrac" />
        <button type="button" className="btn btn--mavi" onClick={gonder} disabled={kaydet.isPending}>Kriterleri kaydet</button>
      </div>
    </div>
  );
}
