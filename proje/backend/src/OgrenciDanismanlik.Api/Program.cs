using OgrenciDanismanlik.Api.Altyapi;
using OgrenciDanismanlik.Api.Controllers;
using OgrenciDanismanlik.Application;
using OgrenciDanismanlik.Application.Ortak;
using OgrenciDanismanlik.Application.Soyutlamalar;
using OgrenciDanismanlik.Infrastructure;
using OgrenciDanismanlik.Infrastructure.Veritabani;

var builder = WebApplication.CreateBuilder(args);
var s = builder.Services;

// Katmanlar
s.AddUygulama(builder.Configuration);
s.AddAltyapi(builder.Configuration);
s.Configure<DemoAyarlari>(builder.Configuration.GetSection(DemoAyarlari.Bolum));

// JSON: camelCase + enum'lar kebab-case metin ("yanit-bekleniyor"). Null alanlar yazılmaz;
// frontend'deki isteğe bağlı (?) alanlarla uyumlu. JSON sütunları ve tohum aynı ayarı kullanır.
// Null olamaz başvuru tipleri için örtük [Required] kapalı: eksik alanı servis Türkçe mesajla reddeder.
s.AddControllers(o => o.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true)
    .AddJsonOptions(o => JsonAyarlari.Uygula(o.JsonSerializerOptions));

// Hatalar: her yanıt RFC 9457 ProblemDetails
s.AddProblemDetails();
s.AddExceptionHandler<HataIsleyici>();

// Kimlik: TekSifre (OpenID Connect) + HttpOnly çerez. API oturumsuz isteğe yönlendirme yerine 401/403 döner.
s.AddHttpContextAccessor();
s.AddScoped<IAktifKullanici, HttpAktifKullanici>();
s.AddGiris(builder.Configuration);
s.AddMemoryCache();
builder.AddGuvenlik();

s.AddOpenApi();
s.AddHealthChecks().AddDbContextCheck<UygulamaDbContext>();

var app = builder.Build();

var demo = builder.Configuration.GetValue<bool>("Demo:Etkin");
if (app.Environment.IsProduction())
{
    // Demo girişi parolasızdır; canlıda açık kalırsa herkes herkesin verisini görür.
    if (demo) throw new InvalidOperationException("Demo:Etkin canlı ortamda açılamaz.");
    if (!builder.Configuration.TekSifreEtkin()) throw new InvalidOperationException("Canlı ortamda giriş için TekSifre:ClientId, TekSifre:Authority ve TekSifre:ClientSecret gerekir (bkz. proje/KURULUM.md).");
}
await app.Services.VeritabaniniHazirla(demo);

app.UseForwardedHeaders();
if (!app.Environment.IsDevelopment()) app.UseHsts();
app.UseGuvenlikBasliklari();
app.UseExceptionHandler();
app.UseStatusCodePages(); // gövdesiz 401/403/404'ler de ProblemDetails olsun
if (app.Environment.IsDevelopment()) app.MapOpenApi(); // /openapi/v1.json

// Frontend derlemesi (frontend/dist) wwwroot'a kopyalanırsa tek sunucudan yayınlanır.
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    // Vite dosya adına içerik özeti yazar: /assets kalıcı önbelleklenir, index.html her seferinde sorulur.
    OnPrepareResponse = c => c.Context.Response.Headers.CacheControl =
        c.Context.Request.Path.StartsWithSegments("/assets") ? "public, max-age=31536000, immutable" : "no-cache",
});

app.UseRouting();
app.UseGiris();
app.UseRateLimiter(); // girişten sonra: sınır kişi başına

app.MapControllers();
app.MapHealthChecks("/saglik");

// Tanımsız /api adresleri SPA'ya düşmesin, JSON 404 dönsün
app.Map("/api/{**yol}", () => Results.Problem(statusCode: StatusCodes.Status404NotFound, title: "Bulunamadı", detail: "Böyle bir API adresi yok."));
// Diğer her adres React Router'a bırakılır (/taleplerim/DNS-… doğrudan açılabilsin)
app.MapFallbackToFile("index.html");

app.Run();

// WebApplicationFactory<Program> ile entegrasyon testleri için
public partial class Program;
