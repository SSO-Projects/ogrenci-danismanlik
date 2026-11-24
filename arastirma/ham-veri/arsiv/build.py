#!/usr/bin/env python3
"""Selçuk Üniversitesi öğrenci form arşivi kurucu."""
import re, html, os, sys, json, csv, hashlib, subprocess, unicodedata, glob
from urllib.parse import quote, unquote, urlsplit

SCR = os.path.dirname(os.path.abspath(__file__))
PAGES = os.path.join(SCR, 'pages')
DL = os.path.join(SCR, 'dl')
OUT = '/Users/yerdekalmazer/belgeler'
sys.path.insert(0, os.path.join(SCR, 'pylib'))
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128 Safari/537.36'
BASE = 'https://selcuk.edu.tr'
DOC_RE = re.compile(r'\.(docx?|pdf|xlsx?|odt|rtf)$', re.I)

BIRIM = {
    '5348': ('teknoloji', 'Teknoloji Fakültesi'),
    '5340': ('ziraat', 'Ziraat Fakültesi'),
    '5337': ('edebiyat', 'Edebiyat Fakültesi'),
    '5331': ('aksehir-muhendislik-mimarlik', 'Akşehir Mühendislik ve Mimarlık Fakültesi'),
    '5350': ('aksehir-iibf', 'Akşehir İktisadi ve İdari Bilimler Fakültesi'),
    '5344': ('tip', 'Tıp Fakültesi'),
    '5371': ('sarayonu-myo', 'Sarayönü Meslek Yüksekokulu'),
    '6465': ('teknoloji-bilgisayar-muh', 'Teknoloji Fak. Bilgisayar Mühendisliği'),
    '5473': ('erasmus', 'Erasmus Koordinatörlüğü'),
    '5463': ('farabi', 'Farabi Değişim Programı'),
    '5477': ('engelli-ogrenci-birimi', 'Engelli Öğrenci Birimi Koordinatörlüğü'),
    '5355': ('sks', 'Sağlık, Kültür ve Spor Daire Başkanlığı'),
    '5360': ('oidb', 'Öğrenci İşleri Daire Başkanlığı'),
    '5323': ('fen-bilimleri-enstitusu', 'Fen Bilimleri Enstitüsü'),
    'fen': ('fen-fakultesi', 'Fen Fakültesi'),
    'eem': ('teknoloji-eem', 'Teknoloji Fak. Elektrik-Elektronik Mühendisliği'),
    'mevzuat': ('mevzuat-gov-tr', 'Mevzuat Bilgi Sistemi (mevzuat.gov.tr)'),
}

# ---------------------------------------------------------------- link toplama
def page_url(fname):
    m = re.match(r'(sayfa|icerik)_(\d+)_(.+)\.html$', fname)
    return f'{BASE}/birim/{m.group(1)}/{m.group(2)}/{m.group(3)}', m.group(2)

def body_links(s):
    a = s.find('class="page-content"'); b = s.find('</main>', a)
    out = []
    for m in re.finditer(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', s[a:b], re.S):
        h = html.unescape(m.group(1)).strip()
        t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', m.group(2)))).strip()
        out.append((t, h))
    return out

def absolutize(h):
    if h.startswith('/contents/') or h.startswith('/Contents/'):
        return 'https://webadmin.selcuk.edu.tr/uploads' + h
    if h.startswith('/uploads/'):
        return 'https://webadmin.selcuk.edu.tr' + h
    if h.startswith('/'):
        return BASE + h
    return h

def is_doc(h):
    if 'docs.google.com/document' in h or 'drive.google.com/file' in h:
        return True
    p = unquote(urlsplit(h).path)
    return bool(DOC_RE.search(p))

SKIP_SUBSTR = [  # içerikte geçen ama öğrenci formu olmayan / alakasız
]

items = []  # dict: slug, birim, kaynak_sayfa, label, url, dest(optional), kod/ad override
def add(bkey, kaynak, label, url, **kw):
    slug, ad = BIRIM[bkey]
    items.append(dict(slug=slug, birim=ad, kaynak_sayfa=kaynak, label=label, url=url, **kw))

ORDER = ['sayfa_5348_', 'sayfa_5340_', 'sayfa_5337_', 'sayfa_5331_', 'icerik_5350_', 'sayfa_5350_',
         'sayfa_5344_', 'sayfa_5371_', 'icerik_6465_', 'sayfa_6465_', 'sayfa_5473_', 'sayfa_5463_',
         'sayfa_5477_', 'sayfa_5355_', 'sayfa_5323_']
files = []
for pre in ORDER:
    files += sorted(f for f in os.listdir(PAGES) if f.startswith(pre))
for f in files:
    if f.startswith('sayfa_5323_'):
        continue  # enstitüden sadece danışman değişikliği formu (aşağıda manuel)
    s = open(os.path.join(PAGES, f), encoding='utf-8', errors='ignore').read()
    purl, bid = page_url(f)
    for t, h in body_links(s):
        h = absolutize(h)
        if not is_doc(h):
            continue
        add(bid, purl, t, h)

# --- yan menü / manuel eklemeler
P5350 = f'{BASE}/birim/icerik/5350/ders-kaydi-ve-danisman-onaylari-hakkinda-duyuru-43169'
add('5350', P5350, 'Üstten Ders Alma Dilekçesi',
    'https://webadmin.selcuk.edu.tr/uploads/contents/aksehir_iktisadi_ve_idari_bilimler_fakultesi/icerik/50455/Üstten ders alma dilekçesi_638119737891794220.docx')
add('5350', P5350, 'FRM01 Yeni Kayıt Dilekçe Formu',
    'https://webadmin.selcuk.edu.tr/uploads/contents/041/icerik/42963/FRM01 Yeni Kayıt Dilekçe Formu (23.09.2021)_637944348997028560.doc')
add('5350', f'{BASE}/birim/sayfa/5350/kendi-istegi-ile-kayit-silme-dilekcesi-e-devlet-formu-3059', 'Selçuk Üniversitesi Öğrenci Danışmanlığı Yönergesi',
    'https://webadmin.selcuk.edu.tr/uploads/contents/aksehir_iktisadi_ve_idari_bilimler_fakultesi-fakulte/icerik/61325/selçuk_ogrencı_ danışmanlık yönergesi_08_07_2025 pdf _638935411619932886_639016651150776773.pdf',
    dest='mevzuat')
add('5350', P5350, 'Ulusal Staj Programı Uygulama Yönergesi',
    'https://webadmin.selcuk.edu.tr/uploads/Contents/aksehir_iktisadi_ve_idari_bilimler_fakultesi-fakulte/icerik-serbest/81180/Ulusal Staj Programı Uygulama Yönergesi_23072026090906.pdf',
    dest='mevzuat')
add('5344', f'{BASE}/birim/sayfa/5344/ogrenci-isleri-form-dilekceler-5989', 'Ders Değişikliği Talep Formu',
    'https://drive.google.com/file/d/1yHqX_xACr1E0xG9RehqdelvYY3lnqJD0/view?usp=sharing')
add('fen', 'https://selcuk.edu.tr/birim/fen/5333 (doğrudan dosya bağlantısı)', 'FF.09 Kayıt Dondurma Başvurusu',
    'https://webadmin.selcuk.edu.tr/uploads/Contents/fen/icerik/54777/FF.09_Kay%C4%B1t%20Dondurma%20Ba%C5%9Fvurusu_638445339223927424.pdf')
add('eem', 'Teknoloji Fak. EEM bölümü (doğrudan dosya bağlantısı)', 'Ders Kayıt Rehberi',
    'https://webadmin.selcuk.edu.tr/uploads/contents/teknoloji-elektrik_elektronik_muhendisligi/icerik/56420/EEM_DersKay%C4%B1tRehberi_638502609615952747.pdf',
    dest='rehber')
add('5323', f'{BASE}/birim/sayfa/5323/genel-formlar-9430', 'FBE-40 Danışman Değişikliği Formu',
    'https://webadmin.selcuk.edu.tr/uploads/contents/301/icerik/41040/FBE-40 Danışman Değişikliği_638035132730559739.docx')
add('mevzuat', 'https://mevzuat.gov.tr', 'Selçuk Üniversitesi Ön Lisans ve Lisans Eğitim-Öğretim ve Sınav Yönetmeliği (mevzuat.gov.tr)',
    'https://mevzuat.gov.tr/MevzuatMetin/yonetmelik/8.5.40298.pdf', dest='mevzuat')
add('5337', f'{BASE}/birim/sayfa/5337/ogrenci-dilekce-ornekleri-13745', 'S.Ü. Muafiyet ve İntibak Yönergesi (Edebiyat Fak. kopyası)',
    'https://webadmin.selcuk.edu.tr/uploads/Contents/edebiyat/icerik-serbest/81815/S.Ü. Muafiyet ve İntibak Yönergesi_17082026091442.pdf', dest='mevzuat')

# ÖİDB mevzuat (öğrenci süreçleriyle doğrudan ilgili olanlar)
OIDB_KEEP = ['ÖN LİSANS VE LİSANS EĞİTİM-ÖĞRETİM', 'HAKLI VE GEÇERLİ MAZERETLER', 'DİPLOMA, DİPLOMA EKİ',
             'ÖĞRENCİ DANIŞMANLIĞI YÖNERGESİ', 'YAN DAL YÖNERGESİ', 'ÇİFT ANA DAL', 'MUAFİYET VE İNTİBAK',
             'ÖLÇME VE DEĞERLENDİRME', 'YAZ OKULU YÖNERGESİ', 'ÖZEL ÖĞRENCİ YÖNERGESİ', 'AZAMİ SÜRE SONU',
             'YAZ OKULU UYGULAMA', 'EK MADDE 1 UYGULAMA', 'YATAY GEÇİŞ UYGULAMA']
for f in ['sayfa_5360_yonetmelik-7387.html', 'sayfa_5360_yonerge-7388.html', 'sayfa_5360_uygulama-esaslari-7389.html']:
    s = open(os.path.join(PAGES, f), encoding='utf-8').read()
    purl, _ = page_url(f)
    for t, h in body_links(s):
        tu = t.upper().replace('İ', 'İ')
        if any(k in tu for k in OIDB_KEEP) and 'LİSANSÜSTÜ' not in tu:
            add('5360', purl, t, absolutize(h), dest='mevzuat')
add('5360', f'{BASE}/birim/index/5360', '7592 Sayılı Kanun Geçici Madde 85 (Öğrenim Affı) Usul ve Esasları',
    'https://webadmin.selcuk.edu.tr/uploads/Contents/ogrenci_isleri/icerik-serbest/82181/7592 Sayılı Yükseköğretim Kanunu Ve Bazı Kanunlarda Değişiklik Yapılmasına Dair Kanun İle 2547 Sayılı Yükseköğretim Kanununa Eklenen Geçici Madde 85’in Uygulanmasında Uyulacak Usul Ve Esaslar_28082026182242.pdf',
    dest='mevzuat')

# ---------------------------------------------------------------- yardımcılar
def nfc(s): return unicodedata.normalize('NFC', s)

def enc_url(u):
    if 'google.com' in u:
        return u
    sp = urlsplit(u)
    path = quote(unquote(sp.path), safe="/()~,+'!*$;@-_.")
    path = re.sub(r'/{2,}', '/', path)
    return f'{sp.scheme}://{sp.netloc}{path}' + (f'?{sp.query}' if sp.query else '')

def norm_url(u):
    sp = urlsplit(u)
    return (sp.netloc.lower() + re.sub(r'/{2,}', '/', nfc(unquote(sp.path)).lower())
            + (sp.query if 'google' in u else ''))

def gdrive(u):
    m = re.search(r'docs\.google\.com/document/d/([\w-]+)', u)
    if m: return f'https://docs.google.com/document/d/{m.group(1)}/export?format=docx', 'docx'
    m = re.search(r'drive\.google\.com/file/d/([\w-]+)', u)
    if m: return f'https://drive.google.com/uc?export=download&id={m.group(1)}', None
    return None, None

def cap(w):
    if not w: return w
    c = w[0]; c = 'İ' if c == 'i' else ('I' if c == 'ı' else c.upper())
    return c + w[1:]

TR_LOWER = str.maketrans({'I': 'ı', 'İ': 'i'})
def tr_title(s):
    words = s.translate(TR_LOWER).lower().split(' ')
    small = {'ve', 'ile', 'için', 'veya', 'de', 'da'}
    out = []
    for i, w in enumerate(words):
        if not w: continue
        if i > 0 and w in small: out.append(w); continue
        out.append(cap(w))
    return ' '.join(out)

GENERIC = re.compile(r'^(tıklayınız\.?|\(|\)|kodlar\)|\(guidlines\)|.{0,3})$', re.I)

def stem_from_url(u):
    name = nfc(unquote(urlsplit(u).path.rsplit('/', 1)[-1]))
    return re.sub(r'\.\w{2,4}$', '', name)

def clean_name(label, url, slug):
    lab = nfc(label)
    lab = re.sub(r'^[^\w(]+', '', lab).strip(' “”"')          # emoji vb.
    if GENERIC.match(lab) or re.fullmatch(r'[\w ]+_\d{10,}', lab) or 'doldurarak' in lab:
        lab = stem_from_url(url) if not re.fullmatch(r'[0-9a-f-]{36}', stem_from_url(url)) else lab
    n = re.sub(r'\.(docx?|pdf|xlsx?|odt)$', '', lab, flags=re.I)
    n = re.sub(r'(_\d{8,})+', '', n)
    n = re.sub(r'\s*\(\d{2}\.\d{2}\.\d{4}\)\s*', ' ', n)
    n = re.sub(r'(\s*\([12]\))+', '', n)
    n = n.replace('_', ' ')
    n = re.sub(r'\s+', ' ', n).strip(' -')
    # kod çıkar
    kod = ''
    pats = [r'^(TF-ÖİŞL-\d+)', r'^(FF\.\d+)', r'^(FBE[-_ ]?\d+\w?)\b', r'^(SMYO[ _]FRM-\d+)', r'^(FRM ?\d+)',
            r'^(FORM ?-?\d+)', r'^(Form ?\d+)', r'^(EK-\d+)\b']
    for p in pats:
        m = re.match(p, n, re.I)
        if m:
            kod = m.group(1).upper().replace('_', '-').replace(' ', '')
            n = n[m.end():].strip(' -_')
            break
    if not kod and slug == 'ziraat':
        m = re.match(r'^(\d{2})\s*-\s*', n)
        if m: kod = f'ZF-{m.group(1)}'; n = n[m.end():]
    if not kod and slug == 'teknoloji-bilgisayar-muh':
        m = re.match(r'^0(\d)\s+', n)
        if m: n = n[m.end():]
    n = re.sub(r'^\d{1,2}\s+(?=[A-ZÇĞİÖŞÜa-z])', '', n) if slug in ('edebiyat', 'teknoloji-bilgisayar-muh') else n
    letters = [c for c in n if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.7 and len(n) > 5:
        n = tr_title(n)
    elif n and n[0].islower():
        n = cap(n)
    n = re.sub(r'([(-])([a-zçğıöşü])', lambda m: m.group(1) + cap(m.group(2)), n)
    n = n.replace('Üniversitesiön', 'Üniversitesi Ön')
    n = n.replace('Dilekçesi Dilekçesi', 'Dilekçesi').replace('Dilekeçesi', 'Dilekçesi')
    return kod, n.strip()

RENAME = {  # anlamsız etiketlere elle ad (str: ad, tuple: (kod, ad))
    '6b6f356f': 'Bilgisayar Mühendisliği Staj Yönergesi', '22919a2f': 'Bilgisayar Mühendisliği Staj Uygulama Esasları',
    '2026_2027_Akademik_Takvim': '2026-2027 Akademik Takvim', 'meli_ders_duyuru': '3. ve 4. Sınıf Seçmeli Dersler Duyurusu',
    'Form-2 (yaz okulu': ('FORM-2', 'Yaz Okulu Dilekçesi (Başka Üniversitenin Yaz Okulundan Ders Alacaklar)'),
    'TekUcDersSinavBasvuru': ('FORM09', 'Tek ve Üç Ders Sınavı Başvuru Formu'),
    'form%2010%20ek%20madde': ('FORM10', 'Ek Madde 1 Yatay Geçiş Dilekçesi'),
    'FORM-1 YEN': ('FORM-1', 'Kısmi Zamanlı Öğrenci İş Başvuru Formu'),
    'izin%20formu-2022': 'İzin Formu (2022)', '448cca21': 'Staj Akış Diyagramı',
    '76d04734': 'Staj Rehberi', 'ae750b15': 'Staj Sıkça Sorulan Sorular',
    'Kodlar.pdf': 'Erasmus Staj Kodları (ISCED vb.)',
    '03-4-learning-agreement': 'Learning Agreement for Traineeships Guidelines',
    'europass_cv_template': 'Europass CV Template',
    'Sample%20Letter': 'Sample Letter of Invitation (Internship)',
}

def dest_of(it, name):
    if it.get('dest'): return it['dest']
    u = name.lower()
    if re.search(r'yönetmeli|yönerge|uygulama esasları|ilkeleri', u): return 'mevzuat'
    if re.search(r'rehber|klavuz|kılavuz|(^|\s)akış|sıkça|takvim sorulan|duyuru|akademik takvim|danışman bilgileri|hakkında$|otomasyon|vermiş oldukları|not değişim tablosu|staj kodları|guidelines', u):
        return 'rehber'
    return 'form'

def tl(s):  # türkçe küçük harf
    return nfc(s).replace('İ', 'i').replace('I', 'ı').lower()

def islem_turu(name, slug, dest):
    n = tl(name)
    if dest == 'mevzuat': return 'mevzuat'
    if slug in ('erasmus', 'farabi') or 'erasmus' in n: return 'erasmus_farabi'
    if slug == 'engelli-ogrenci-birimi': return 'engelli'
    if slug == 'sks': return 'sks'
    rules = [
        ('mezuniyet_diploma', ['mezun kimlik']),
        ('kimlik_karti', ['kimlik', 'kimliğ']),
        ('mezuniyet_diploma', ['diploma', 'mezun']),
        ('yatay_gecis', ['yatay geçiş', 'ek madde 1', 'ek1 madde', 'ek-1']),
        ('muafiyet_intibak', ['muafiyet', 'intibak']),
        ('kayit_dondurma', ['dondurma']),
        ('ekle_birak', ['ekle', 'bırak', 'çıkarma', 'ders değişikliği']),
        ('mazeret_sinavi', ['mazeret sınav', 'mazeretli vize', 'vize mazeret', 'ara bütünleme', 'mazeretli sınav']),
        ('ders_kaydi', ['ders kayd', 'üst yarıyıl', 'üstten', 'üst sınıftan', 'not yükselt', 'alttan',
                        'tekrar alma', 'bölüm dışı', 'bolum dışı', 'bölum dışı', 'çakışan', 'devam durumu', 'ders taşıma', 'seçmeli']),
        ('not_itirazi', ['maddi hata', 'itiraz', 'not düzeltme', 'not giris', 'not giriş']),
        ('uc_ders_ek_sinav', ['üç ders', 'tek ders', 'ek sınav', 'tekuc', 'tekuç', 'azami süre']),
        ('cift_anadal_yandal', ['çift ana', 'yan dal']),
        ('yaz_okulu', ['yaz okulu']),
        ('ozel_ogrenci', ['özel öğrenci', 'özel ögrenci']),
        ('harc_iade', ['harç', 'ücret iade']),
        ('staj', ['staj', 'intörn', 'işsizlik', 'işsizlik', 'rapor kapağı', 'rapor sayfası']),
        ('kayit_silme_ilisik', ['kayıt sil', 'ilişik']),
        ('belge_vekalet', ['vekalet', 'öğrenci belgesi']),
        ('genel_dilekce', ['genel', 'matbu', 'istek ve öneri']),
    ]
    for cat, keys in rules:
        if any(k in n for k in keys): return cat
    return 'diger'

# ---------------------------------------------------------------- metin çıkarma
def extract_text(path, ext):
    try:
        if ext in ('doc', 'docx', 'odt', 'rtf'):
            r = subprocess.run(['textutil', '-convert', 'txt', '-stdout', path], capture_output=True, timeout=60)
            return r.stdout.decode('utf-8', 'ignore')
        if ext == 'pdf':
            r = subprocess.run(['pdftotext', '-layout', path, '-'], capture_output=True, timeout=120)
            t = r.stdout.decode('utf-8', 'ignore')
            if len(t.strip()) < 20:  # taranmış PDF -> OCR
                import tempfile
                d = tempfile.mkdtemp(dir=SCR)
                subprocess.run(['pdftoppm', '-r', '200', '-l', '6', '-png', path, os.path.join(d, 'p')], capture_output=True, timeout=300)
                parts = []
                for img in sorted(glob.glob(os.path.join(d, 'p*.png'))):
                    o = subprocess.run(['tesseract', img, '-', '-l', 'tur'], capture_output=True, timeout=300)
                    parts.append(o.stdout.decode('utf-8', 'ignore'))
                t = '[OCR ile çıkarıldı]\n' + '\n'.join(parts) if ''.join(parts).strip() else ''
            return t
        if ext in ('xls', 'xlsx'):
            if ext == 'xlsx':
                import zipfile
                z = zipfile.ZipFile(path)
                ss = z.read('xl/sharedStrings.xml').decode('utf-8', 'ignore') if 'xl/sharedStrings.xml' in z.namelist() else ''
                return '\n'.join(html.unescape(x) for x in re.findall(r'<t[^>]*>([^<]*)</t>', ss))
            import xlrd
            wb = xlrd.open_workbook(path)
            lines = []
            for sh in wb.sheets():
                lines.append(f'## {sh.name}')
                for r in range(sh.nrows):
                    vals = [str(v).strip() for v in sh.row_values(r) if str(v).strip()]
                    if vals: lines.append(' | '.join(vals))
            return '\n'.join(lines)
    except Exception as e:
        return ''
    return ''

IMZA = [('Danışman', r'danışman'), ('Bölüm Başkanı', r'bölüm başkan'), ('Anabilim Dalı Başkanı', r'ana ?bilim dalı başkan'),
        ('Dekan', r'dekan'), ('Müdür (YO/MYO/Enstitü)', r'(yüksekokul|enstitü|myo) müdür|müdür yardımcı|^\s*müdür\s*$'), ('Fakülte Sekreteri', r'fakülte sekreter'),
        ('Öğrenci İşleri', r'öğrenci işleri'), ('Öğretim Elemanı / Ders Sorumlusu', r'öğretim (elemanı|üyesi)|ders sorumlusu|dersin hocası'),
        ('Koordinatör', r'koordinatör'), ('Staj Komisyonu', r'staj komisyon'), ('Kütüphane', r'kütüphane'),
        ('SKS', r'sağlık,? kültür'), ('Veli', r'\bveli'), ('İşyeri Yetkilisi', r'işyeri (yetkili|amiri|sorumlu)|kurum yetkilisi'),
        ('Yönetim Kurulu', r'yönetim kurulu')]
EKLER = [('Sağlık/mazeret raporu', r'rapor(u)? (aslı|fotokopi)|sağlık raporu|doktor raporu|heyet raporu|raporun? aslı'),
         ('Dekont', r'dekont'), ('Transkript', r'transkript|not durum belgesi'), ('Ders içerikleri', r'ders içerik'),
         ('Öğrenci belgesi', r'öğrenci belgesi'), ('Kimlik fotokopisi', r'kimlik (kartı )?fotokopi|nüfus cüzdanı'),
         ('Gazete ilanı', r'gazete'), ('Fotoğraf', r'fotoğraf'), ('IBAN / banka bilgisi', r'iban|hesap numara'),
         ('Vekaletname', r'vekaletname'), ('Diploma / mezuniyet belgesi', r'diploma (aslı|fotokopi|örneği)|geçici mezuniyet'),
         ('Kabul belgesi', r'kabul (belgesi|mektubu|yazısı)'), ('Disiplin cezası almadığına dair belge', r'disiplin'),
         ('ÖSYM sonuç belgesi', r'ösym'), ('Öğrenci kimlik kartı', r'öğrenci kimlik kart'),
         ('Askerlik belgesi', r'askerlik'), ('SGK / müstehaklık belgesi', r'müstehak|sgk|sosyal güvenlik'),
         ('Ders programı', r'ders programı'), ('Ölüm belgesi', r'ölüm belgesi')]
SURE = re.compile(r'[^.\n]*(\d+\s*(iş\s*)?gün|\d+\s*hafta|en geç|tarihinden itibaren|süresi içinde|gün içinde|(bir|iki|üç|beş|on|onbeş|on beş)\s+(iş\s+)?gün)[^.\n]*', re.I)

def analyze(text):
    if not text or len(text.strip()) < 20:
        return 'belirsiz', '', '', ''
    t = tl(text)
    dan = 'evet' if 'danışman' in t else 'hayır'
    imz = [n for n, p in IMZA[1:] if re.search(p, t, re.M)]
    ek = [n for n, p in EKLER if re.search(p, t)]
    m = re.search(r'\bek(ler)?\s*[:：]\s*(.{3,200})', text, re.I)
    if m:
        frag = re.sub(r'\s+', ' ', m.group(2)).strip()[:160]
        if not re.search(r'…|\.\.\.|^adres|evrak kayıt', frag, re.I):
            ek.append(f'"Ek: {frag}"')
    sure = []
    for mm in SURE.finditer(text):
        frag = re.sub(r'\s+', ' ', mm.group(0)).strip()
        if 15 < len(frag) and frag not in sure: sure.append(frag[:180])
        if len(sure) >= 2: break
    return dan, '; '.join(imz), '; '.join(ek), ' || '.join(sure)

EXT_BY_MAGIC = [('PDF document', 'pdf'), ('Microsoft Word 2007', 'docx'), ('Microsoft Excel 2007', 'xlsx'),
                ('OpenDocument Text', 'odt'), ('Rich Text', 'rtf')]

def detect_ext(path, url_ext):
    f = subprocess.run(['file', '-b', path], capture_output=True).stdout.decode('utf-8', 'replace')
    if 'HTML' in f or 'XML' in f and url_ext not in ('docx', 'xlsx'): return None, f
    for k, e in EXT_BY_MAGIC:
        if k in f: return e, f
    if 'Composite Document' in f or 'CDFV2' in f:
        if url_ext in ('xls',) or 'Excel' in f: return 'xls', f
        return 'doc', f
    if 'Zip archive' in f and url_ext in ('docx', 'xlsx', 'odt'): return url_ext, f
    if f.startswith('data') and url_ext: return url_ext, f
    return url_ext, f

def safe(s):
    s = re.sub(r'[/\\:*?"<>|]', '-', s)
    return re.sub(r'\s+', ' ', s).strip()[:150]

# ---------------------------------------------------------------- indirme
def main():
    os.makedirs(DL, exist_ok=True)
    rows, by_norm, by_hash, used = [], {}, {}, set()
    for it in items:
        url = it['url']
        nu = norm_url(url)
        if nu in by_norm:
            r = by_norm[nu]
            if it['kaynak_sayfa'] not in r['kaynak_sayfa']:
                r['kaynak_sayfa'] += ' ; ' + it['kaynak_sayfa']
            continue
        kod, name = clean_name(it['label'], url, it['slug'])
        for k, v in RENAME.items():
            if k in url:
                if isinstance(v, tuple): kod, name = v
                else: name = v
        if it['slug'] == 'erasmus' and name.lower() in ('ek hibe talep formu',):
            name = 'Ek Hibe Talep Formu (Özel İhtiyaç Desteği)'
        dest = dest_of(it, name)
        gurl, gext = gdrive(url)
        dl_url = gurl or enc_url(url)
        url_ext = gext or (DOC_RE.search(unquote(urlsplit(url).path)).group(1).lower() if DOC_RE.search(unquote(urlsplit(url).path)) else '')
        tmp = os.path.join(DL, hashlib.md5(nu.encode()).hexdigest())
        if not os.path.exists(tmp) or os.path.getsize(tmp) == 0:
            r = subprocess.run(['curl', '-sL', '-A', UA, '--max-time', '90', '--retry', '2', '-o', tmp, '-w', '%{http_code}', dl_url],
                               capture_output=True, text=True)
            code = r.stdout.strip()
        else:
            code = '200'
        row = dict(birim=it['birim'], kod=kod, ad=name, islem_turu=islem_turu(name, it['slug'], dest),
                   danisman_imzasi='belirsiz', diger_imzalar='', ekler='', sure_kurali='', dosya_yolu='',
                   kaynak_sayfa=it['kaynak_sayfa'], kaynak_url=url, durum='', sha256='', _slug=it['slug'], _dest=dest)
        by_norm[nu] = row
        size = os.path.getsize(tmp) if os.path.exists(tmp) else 0
        if size == 0 or not code.startswith('2'):
            row['durum'] = (f'indirilemedi-sunucuya bağlanılamadı ({urlsplit(dl_url).netloc})' if code == '000'
                            else f'indirilemedi-HTTP {code} (ölü bağlantı)')
            if os.path.exists(tmp): os.remove(tmp)
            if 'google' in url:
                row['durum'] = 'sadece-link (Google Drive indirme başarısız)'
            rows.append(row); continue
        ext, ftype = detect_ext(tmp, url_ext)
        if not ext:
            row['durum'] = f'indirilemedi-sunucu HTML döndü ({ftype[:40]})'
            os.remove(tmp); rows.append(row); continue
        h = hashlib.sha256(open(tmp, 'rb').read()).hexdigest()
        row['sha256'] = h
        if h in by_hash:
            o = by_hash[h]
            if it['kaynak_sayfa'] not in o['kaynak_sayfa']:
                o['kaynak_sayfa'] += ' ; ' + it['kaynak_sayfa']
            o.setdefault('_dups', []).append(url)
            continue
        by_hash[h] = row
        base = safe(f'{kod} {name}' if kod else name)
        if dest == 'form':
            rel_dir = f'formlar/{it["slug"]}'
        elif dest == 'rehber':
            rel_dir = 'rehberler'
            base = safe(f'{BIRIM_SHORT.get(it["slug"], it["birim"])} - {base}')
        else:
            rel_dir = 'mevzuat'
        cand, i = base, 2
        while f'{rel_dir}/{cand}.{ext}'.lower() in used:
            cand = f'{base} ({i})'; i += 1
        rel = f'{rel_dir}/{cand}.{ext}'
        used.add(rel.lower())
        os.makedirs(os.path.join(OUT, rel_dir), exist_ok=True)
        with open(tmp, 'rb') as src, open(os.path.join(OUT, rel), 'wb') as dst:
            dst.write(src.read())
        row['dosya_yolu'] = rel
        row['durum'] = 'indirildi'
        text = extract_text(os.path.join(OUT, rel), ext)
        mdir = os.path.join(OUT, 'metin', rel_dir.replace('formlar/', ''))
        os.makedirs(mdir, exist_ok=True)
        body = text.strip()
        note = '' if len(body) >= 20 else '\n> Metin çıkarılamadı (taranmış görüntü PDF olabilir).\n'
        with open(os.path.join(mdir, cand + '.md'), 'w', encoding='utf-8') as f:
            f.write(f'# {cand}\n\n- Birim: {it["birim"]}\n- Kaynak dosya: `{rel}`\n- Kaynak URL: {url}\n{note}\n---\n\n```text\n{body}\n```\n')
        if dest == 'form':
            row['danisman_imzasi'], row['diger_imzalar'], row['ekler'], row['sure_kurali'] = analyze(text)
        else:
            row['danisman_imzasi'] = 'belirsiz' if len(body) < 20 else ('-')
        rows.append(row)

    # ÖİDB ikinci kez diploma sayfası (dosya yok, sayfa metni)
    s = open(os.path.join(PAGES, 'sayfa_5360_ikinci-kez-duzenlenen-diploma-1947.html'), encoding='utf-8').read()
    a = s.find('class="page-content"'); b = s.find('RAKAMLARLA', a)
    txt = re.sub(r'<br\s*/?>|</p>|</li>', '\n', s[a:b]); txt = html.unescape(re.sub(r'<[^>]+>', ' ', txt))
    txt = '\n'.join(re.sub(r'[ \t]+', ' ', l).strip() for l in txt.split('\n') if l.strip())
    txt = txt.replace('class="page-content" aria-label="Birim sayfa">', '').strip()
    rel = 'rehberler/ÖİDB - İkinci Kez Düzenlenen Diploma (Kayıp Diploma Süreci).md'
    os.makedirs(os.path.join(OUT, 'rehberler'), exist_ok=True)
    purl = f'{BASE}/birim/sayfa/5360/ikinci-kez-duzenlenen-diploma-1947'
    with open(os.path.join(OUT, rel), 'w', encoding='utf-8') as f:
        f.write(f'# İkinci Kez Düzenlenen Diploma (Kayıp/Deforme Diploma)\n\nKaynak: {purl} (sayfada indirilebilir form yok; metin sayfadan alındı, 2026-10-01)\n\n{txt}\n')
    rows.append(dict(birim=BIRIM['5360'][1], kod='', ad='İkinci Kez Düzenlenen Diploma (Kayıp Diploma Süreci) - sayfa metni',
                     islem_turu='mezuniyet_diploma', danisman_imzasi='-', diger_imzalar='',
                     ekler='Başvuru dilekçesi; Gazete ilanı; Kimlik fotokopisi; Dekont (2000 TL)', sure_kurali='',
                     dosya_yolu=rel, kaynak_sayfa=purl, kaynak_url=purl, durum='sayfa-metni', sha256='', _slug='oidb', _dest='rehber'))

    ok = {(r['_slug'], tl(r['ad'])): r['dosya_yolu'] for r in rows if r['durum'] == 'indirildi'}
    for r in rows:
        if r['durum'].startswith('indirilemedi'):
            alt = ok.get((r['_slug'], tl(r['ad']))) or ok.get((r['_slug'], tl(re.sub(r'\s*\(.*\)$', '', r['ad'])))) \
                or next((v for (sl, n), v in ok.items() if n == tl(r['ad'])), None)
            if alt:
                r['durum'] += f' | aynı form başka bağlantıdan indirildi: {alt}'
    cols = ['birim', 'kod', 'ad', 'islem_turu', 'danisman_imzasi', 'diger_imzalar', 'ekler', 'sure_kurali',
            'dosya_yolu', 'kaynak_sayfa', 'kaynak_url', 'durum', 'sha256']
    for r in rows:
        r['_dups'] = r.get('_dups', [])
    with open(os.path.join(OUT, 'katalog.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore'); w.writeheader(); w.writerows(rows)
    out = [{**{c: r[c] for c in cols}, 'birim_slug': r['_slug'], 'tur': r['_dest'],
            'ayni_dosyanin_diger_urlleri': r['_dups']} for r in rows]
    json.dump(out, open(os.path.join(OUT, 'katalog.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    json.dump(out, open(os.path.join(SCR, 'rows.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(rows), 'satır')

BIRIM_SHORT = {'teknoloji-bilgisayar-muh': 'Bilgisayar Müh', 'teknoloji-eem': 'EEM', 'aksehir-iibf': 'Akşehir İİBF',
               'erasmus': 'Erasmus', 'farabi': 'Farabi', 'tip': 'Tıp', 'oidb': 'ÖİDB', 'edebiyat': 'Edebiyat',
               'sarayonu-myo': 'Sarayönü MYO', 'teknoloji': 'Teknoloji', 'ziraat': 'Ziraat'}

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'list':
        for it in items:
            k, n = clean_name(it['label'], it['url'], it['slug'])
            print(it['slug'], '|', k, '|', n, '|', dest_of(it, n), '|', islem_turu(n, it['slug'], dest_of(it, n)))
    else:
        main()
