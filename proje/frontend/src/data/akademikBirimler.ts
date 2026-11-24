// Selçuk Üniversitesi akademik birimleri. Kaynak: https://www.selcuk.edu.tr/anasayfa/akademik
// (Fakülteler, Enstitüler, Yüksekokullar, Meslek Yüksekokulları, Konservatuvarlar sekmeleri)
// ve Teknoloji Fakültesi bölümleri: https://www.selcuk.edu.tr/birim/teknoloji/5348
// Tarama tarihi: 24 Kasım 2026. Uydurma birim yok; adlar ve adresler sitedekiyle aynı.
//
// Sistem şimdilik yalnızca Teknoloji Fakültesi'nde (pilot) açık. Diğer birimler listelenir,
// bölümleri ve öğretim elemanları o birim sisteme alınınca eklenir.

import type { AkademikBirim, BirimTuru, Bolum } from '@/domain/tipler';

export const PILOT_BIRIM_ID = 'teknoloji';
const SITE = 'https://www.selcuk.edu.tr';

const TEKNOLOJI_BOLUMLERI: Bolum[] = [
  { id: 'bilgisayar', ad: 'Bilgisayar Mühendisliği', url: `${SITE}/birim/teknoloji-bilgisayar_muhendisligi/6465` },
  { id: 'elektrik-elektronik', ad: 'Elektrik-Elektronik Mühendisliği', url: `${SITE}/birim/teknoloji-elektrik_elektronik_muhendisligi/6467` },
  { id: 'makine', ad: 'Makine Mühendisliği', url: `${SITE}/birim/teknoloji-makine_muhendisligi/6469` },
  { id: 'mekatronik', ad: 'Mekatronik Mühendisliği', url: `${SITE}/birim/teknoloji-mekatronik_muhendisligi/6466` },
  { id: 'metalurji-malzeme', ad: 'Metalurji ve Malzeme Mühendisliği', url: `${SITE}/birim/teknoloji-metalurji_ve_malzeme_muhendisligi-fakulte_bolum/6468` },
];

// [kimlik, ad, sitedeki yol]
type Satir = [string, string, string];

const FAKULTELER: Satir[] = [
  ['aksehir-iibf', 'Akşehir İktisadi ve İdari Bilimler Fakültesi', '/birim/aksehir_iktisadi_ve_idari_bilimler_fakultesi-fakulte/5350'],
  ['aksehir-muhendislik-mimarlik', 'Akşehir Mühendislik ve Mimarlık Fakültesi', '/birim/aksehir_muhendislik_ve_mimarlik_fakultesi/5331'],
  ['beysehir-isletme', 'Beyşehir Ali Akkanat İşletme Fakültesi', '/birim/beysehir_ali_akkanat_isletme/5329'],
  ['beysehir-turizm', 'Beyşehir Ali Akkanat Turizm Fakültesi', '/birim/beysehir_ali_akkanat_turizm/5330'],
  ['eczacilik', 'Eczacılık Fakültesi', '/birim/eczacilik/5335'],
  ['edebiyat', 'Edebiyat Fakültesi', '/birim/edebiyat/5337'],
  ['egitim', 'Eğitim Fakültesi', '/birim/egitim_fakultesi/5352'],
  ['fen', 'Fen Fakültesi', '/birim/fen/5341'],
  ['guzel-sanatlar', 'Güzel Sanatlar Fakültesi', '/birim/guzel_sanatlar/5351'],
  ['hemsirelik', 'Hemşirelik Fakültesi', '/birim/hemsirelik_fakultesi/5339'],
  ['hukuk', 'Hukuk Fakültesi', '/birim/hukuk/5338'],
  ['iibf', 'İktisadi ve İdari Bilimler Fakültesi', '/birim/iktisadi_ve_idari_bilimler/5347'],
  ['ilahiyat', 'İlahiyat Fakültesi', '/birim/ilahiyat_fakultesi-fakulte/5342'],
  ['iletisim', 'İletişim Fakültesi', '/birim/iletisim/5336'],
  ['kulu-saglik-bilimleri', 'Kulu Sağlık Bilimleri Fakültesi', '/birim/kulu_saglik_bilimleri_fakultesi-fakulte/5332'],
  ['mimarlik-tasarim', 'Mimarlık ve Tasarım Fakültesi', '/birim/mimarlik_ve_tasarim_fakultesi-fakulte/5333'],
  ['dis-hekimligi', 'Nezahat Keleşoğlu Diş Hekimliği Fakültesi', '/birim/nezahat_kelesoglu_dis_hekimligi_fakultesi-fakulte/5346'],
  ['saglik-bilimleri', 'Sağlık Bilimleri Fakültesi', '/birim/saglik_bilimleri_fakultesi/5349'],
  ['spor-bilimleri', 'Spor Bilimleri Fakültesi', '/birim/besyo/5334'],
  [PILOT_BIRIM_ID, 'Teknoloji Fakültesi', '/birim/teknoloji/5348'],
  ['tip', 'Tıp Fakültesi', '/birim/tip/5344'],
  ['turizm', 'Turizm Fakültesi', '/birim/turizm/5345'],
  ['veteriner', 'Veteriner Fakültesi', '/birim/veteriner/5343'],
  ['ziraat', 'Ziraat Fakültesi', '/birim/ziraat_fakultesi/5340'],
];

const ENSTITULER: Satir[] = [
  ['egitim-bilimleri-ens', 'Eğitim Bilimleri Enstitüsü', '/birim/egitim_bilimleri_enstitusu-enstitu/5324'],
  ['fen-bilimleri-ens', 'Fen Bilimleri Enstitüsü', '/birim/fen_bilimleri_enstitusu/5323'],
  ['mevlana-ens', 'Mevlana Araştırmaları Enstitüsü', '/birim/mevlana_arastirma_ens/5328'],
  ['saglik-bilimleri-ens', 'Sağlık Bilimleri Enstitüsü', '/birim/saglik_bilimler_ens/5326'],
  ['selcuklu-ens', 'Selçuklu Araştırmaları Enstitüsü', '/birim/selcuklu_arastirmalari_enstitusu-enstitu/5325'],
  ['sosyal-bilimler-ens', 'Sosyal Bilimler Enstitüsü', '/birim/sosyal_bilimler_ens/5327'],
  ['turkiyat-ens', 'Türkiyat Araştırmaları Enstitüsü', '/birim/turkiyat_arastirmalari/5322'],
];

const YUKSEKOKULLAR: Satir[] = [
  ['aksehir-saglik-yo', 'Akşehir Kadir Yallagöz Sağlık Yüksekokulu', '/birim/aksehir_kadir_yallagoz_saglik_yo/5361'],
  ['beysehir-uygulamali-yo', 'Beyşehir Ali Akkanat Uygulamalı Bilimler Yüksekokulu', '/birim/beysehir_ali_akkanat_uygulamali_bilimler_yo/5364'],
  ['cumra-uygulamali-yo', 'Çumra Uygulamalı Bilimler Yüksekokulu', '/birim/cumra_uygulamali_bilimler_yo/5362'],
  ['sivil-havacilik-yo', 'Sivil Havacılık Yüksekokulu', '/birim/sivil_havacilik_yo/5363'],
  ['yabanci-diller-yo', 'Yabancı Diller Yüksekokulu', '/birim/yabanci_diller_yo/5365'],
];

const MESLEK_YUKSEKOKULLARI: Satir[] = [
  ['akoren-myo', 'Akören Ali Rıza Ercan Meslek Yüksekokulu', '/birim/akoren_myo/5375'],
  ['aksehir-myo', 'Akşehir Meslek Yüksekokulu', '/birim/aksehir_myo/5376'],
  ['beysehir-myo', 'Beyşehir Ali Akkanat Meslek Yüksekokulu', '/birim/beysehir_ali_akkanat_myo/5378'],
  ['bozkir-myo', 'Bozkır Meslek Yüksekokulu', '/birim/bozkir_myo/5374'],
  ['cihanbeyli-myo', 'Cihanbeyli Meslek Yüksekokulu', '/birim/cihanbeyli_myo/5369'],
  ['cumra-myo', 'Çumra Meslek Yüksekokulu', '/birim/cumra_myo/5382'],
  ['doganhisar-myo', 'Doğanhisar Meslek Yüksekokulu', '/birim/doganhisar_myo/5386'],
  ['guneysinir-myo', 'Güneysınır Meslek Yüksekokulu', '/birim/guneysinir_myo/5367'],
  ['hadim-myo', 'Hadim Meslek Yüksekokulu', '/birim/hadim_myo/5368'],
  ['huglu-myo', 'Huğlu Meslek Yüksekokulu', '/birim/huglu_myo/5370'],
  ['ilgin-myo', 'Ilgın Meslek Yüksekokulu', '/birim/ilgin_myo/5379'],
  ['kadinhani-myo', 'Kadınhanı Faik İçil Meslek Yüksekokulu', '/birim/kadinhani_faik_icil_myo/5387'],
  ['karapinar-myo', 'Karapınar Aydoğanlar Meslek Yüksekokulu', '/birim/karapinar_myo/5385'],
  ['kulu-myo', 'Kulu Meslek Yüksekokulu', '/birim/kulu_myo/5381'],
  ['saglik-hizmetleri-myo', 'Sağlık Hizmetleri Meslek Yüksekokulu', '/birim/saglik_hizmetleri_myo/5383'],
  ['sarayonu-myo', 'Sarayönü Meslek Yüksekokulu', '/birim/sarayonu_myo/5371'],
  ['siber-guvenlik-myo', 'Siber Güvenlik Meslek Yüksekokulu', '/birim/siber_guvenlik_meslek_yuksekokulu-myo/6738'],
  ['silifke-tasucu-myo', 'Silifke Taşucu Meslek Yüksekokulu', '/birim/silifke_tasucu_myo/5380'],
  ['sosyal-bilimler-myo', 'Sosyal Bilimler Meslek Yüksekokulu', '/birim/sosyal_bilimler_myo/5373'],
  ['tasarim-myo', 'Tasarım Meslek Yüksekokulu', '/birim/tasarim_meslek_yuksekokulu/5388'],
  ['taskent-myo', 'Taşkent Meslek Yüksekokulu', '/birim/taskent_myo/5377'],
  ['yunak-myo', 'Yunak Meslek Yüksekokulu', '/birim/yunak_myo/5372'],
];

const KONSERVATUVARLAR: Satir[] = [
  ['dilek-sabanci-kons', 'Dilek Sabancı Devlet Konservatuvarı', '/birim/dilek_sabanci_devlet_kons/5366'],
];

const kur = (tur: BirimTuru, satirlar: Satir[]): AkademikBirim[] => satirlar.map(([id, ad, yol]) => ({
  id, ad, tur, url: `${SITE}${yol}`,
  bolumler: id === PILOT_BIRIM_ID ? TEKNOLOJI_BOLUMLERI : [],
  aktif: id === PILOT_BIRIM_ID,
}));

export const AKADEMIK_BIRIMLER: AkademikBirim[] = [
  ...kur('fakulte', FAKULTELER),
  ...kur('enstitu', ENSTITULER),
  ...kur('yuksekokul', YUKSEKOKULLAR),
  ...kur('myo', MESLEK_YUKSEKOKULLARI),
  ...kur('konservatuvar', KONSERVATUVARLAR),
];

export const birimBul = (id: string) => AKADEMIK_BIRIMLER.find((b) => b.id === id);
export const bolumBul = (birimId: string, bolumId: string) => birimBul(birimId)?.bolumler.find((b) => b.id === bolumId);
