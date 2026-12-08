import * as THREE from 'three';
import { WATER_LEVEL } from './WorldManager.js';

// Simbol-simbol ini adalah collectible fiksi untuk puzzle game.
// Nama dua kelompok merujuk pada istilah budaya Mandar; bentuk dan lokasi simbol
// dalam permainan bukan klaim artefak atau peninggalan sejarah yang terverifikasi.
export const MANDAR_SYMBOLS = [
  ...Array.from({ length: 7 }, (_, i) => ({
    id: `simbol_pesisir_${i + 1}`,
    number: i + 1,
    group: 'pesisir',
    groupName: "Pitu Ba'bana Binanga",
    name: `Simbol Pesisir ${i + 1}`,
    x: [-22, 106, 58, 24, 118, -8, 28][i],
    z: [96, 28, 20, 14, 35, 42, -68][i],
    color: 0x4cc9f0
  })),
  ...Array.from({ length: 7 }, (_, i) => ({
    id: `simbol_pegunungan_${i + 1}`,
    number: i + 1,
    group: 'pegunungan',
    groupName: 'Pitu Ulunna Salu',
    name: `Simbol Pegunungan ${i + 1}`,
    x: [-46, -64, -70, -8, 6, 38, -62][i],
    z: [38, -48, -50, -52, 42, -76, 28][i],
    color: 0x80ed99
  }))
];

export class SymbolPuzzleSystem {
  constructor(scene, worldManager) {
    this.scene = scene;
    this.world = worldManager;
    this.collectedIds = new Set();
    this.entries = [];
    this.nearestSymbol = null;
    this.gateUnlocked = false;
    this._spawn();
  }

  _findDrySpot(x, z) {
    let px = x, pz = z;
    let py = this.world.getTerrainHeight(px, pz);
    if (py < WATER_LEVEL + 0.8) {
      let found = false;
      for (let radius = 3; radius <= 24 && !found; radius += 3) {
        for (let i = 0; i < 24; i++) {
          const a = i / 24 * Math.PI * 2;
          const tx = x + Math.cos(a) * radius;
          const tz = z + Math.sin(a) * radius;
          const ty = this.world.getTerrainHeight(tx, tz);
          if (ty >= WATER_LEVEL + 0.9) {
            px = tx; pz = tz; py = ty; found = true; break;
          }
        }
      }
    }
    const pos = new THREE.Vector3(px, py, pz);
    if (Array.isArray(this.world.colliders)) {
      for (let pass = 0; pass < 2; pass++) {
        for (const col of this.world.colliders) {
          if (col.type !== 'cylinder') continue;
          const dx = pos.x - col.x, dz = pos.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minDist = (col.radius || 1) + 1.8;
          if (dist < minDist) {
            const angle = dist > 0.001 ? Math.atan2(dz, dx) : 0;
            pos.x = col.x + Math.cos(angle) * minDist;
            pos.z = col.z + Math.sin(angle) * minDist;
          }
        }
      }
    }
    pos.y = Math.max(this.world.getTerrainHeight(pos.x, pos.z), WATER_LEVEL + 0.8);
    return pos;
  }

  _makeMesh(color) {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: 0.38,
      metalness: 0.35, roughness: 0.3
    });
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), material);
    stone.position.y = 0.85;
    stone.castShadow = true;
    group.add(stone);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.045, 8, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    group.add(ring);
    const light = new THREE.PointLight(color, 0.7, 5);
    light.position.y = 1.1;
    group.add(light);
    return group;
  }

  _spawn() {
    MANDAR_SYMBOLS.forEach((data, index) => {
      const pos = this._findDrySpot(data.x, data.z);
      const mesh = this._makeMesh(data.color);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.entries.push({ ...data, mesh, x: pos.x, z: pos.z, baseY: pos.y, phase: index * 0.55 });
    });
  }

  collectNearest(characterCtrl) {
    const target = this.nearestSymbol;
    if (!target || this.collectedIds.has(target.id)) return null;
    this.collectedIds.add(target.id);
    target.mesh.visible = false;
    this.nearestSymbol = null;
    characterCtrl.playAction('inspect', 0.15);
    const progress = this.getProgress();
    return {
      ok: true,
      symbol: target,
      msg: `🔷 ${target.name} ditemukan! ${target.groupName}: ${progress[target.group]}/7.`
    };
  }

  getProgress() {
    const pesisir = this.entries.filter(e => e.group === 'pesisir' && this.collectedIds.has(e.id)).length;
    const pegunungan = this.entries.filter(e => e.group === 'pegunungan' && this.collectedIds.has(e.id)).length;
    return { pesisir, pegunungan, total: pesisir + pegunungan, complete: pesisir === 7 && pegunungan === 7 };
  }

  tryUnlockGate() {
    this.gateUnlocked = this.getProgress().complete;
    return this.gateUnlocked;
  }

  getAllWithStatus() {
    return this.entries.map(({ mesh, ...entry }) => ({ ...entry, collected: this.collectedIds.has(entry.id) }));
  }

  update(delta, elapsed, playerPos) {
    let nearest = null;
    let minDistance = Infinity;
    for (const entry of this.entries) {
      if (this.collectedIds.has(entry.id)) continue;
      entry.mesh.rotation.y += delta * 0.65;
      entry.mesh.position.y = entry.baseY + Math.sin(elapsed * 2 + entry.phase) * 0.13;
      const distance = Math.hypot(playerPos.x - entry.x, playerPos.z - entry.z);
      if (distance <= 3.5 && distance < minDistance) {
        minDistance = distance;
        nearest = entry;
      }
    }
    this.nearestSymbol = nearest;
  }
}
