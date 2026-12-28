// KVKK erişim kayıtları: hangi danışman ya da yönetici, hangi öğrencinin verisine ne zaman erişti
// ve ne yaptı. Kayıtlar buradan değiştirilemez ve silinemez.

import { useDeferredValue, useState } from 'react';
import { tarihSaat } from '@/core/format';
import { csvOlustur, indir, tarihliAd } from '@/core/disaAktar';
import { useErisimKayitlari } from '@/hooks/sorgular';
import { Bos, HataKutusu, Iskelet } from '@/components/GeriBildirim';
import { Ikon } from '@/components/Ikon';
import { YonetimSayfasi } from './ortak';

const ROL = { danisman: 'Danışman', yonetici: 'Yönetici' };

export default function ErisimKayitlari() {
  return (
    <YonetimSayfasi baslik="Erişim kayıtları" aciklama="Danışman ve yöneticilerin öğrenci verisine erişimi ve yaptığı işlemler.">
      <Liste />
    </YonetimSayfasi>
  );
}

function Liste() {
  const [ogrenciNo, setOgrenciNo] = useState('');
  const [kisi, setKisi] = useState('');
  const { data, error } = useErisimKayitlari({ ogrenciNo: useDeferredValue(ogrenciNo.trim()), kisi: useDeferredValue(kisi.trim()) });
  const csv = () => indir(csvOlustur([
    ['Zaman', 'Kişi', 'Görev', 'İşlem', 'Öğrenci no', 'Kayıt'],
    ...(data ?? []).map((k) => [tarihSaat(k.zaman), k.kullaniciAd, ROL[k.kullaniciRol], k.islem, k.ogrenciNo ?? '', k.nesne ?? '']),
  ]), tarihliAd('erisim-kayitlari', 'csv'), 'text/csv;charset=utf-8');
  return (
    <section className="kart" aria-label="Erişim kayıtları">
      <div className="arac-cubugu">
        <label className="gizli-metin" htmlFor="ek-no">Öğrenci numarası</label>
        <input className="girdi" id="ek-no" type="search" inputMode="numeric" placeholder="Öğrenci numarası" value={ogrenciNo} onChange={(e) => setOgrenciNo(e.target.value)} />
        <label className="gizli-metin" htmlFor="ek-kisi">Danışman ya da yönetici</label>
        <input className="girdi" id="ek-kisi" type="search" placeholder="Danışman ya da yönetici adı" value={kisi} onChange={(e) => setKisi(e.target.value)} />
        <button type="button" className="btn btn--cizgi btn--sm" onClick={csv} disabled={!data?.length}><Ikon ad="izgara" /> Excel (CSV)</button>
      </div>
      {error ? <HataKutusu hata={error} /> : !data ? <Iskelet satir={6} /> : data.length ? (
        <div className="tablo-sar"><table className="tablo">
          <thead><tr><th>Zaman</th><th>Kişi</th><th>İşlem</th><th>Öğrenci no</th><th>Kayıt</th></tr></thead>
          <tbody>
            {data.map((k) => (
              <tr key={k.id}>
                <td>{tarihSaat(k.zaman)}</td>
                <td><span className="tablo__ana">{k.kullaniciAd}</span><div className="tablo__alt">{ROL[k.kullaniciRol]}</div></td>
                <td>{k.islem}</td>
                <td>{k.ogrenciNo ?? '—'}</td>
                <td>{k.nesne ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      ) : <Bos ikon="kalkan" baslik="Kayıt bulunamadı" metin={ogrenciNo || kisi ? 'Süzgeci değiştirip yeniden dene.' : undefined} />}
      <div className="gizlilik-notu"><Ikon ad="bilgi" /> En yeni 300 kayıt gösterilir. Aynı kişinin aynı kaydı yeniden açması 10 dakikada bir yazılır; değişikliklerin hepsi yazılır.</div>
    </section>
  );
}
