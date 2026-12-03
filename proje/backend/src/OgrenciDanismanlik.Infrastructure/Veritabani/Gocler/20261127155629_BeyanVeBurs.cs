using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OgrenciDanismanlik.Infrastructure.Veritabani.Gocler
{
    /// <inheritdoc />
    public partial class BeyanVeBurs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Burslar ve Oncekiler JSON listedir: mevcut satırlar boş liste ("[]") ile başlar
            // (boş metin JSON olarak okunamaz).
            migrationBuilder.AddColumn<string>(
                name: "Burslar",
                table: "Ogrenciler",
                type: "TEXT",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<string>(
                name: "Profil",
                table: "Ogrenciler",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Oncekiler",
                table: "DanismanNotlari",
                type: "TEXT",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<string>(
                name: "Yazan",
                table: "DanismanNotlari",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "BursKriterSetleri",
                columns: table => new
                {
                    Id = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                    Kriterler = table.Column<string>(type: "TEXT", nullable: false),
                    Guncelleme = table.Column<long>(type: "INTEGER", nullable: false),
                    Guncelleyen = table.Column<string>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BursKriterSetleri", x => x.Id);
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "BursKriterSetleri");

            migrationBuilder.DropColumn(
                name: "Burslar",
                table: "Ogrenciler");

            migrationBuilder.DropColumn(
                name: "Profil",
                table: "Ogrenciler");

            migrationBuilder.DropColumn(
                name: "Oncekiler",
                table: "DanismanNotlari");

            migrationBuilder.DropColumn(
                name: "Yazan",
                table: "DanismanNotlari");
        }
    }
}
