// Danışman ekranlarında ortak parçalar: talep üzerinde işlem (yanıt, durum, yönlendirme)
// ve günlere göre gruplu randevu listesi. İş kuyruğu (DanismanPano) ve Randevular sayfası kullanır.

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ayKisa, gunAdi, gunNo, saat, tarih } from '@/core/format';
import { DURUMLAR, YANIT_SABLONLARI, acikMi } from '@/domain/talep';
import { GORUSME_TURLERI } from '@/domain/randevu';
import type { Kategori, Randevu, Talep, TalepDurumu } from '@/domain/tipler';
import { useTalepDurum, useTalepMesaj, useTalepYonlendir } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from './Ikon';
import { Bos, DurumRozeti, OncelikRozeti, Rozet, SlaRozeti } from './GeriBildirim';
import { DurumIzi, MesajAkisi, TalepBilgiKarti, YanitFormu, ZamanCizelgesi } from './TalepParcalari';
import { useToast } from './Toast';
import { BosKutu } from './Illustrasyonlar';

export function DanismanRandevuListesi({ liste, kategoriler }: { liste: Randevu[]; kategoriler: Kategori[] }) {
  if (!liste.length) return <Bos gorsel={<BosKutu />} baslik="Yaklaşan randevu yok" />;
  const gunler = new Map<string, Randevu[]>();
  for (const r of liste) {
    const g = r.bas.slice(0, 10);
    gunler.set(g, [...(gunler.get(g) ?? []), r]);
  }
  return (
    <div className="kart__govde">
      {[...gunler.values()].map((grup) => (
        <div key={grup[0]!.bas}>
          <h3 style={{ fontSize: 'var(--fs-sm)', color: 'var(--metin-soluk)', margin: '8px 0 4px' }}>{gunAdi(grup[0]!.bas)}, {tarih(grup[0]!.bas)}</h3>
          {grup.map((r) => (
            <div className="randevu-oge" key={r.id}>
              <div className="tarih-kutu" aria-hidden="true"><span className="tarih-kutu__gun">{gunNo(r.bas)}</span><span className="tarih-kutu__ay">{ayKisa(r.bas)}</span></div>
              <div className="randevu-oge__bilgi">
                <b>{saat(r.bas)} · <Link to={`/ogrenci/${r.ogrenciNo}`}>{r.ogrenciAd}</Link></b>
                <small>{kategoriler.find((k) => k.id === r.kategoriId)?.ad ?? 'Genel'} · {GORUSME_TURLERI[r.tur]}{r.not ? ` · “${r.not}”` : ''}</small>
              </div>
              <Rozet ton={r.tur === 'cevrimici' ? 'mor' : 'bilgi'} duz>{r.tur === 'cevrimici' ? 'Çevrim içi' : 'Ofis'}</Rozet>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function TalepIslemleri({ t, kategoriler }: { t: Talep; kategoriler: Kategori[] }) {
  const toast = useToast();
  const mesaj = useTalepMesaj(t.id);
  const durum = useTalepDurum(t.id);
  const yonlendir = useTalepYonlendir(t.id);
  const [sonraki, setSonraki] = useState<'' | TalepDurumu>('');
  const [yeniDurum, setYeniDurum] = useState<TalepDurumu>(t.durum);
  const birimler = [...new Set(kategoriler.map((k) => k.birim))].filter((b) => b !== 'Akademik Danışman');
  const [birim, setBirim] = useState(birimler.includes(t.atananBirim) ? t.atananBirim : birimler[0]!);

  const yanitla = async (metin: string) => {
    try {
      await mesaj.mutateAsync(metin);
      if (sonraki) await durum.mutateAsync({ durum: sonraki });
      setSonraki('');
      toast('Yanıt gönderildi');
    } catch (e) { toast(hataMesaji(e), 'hata'); throw e; }
  };

  const durumKaydet = (e: FormEvent) => {
    e.preventDefault();
    durum.mutate({ durum: yeniDurum }, { onSuccess: () => toast('Durum güncellendi'), onError: (err) => toast(hataMesaji(err), 'hata') });
  };
  const yonlendirKaydet = (e: FormEvent) => {
    e.preventDefault();
    yonlendir.mutate(birim, { onSuccess: () => toast(`${birim} birimine yönlendirildi`), onError: (err) => toast(hataMesaji(err), 'hata') });
  };

  const kucukSecim = { minHeight: 34, padding: '4px 8px', fontSize: 'var(--fs-xs)', width: 'auto' } as const;

  return (
    <>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}><DurumRozeti durum={t.durum} /> <OncelikRozeti oncelik={t.oncelik} /> <SlaRozeti talep={t} /></div>
      <div className="kart"><div className="kart__govde"><DurumIzi t={t} /></div></div>
      <div className="kart">
        <div className="kart__bas"><h3>Yazışma</h3></div>
        <div className="kart__govde">
          <MesajAkisi t={t} ben="danisman" />
          {acikMi(t) ? (
            <YanitFormu
              yerTutucu="Öğrenciye yanıt yaz…"
              gonderiliyor={mesaj.isPending}
              onGonder={yanitla}
              ek={(metin, setMetin) => (
                <>
                  <label className="gizli-metin" htmlFor="sablon">Hazır yanıt</label>
                  <select className="secim" id="sablon" style={kucukSecim} value="" onChange={(e) => {
                    const s = YANIT_SABLONLARI[Number(e.target.value)];
                    if (s) setMetin(metin ? `${metin}\n\n${s.metin}` : s.metin);
                  }}>
                    <option value="">Hazır yanıt ekle…</option>
                    {YANIT_SABLONLARI.map((y, i) => <option key={y.ad} value={i}>{y.ad}</option>)}
                  </select>
                  <label className="gizli-metin" htmlFor="sonra">Gönderince durum</label>
                  <select className="secim" id="sonra" style={kucukSecim} value={sonraki} onChange={(e) => setSonraki(e.target.value as typeof sonraki)}>
                    <option value="">Durumu değiştirme</option>
                    <option value="yanit-bekleniyor">→ Öğrenci yanıtı bekleniyor</option>
                    <option value="cozuldu">→ Çözüldü</option>
                  </select>
                </>
              )}
            />
          ) : null}
        </div>
      </div>
      {acikMi(t) ? (
        <div className="kart"><div className="kart__bas"><h3>İşlemler</h3></div>
          <div className="kart__govde islem-izgara">
            <form onSubmit={durumKaydet}>
              <label className="alan__etiket" htmlFor="yeni-durum">Durumu güncelle</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <select className="secim" id="yeni-durum" value={yeniDurum} onChange={(e) => setYeniDurum(e.target.value as TalepDurumu)}>
                  {(Object.keys(DURUMLAR) as TalepDurumu[]).map((d) => <option key={d} value={d}>{DURUMLAR[d].ad}</option>)}
                </select>
                <button className="btn btn--mavi btn--sm" type="submit" disabled={durum.isPending}>Kaydet</button>
              </div>
            </form>
            <form onSubmit={yonlendirKaydet}>
              <label className="alan__etiket" htmlFor="birim">Birime yönlendir</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                <select className="secim" id="birim" value={birim} onChange={(e) => setBirim(e.target.value)}>
                  {birimler.map((b) => <option key={b}>{b}</option>)}
                </select>
                <button className="btn btn--cizgi btn--sm" type="submit" disabled={yonlendir.isPending} aria-label="Yönlendir"><Ikon ad="yonlendir" /></button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      <TalepBilgiKarti t={t} kategori={kategoriler.find((k) => k.id === t.kategoriId)} />
      <div className="kart"><div className="kart__bas"><h3>Süreç</h3></div><div className="kart__govde"><ZamanCizelgesi t={t} /></div></div>
    </>
  );
}
