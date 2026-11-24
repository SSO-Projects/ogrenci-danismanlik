// Sık sorulan sorular. Talep açmadan çözülebilecek konular burada kalır;
// böylece danışmanlara yalnızca gerçekten insan gerektiren talepler düşer.

import type { Sss } from '@/domain/tipler';

export const SSS: Sss[] = [
  { id: 's1', kategoriId: 'ders-kaydi', soru: 'Danışmanım ders seçimimi onaylamadı, ne yapmalıyım?', cevap: 'Ret gerekçesi OBS\'de ve bu sistemde görünür. Seçimini düzeltip yeniden onaya gönderebilir ya da talebine yanıt yazarak danışmanına sorabilirsin.' },
  { id: 's2', kategoriId: 'ders-kaydi', soru: 'Kontenjanı dolan bir derse nasıl kayıt olurum?', cevap: 'Kontenjan artırımı bölüm başkanlığının kararıdır. "Ders Kaydı" kategorisinde talep açıp dersin kodunu ve neden bu dönem alman gerektiğini yazarsan danışmanın talebi bölüme iletir.' },
  { id: 's3', kategoriId: 'not-itiraz', soru: 'Sınav notuma itiraz süresi ne kadar?', cevap: 'Sonuçların ilanından itibaren genellikle 5 iş günüdür. Kesin süre için birimin eğitim-öğretim yönetmeliğine bak; süre geçtiyse itiraz değerlendirmeye alınmayabilir.' },
  { id: 's4', kategoriId: 'devamsizlik', soru: 'Sağlık raporu devamsızlıktan sayılır mı?', cevap: 'Rapor devamsızlığı silmez ancak raporlu olduğun günlerdeki sınavlar için mazeret hakkı doğurur. Raporu 5 iş günü içinde yüklemelisin.' },
  { id: 's5', kategoriId: 'belge', soru: 'Öğrenci belgesini nereden alırım?', cevap: 'e-Devlet\'te "Öğrenci Belgesi Sorgulama" hizmetinden karekodlu olarak anında alabilirsin. Islak imzalı belge gerekiyorsa talep oluştur.' },
  { id: 's6', kategoriId: 'teknik', soru: 'OBS şifremi unuttum.', cevap: 'OBS giriş ekranındaki "Şifremi Unuttum" bağlantısı kurumsal e-postana sıfırlama bağlantısı gönderir. E-postana da erişemiyorsan teknik destek talebi aç.' },
  { id: 's7', kategoriId: 'psikolojik', soru: 'Psikolojik danışmanlık görüşmem kimseyle paylaşılır mı?', cevap: 'Hayır. Görüşmeler gizlilik ilkesine tabidir; akademik danışmanın dahil hiç kimse içeriği göremez. Yalnızca hayati risk durumunda yasal yükümlülükler geçerlidir.' },
  { id: 's8', kategoriId: 'staj', soru: 'Staj için SGK girişimi kim yapar?', cevap: 'Zorunlu stajlarda SGK girişini üniversite yapar. Başvurunu staj başlangıcından en az 15 gün önce teslim etmen gerekir.' },
  { id: 's9', kategoriId: 'mezuniyet', soru: 'Tek dersim kaldı, ne yapabilirim?', cevap: 'Mezuniyet için tek dersi kalan öğrenciler tek ders sınavına başvurabilir. Başvuru tarihleri akademik takvimde ilan edilir.' },
  { id: 's10', kategoriId: 'burs', soru: 'Kısmi zamanlı öğrenci çalışmasına nasıl başvururum?', cevap: 'Başvurular dönem başında SKS tarafından duyurulur. Başvuru formunu ve gelir durumu belgeni süre içinde teslim etmelisin.' },
  { id: 's11', kategoriId: 'akademik', soru: 'GANO\'m 2.00\'nin altına düştü, ne olur?', cevap: 'Akademik uyarı alırsın ve bir sonraki dönem ders yükün sınırlanabilir. Danışmanınla görüşüp tekrar edeceğin dersleri planlamak en hızlı toparlanma yoludur.' },
  { id: 's12', kategoriId: 'gecis', soru: 'Çift anadal için not ortalaması şartı nedir?', cevap: 'Genellikle başvuru anında GANO\'nun en az 3.00 olması ve bölümünde ilk %20\'de bulunman istenir. Şartlar her yıl kontenjan ilanında açıklanır.' },
];
