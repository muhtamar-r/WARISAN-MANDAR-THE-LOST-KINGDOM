WARISAN MANDAR: THE LOST KINGDOM — REVISI KODE

ISI PERUBAHAN
1. Menambahkan public/src/SymbolPuzzleSystem.js.
   - Menyediakan 14 collectible simbol fiksi: 7 kelompok pesisir dan 7 kelompok pegunungan.
   - Bisa ditemukan dengan mendekati simbol lalu menekan E.
   - Simbol dicatat di tab baru Jurnal: Simbol Mandar (14).
2. Memperbaiki public/src/QuestSystem.js.
   - Misi II baru aktif setelah 7 naskah terkumpul.
   - Misi III baru aktif setelah 7 artefak terkumpul.
3. Mengintegrasikan sistem simbol ke public/src/main.js.
   - Update, interaksi tombol E, dan prompt interaksi.
4. Menambahkan tab Simbol Mandar di public/index.html.
5. Menambahkan penyimpanan/pemulihan simbol ke public/src/SaveSystem.js.
6. Memperjelas lore artefak di public/src/ArtifactSystem.js bahwa artefak Kerajaan Tammajarra adalah fiksi dalam cerita game.

CARA MENJALANKAN DI WINDOWS
1. Ekstrak ZIP ini.
2. Buka folder proyek di VS Code.
3. Pastikan Node.js sudah terpasang.
4. Buka Terminal VS Code pada folder yang berisi package.json.
5. Jalankan:
   npm install
   npm run dev
6. Buka alamat localhost yang muncul di terminal.

CATATAN PENTING
- Folder node_modules tidak disertakan agar instalasi dependensi dibuat sesuai sistem operasi komputer.
- Simbol 14 adalah collectible/puzzle fiksi yang ditambahkan sebagai fitur opsional. Bentuk, nama individual, dan titik kemunculannya bukan klaim artefak sejarah Mandar.
- Periksa kembali titik kemunculan simbol di dalam game. Jika ada yang terlalu dekat, tertutup objek, atau sulit dijangkau, sesuaikan koordinat x dan z pada MANDAR_SYMBOLS di SymbolPuzzleSystem.js.
- Semua file JavaScript telah lolos pemeriksaan sintaks (node --check). Build Vite belum dapat dijalankan di lingkungan pemeriksaan ini karena node_modules di ZIP asal berisi binary Windows, bukan dependensi Linux. Jalankan npm install di Windows sebelum npm run dev.
- Uji semua interaksi dan simpan/muat permainan sebelum menjadikan versi ini sebagai versi final.
