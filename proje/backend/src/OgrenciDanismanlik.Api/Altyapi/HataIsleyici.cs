using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using OgrenciDanismanlik.Domain.Ortak;

namespace OgrenciDanismanlik.Api.Altyapi;

// Alan hatalarını RFC 9457 ProblemDetails yanıtına çevirir. Frontend (http.ts) `detail`
// alanını doğrudan kullanıcıya gösterir; bu yüzden mesajlar Türkçe ve kullanıcı dostu.
// Beklenmeyen hatalarda ayrıntı sızdırılmaz, yalnızca günlüğe yazılır.
public sealed class HataIsleyici(IProblemDetailsService problemServisi, ILogger<HataIsleyici> gunluk) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception hata, CancellationToken ct)
    {
        var (durum, baslik, ayrinti) = hata switch
        {
            BulunamadiHatasi => (StatusCodes.Status404NotFound, "Bulunamadı", hata.Message),
            CakismaHatasi => (StatusCodes.Status409Conflict, "Çakışma", hata.Message),
            YetkiHatasi => (StatusCodes.Status403Forbidden, "Yetkisiz işlem", hata.Message),
            KimlikHatasi => (StatusCodes.Status401Unauthorized, "Giriş gerekli", hata.Message),
            IsKuraliHatasi => (StatusCodes.Status400BadRequest, "Geçersiz istek", hata.Message),
            BadHttpRequestException b => (b.StatusCode, "Geçersiz istek", "İstek okunamadı."),
            _ => (StatusCodes.Status500InternalServerError, "Sunucu hatası", "Beklenmeyen bir hata oluştu. Lütfen tekrar dene."),
        };
        if (durum == StatusCodes.Status500InternalServerError) gunluk.LogError(hata, "Beklenmeyen hata");

        http.Response.StatusCode = durum;
        return await problemServisi.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            Exception = hata,
            ProblemDetails = new ProblemDetails { Status = durum, Title = baslik, Detail = ayrinti },
        });
    }
}
