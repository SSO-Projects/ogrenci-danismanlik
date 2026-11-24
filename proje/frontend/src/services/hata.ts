// Arayüzün tek tip hata nesnesi. Hem mock hem .NET yanıtlarından üretilir;
// bileşenler yalnızca `mesaj`ı ve gerekirse alan bazlı `alanlar`ı okur.

export class ApiHatasi extends Error {
  constructor(
    public readonly durum: number,
    mesaj: string,
    // ASP.NET Core doğrulama hatalarında { "Baslik": ["..."] } biçimindeki alan hataları
    public readonly alanlar: Record<string, string[]> = {},
  ) {
    super(mesaj);
    this.name = 'ApiHatasi';
  }
}

export const hataMesaji = (e: unknown) =>
  e instanceof Error ? e.message : 'Beklenmeyen bir hata oluştu. Lütfen tekrar dene.';
