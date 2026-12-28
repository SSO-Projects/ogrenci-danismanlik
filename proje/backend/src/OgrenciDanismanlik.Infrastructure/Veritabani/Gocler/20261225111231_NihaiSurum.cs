using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OgrenciDanismanlik.Infrastructure.Veritabani.Gocler
{
    /// <inheritdoc />
    public partial class NihaiSurum : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Aktif",
                table: "Yoneticiler",
                type: "INTEGER",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<string>(
                name: "Eposta",
                table: "Yoneticiler",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DosyaId",
                table: "TalepEkleri",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "SonGorusmeGun",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "INTEGER");

            migrationBuilder.AlterColumn<int>(
                name: "KayitliAkts",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "INTEGER");

            migrationBuilder.AlterColumn<int>(
                name: "DevamsizlikUyari",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "INTEGER");

            migrationBuilder.AlterColumn<string>(
                name: "DersKaydi",
                table: "Ogrenciler",
                type: "TEXT",
                maxLength: 16,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "TEXT",
                oldMaxLength: 16);

            migrationBuilder.AlterColumn<int>(
                name: "BasarisizDers",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "INTEGER");

            migrationBuilder.AddColumn<string>(
                name: "KaynakDanismanEposta",
                table: "Ogrenciler",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "KaynakDurum",
                table: "Ogrenciler",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Eposta",
                table: "Bildirimler",
                type: "TEXT",
                maxLength: 16,
                nullable: false,
                defaultValue: "Yok");

            migrationBuilder.AddColumn<int>(
                name: "EpostaDeneme",
                table: "Bildirimler",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<long>(
                name: "EpostaSonraki",
                table: "Bildirimler",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "BirimIletisimleri",
                columns: table => new
                {
                    Birim = table.Column<string>(type: "TEXT", nullable: false),
                    Eposta = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BirimIletisimleri", x => x.Birim);
                });

            migrationBuilder.CreateTable(
                name: "ErisimKayitlari",
                columns: table => new
                {
                    Id = table.Column<long>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false),
                    KullaniciId = table.Column<string>(type: "TEXT", nullable: false),
                    KullaniciAd = table.Column<string>(type: "TEXT", nullable: false),
                    KullaniciRol = table.Column<string>(type: "TEXT", nullable: false),
                    Islem = table.Column<string>(type: "TEXT", nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: true),
                    Nesne = table.Column<string>(type: "TEXT", nullable: true),
                    Ip = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ErisimKayitlari", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "EsitlemeKayitlari",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", nullable: false),
                    Baslangic = table.Column<long>(type: "INTEGER", nullable: false),
                    Bitis = table.Column<long>(type: "INTEGER", nullable: false),
                    Basarili = table.Column<bool>(type: "INTEGER", nullable: false),
                    Tetikleyen = table.Column<string>(type: "TEXT", nullable: false),
                    Ozet = table.Column<string>(type: "TEXT", nullable: false),
                    Hata = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EsitlemeKayitlari", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "GonderilenHatirlatmalar",
                columns: table => new
                {
                    Anahtar = table.Column<string>(type: "TEXT", nullable: false),
                    Zaman = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GonderilenHatirlatmalar", x => x.Anahtar);
                });

            migrationBuilder.CreateTable(
                name: "Hesaplar",
                columns: table => new
                {
                    Sub = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    OgrenciNo = table.Column<string>(type: "TEXT", nullable: true),
                    HocaId = table.Column<string>(type: "TEXT", nullable: true),
                    YoneticiId = table.Column<string>(type: "TEXT", nullable: true),
                    SonRol = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    SonGiris = table.Column<long>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Hesaplar", x => x.Sub);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Bildirimler_Eposta",
                table: "Bildirimler",
                column: "Eposta");

            migrationBuilder.CreateIndex(
                name: "IX_ErisimKayitlari_OgrenciNo",
                table: "ErisimKayitlari",
                column: "OgrenciNo");

            migrationBuilder.CreateIndex(
                name: "IX_ErisimKayitlari_Zaman",
                table: "ErisimKayitlari",
                column: "Zaman");

            migrationBuilder.CreateIndex(
                name: "IX_EsitlemeKayitlari_Baslangic",
                table: "EsitlemeKayitlari",
                column: "Baslangic");

            migrationBuilder.CreateIndex(
                name: "IX_Hesaplar_HocaId",
                table: "Hesaplar",
                column: "HocaId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Hesaplar_OgrenciNo",
                table: "Hesaplar",
                column: "OgrenciNo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Hesaplar_YoneticiId",
                table: "Hesaplar",
                column: "YoneticiId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BirimIletisimleri");

            migrationBuilder.DropTable(
                name: "ErisimKayitlari");

            migrationBuilder.DropTable(
                name: "EsitlemeKayitlari");

            migrationBuilder.DropTable(
                name: "GonderilenHatirlatmalar");

            migrationBuilder.DropTable(
                name: "Hesaplar");

            migrationBuilder.DropIndex(
                name: "IX_Bildirimler_Eposta",
                table: "Bildirimler");

            migrationBuilder.DropColumn(
                name: "Aktif",
                table: "Yoneticiler");

            migrationBuilder.DropColumn(
                name: "Eposta",
                table: "Yoneticiler");

            migrationBuilder.DropColumn(
                name: "DosyaId",
                table: "TalepEkleri");

            migrationBuilder.DropColumn(
                name: "KaynakDanismanEposta",
                table: "Ogrenciler");

            migrationBuilder.DropColumn(
                name: "KaynakDurum",
                table: "Ogrenciler");

            migrationBuilder.DropColumn(
                name: "Eposta",
                table: "Bildirimler");

            migrationBuilder.DropColumn(
                name: "EpostaDeneme",
                table: "Bildirimler");

            migrationBuilder.DropColumn(
                name: "EpostaSonraki",
                table: "Bildirimler");

            migrationBuilder.AlterColumn<int>(
                name: "SonGorusmeGun",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "INTEGER",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "KayitliAkts",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "INTEGER",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "DevamsizlikUyari",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "INTEGER",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "DersKaydi",
                table: "Ogrenciler",
                type: "TEXT",
                maxLength: 16,
                nullable: false,
                defaultValue: "",
                oldClrType: typeof(string),
                oldType: "TEXT",
                oldMaxLength: 16,
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "BasarisizDers",
                table: "Ogrenciler",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "INTEGER",
                oldNullable: true);
        }
    }
}
