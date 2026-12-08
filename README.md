# Warisan Mandar: The Lost Kingdom

Game 3D *open-world survival* dan edukasi budaya berbasis Three.js.
Proyek Akhir Grafika Komputer, Program Studi D4 Teknik Multimedia dan Jaringan, Jurusan Teknik Informatika dan Komputer, Politeknik Negeri Ujung Pandang, 2026.

**Mainkan:** https://muhtamar-r.github.io/warisan-mandar-the-lost-kingdom/

## Deskripsi
Game *single-player* berbasis peramban desktop. Pemain berperan sebagai pemuda Mandar yang terdampar di pulau fiksi setelah badai merusak perahunya.

> Pulau, Kerajaan Tammajarra, artefak cerita, dan simbol koleksi merupakan **fiksi**, bukan klaim sejarah atau lokasi nyata.

## Latar Belakang
Budaya Mandar di Sulawesi Barat, antara lain perahu Sandeq, Rumah Boyang, dan tradisi naskah Lontaraq, dapat diperkenalkan melalui media digital interaktif. Teknologi Web3D memungkinkan eksplorasi ruang, objek, dan narasi langsung di peramban.

## Tujuan
- Mengembangkan game 3D berbasis peramban dengan Three.js dan Vite.
- Menerapkan konsep grafika komputer: scene graph, transformasi, pencahayaan, bayangan, material PBR, kamera, dan raycasting.
- Menghadirkan lingkungan eksplorasi terinspirasi lanskap Sulawesi Barat dengan pemisahan fakta dan fiksi.

## Fitur Utama
- Eksplorasi dunia 3D dengan minimap, serta kamera orang ketiga dan pertama.
- Status Health, Stamina, Hunger, dan Thirst.
- Pengumpulan sumber daya, crafting, memancing, bertani, dan membangun.
- Pelayaran dengan perahu Sandeq.
- Naskah Lontaraq, artefak, 14 simbol fiksi, dan jurnal.
- Simpan dan muat progres di peramban.

## Teknologi
JavaScript, HTML/CSS, Three.js 0.170, Vite 5, Blender, dan format GLB.

## Struktur Folder
```
├── .github/workflows/   # Deployment otomatis
├── docs/screenshots/    # Dokumentasi visual
├── public/
│   ├── assets/          # Model 3D dan video
│   ├── src/             # Kode sistem permainan
│   └── index.html
├── package.json
└── vite.config.js
```

## Persyaratan
- Peramban desktop modern dengan WebGL, keyboard, dan mouse.
- Koneksi internet (dekoder Draco dimuat dari server Google).
- Untuk pengembangan: Node.js 18 atau lebih baru.

## Instalasi dan Menjalankan
```bash
npm install      # memasang dependensi
npm run dev      # menjalankan di komputer sendiri
npm run build    # membuat versi siap publikasi (folder dist)
```

## Kontrol
| Tombol | Fungsi |
|---|---|
| W A S D | Bergerak / mengemudikan Sandeq |
| Mouse (klik layar) / Esc | Mengarahkan kamera / melepas kursor |
| Shift / Space | Lari / lompat |
| Ctrl kiri atau X | Jongkok |
| E | Interaksi, ambil, naik atau turun perahu |
| F / G / T | Mengamati / memancing / bertani |
| I atau B / J | Tas dan crafting / jurnal |
| V, R, 1–4 | Mode bangun, putar, pilih rancangan |
| 1–4 | Memilih alat |
| C / H / M / K | Ganti kamera / sembunyikan HUD / audio / simpan |

## Dokumentasi
### Thumbnail
![Menu utama](docs/screenshots/Thumbnail.jpg)

### Gameplay
![Gameplay](docs/screenshots/gameplay.jpeg)

### Jurnal
![Jurnal](docs/screenshots/jurnal.jpeg)

## Tim Pengembang
|  No. |                 NAMA              |    NIM   | 
| ---  |-----------------------------------|----------|
|  1   | MUHTAMAR RAHMADI                  | 47226009 |
|  2   | LA ODE MIRAJTULAH RAJAB PUTRA ALI | 47226020 | 
|  3   | MUHAMMAD IMAM FATHANA             | 47226013 | 
|  4   | ARYO SAPUTRA                      | 47226018 | 

## Dosen Pengampu
- Alvian Bastian, S.ST., M.Sc.
- M. Rudini Kurniawan Amiruddin, S.S.T., M.T

## Lisensi
Proyek akademik. Belum ada lisensi terbuka yang diberikan. Aset pihak ketiga mengikuti ketentuan pemiliknya.
