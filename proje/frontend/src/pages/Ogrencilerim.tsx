// Danışmanın "Öğrencilerim" sayfası: üzerindeki tüm öğrenciler tek tabloda.
// OBİS bilgileri (sınıf, GANO, AKTS, başarısız ders, devamsızlık), erken uyarı riski,
// açık talep ve onayını bekleyen başvuru sayısı, Öğrenci Bilgi Formu'ndaki telefon.
// Satıra tıklayınca öğrencinin profili (/ogrenci/:no) açılır. Liste CSV olarak indirilebilir.
// Danışman ataması OBİS'te yapılır; bu liste onu yalnızca okur (tek kaynak ilkesi).

import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ondalik, sayi } from '@/core/format';
import { normallestir } from '@/core/metin';
import { csvOlustur, indir, tarihliAd } from '@/core/disaAktar';
import { siradaBendeMi } from '@/domain/form';
import { STATULER, takipEdilirMi } from '@/domain/yonetim';
import { RISK_DUZEYLERI, ganoYok, riskHesapla, type RiskDuzeyi } from '@/domain/risk';
import { DERS_KAYDI } from '@/domain/danisman';
import { AILE_DURUMLARI, BARINMA, ENGEL_DURUMLARI, KAN_GRUPLARI, aylikBursToplami } from '@/domain/burs';
import { ozellikUyuyor, suzgecSayisi, type OzellikSuzgeci } from '@/domain/ogrenciSuzgeci';
import type { Basvuru, DanismanlikIliskisi, DersKaydiDurumu, KanGrubu } from '@/domain/tipler';
import { useBasvurular, useDanismanOgrencileri, useDavetEt } from '@/hooks/sorgular';
import { hataMesaji } from '@/services/hata';
import { Ikon } from '@/components/Ikon';
import { RolKapisi, SayfaBasligi } from '@/components/Sayfa';
import { Bos, HataKutusu, Iskelet, Rozet } from '@/components/GeriBildirim';
import { useToast } from '@/components/Toast';
import { BosKutu } from '@/components/Illustrasyonlar';

const ILISKI: Record<Exclude<DanismanlikIliskisi, 'asil'>, { ad: string; ton: 'mor' | 'bilgi' | 'uyari' }> = {
  cap: { ad: 'ÇAP', ton: 'mor' }, yandal: { ad: 'Yan dal', ton: 'bilgi' }, vekil: { ad: 'Vekâleten', ton: 'uyari' },
};

type Siralama = 'risk' | 'ad' | 'gano' | 'gorusme';
const SIRALAMALAR: Record<Siralama, string> = { risk: 'Riske göre', ad: 'Ada göre', gano: 'GANO (düşükten)', gorusme: 'Son görüşme (en eski)' };

// Öğrencinin en son verdiği (geri çekilmemiş) Öğrenci Bilgi Formu: telefon ve adres buradan okunur.
export function sonBilgiFormu(basvurular: Basvuru[], no: string) {
  return basvurular
    .filter((b) => b.formId === 'ogrenci-bilgi' && b.ogrenci.no === no && b.durum !== 'geri-cekildi' && b.durum !== 'reddedildi')
    .sort((a, b) => +new Date(b.guncelleme) - +new Date(a.guncelleme))[0];
}

export default function Ogrencilerim() {
  return (
    <>
      <SayfaBasligi baslik="Öğrencilerim" aciklama="Danışmanı olduğun öğrencilerin akademik durumu, erken uyarı riski, iletişim bilgileri ve bekleyen işleri." />
      <RolKapisi rol="danisman"><div className="kap sayfa-govde"><Liste /></div></RolKapisi>
    </>
  );
}

function Liste() {
  const ogrenciler = useDanismanOgrencileri();
  const basvurular = useBasvurular();
  const navigate = useNavigate();
  const davet = useDavetEt();
  const toast = useToast();
  const [params] = useSearchParams();
  const [arama, setArama] = useState('');
  const [sinif, setSinif] = useState('');
  const [risk, setRisk] = useState<'' | RiskDuzeyi>((params.get('risk') as RiskDuzeyi | null) ?? '');
  const [dk, setDk] = useState<'' | DersKaydiDurumu>((params.get('dk') as DersKaydiDurumu | null) ?? '');
  const [secili, setSecili] = useState<Set<string>>(new Set());
  const [davetEdilen, setDavetEdilen] = useState<Set<string>>(new Set());
  const sec = (no: string) => setSecili((s) => { const y = new Set(s); if (y.has(no)) y.delete(no); else y.add(no); return y; });
  const [siralama, setSiralama] = useState<Siralama>('risk');
  const [ozellik, setOzellik] = useState<OzellikSuzgeci>({});
  const [gelismis, setGelismis] = useState(false);
  const ozellikDegis = <K extends keyof OzellikSuzgeci>(k: K, v: OzellikSuzgeci[K] | undefined) => setOzellik((x) => ({ ...x, [k]: v }));
  const sayiOku = (m: string) => { const n = Number(m.replace(',', '.')); return m.trim() === '' || Number.isNaN(n) ? undefined : n; };
  const q = normallestir(useDeferredValue(arama));

  const satirlar = useMemo(() => (ogrenciler.data ?? []).map((o) => {
    const b = (basvurular.data ?? []).filter((x) => x.ogrenci.no === o.no);
    return {
      o,
      risk: riskHesapla(o),
      // Kayıt donduran, değişimdeki, hazırlıktaki öğrenci erken uyarı listesine girmez.
      takip: takipEdilirMi(o.statu),
      onayimda: b.filter(siradaBendeMi).length,
      telefon: sonBilgiFormu(b, o.no)?.degerler.telefon as string | undefined,
    };
  }), [ogrenciler.data, basvurular.data]);

  const liste = useMemo(() => satirlar
    .filter((s) => !sinif || String(s.o.sinif) === sinif)
    .filter((s) => !risk || (s.takip && s.risk.duzey === risk))
    .filter((s) => !dk || s.o.dersKaydi === dk)
    .filter((s) => ozellikUyuyor(s.o, ozellik))
    .filter((s) => !q || normallestir(`${s.o.ad} ${s.o.no} ${s.o.eposta} ${s.o.danismanNotu?.metin ?? ''}`).includes(q))
    .sort((a, b) => siralama === 'ad' ? a.o.ad.localeCompare(b.o.ad, 'tr')
      : siralama === 'gano' ? a.o.gano - b.o.gano
      : siralama === 'gorusme' ? (b.o.sonGorusmeGun ?? Infinity) === (a.o.sonGorusmeGun ?? Infinity) ? 0 : (b.o.sonGorusmeGun ?? Infinity) - (a.o.sonGorusmeGun ?? Infinity)
      : (b.takip ? b.risk.puan : -1) - (a.takip ? a.risk.puan : -1) || a.o.ad.localeCompare(b.o.ad, 'tr')),
  [satirlar, sinif, risk, dk, q, siralama, ozellik]);

  if (ogrenciler.error) return <HataKutusu hata={ogrenciler.error} />;
  if (!ogrenciler.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const siniflar = [...new Set(ogrenciler.data.map((o) => o.sinif))].sort();
  const iller = (alan: 'dogumYeri' | 'aileIli') => [...new Set(ogrenciler.data.map((o) => o.profil?.[alan]).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'tr'));
  const aktifSuzgec = suzgecSayisi(ozellik);
  const notlu = ogrenciler.data.filter((o) => !ganoYok(o));
  const ortGano = notlu.length ? notlu.reduce((a, o) => a + o.gano, 0) / notlu.length : 0;
  const yuksek = satirlar.filter((s) => s.takip && s.risk.duzey === 'yuksek').length;
  const bekleyen = satirlar.reduce((a, s) => a + s.onayimda, 0);

  const secilenler = liste.filter((s) => secili.has(s.o.no));
  const hepsiSecili = liste.length > 0 && secilenler.length === liste.length;
  // Toplu e-posta: kullanıcının kendi e-posta istemcisi açılır, alıcılar gizli (BCC).
  const topluEposta = `mailto:?bcc=${secilenler.map((s) => s.o.eposta).join(',')}&subject=${encodeURIComponent('Akademik danışmanlık')}`;
  // Öğrenciye bildirim ve e-posta gider; randevuyu kendisi seçer.
  const topluDavet = () => {
    const nolar = secilenler.map((s) => s.o.no);
    davet.mutate({ ogrenciNolar: nolar }, {
      onSuccess: ({ gonderilen }) => { setDavetEdilen((d) => new Set([...d, ...nolar])); toast(`${gonderilen} öğrenci görüşmeye davet edildi`); setSecili(new Set()); },
      onError: (e) => toast(hataMesaji(e), 'hata'),
    });
  };
  const csv = () => indir(csvOlustur([
    ['Öğrenci No', 'Ad Soyad', 'Bölüm', 'Sınıf', 'GANO', 'AKTS', 'Başarısız ders', 'Devamsızlık uyarısı', 'Son görüşme (gün)', 'Ders kaydı', 'Kayıtlı AKTS', 'Açık talep', 'Onay bekleyen başvuru', 'Risk', 'Risk nedenleri', 'E-posta', 'Telefon', 'Danışman notu',
      'Doğum yeri', 'Ailenin ili', 'Kan grubu', 'Şehit/gazi yakını', 'Engel durumu', 'Barınma', 'Aile durumu', 'Hane geliri (TL)', 'Hanedeki kişi', 'Öğrenim gören kardeş',
      'Burs alıyor', 'Burslar', 'Aylık burs toplamı (TL)', 'Burs puanı'],
    ...(secilenler.length ? secilenler : liste).map((s) => [s.o.no, s.o.ad, s.o.bolum, s.o.sinif, ganoYok(s.o) ? '' : ondalik(s.o.gano), s.o.akts, s.o.basarisizDers ?? '', s.o.devamsizlikUyari ?? '', s.o.sonGorusmeGun ?? '',
      s.o.dersKaydi ? DERS_KAYDI[s.o.dersKaydi].ad : '', s.o.kayitliAkts ?? '', s.o.acikTalep, s.onayimda, RISK_DUZEYLERI[s.risk.duzey].ad, s.risk.nedenler.join('; '), s.o.eposta, s.telefon ?? '', s.o.danismanNotu?.metin ?? '',
      ...(() => { const p = s.o.profil ?? {}; const b = s.o.burslar; return [
        p.dogumYeri ?? '', p.aileIli ?? '', p.kanGrubu ?? '', p.sehitGaziYakini === undefined ? '' : p.sehitGaziYakini ? 'Evet' : 'Hayır', p.engel ? ENGEL_DURUMLARI[p.engel] : '',
        p.barinma ? BARINMA[p.barinma] : '', p.aileDurumu ? AILE_DURUMLARI[p.aileDurumu] : '', p.haneGeliri ?? '', p.haneKisi ?? '', p.okuyanKardes ?? '',
        b ? (b.length ? 'Evet' : 'Hayır') : '', (b ?? []).map((x) => `${x.kurum}: ${x.ad} (${x.aylikTutar} TL)`).join('; '), b ? aylikBursToplami(b) : '', s.o.bursPuani?.puan ?? '',
      ]; })()]),
  ]), tarihliAd('ogrencilerim', 'csv'), 'text/csv;charset=utf-8');

  return (
    <>
      <div className="kpi-izgara">
        <Kpi ikon="kisiler" deger={String(ogrenciler.data.length)} etiket="Danışan öğrenci" />
        <Kpi ikon="grafik" deger={ondalik(ortGano)} etiket="Ortalama GANO" />
        <Kpi ikon="uyari" deger={String(yuksek)} etiket="Yüksek riskli" uyari={yuksek > 0} />
        <Kpi ikon="dosya" deger={String(bekleyen)} etiket="Onayını bekleyen başvuru" uyari={bekleyen > 0} />
      </div>

      <div className="kart">
        <div className="arac-cubugu">
          <label className="gizli-metin" htmlFor="o-ara">Öğrenci ara</label>
          <input className="girdi" id="o-ara" type="search" placeholder="Ad, numara, e-posta ya da notlarında ara…" value={arama} onChange={(e) => setArama(e.target.value)} />
          <label className="gizli-metin" htmlFor="o-sinif">Sınıf</label>
          <select className="secim" id="o-sinif" value={sinif} onChange={(e) => setSinif(e.target.value)}>
            <option value="">Tüm sınıflar</option>
            {siniflar.map((s) => <option key={s} value={s}>{s}. sınıf</option>)}
          </select>
          <label className="gizli-metin" htmlFor="o-risk">Risk</label>
          <select className="secim" id="o-risk" value={risk} onChange={(e) => setRisk(e.target.value as typeof risk)}>
            <option value="">Tüm risk düzeyleri</option>
            {(Object.keys(RISK_DUZEYLERI) as RiskDuzeyi[]).map((r) => <option key={r} value={r}>{RISK_DUZEYLERI[r].ad} risk</option>)}
          </select>
          <label className="gizli-metin" htmlFor="o-dk">Ders kaydı</label>
          <select className="secim" id="o-dk" value={dk} onChange={(e) => setDk(e.target.value as typeof dk)}>
            <option value="">Tüm ders kayıtları</option>
            {(Object.keys(DERS_KAYDI) as DersKaydiDurumu[]).map((k) => <option key={k} value={k}>Ders kaydı: {DERS_KAYDI[k].ad}</option>)}
          </select>
          <label className="gizli-metin" htmlFor="o-sira">Sıralama</label>
          <select className="secim" id="o-sira" value={siralama} onChange={(e) => setSiralama(e.target.value as Siralama)}>
            {(Object.keys(SIRALAMALAR) as Siralama[]).map((s) => <option key={s} value={s}>{SIRALAMALAR[s]}</option>)}
          </select>
          <button type="button" className="btn btn--cizgi btn--sm" aria-expanded={gelismis} aria-controls="o-ozellik" onClick={() => setGelismis((g) => !g)}>
            <Ikon ad="buyutec" /> Özellik süzgeci{aktifSuzgec ? ` (${aktifSuzgec})` : ''}
          </button>
          <button type="button" className="btn btn--cizgi btn--sm" onClick={csv} disabled={!liste.length}><Ikon ad="izgara" /> Excel (CSV){secilenler.length ? `: ${secilenler.length} seçili` : ''}</button>
        </div>
        {gelismis || aktifSuzgec ? (
          <div className="arac-cubugu arac-cubugu--ikincil ozellik-suzgeci" id="o-ozellik" role="group" aria-label="Özellik süzgeci">
            <label>GANO en az<input className="girdi" inputMode="decimal" placeholder="örn. 3,5" value={ozellik.ganoEnAz ?? ''} onChange={(e) => ozellikDegis('ganoEnAz', sayiOku(e.target.value))} /></label>
            <label>GANO en çok<input className="girdi" inputMode="decimal" value={ozellik.ganoEnCok ?? ''} onChange={(e) => ozellikDegis('ganoEnCok', sayiOku(e.target.value))} /></label>
            <label>Doğum yeri
              <select className="secim" value={ozellik.dogumYeri ?? ''} onChange={(e) => ozellikDegis('dogumYeri', e.target.value || undefined)}>
                <option value="">Hepsi</option>{iller('dogumYeri').map((i) => <option key={i}>{i}</option>)}
              </select>
            </label>
            <label>Ailenin yaşadığı il
              <select className="secim" value={ozellik.aileIli ?? ''} onChange={(e) => ozellikDegis('aileIli', e.target.value || undefined)}>
                <option value="">Hepsi</option>{iller('aileIli').map((i) => <option key={i}>{i}</option>)}
              </select>
            </label>
            <label>Kan grubu
              <select className="secim" value={ozellik.kanGrubu ?? ''} onChange={(e) => ozellikDegis('kanGrubu', (e.target.value || undefined) as KanGrubu | undefined)}>
                <option value="">Hepsi</option>{KAN_GRUPLARI.map((k) => <option key={k}>{k}</option>)}
              </select>
            </label>
            <label>Şehit / gazi yakını
              <select className="secim" value={ozellik.sehitGazi ?? ''} onChange={(e) => ozellikDegis('sehitGazi', (e.target.value || undefined) as OzellikSuzgeci['sehitGazi'])}>
                <option value="">Hepsi</option><option value="evet">Evet</option><option value="hayir">Hayır</option>
              </select>
            </label>
            <label>Engel durumu
              <select className="secim" value={ozellik.engel ?? ''} onChange={(e) => ozellikDegis('engel', (e.target.value || undefined) as OzellikSuzgeci['engel'])}>
                <option value="">Hepsi</option><option value="var">Engelli (hepsi)</option><option value="resmi">Raporlu</option><option value="beyan">Raporsuz (beyan)</option><option value="yok">Yok</option>
              </select>
            </label>
            <label>Burs
              <select className="secim" value={ozellik.burs ?? ''} onChange={(e) => ozellikDegis('burs', (e.target.value || undefined) as OzellikSuzgeci['burs'])}>
                <option value="">Hepsi</option><option value="alan">Burs alanlar</option><option value="almayan">Burs almayanlar</option>
              </select>
            </label>
            <label>Burs puanı en az<input className="girdi" inputMode="numeric" placeholder="örn. 70" value={ozellik.bursPuaniEnAz ?? ''} onChange={(e) => ozellikDegis('bursPuaniEnAz', sayiOku(e.target.value))} /></label>
            <span className="ozellik-suzgeci__ozet" aria-live="polite">{liste.length} öğrenci</span>
            {aktifSuzgec ? <button type="button" className="btn-baglanti" onClick={() => setOzellik({})}>Süzgeci temizle</button> : null}
          </div>
        ) : null}
        {secilenler.length ? (
          <div className="secim-cubugu" role="region" aria-label="Seçili öğrenciler">
            <span>{secilenler.length} öğrenci seçili</span>
            <a className="btn btn--mavi btn--sm" href={topluEposta}><Ikon ad="eposta" /> Toplu e-posta yaz</a>
            <button type="button" className="btn btn--cizgi btn--sm" onClick={topluDavet} disabled={davet.isPending}><Ikon ad="takvim" /> Görüşmeye çağır</button>
            <span className="secim-cubugu__bosluk" />
            <button type="button" className="btn-baglanti" onClick={() => setSecili(new Set())}>Seçimi kaldır</button>
          </div>
        ) : null}

        {liste.length ? (
          <div className="tablo-sar"><table className="tablo ogrenci-tablo">
            <thead><tr>
              <th><input type="checkbox" aria-label="Listedeki tüm öğrencileri seç" checked={hepsiSecili} onChange={() => setSecili(hepsiSecili ? new Set() : new Set(liste.map((s) => s.o.no)))} /></th>
              <th>Öğrenci</th><th>Sınıf</th><th>GANO</th><th>AKTS</th><th>Ders kaydı</th><th>Son görüşme</th><th>Bekleyen</th><th>İletişim</th><th>Burs</th><th>Risk</th>
            </tr></thead>
            <tbody>
              {liste.map(({ o, risk: r, takip, onayimda, telefon }) => (
                <tr key={o.no} data-tikla tabIndex={0} aria-label={`${o.ad} profilini aç`}
                  onClick={() => navigate(`/ogrenci/${o.no}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/ogrenci/${o.no}`); }}>
                  <td onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`${o.ad} seç`} checked={secili.has(o.no)} onChange={() => sec(o.no)} /></td>
                  <td><Link className="tablo__ana" to={`/ogrenci/${o.no}`} onClick={(e) => e.stopPropagation()}>{o.ad}</Link><div className="tablo__alt">{o.no}{o.takipBekleyen ? ` · ${o.takipBekleyen} takip` : ''}</div>
                    {o.iliski !== 'asil' || !takip ? (
                      <div className="bekleyen-rozetler">
                        {o.iliski !== 'asil' ? <Rozet ton={ILISKI[o.iliski].ton} duz>{ILISKI[o.iliski].ad}{o.iliski === 'vekil' && o.vekaletBit ? ` · ${o.vekaletBit.split('-').reverse().join('.')}'e kadar` : ''}</Rozet> : null}
                        {!takip ? <Rozet ton={STATULER[o.statu!].ton} duz>{STATULER[o.statu!].ad}</Rozet> : null}
                      </div>
                    ) : null}
                    {o.danismanNotu ? <div className="tablo-not" title={o.danismanNotu.metin}><Ikon ad="dosya" /><span>{o.danismanNotu.metin}</span></div> : null}</td>
                  <td>{o.sinif}</td>
                  <td className={o.gano < 2 && !ganoYok(o) ? 'tehlike-metin' : undefined} style={{ fontVariantNumeric: 'tabular-nums' }}>{ganoYok(o) ? <span className="soluk-metin">Henüz yok</span> : ondalik(o.gano)}</td>
                  <td>{o.akts}{o.basarisizDers ? <div className="tablo__alt tehlike-metin">{o.basarisizDers} başarısız</div> : null}</td>
                  <td>{o.dersKaydi ? <Rozet ton={DERS_KAYDI[o.dersKaydi].ton} duz>{DERS_KAYDI[o.dersKaydi].ad}</Rozet> : <span className="soluk-metin">Bilinmiyor</span>}{o.kayitliAkts ? <div className="tablo__alt">{o.kayitliAkts} AKTS</div> : null}</td>
                  <td className={(o.sonGorusmeGun ?? 0) > 90 ? 'tehlike-metin' : undefined}>{o.sonGorusmeGun == null ? <span className="soluk-metin">Kayıt yok</span> : `${o.sonGorusmeGun} gün`}</td>
                  <td>
                    <div className="bekleyen-rozetler">
                      {onayimda ? <Rozet ton="uyari" duz>{onayimda} başvuru</Rozet> : null}
                      {o.acikTalep ? <Rozet ton="bilgi" duz>{o.acikTalep} talep</Rozet> : null}
                      {!onayimda && !o.acikTalep ? '—' : null}
                    </div>
                  </td>
                  <td>
                    <div className="iletisim-ikonlar">
                      <a href={`mailto:${o.eposta}`} onClick={(e) => e.stopPropagation()} aria-label={`${o.ad}: e-posta yaz (${o.eposta})`} title={o.eposta}><Ikon ad="eposta" /></a>
                      {telefon ? <a href={`tel:${telefon.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()} aria-label={`${o.ad}: ara (${telefon})`} title={telefon}><Ikon ad="telefon" /></a> : null}
                    </div>
                  </td>
                  <td>
                    {o.bursPuani ? <><span style={{ fontVariantNumeric: 'tabular-nums' }}>{o.bursPuani.puan}</span><span className="soluk-metin"> puan</span></> : '—'}
                    {o.burslar?.length ? <div className="tablo__alt">{sayi(aylikBursToplami(o.burslar))} TL/ay</div> : null}
                  </td>
                  <td>
                    {takip ? <Rozet ton={RISK_DUZEYLERI[r.duzey].ton}>{RISK_DUZEYLERI[r.duzey].ad}</Rozet> : <span className="soluk-metin">Takip dışı</span>}
                    {takip && r.nedenler.length ? <div className="tablo__alt risk-ilk" title={r.nedenler.join(' · ')}>{r.nedenler[0]}{r.nedenler.length > 1 ? ` +${r.nedenler.length - 1}` : ''}</div> : null}
                    {davetEdilen.has(o.no) ? <div className="tablo__alt basari-metin">Görüşmeye çağrıldı</div> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Bos gorsel={<BosKutu />} baslik="Bu filtrede öğrenci yok" />}
        <div className="gizlilik-notu"><Ikon ad="bilgi" /> Danışman ataması OBİS'ten okunur; değişiklik için Danışman Değişikliği başvurusu ya da OBİS kullanılır. Telefon, öğrencinin Öğrenci Bilgi Formu'ndan gelir. Doğum yeri, aile ili, kan grubu, engel, şehit/gazi yakınlığı ve burslar öğrencinin kendi beyanıdır; bilgi girmeyen öğrenci o süzgeçte çıkmaz.</div>
      </div>
    </>
  );
}

function Kpi({ ikon, deger, etiket, uyari = false }: { ikon: string; deger: string; etiket: string; uyari?: boolean }) {
  return (
    <div className={`kart kpi${uyari ? ' kpi--uyari' : ''}`}>
      <span className="ikon-kutu"><Ikon ad={ikon} /></span>
      <div><div className="kpi__deger">{deger}</div><div className="kpi__etiket">{etiket}</div></div>
    </div>
  );
}

