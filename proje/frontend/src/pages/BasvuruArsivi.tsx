// Danışmanın başvuru arşivi: tüm başvurular, filtre, dışa/içe aktarım ve kâğıt belge kaydı.
// Günlük iş iş kuyruğunda; burası toplu işlemler ve geçmiş kayıtlar içindir.

import { SayfaUst } from '@/components/UygulamaKabugu';
import { RolKapisi } from '@/components/Sayfa';
import { BasvuruYonetimi } from '@/components/BasvuruYonetimi';

export default function BasvuruArsivi() {
  return (
    <RolKapisi rol="danisman">
      <div className="kap sayfa-govde">
        <SayfaUst baslik="Başvuru arşivi" aciklama="Danışanlarının bütün dilekçeleri. Excel, JSON ya da ekleriyle ZIP olarak indir; toplu içe aktar; kâğıtla gelen dilekçeyi kaydet." />
        <div className="kart"><BasvuruYonetimi /></div>
      </div>
    </RolKapisi>
  );
}
