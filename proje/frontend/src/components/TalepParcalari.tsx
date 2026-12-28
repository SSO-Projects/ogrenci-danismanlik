// Talep ekranlarında (öğrenci "Taleplerim" ve danışman çekmecesi) ortak parçalar.

import { useState, type FormEvent, type ReactNode } from 'react';
import { gorece, tarihSaat } from '@/core/format';
import type { Kategori, Talep, TalepDurumu } from '@/domain/tipler';
import { hataMesaji } from '@/services/hata';
import { dosyaIndir } from './BasvuruParcalari';
import { useToast } from './Toast';
import { Ikon } from './Ikon';
import { DurumRozeti, OncelikRozeti, SlaRozeti } from './GeriBildirim';

export function TalepOzeti({ t, kategori }: { t: Talep; kategori?: Kategori }) {
  return (
    <>
      <div className="talep-oge__ust"><span>{t.id}</span><span>{gorece(t.guncelleme)}</span></div>
      <b>{t.baslik}</b>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <DurumRozeti durum={t.durum} /> <OncelikRozeti oncelik={t.oncelik} />
        <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--metin-ince)' }}>{kategori?.ad}</span>
      </div>
    </>
  );
}

export function ZamanCizelgesi({ t }: { t: Talep }) {
  return (
    <div className="zaman">
      {t.gecmis.map((g, i) => (
        <div className="zaman__oge" key={i}>
          <span className="zaman__nokta" aria-hidden="true" />
          <p className="zaman__metin">{g.metin}</p>
          <span className="zaman__alt">{g.yazar} · {tarihSaat(g.zaman)}</span>
        </div>
      ))}
    </div>
  );
}

// ben: kendi mesajlarını sağa hizalamak için
export function MesajAkisi({ t, ben }: { t: Talep; ben: 'ogrenci' | 'danisman' }) {
  const toast = useToast();
  const liste = [
    { id: 'ilk', yazar: 'ogrenci' as const, yazarAd: t.ogrenciAd, zaman: t.olusturma, metin: t.aciklama, ilk: true },
    ...t.mesajlar.map((m) => ({ ...m, ilk: false })),
  ];
  return (
    <>
      <div className="mesajlar">
        {liste.map((m) => (
          <div key={m.id} className={`mesaj ${m.yazar === ben ? 'mesaj--ben' : 'mesaj--karsi'}`}>
            <div className="mesaj__ust"><b>{m.yazarAd}</b><span>{tarihSaat(m.zaman)}</span>{m.ilk ? <span>· ilk talep</span> : null}</div>
            <div className="mesaj__balon">{m.metin}</div>
          </div>
        ))}
      </div>
      {t.ekler.length ? (
        <ul className="ek-liste" style={{ marginTop: 14 }}>
          {t.ekler.map((e, i) => (
            <li key={e.dosyaId ?? i}><Ikon ad="atac" />{e.ad}
              {e.dosyaId ? <button type="button" aria-label={`${e.ad} indir`} onClick={() => dosyaIndir({ id: e.dosyaId!, ad: e.ad }).catch((x) => toast(hataMesaji(x), 'hata'))}>İndir</button> : null}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

interface YanitFormuOzellik {
  yerTutucu?: string;
  gonderiliyor: boolean;
  onGonder: (metin: string) => Promise<unknown>; // hata fırlatırsa metin korunur
  // Gönder düğmesinin solundaki alan (şablon seçimi vb.). Metni değiştirebilmesi için setter alır.
  ek?: (metin: string, setMetin: (m: string) => void) => ReactNode;
}

export function YanitFormu({ yerTutucu = 'Yanıtını yaz…', gonderiliyor, onGonder, ek }: YanitFormuOzellik) {
  const [metin, setMetin] = useState('');
  const gonder = async (e: FormEvent) => {
    e.preventDefault();
    if (!metin.trim()) return;
    try {
      await onGonder(metin.trim());
      setMetin(''); // yalnızca başarılıysa temizle; hata olursa yazılan kaybolmasın
    } catch { /* hata bildirimi çağıran bileşende */ }
  };
  return (
    <form className="yanit-kutu" onSubmit={gonder}>
      <label className="gizli-metin" htmlFor="yanit-metin">Yanıt</label>
      <textarea className="metin-alani" id="yanit-metin" value={metin} onChange={(e) => setMetin(e.target.value)} placeholder={yerTutucu} required maxLength={3000} />
      <div className="yanit-kutu__alt">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{ek?.(metin, setMetin)}</div>
        <button className="btn btn--mavi" type="submit" disabled={gonderiliyor || !metin.trim()}><Ikon ad="gonder" /> Gönder</button>
      </div>
    </form>
  );
}

export function TalepBilgiKarti({ t, kategori }: { t: Talep; kategori?: Kategori }) {
  const satir = (etiket: string, deger: ReactNode) => (
    <div><dt style={{ color: 'var(--metin-ince)', fontSize: 'var(--fs-xs)' }}>{etiket}</dt><dd style={{ margin: 0, fontWeight: 600, color: 'var(--metin)' }}>{deger}</dd></div>
  );
  return (
    <div className="kart"><div className="kart__govde">
      <dl style={{ margin: 0, display: 'grid', gap: 12, fontSize: 'var(--fs-sm)' }}>
        {satir('Konu', kategori?.ad)}
        {satir('Sorumlu birim', t.atananBirim)}
        {satir('Yanıt süresi', <SlaRozeti talep={t} />)}
        {satir('Oluşturma', tarihSaat(t.olusturma))}
        {t.gizli ? <div style={{ display: 'flex', gap: 6, alignItems: 'center', color: 'var(--mor)', fontWeight: 600 }}><Ikon ad="kilit" /> Gizli talep</div> : null}
      </dl>
    </div></div>
  );
}

// Talebin nerede olduğunu tek bakışta gösteren ilerleme şeridi.
// "Birime yönlendirildi" adımı her talepte olmaz; hiç yaşanmadan talep sonuçlandıysa "gerekmedi" yazar.
const IZ_ADIMLARI: { durum: TalepDurumu; ad: string }[] = [
  { durum: 'alindi', ad: 'Alındı' },
  { durum: 'inceleniyor', ad: 'İnceleniyor' },
  { durum: 'yonlendirildi', ad: 'Birimde' },
  { durum: 'cozuldu', ad: 'Sonuçlandı' },
];
const SIRA: Record<TalepDurumu, number> = { alindi: 0, inceleniyor: 1, 'yanit-bekleniyor': 1, yonlendirildi: 2, cozuldu: 3, kapandi: 3 };

export function DurumIzi({ t }: { t: Talep }) {
  const simdiki = SIRA[t.durum];
  const yasanan = new Set(t.gecmis.map((g) => g.durum).filter(Boolean));
  return (
    <ol className="durum-izi" aria-label="Talebin ilerleyişi">
      {IZ_ADIMLARI.map((a, i) => {
        const atlandi = a.durum === 'yonlendirildi' && simdiki > i && !yasanan.has('yonlendirildi');
        const hal = atlandi ? 'atlandi' : i < simdiki ? 'tamam' : i === simdiki ? 'aktif' : 'bekliyor';
        const alt = atlandi ? 'gerekmedi'
          : i === simdiki && t.durum === 'yanit-bekleniyor' ? 'senden yanıt bekleniyor'
          : i === simdiki && simdiki < 3 ? 'şu an burada' : '';
        return (
          <li key={a.durum} data-hal={hal} aria-current={hal === 'aktif' ? 'step' : undefined}>
            <span className="durum-izi__nokta" aria-hidden="true">{hal === 'tamam' || (hal === 'aktif' && simdiki === 3) ? <Ikon ad="tik" /> : null}</span>
            <span className="durum-izi__ad">{a.ad}</span>
            {alt ? <span className="durum-izi__alt">{alt}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
