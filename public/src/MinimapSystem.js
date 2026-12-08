import { WATER_LEVEL, BOYANG_POS } from './WorldManager.js';

export class MinimapSystem {
  constructor(canvasElement, worldManager) {
    this.canvas = canvasElement;
    this.ctx = canvasElement ? canvasElement.getContext('2d') : null;
    this.world = worldManager;

    this.mapRadiusWorld = 220; // Cakupan radius dunia dalam meter
    this.terrainCache = null;

    if (this.canvas && this.ctx) {
      this._bakeTerrainTexture();
    }
  }

  /**
   * Memanggang (bake) kontur pulau & Pulau Kecil ke canvas tersembunyi sekali saja agar 60 FPS
   */
  _bakeTerrainTexture() {
    const size = this.canvas.width;
    const offscreen = document.createElement('canvas');
    offscreen.width = size;
    offscreen.height = size;
    const octx = offscreen.getContext('2d');

    const imgData = octx.createImageData(size, size);
    const data = imgData.data;
    const half = size / 2;

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const wx = ((px - half) / half) * this.mapRadiusWorld;
        const wz = ((py - half) / half) * this.mapRadiusWorld;
        const h = this.world.getTerrainHeight(wx, wz);

        let r = 14;
        let g = 74;
        let b = 104; // Laut dalam

        if (h >= WATER_LEVEL - 0.5 && h < WATER_LEVEL + 0.15) {
          r = 24;
          g = 118;
          b = 145; // Perairan dangkal / sungai
        } else if (h >= WATER_LEVEL + 0.15 && h < 2.2) {
          r = 216;
          g = 195;
          b = 142; // Pasir pantai
        } else if (h >= 2.2 && h < 14.0) {
          r = 68;
          g = 122;
          b = 62; // Daratan hijau & hutan
        } else if (h >= 14.0) {
          r = 112;
          g = 116;
          b = 108; // Puncak bukit & tebing
        }

        const idx = (py * size + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }

    octx.putImageData(imgData, 0, 0);
    this.terrainCache = offscreen;
  }

  _worldToMap(wx, wz, size) {
    const half = size / 2;
    const mx = half + (wx / this.mapRadiusWorld) * half;
    const my = half + (wz / this.mapRadiusWorld) * half;
    return { x: mx, y: my };
  }

  update({
    playerPos,
    cameraYaw = 0,
    structures = [],
    manuscripts = [],
    artifacts = [],
    boat = null
  }) {
    if (!this.ctx || !this.terrainCache) return;

    const ctx = this.ctx;
    const size = this.canvas.width;
    const half = size / 2;

    ctx.clearRect(0, 0, size, size);

    // 1. Klip lingkaran kompas bahari
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.clip();

    // Gambar peta pulau hasil bake
    ctx.drawImage(this.terrainCache, 0, 0);

    // Garis grid navigasi halus
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, size);
    ctx.moveTo(0, half);
    ctx.lineTo(size, half);
    ctx.stroke();

    // 2. Titik Landmark Utama (Rumah Boyang & Altar Istana Tua)
    const boyangPt = this._worldToMap(BOYANG_POS.x, BOYANG_POS.z, size);
    ctx.fillStyle = '#f0b95b';
    ctx.fillRect(boyangPt.x - 3, boyangPt.y - 3, 6, 6);

    const altarPt = this._worldToMap(38, -76, size);
    ctx.fillStyle = '#e0aaff';
    ctx.beginPath();
    ctx.arc(altarPt.x, altarPt.y, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. Perahu Sandeq (Tanjung Sandeq / Posisi Berlayar)
    if (boat) {
      const bPt = this._worldToMap(boat.position.x, boat.position.z, size);
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(bPt.x, bPt.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Bangunan Pemain (Pondok / Peti)
    ctx.fillStyle = '#74c69d';
    for (const s of structures) {
      const sPt = this._worldToMap(s.x, s.z, size);
      ctx.fillRect(sPt.x - 2, sPt.y - 2, 4, 4);
    }

    // 5. Sinyal Naskah Lontaraq & Pusaka yang belum diambil (dalam radius 75m)
    for (const m of manuscripts) {
      if (m.collected) continue;
      if (Math.hypot(playerPos.x - m.x, playerPos.z - m.z) <= 75) {
        const mPt = this._worldToMap(m.x, m.z, size);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(mPt.x, mPt.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const a of artifacts) {
      if (a.collected) continue;
      if (Math.hypot(playerPos.x - a.x, playerPos.z - a.z) <= 85) {
        const aPt = this._worldToMap(a.x, a.z, size);
        ctx.fillStyle = '#ff758f';
        ctx.beginPath();
        ctx.arc(aPt.x, aPt.y, 3.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Posisi Pemain & Kerucut Arah Pandang Kamera
    const pPt = this._worldToMap(playerPos.x, playerPos.z, size);
    const lookAngle = Math.atan2(-Math.sin(cameraYaw), -Math.cos(cameraYaw));

    ctx.save();
    ctx.translate(pPt.x, pPt.y);
    ctx.rotate(lookAngle);

    // Kerucut pandang
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-9, -20);
    ctx.lineTo(9, -20);
    ctx.closePath();
    ctx.fill();

    // Panah putih pemain
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 2);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();

    // 7. Bingkai Kompas & Huruf Mata Angin (U, T, S, B)
    ctx.strokeStyle = 'rgba(240, 185, 91, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = 'bold 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ff6b6b';
    ctx.fillText('U', half, 11);
    ctx.fillStyle = '#d8e6f2';
    ctx.fillText('S', half, size - 11);
    ctx.fillText('T', size - 11, half);
    ctx.fillText('B', 11, half);
  }
}
