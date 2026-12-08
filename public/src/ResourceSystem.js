import * as THREE from 'three';
import { WATER_LEVEL, BOYANG_POS } from './WorldManager.js';

function seededRand(seed) {
  const x = Math.sin(seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export class ResourceSystem {
  constructor(scene, worldManager, environmentManager, inventorySystem, survivalSystem) {
    this.scene = scene;
    this.world = worldManager;
    this.env = environmentManager;
    this.inventory = inventorySystem;
    this.survival = survivalSystem;

    this.nodes = [];
    this.animals = [];
    this.campfires = [];
    this.nearestNode = null;

    this.fishingState = 'idle';
    this.fishingTimer = 0;

    this._initResourceNodes();
    this._initWildAnimals();
  }

  _initResourceNodes() {
    const defs = [
      { type: 'kelapa', label: 'Pohon Kelapa', action: 'collect', drop: 'kelapa', qty: 2, count: 22, minY: 0.7, maxY: 3.2, color: 0x6b8e23, solidRadius: 0 },
      { type: 'pisang', label: 'Pohon Pisang', action: 'collect', drop: 'pisang', qty: 2, count: 18, minY: 2.2, maxY: 10, color: 0x9acd32, solidRadius: 0 },
      { type: 'kayu', label: 'Batang Kayu Hutan', action: 'chop', drop: 'kayu', qty: 2, count: 32, minY: 3.0, maxY: 20, color: 0x6f4e37, solidRadius: 0.36 },
      { type: 'batu', label: 'Bongkahan Batu', action: 'chop_down', drop: 'batu', qty: 2, count: 28, minY: 0.8, maxY: 22, color: 0x808487, solidRadius: 0.62 },
      { type: 'serat', label: 'Semak Berserat', action: 'collect', drop: 'serat', qty: 2, count: 30, minY: 1.5, maxY: 15, color: 0x4f7942, solidRadius: 0 },
      { type: 'daun', label: 'Rumpun Daun Lebar', action: 'collect', drop: 'daun', qty: 2, count: 24, minY: 1.2, maxY: 14, color: 0x2e8b57, solidRadius: 0 },
      { type: 'tanaman_obat', label: 'Tanaman Obat Mandar', action: 'collect', drop: 'tanaman_obat', qty: 1, count: 16, minY: 3.2, maxY: 18, color: 0x3cb371, solidRadius: 0 }
    ];

    let seed = 101;
    for (const d of defs) {
      let placed = 0;
      for (let attempt = 0; attempt < d.count * 15 && placed < d.count; attempt++) {
        seed += 3;
        const x = (seededRand(seed) - 0.5) * 280;
        const z = (seededRand(seed + 1) - 0.5) * 280;
        const y = this.world.getTerrainHeight(x, z);

        if (y < d.minY || y > d.maxY) continue;
        if (Math.hypot(x - BOYANG_POS.x, z - BOYANG_POS.z) < 15) continue;

        const marker = this._createNodeMesh(d.type, d.color);
        marker.position.set(x, y, z);
        this.scene.add(marker);

        const nodeObj = {
          id: `${d.type}_${placed}`,
          type: d.type,
          label: d.label,
          action: d.action,
          drop: d.drop,
          qty: d.qty,
          x,
          y,
          z,
          radius: 3.4,
          hp: d.type === 'kayu' || d.type === 'batu' ? 2 : 1,
          maxHp: d.type === 'kayu' || d.type === 'batu' ? 2 : 1,
          respawnTimer: 0,
          mesh: marker
        };
        this.nodes.push(nodeObj);

        if (d.solidRadius > 0) {
          this.world.addCylinderCollider(x, z, d.solidRadius, y - 0.5, y + 1.5, { nodeRef: nodeObj });
        }
        placed++;
      }
    }

    for (let i = 0; i < 20; i++) {
      seed += 5;
      const z = -15 + seededRand(seed) * 105;
      const riverX = 16 + Math.sin(z * 0.055) * 11;
      const side = i % 2 === 0 ? 1 : -1;
      const x = riverX + side * (7.5 + seededRand(seed + 1) * 7);
      const y = this.world.getTerrainHeight(x, z);
      if (y < 0.7) continue;

      const marker = this._createNodeMesh('bambu', 0x558b2f);
      marker.position.set(x, y, z);
      this.scene.add(marker);

      const bambooObj = {
        id: `bambu_${i}`,
        type: 'bambu',
        label: 'Rumpun Bambu',
        action: 'chop',
        drop: 'bambu',
        qty: 2,
        x,
        y,
        z,
        radius: 3.5,
        hp: 2,
        maxHp: 2,
        respawnTimer: 0,
        mesh: marker
      };
      this.nodes.push(bambooObj);
      this.world.addCylinderCollider(x, z, 0.38, y - 0.5, y + 1.8, { nodeRef: bambooObj });
    }
  }

  _createNodeMesh(type, colorHex) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });

    if (type === 'batu') {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), mat);
      m.position.y = 0.4;
      m.castShadow = true;
      group.add(m);
    } else if (type === 'kayu' || type === 'bambu') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.3, 10), mat);
      m.position.y = 0.65;
      m.rotation.z = type === 'kayu' ? 0.35 : 0.05;
      m.castShadow = true;
      group.add(m);
    } else {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mat);
      m.position.y = 0.42;
      m.scale.set(1.1, 0.75, 1.1);
      m.castShadow = true;
      group.add(m);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 20),
      new THREE.MeshBasicMaterial({ color: 0xf0b95b, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);

    return group;
  }

  _createBoarMesh(colorHex) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
    const snoutMat = new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.75 });
    const hoofMat = new THREE.MeshStandardMaterial({ color: 0x212121, roughness: 0.9 });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf5f5dc, roughness: 0.4 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.62, 8, 16), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(0.95, 1.0, 1.08);
    torso.position.set(0, 0.54, 0);
    torso.castShadow = true;
    group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), bodyMat);
    head.scale.set(0.92, 0.95, 1.15);
    head.position.set(0, 0.60, 0.56);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 12), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.55, 0.84);
    group.add(snout);

    [-0.17, 0.17].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 8), bodyMat);
      ear.position.set(ex, 0.82, 0.48);
      ear.rotation.set(0.25, 0, ex < 0 ? 0.35 : -0.35);
      group.add(ear);
    });

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    [-0.17, 0.17].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eye.position.set(ex, 0.66, 0.72);
      group.add(eye);

      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 6), tuskMat);
      tusk.position.set(ex * 0.75, 0.52, 0.84);
      tusk.rotation.set(0.5, 0, ex < 0 ? 0.4 : -0.4);
      group.add(tusk);
    });

    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI * 1.5), snoutMat);
    tail.position.set(0, 0.66, -0.58);
    group.add(tail);

    const legs = [];
    const legCoords = [
      [-0.19, 0.34], [0.19, 0.34],
      [-0.19, -0.32], [0.19, -0.32]
    ];
    legCoords.forEach(([lx, lz]) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.42, lz);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.36, 10), bodyMat);
      leg.position.y = -0.18;
      leg.castShadow = true;

      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.07, 10), hoofMat);
      hoof.position.y = -0.38;

      pivot.add(leg, hoof);
      group.add(pivot);
      legs.push(pivot);
    });

    group.userData.legs = legs;
    return group;
  }

  _createChickenMesh(colorHex) {
    const group = new THREE.Group();
    const featherMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.75 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0x7c360c, roughness: 0.8 });
    const combMat = new THREE.MeshStandardMaterial({ color: 0xd90429, roughness: 0.5 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.5 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), featherMat);
    body.scale.set(0.85, 0.92, 1.25);
    body.position.set(0, 0.32, 0);
    body.castShadow = true;
    group.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.22, 10), featherMat);
    neck.position.set(0, 0.48, 0.2);
    neck.rotation.x = -0.25;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), featherMat);
    head.position.set(0, 0.60, 0.24);
    head.castShadow = true;
    group.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 8), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.59, 0.38);
    group.add(beak);

    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), combMat);
    comb.scale.set(0.45, 1.2, 1.5);
    comb.position.set(0, 0.71, 0.24);
    group.add(comb);

    [-0.19, 0.19].forEach((wx) => {
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), wingMat);
      wing.scale.set(0.35, 0.75, 1.35);
      wing.position.set(wx, 0.34, -0.02);
      group.add(wing);
    });

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), tailMat);
    tail.position.set(0, 0.46, -0.32);
    tail.rotation.x = -0.65;
    group.add(tail);

    const legs = [];
    [-0.08, 0.08].forEach((lx) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.20, 0);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 6), beakMat);
      leg.position.y = -0.10;
      pivot.add(leg);

      group.add(pivot);
      legs.push(pivot);
    });

    group.userData.legs = legs;
    return group;
  }

  _initWildAnimals() {
    const spawnSpots = [
      { kind: 'Babi Hutan', x: -52, z: 36, color: 0x5c4033, scale: 1.0, drops: 2 },
      { kind: 'Babi Hutan', x: -64, z: 20, color: 0x4a3225, scale: 1.05, drops: 2 },
      { kind: 'Babi Hutan', x: -12, z: -44, color: 0x5c4033, scale: 0.95, drops: 2 },
      { kind: 'Ayam Hutan', x: 48, z: 28, color: 0xc8641e, scale: 1.05, drops: 1 },
      { kind: 'Ayam Hutan', x: 12, z: 54, color: 0xb34b0e, scale: 1.05, drops: 1 },
      { kind: 'Ayam Hutan', x: -34, z: 48, color: 0xc8641e, scale: 1.05, drops: 1 }
    ];

    spawnSpots.forEach((s, idx) => {
      const mesh = s.kind === 'Babi Hutan'
        ? this._createBoarMesh(s.color)
        : this._createChickenMesh(s.color);

      mesh.scale.setScalar(s.scale);
      const y = this.world.getTerrainHeight(s.x, s.z);
      mesh.position.set(s.x, y, s.z);
      this.scene.add(mesh);

      this.animals.push({
        id: `animal_${idx}`,
        kind: s.kind,
        homeX: s.x,
        homeZ: s.z,
        drops: s.drops,
        hp: 2,
        maxHp: 2,
        alive: true,
        respawnTimer: 0,
        moveAngle: idx * 1.1,
        turnTimer: 2 + idx,
        walkPhase: idx * 1.4,
        mesh
      });
    });
  }

  placeCampfire(playerPos, playerRotY) {
    const fx = playerPos.x + Math.sin(playerRotY) * 2.2;
    const fz = playerPos.z + Math.cos(playerRotY) * 2.2;
    const fy = this.world.getTerrainHeight(fx, fz);

    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x666666, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), stoneMat);
      st.position.set(Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65);
      group.add(st);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.9 });
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 8), logMat);
    log1.rotation.z = Math.PI / 2;
    log1.position.y = 0.16;
    group.add(log1);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.85, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6d00 })
    );
    flame.position.y = 0.5;
    group.add(flame);

    const light = new THREE.PointLight(0xff8c24, 2.4, 14);
    light.position.y = 1.1;
    group.add(light);

    group.position.set(fx, fy, fz);
    this.scene.add(group);
    this.campfires.push({ x: fx, y: fy, z: fz, flame, light });

    this.world.addCylinderCollider(fx, fz, 0.65, fy - 0.2, fy + 1.0, { nodeRef: { mesh: group } });
  }

  isNearCampfire(playerPos) {
    return this.campfires.some((cf) => Math.hypot(playerPos.x - cf.x, playerPos.z - cf.z) <= 4.5);
  }

  plantCrop(playerPos, characterCtrl) {
    const groundY = this.world.getTerrainHeight(playerPos.x, playerPos.z);
    if (groundY < WATER_LEVEL + 0.8) {
      return { ok: false, msg: 'Tidak bisa menanam di air atau pasir basah!' };
    }
    if (!this.inventory.removeItem('benih_pangan', 1)) {
      return { ok: false, msg: 'Kamu tidak punya Benih Pangan di dalam tas.' };
    }

    characterCtrl.playAction('collect', 0.15);

    const sprout = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0x7cb342, roughness: 0.8 })
    );
    sprout.position.set(playerPos.x, groundY + 0.35, playerPos.z);
    this.scene.add(sprout);

    this.nodes.push({
      id: `crop_${Date.now()}`,
      type: 'kebun',
      label: 'Tanaman Pangan (Siap Panen)',
      action: 'collect',
      drop: 'pisang',
      qty: 3,
      x: playerPos.x,
      y: groundY,
      z: playerPos.z,
      radius: 3.0,
      hp: 1,
      maxHp: 1,
      respawnTimer: 0,
      isOneTimeCrop: true,
      mesh: sprout
    });

    return { ok: true, msg: 'Benih Pangan ditanam! Tekan [E] untuk memanen hasilnya.' };
  }

  harvestNearest(characterCtrl) {
    const node = this.nearestNode;
    if (!node || node.respawnTimer > 0) return null;

    characterCtrl.playAction(node.action, 0.15);
    this.survival.consumeStamina(4);

    const power = this.survival.equippedTool === 'parang_kayu' ? 2 : 1;
    node.hp -= power;

    if (node.hp > 0) {
      return { ok: true, msg: `Menebang ${node.label}... (tekan lagi untuk mengambil)` };
    }

    this.inventory.addItem(node.drop, node.qty);
    if (node.type === 'serat' || node.type === 'daun') {
      this.inventory.addItem('benih_pangan', 1);
    }

    if (node.isOneTimeCrop) {
      this.scene.remove(node.mesh);
      this.nodes = this.nodes.filter((n) => n !== node);
    } else {
      node.mesh.visible = false;
      node.respawnTimer = 45;
    }

    this.nearestNode = null;
    return { ok: true, msg: `+${node.qty} ${node.label} masuk ke dalam tas!` };
  }

  huntAttack(characterCtrl, isThrow = false) {
    characterCtrl.playAction(isThrow ? 'spear_throw' : 'spear_stab', 0.12);
    this.survival.consumeStamina(7);

    const pPos = characterCtrl.group.position;
    const range = isThrow ? 11.0 : 4.2;
    const damage = this.survival.equippedTool === 'tombak_bambu' ? 2 : 1;

    for (const animal of this.animals) {
      if (!animal.alive) continue;
      const dist = Math.hypot(pPos.x - animal.mesh.position.x, pPos.z - animal.mesh.position.z);
      if (dist <= range) {
        animal.hp -= damage;
        if (animal.hp <= 0) {
          animal.alive = false;
          animal.mesh.visible = false;
          animal.respawnTimer = 60;
          this.inventory.addItem('daging_buruan', animal.drops);
          return { ok: true, msg: `Berhasil memburu ${animal.kind}! (+${animal.drops} Daging Mentah)` };
        }
        return { ok: true, msg: `${animal.kind} terluka! Serang sekali lagi.` };
      }
    }
    return null;
  }

  toggleFishing(characterCtrl) {
    const pPos = characterCtrl.group.position;
    const groundY = this.world.getTerrainHeight(pPos.x, pPos.z);

    if (this.fishingState === 'bite') {
      this.fishingState = 'idle';
      characterCtrl.playAction('collect', 0.15);
      this.inventory.addItem('ikan_segar', 1);
      return { ok: true, msg: '🎣 Berhasil menangkap 1 Ikan Segar!' };
    }

    if (this.fishingState === 'waiting') {
      this.fishingState = 'idle';
      characterCtrl.animCtrl.cancelFishing();
      return { ok: true, msg: 'Kail ditarik terlalu cepat, belum ada ikan.' };
    }

    if (groundY > WATER_LEVEL + 2.2) {
      return { ok: false, msg: 'Mendekatlah ke bibir pantai atau Sungai Mapilli untuk memancing.' };
    }

    this.fishingState = 'waiting';
    this.fishingTimer = 3.0 + Math.random() * 2.5;
    characterCtrl.playAction('fishing_cast', 0.15);
    return { ok: true, msg: '🎣 Kail dilempar... tunggu ikan menyambar!' };
  }

  update(delta, elapsed, playerPos) {
    let closest = null;
    let minDist = Infinity;

    for (const node of this.nodes) {
      if (node.respawnTimer > 0) {
        node.respawnTimer -= delta;
        if (node.respawnTimer <= 0) {
          node.hp = node.maxHp;
          node.mesh.visible = true;
        }
        continue;
      }

      const d = Math.hypot(playerPos.x - node.x, playerPos.z - node.z);
      if (d <= node.radius && d < minDist) {
        minDist = d;
        closest = node;
      }
    }
    this.nearestNode = closest;

    if (this.fishingState === 'waiting') {
      this.fishingTimer -= delta;
      if (this.fishingTimer <= 0) {
        this.fishingState = 'bite';
      }
    }

    for (const a of this.animals) {
      if (!a.alive) {
        a.respawnTimer -= delta;
        if (a.respawnTimer <= 0) {
          a.alive = true;
          a.hp = a.maxHp;
          a.mesh.visible = true;
        }
        continue;
      }

      a.turnTimer -= delta;
      if (a.turnTimer <= 0) {
        a.moveAngle += (Math.random() - 0.5) * 2.4;
        a.turnTimer = 2.5 + Math.random() * 3.0;
      }

      const nextX = a.mesh.position.x + Math.sin(a.moveAngle) * 1.2 * delta;
      const nextZ = a.mesh.position.z + Math.cos(a.moveAngle) * 1.2 * delta;
      const nextY = this.world.getTerrainHeight(nextX, nextZ);

      if (nextY > WATER_LEVEL + 0.6 && Math.hypot(nextX - a.homeX, nextZ - a.homeZ) < 18) {
        a.mesh.position.set(nextX, nextY, nextZ);
        a.mesh.rotation.y = a.moveAngle;
      } else {
        a.moveAngle += Math.PI * 0.7;
      }

      a.walkPhase += delta * 9.0;
      const legs = a.mesh.userData.legs || [];
      legs.forEach((leg, i) => {
        const sign = i % 2 === 0 ? 1 : -1;
        leg.rotation.x = Math.sin(a.walkPhase) * 0.45 * sign;
      });
    }

    for (const cf of this.campfires) {
      cf.flame.scale.y = 0.85 + Math.sin(elapsed * 14) * 0.2;
      cf.light.intensity = 2.2 + Math.cos(elapsed * 11) * 0.35;
    }
  }
}
