import { Link } from 'react-router';
import { Bos } from '@/components/GeriBildirim';
import { KayipIllus } from '@/components/Illustrasyonlar';

export default function Bulunamadi() {
  return (
    <div className="kap sayfa-govde">
      <title>Sayfa bulunamadı</title>
      <div className="kart">
        <Bos gorsel={<KayipIllus />} baslik="Aradığın sayfa bulunamadı" metin="Bağlantı eski ya da hatalı olabilir.">
          <Link className="btn btn--mavi" to="/">Ana sayfaya dön</Link>
        </Bos>
      </div>
    </div>
  );
}
