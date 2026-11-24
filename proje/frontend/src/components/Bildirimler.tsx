// Bildirim zili ve çekmecesi. Her rol yalnızca kendi bildirimlerini görür (sunucu süzer).
// Bir bildirime tıklayınca okundu sayılır ve varsa ilgili sayfaya gidilir.

import { useState } from 'react';
import { useNavigate } from 'react-router';
import { tarihSaat } from '@/core/format';
import type { Bildirim } from '@/domain/tipler';
import { useBildirimler, useBildirimleriOku } from '@/hooks/sorgular';
import { Cekmece } from './Katman';
import { Bos } from './GeriBildirim';
import { Ikon } from './Ikon';

export function BildirimZili() {
  const bildirimler = useBildirimler();
  const oku = useBildirimleriOku();
  const navigate = useNavigate();
  const [acik, setAcik] = useState(false);
  const liste = bildirimler.data ?? [];
  const okunmamis = liste.filter((b) => !b.okundu).length;

  const ac = (b: Bildirim) => {
    if (!b.okundu) oku.mutate([b.id]);
    if (b.baglanti) { setAcik(false); navigate(b.baglanti); }
  };

  return (
    <>
      <button type="button" className="arac bildirim-zili" onClick={() => setAcik(true)} aria-haspopup="dialog"
        aria-label={okunmamis ? `Bildirimler, ${okunmamis} okunmamış` : 'Bildirimler'}>
        <Ikon ad="zil" />
        {okunmamis ? <span className="menu-sayi menu-sayi--vurgu bildirim-zili__sayi" aria-hidden="true">{okunmamis}</span> : null}
        <span>Bildirimler</span>
      </button>
      <Cekmece acik={acik} onKapat={() => setAcik(false)} baslik="Bildirimler"
        ust={okunmamis ? <button type="button" className="btn-baglanti" onClick={() => oku.mutate(undefined)}>Tümünü okundu say</button> : null}>
        {liste.length ? (
          <ul className="bildirim-listesi">
            {liste.map((b) => (
              <li key={b.id} className={b.okundu ? 'bildirim' : 'bildirim bildirim--yeni'}>
                <button type="button" onClick={() => ac(b)}>
                  <b>{b.baslik}{!b.okundu ? <span className="gizli-metin"> (okunmamış)</span> : null}</b>
                  <span>{b.metin}</span>
                  <small>{tarihSaat(b.zaman)}</small>
                </button>
              </li>
            ))}
          </ul>
        ) : <Bos ikon="zil" baslik="Bildirim yok" metin="Danışman ataması gibi seni ilgilendiren değişiklikler burada görünür." />}
      </Cekmece>
    </>
  );
}
