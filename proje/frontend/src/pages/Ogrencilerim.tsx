// Danışmanın "Öğrencilerim" sayfası: üzerindeki tüm öğrenciler tek tabloda.
// OBİS bilgileri (sınıf, GANO, AKTS, başarısız ders, devamsızlık), erken uyarı riski,
// açık talep ve onayını bekleyen başvuru sayısı, Öğrenci Bilgi Formu'ndaki telefon.
// Satıra tıklayınca öğrencinin profili (/ogrenci/:no) açılır. Liste CSV olarak indirilebilir.
// Danışman ataması OBİS'te yapılır; bu liste onu yalnızca okur (tek kaynak ilkesi).

import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ondalik } from '@/core/format';
import { normallestir } from '@/core/metin';
import { csvOlustur, indir, tarihliAd } from '@/core/disaAktar';
import { siradaBendeMi } from '@/domain/form';
import { STATULER, takipEdilirMi } from '@/domain/yonetim';
import { RISK_DUZEYLERI, riskHesapla, type RiskDuzeyi } from '@/domain/risk';
import { DERS_KAYDI } from '@/domain/danisman';
import type { Basvuru, DanismanlikIliskisi, DersKaydiDurumu } from '@/domain/tipler';
import { useBasvurular, useDanismanOgrencileri } from '@/hooks/sorgular';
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
    .filter((s) => !q || normallestir(`${s.o.ad} ${s.o.no} ${s.o.eposta} ${s.o.danismanNotu?.metin ?? ''}`).includes(q))
    .sort((a, b) => siralama === 'ad' ? a.o.ad.localeCompare(b.o.ad, 'tr')
      : siralama === 'gano' ? a.o.gano - b.o.gano
      : siralama === 'gorusme' ? b.o.sonGorusmeGun - a.o.sonGorusmeGun
      : (b.takip ? b.risk.puan : -1) - (a.takip ? a.risk.puan : -1) || a.o.ad.localeCompare(b.o.ad, 'tr')),
  [satirlar, sinif, risk, dk, q, siralama]);

  if (ogrenciler.error) return <HataKutusu hata={ogrenciler.error} />;
  if (!ogrenciler.data) return <div className="kart"><Iskelet satir={8} /></div>;

  const siniflar = [...new Set(ogrenciler.data.map((o) => o.sinif))].sort();
  const ortGano = ogrenciler.data.length ? ogrenciler.data.reduce((a, o) => a + o.gano, 0) / ogrenciler.data.length : 0;
  const yuksek = satirlar.filter((s) => s.takip && s.risk.duzey === 'yuksek').length;
  const bekleyen = satirlar.reduce((a, s) => a + s.onayimda, 0);

  const secilenler = liste.filter((s) => secili.has(s.o.no));
  const hepsiSecili = liste.length > 0 && secilenler.length === liste.length;
  // Toplu e-posta: kullanıcının kendi e-posta istemcisi açılır, alıcılar gizli (BCC).
  const topluEposta = `mailto:?bcc=${secilenler.map((s) => s.o.eposta).join(',')}&subject=${encodeURIComponent('Akademik danışmanlık')}`;
  // Gerçek sistemde .NET e-posta/bildirim gönderir (POST /danisman/ogrenciler/davet).
  const topluDavet = () => { setDavetEdilen((d) => new Set([...d, ...secilenler.map((s) => s.o.no)])); toast(`${secilenler.length} öğrenci görüşmeye davet edildi`); setSecili(new Set()); };
  const csv = () => indir(csvOlustur([
    ['Öğrenci No', 'Ad Soyad', 'Bölüm', 'Sınıf', 'GANO', 'AKTS', 'Başarısız ders', 'Devamsızlık uyarısı', 'Son görüşme (gün)', 'Ders kaydı', 'Kayıtlı AKTS', 'Açık talep', 'Onay bekleyen başvuru', 'Risk', 'Risk nedenleri', 'E-posta', 'Telefon', 'Danışman notu'],
    ...(secilenler.length ? secilenler : liste).map((s) => [s.o.no, s.o.ad, s.o.bolum, s.o.sinif, ondalik(s.o.gano), s.o.akts, s.o.basarisizDers, s.o.devamsizlikUyari, s.o.sonGorusmeGun,
      DERS_KAYDI[s.o.dersKaydi].ad, s.o.kayitliAkts, s.o.acikTalep, s.onayimda, RISK_DUZEYLERI[s.risk.duzey].ad, s.risk.nedenler.join('; '), s.o.eposta, s.telefon ?? '', s.o.danismanNotu?.metin ?? '']),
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
          <button type="button" className="btn btn--cizgi btn--sm" onClick={csv} disabled={!liste.length}><Ikon ad="izgara" /> Excel (CSV){secilenler.length ? `: ${secilenler.length} seçili` : ''}</button>
        </div>
        {secilenler.length ? (
          <div className="secim-cubugu" role="region" aria-label="Seçili öğrenciler">
            <span>{secilenler.length} öğrenci seçili</span>
            <a className="btn btn--mavi btn--sm" href={topluEposta}><Ikon ad="eposta" /> Toplu e-posta yaz</a>
            <button type="button" className="btn btn--cizgi btn--sm" onClick={topluDavet}><Ikon ad="takvim" /> Görüşmeye çağır</button>
            <span className="secim-cubugu__bosluk" />
            <button type="button" className="btn-baglanti" onClick={() => setSecili(new Set())}>Seçimi kaldır</button>
          </div>
        ) : null}

        {liste.length ? (
          <div className="tablo-sar"><table className="tablo ogrenci-tablo">
            <thead><tr>
              <th><input type="checkbox" aria-label="Listedeki tüm öğrencileri seç" checked={hepsiSecili} onChange={() => setSecili(hepsiSecili ? new Set() : new Set(liste.map((s) => s.o.no)))} /></th>
              <th>Öğrenci</th><th>Sınıf</th><th>GANO</th><th>AKTS</th><th>Ders kaydı</th><th>Son görüşme</th><th>Bekleyen</th><th>İletişim</th><th>Risk</th>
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
                  <td className={o.gano < 2 ? 'tehlike-metin' : undefined} style={{ fontVariantNumeric: 'tabular-nums' }}>{ondalik(o.gano)}</td>
                  <td>{o.akts}{o.basarisizDers ? <div className="tablo__alt tehlike-metin">{o.basarisizDers} başarısız</div> : null}</td>
                  <td><Rozet ton={DERS_KAYDI[o.dersKaydi].ton} duz>{DERS_KAYDI[o.dersKaydi].ad}</Rozet>{o.kayitliAkts ? <div className="tablo__alt">{o.kayitliAkts} AKTS</div> : null}</td>
                  <td className={o.sonGorusmeGun > 90 ? 'tehlike-metin' : undefined}>{o.sonGorusmeGun} gün</td>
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
                    {takip ? <Rozet ton={RISK_DUZEYLERI[r.duzey].ton}>{RISK_DUZEYLERI[r.duzey].ad}</Rozet> : <span className="soluk-metin">Takip dışı</span>}
                    {takip && r.nedenler.length ? <div className="tablo__alt risk-ilk" title={r.nedenler.join(' · ')}>{r.nedenler[0]}{r.nedenler.length > 1 ? ` +${r.nedenler.length - 1}` : ''}</div> : null}
                    {davetEdilen.has(o.no) ? <div className="tablo__alt basari-metin">Görüşmeye çağrıldı</div> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        ) : <Bos gorsel={<BosKutu />} baslik="Bu filtrede öğrenci yok" />}
        <div className="gizlilik-notu"><Ikon ad="bilgi" /> Danışman ataması OBİS'ten okunur; değişiklik için Danışman Değişikliği başvurusu ya da OBİS kullanılır. Telefon, öğrencinin Öğrenci Bilgi Formu'ndan gelir.</div>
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

