using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Domain.Basvurular;

// Kâğıtta kalan her resmî işlem bir "form tanımı"dır: hangi bilgiler istenir, hangi belgeler
// eklenir, kimler onaylar, süre kuralı nedir. Tanımlar frontend'deki src/data/formlar.ts'ten
// formlar.json'a aktarılır (tek kaynak). Metin alanlar (tur, yontem, grup) sözleşmedeki
// yazımıyla taşınır: "uzunMetin" gibi camelCase değerler enum'a çevrilmez.
public sealed record FormTanimi(
    string Id, string Ad, string Grup, string Ozet, string Yontem, string? HariciUrl, string? HariciNot,
    IReadOnlyList<FormAlani> Alanlar, IReadOnlyList<FormEki> Ekler, IReadOnlyList<OnayAdimiTanimi> OnayZinciri,
    SureKurali? Sure, FormKosulu? Kosul, string? Dayanak, bool? Gizli, IReadOnlyList<KaynakForm> KaynakFormlar)
{
    public bool BasvuruMu => Yontem == "basvuru";
    public bool GizliMi => Gizli == true;
}

public sealed record FormAlani(string Id, string Etiket, string Tur, bool? Zorunlu, IReadOnlyList<string>? Secenekler, int? EnFazla, string? Ipucu);

public sealed record FormEki(string Id, string Ad, bool Zorunlu, string? Aciklama);

public sealed record OnayAdimiTanimi(string Ad, OnayRolu Rol);

// "sonra": alandaki tarihten itibaren en geç N iş günü içinde; "once": tarihten en az N takvim günü önce.
public sealed record SureKurali(string AlanId, int Gun, string Yon, string Metin);

public sealed record FormKosulu(decimal GanoEnAz, string Metin);

public sealed record KaynakForm(string Birim, string Kod, string Ad, string Url, bool DanismanImzasi);
