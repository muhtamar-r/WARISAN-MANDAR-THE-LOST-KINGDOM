import * as THREE from 'three';

export const MANDAR_ARTIFACTS = [
  {
    id: 'mahkota_maradia',
    name: '1. Mahkota Mara\'dia',
    region: '7. Bukit Tammajarra',
    x: -8,
    z: -52,
    color: 0xffd166,
    shape: 'crown',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar. Desainnya terinspirasi nilai kepemimpinan dan keadilan; bukan peninggalan sejarah yang telah terverifikasi.'
  },
  {
    id: 'kompas_samudra',
    name: '2. Kompas Samudra',
    region: '5. Tanjung Sandeq',
    x: 118,
    z: 35,
    color: 0x4cc9f0,
    shape: 'compass',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar, terinspirasi tradisi pelayaran. Bukan benda sejarah yang telah terverifikasi.'
  },
  {
    id: 'badik_panglima',
    name: '3. Badik Sang Panglima',
    region: '2. Hutan Lemo',
    x: -62,
    z: 28,
    color: 0xf77f00,
    shape: 'blade',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar, terinspirasi nilai keberanian. Bukan pusaka sejarah yang telah terverifikasi.'
  },
  {
    id: 'genta_penjaga',
    name: '4. Genta Penjaga',
    region: '4. Lembang Tua',
    x: 76,
    z: 10,
    color: 0x80ed99,
    shape: 'bell',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar, terinspirasi fungsi bunyi sebagai penanda berkumpul. Bukan benda sejarah yang telah terverifikasi.'
  },
  {
    id: 'cap_kerajaan',
    name: '5. Cap Kerajaan Tammajarra',
    region: '3. Sungai Mapilli',
    x: 6,
    z: 42,
    color: 0xe0aaff,
    shape: 'seal',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar, terinspirasi simbol kewenangan. Bukan cap kerajaan historis yang telah terverifikasi.'
  },
  {
    id: 'kalung_permata',
    name: '6. Kalung Tujuh Permata',
    region: '6. Goa Pitu',
    x: -70,
    z: -50,
    color: 0xff758f,
    shape: 'necklace',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar, dirancang sebagai lambang persatuan dalam alur permainan.'
  },
  {
    id: 'prasasti_pusaka',
    name: '7. Prasasti Tujuh Pusaka',
    region: '9. Pulau Kecil di Laut',
    x: -138,
    z: 122,
    color: 0xfefae0,
    shape: 'tablet',
    lore: 'Artefak fiksi dalam cerita Warisan Mandar. Kerajaan dan prasasti ini merupakan bagian dari dunia rekaan permainan.'
  }
];

export class ArtifactSystem {
  constructor(scene, worldManager) {
    this.scene = scene;
    this.world = worldManager;

    this.collectedIds = new Set();
    this.placedOnAltarIds = new Set();
    this.isMysterySolved = false;

    this.artifacts = [];
    this.nearestArtifact = null;

    this.altarPos = { x: 38, z: -76 };
    this.altarVisualGroup = new THREE.Group();
    this.scene.add(this.altarVisualGroup);
    this.altarBeacon = null;

    this._spawnArtifacts();
    this._setupAltarVisuals();
  }

  _spawnArtifacts() {
    MANDAR_ARTIFACTS.forEach((data, idx) => {
      const groundY = this.world.getTerrainHeight(data.x, data.z);
      const container = new THREE.Group();
      container.position.set(data.x, groundY, data.z);

      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.62, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0x6c6e68, roughness: 0.9 })
      );
      pedestal.position.y = 0.42;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      container.add(pedestal);

      const relicMesh = this._createRelicGeometry(data.shape, data.color);
      relicMesh.position.y = 1.35;
      container.add(relicMesh);

      const light = new THREE.PointLight(data.color, 1.8, 9);
      light.position.y = 1.5;
      container.add(light);

      this.scene.add(container);

      this.artifacts.push({
        ...data,
        baseRelicY: 1.35,
        phase: idx * 0.85,
        collected: false,
        container,
        relicMesh,
        light
      });
    });
  }

  _createRelicGeometry(shape, colorHex) {
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      metalness: 0.35,
      roughness: 0.25
    });

    if (shape === 'crown') {
      return new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), mat);
    } else if (shape === 'compass') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), mat);
      m.rotation.x = Math.PI / 3;
      return m;
    } else if (shape === 'blade') {
      return new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.68, 5), mat);
    } else if (shape === 'bell') {
      return new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 12), mat);
    } else if (shape === 'seal') {
      return new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat);
    } else if (shape === 'necklace') {
      return new THREE.Mesh(new THREE.TorusKnotGeometry(0.2, 0.05, 32, 8), mat);
    }
    return new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.1), mat);
  }

  _setupAltarVisuals() {
    const cy = this.world.getTerrainHeight(this.altarPos.x, this.altarPos.z);
    this.altarTopY = cy + 2.85;
    this.altarVisualGroup.position.set(this.altarPos.x, this.altarTopY, this.altarPos.z);

    const beamGeo = new THREE.CylinderGeometry(0.35, 1.4, 95, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    this.altarBeacon = new THREE.Mesh(beamGeo, beamMat);
    this.altarBeacon.position.y = 47.5;
    this.altarBeacon.visible = false;
    this.altarVisualGroup.add(this.altarBeacon);
  }

  collectNearest(characterCtrl) {
    const target = this.nearestArtifact;
    if (!target || target.collected) return null;

    target.collected = true;
    target.relicMesh.visible = false;
    target.light.visible = false;
    this.collectedIds.add(target.id);
    this.nearestArtifact = null;

    characterCtrl.playAction('inspect', 0.15);

    return {
      ok: true,
      artifact: target,
      msg: `✨ Pusaka ditemukan: ${target.name} (${this.collectedIds.size}/7)!`
    };
  }

  isNearAltar(playerPos) {
    return Math.hypot(playerPos.x - this.altarPos.x, playerPos.z - this.altarPos.z) <= 6.8;
  }

  interactWithAltar(characterCtrl) {
    characterCtrl.playAction('inspect', 0.15);

    let newlyPlaced = 0;
    this.collectedIds.forEach((id) => {
      if (!this.placedOnAltarIds.has(id)) {
        this.placedOnAltarIds.add(id);
        newlyPlaced++;

        const artData = MANDAR_ARTIFACTS.find((a) => a.id === id);
        const idx = MANDAR_ARTIFACTS.findIndex((a) => a.id === id);
        if (artData) {
          const angle = (idx / 7) * Math.PI * 2;
          const orb = this._createRelicGeometry(artData.shape, artData.color);
          orb.scale.setScalar(0.75);
          orb.position.set(Math.cos(angle) * 0.95, 0.45, Math.sin(angle) * 0.95);
          this.altarVisualGroup.add(orb);
        }
      }
    });

    if (this.placedOnAltarIds.size === 7 && !this.isMysterySolved) {
      this.isMysterySolved = true;
      this.altarBeacon.visible = true;
      return {
        ok: true,
        solved: true,
        msg: '🏛️ KETUJUH PUSAKA BERSATU! Cahaya Kerajaan Tammajarra bangkit di Altar Istana Tua!'
      };
    }

    if (newlyPlaced > 0) {
      return {
        ok: true,
        solved: false,
        msg: `🏛️ Meletakkan ${newlyPlaced} pusaka di Altar (${this.placedOnAltarIds.size}/7 terpasang).`
      };
    }

    return {
      ok: false,
      solved: false,
      msg: `Altar Istana Tua (${this.placedOnAltarIds.size}/7 pusaka terpasang). Temukan sisa pusaka menggunakan Naskah Lontaraq!`
    };
  }

  getAllWithStatus() {
    return this.artifacts.map((item) => ({
      ...item,
      collected: this.collectedIds.has(item.id),
      placed: this.placedOnAltarIds.has(item.id)
    }));
  }

  update(delta, elapsed, playerPos) {
    let closest = null;
    let minDist = Infinity;

    for (const item of this.artifacts) {
      if (item.collected) continue;

      item.relicMesh.position.y = item.baseRelicY + Math.sin(elapsed * 2.6 + item.phase) * 0.14;
      item.relicMesh.rotation.y += delta * 1.4;

      const d = Math.hypot(playerPos.x - item.x, playerPos.z - item.z);
      if (d <= 3.6 && d < minDist) {
        minDist = d;
        closest = item;
      }
    }

    this.nearestArtifact = closest;
    this.altarVisualGroup.rotation.y += delta * 0.5;
  }
}
