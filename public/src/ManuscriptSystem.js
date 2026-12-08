import * as THREE from 'three';
import { WATER_LEVEL } from './WorldManager.js';

export const LONTARAQ_MANUSCRIPTS = [
  {
    id: 'lontaraq_1',
    number: 'I',
    title: 'Lontaraq Pesisir Selatan',
    regionName: '1. Pantai Terdampar',
    x: -22,
    z: 96,
    lontaraqScript: 'ᨈᨆᨍᨑ ᨆᨑᨉᨗᨕ ᨔᨗᨅᨓ ᨄᨘᨔᨀ',
    translation: '"Ketika badai menghempas perahu di selatan, pandanglah puncak tertinggi di utara. Di sanalah Mahkota Mara\'dia menunggu pewaris yang tabah."',
    clue: 'Petunjuk Pusaka: Mahkota Mara\'dia berada di puncak Bukit Tammajarra (Utara).'
  },
  {
    id: 'lontaraq_2',
    number: 'II',
    title: 'Lontaraq Angin Timur',
    regionName: '5. Tanjung Sandeq',
    x: 106,
    z: 28,
    lontaraqScript: 'ᨔᨊᨙᨉ ᨆᨒᨕᨘ ᨑᨗ ᨈᨍᨘᨂᨙ',
    translation: '"Pelaut Mandar tidak pernah tersesat selama jarum perunggu menunjuk bintang selatan. Kompas Samudra tertinggal di ujung tanjung tempat Sandeq berlabuh."',
    clue: 'Petunjuk Pusaka: Kompas Samudra tersembunyi di ujung Tanjung Sandeq (Timur).'
  },
  {
    id: 'lontaraq_3',
    number: 'III',
    title: 'Lontaraq Rimba Lemo',
    regionName: '2. Hutan Lemo',
    x: -46,
    z: 38,
    lontaraqScript: 'ᨅᨉᨗ ᨄᨂᨘᨒᨗᨆ ᨑᨗ ᨕᨒᨙ ᨒᨙᨆᨚ',
    translation: '"Dalam rimba lebat tempat pepohonan purba menjulang, Panglima Kerajaan menancapkan bilah kehormatannya sebelum pertempuran terakhir."',
    clue: 'Petunjuk Pusaka: Badik Sang Panglima tersimpan di jantung Hutan Lemo (Barat Daya).'
  },
  {
    id: 'lontaraq_4',
    number: 'IV',
    title: 'Lontaraq Kampung Tua',
    regionName: '4. Lembang Tua',
    x: 58,
    z: 20,
    lontaraqScript: 'ᨅᨚᨐ ᨆᨊᨉᨑ ᨁᨙᨊᨈ ᨄᨙᨊᨍᨁ',
    translation: '"Di bawah kolong dan tangga Rumah Boyang yang kokoh, genta perunggu ditabuh untuk mengusir kabut gelap dan menjaga ketenteraman kampung."',
    clue: 'Petunjuk Pusaka: Genta Penjaga berada di sekitar Rumah Boyang, Lembang Tua (Timur).'
  },
  {
    id: 'lontaraq_5',
    number: 'V',
    title: 'Lontaraq Hulu Mapilli',
    regionName: '3. Sungai Mapilli',
    x: 24,
    z: 14,
    lontaraqScript: 'ᨔᨒᨚ ᨆᨄᨗᨒᨗ ᨌᨄ ᨀᨑᨍᨕᨂᨙ',
    translation: '"Aliran jernih Sungai Mapilli yang diapit rumpun bambu menyimpan stempel batu bertuah yang dahulu mengesahkan setiap titah kerajaan."',
    clue: 'Petunjuk Pusaka: Cap Kerajaan tersimpan di tepian Sungai Mapilli (Tengah).'
  },
  {
    id: 'lontaraq_6',
    number: 'VI',
    title: 'Lontaraq Lorong Gelap',
    regionName: '6. Goa Pitu',
    x: -64,
    z: -48,
    lontaraqScript: 'ᨁᨚᨕ ᨄᨗᨈᨘ ᨄᨙᨑᨆᨈ ᨈᨘᨍᨘ',
    translation: '"Di ambang tujuh lorong batu yang sunyi, tujuh butir permata laut dirangkai menjadi kalung persatuan tujuh negeri pesisir."',
    clue: 'Petunjuk Pusaka: Kalung Tujuh Permata berada di depan mulut Goa Pitu (Barat Laut).'
  },
  {
    id: 'lontaraq_7',
    number: 'VII',
    title: 'Lontaraq Seberang Ombak',
    regionName: '8. Istana Tua',
    x: 28,
    z: -68,
    lontaraqScript: 'ᨄᨘᨒᨚ ᨀᨙᨌᨗ ᨄᨑᨔᨔᨗ ᨈᨘᨍᨘ',
    translation: '"Batu prasasti terakhir diseberangkan menuju pulau karang kecil di barat daya agar tidak jatuh ke tangan perompak. Satukan ketujuhnya di Altar Istana Tua."',
    clue: 'Petunjuk Pusaka: Prasasti Tujuh Pusaka berada di Pulau Kecil di Laut (Barat Daya).'
  }
];

export class ManuscriptSystem {
  constructor(scene, worldManager) {
    this.scene = scene;
    this.world = worldManager;

    this.collectedIds = new Set();
    this.entries = [];
    this.nearestManuscript = null;

    this._spawnManuscripts();
  }

  _findDryClearSpot(x, z) {
    let bestX = x;
    let bestZ = z;
    let groundY = this.world.getTerrainHeight(x, z);

    if (groundY < WATER_LEVEL + 0.6) {
      for (let r = 2; r <= 18; r += 2) {
        let found = false;
        for (let i = 0; i < 16; i++) {
          const angle = (i / 16) * Math.PI * 2;
          const tx = x + Math.cos(angle) * r;
          const tz = z + Math.sin(angle) * r;
          const ty = this.world.getTerrainHeight(tx, tz);
          if (ty >= WATER_LEVEL + 0.8) {
            bestX = tx;
            bestZ = tz;
            groundY = ty;
            found = true;
            break;
          }
        }
        if (found) break;
      }
    }

    // Dorong posisi gulungan keluar dari seluruh collider batu & batang pohon terdekat
    const testPos = new THREE.Vector3(bestX, groundY, bestZ);
    if (Array.isArray(this.world.colliders)) {
      const clearanceRadius = 2.6;
      for (let pass = 0; pass < 3; pass++) {
        for (const col of this.world.colliders) {
          if (col.type === 'cylinder') {
            const dx = testPos.x - col.x;
            const dz = testPos.z - col.z;
            const minSafeDist = col.radius + clearanceRadius;
            const distSq = dx * dx + dz * dz;
            if (distSq < minSafeDist * minSafeDist) {
              const dist = Math.sqrt(distSq);
              if (dist > 0.0001) {
                const push = minSafeDist - dist;
                testPos.x += (dx / dist) * push;
                testPos.z += (dz / dist) * push;
              } else {
                testPos.x += minSafeDist;
              }
            }
          }
        }
      }
    }

    if (typeof this.world.resolveHorizontalCollisions === 'function') {
      this.world.resolveHorizontalCollisions(testPos, 1.8, 1.5);
    }
    testPos.y = this.world.getTerrainHeight(testPos.x, testPos.z);

    return { x: testPos.x, z: testPos.z, y: Math.max(testPos.y, WATER_LEVEL + 0.6) };
  }

  _spawnManuscripts() {
    LONTARAQ_MANUSCRIPTS.forEach((data, idx) => {
      const spot = this._findDryClearSpot(data.x, data.z);
      const mesh = this._createScrollMesh();
      mesh.position.set(spot.x, spot.y + 0.55, spot.z);
      this.scene.add(mesh);

      this.entries.push({
        ...data,
        x: spot.x,
        z: spot.z,
        baseY: spot.y + 0.55,
        phase: idx * 0.9,
        collected: false,
        mesh
      });
    });
  }

  _createScrollMesh() {
    const group = new THREE.Group();

    const scrollMat = new THREE.MeshStandardMaterial({
      color: 0xf4e3b2,
      emissive: 0xd99b38,
      emissiveIntensity: 0.45,
      roughness: 0.4
    });
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.65, 12), scrollMat);
    scroll.rotation.z = Math.PI / 3;
    scroll.rotation.y = 0.4;
    scroll.castShadow = true;
    group.add(scroll);

    const capMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28 });
    const cap1 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12), capMat);
    cap1.position.y = 0.34;
    const cap2 = cap1.clone();
    cap2.position.y = -0.34;
    scroll.add(cap1, cap2);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.68, 20),
      new THREE.MeshBasicMaterial({
        color: 0xf0b95b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.48;
    group.add(ring);

    return group;
  }

  collectNearest(characterCtrl) {
    const target = this.nearestManuscript;
    if (!target || target.collected) return null;

    target.collected = true;
    target.mesh.visible = false;
    this.collectedIds.add(target.id);
    this.nearestManuscript = null;

    characterCtrl.playAction('inspect', 0.15);

    return {
      ok: true,
      manuscript: target,
      msg: `📜 Naskah Lontaraq ${target.number} ditemukan: "${target.title}"! Tekan [J] untuk membaca petunjuknya.`
    };
  }

  getAllWithStatus() {
    return this.entries.map((item) => ({
      ...item,
      collected: this.collectedIds.has(item.id)
    }));
  }

  update(delta, elapsed, playerPos) {
    let closest = null;
    let minDist = Infinity;

    for (const item of this.entries) {
      if (item.collected) continue;

      item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.4 + item.phase) * 0.12;
      item.mesh.children[0].rotation.y += delta * 1.1;

      const d = Math.hypot(playerPos.x - item.x, playerPos.z - item.z);
      if (d <= 3.4 && d < minDist) {
        minDist = d;
        closest = item;
      }
    }

    this.nearestManuscript = closest;
  }
}