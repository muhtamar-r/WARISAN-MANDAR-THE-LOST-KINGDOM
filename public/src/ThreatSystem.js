import * as THREE from 'three';
import { WATER_LEVEL } from './WorldManager.js';

export class ThreatSystem {
  constructor(scene, worldManager, survivalSystem, buildingSystem, inventorySystem) {
    this.scene = scene;
    this.world = worldManager;
    this.survival = survivalSystem;
    this.building = buildingSystem;
    this.inventory = inventorySystem;

    this.threats = [];
    this._initThreats();
  }

  _initThreats() {
    const configs = [
      { id: 'boar_1', name: 'Babi Hutan Buas', type: 'predator', x: -48, z: 26, hp: 3, dmg: 12, speed: 4.3, color: 0x3b1f18 },
      { id: 'boar_2', name: 'Babi Hutan Buas', type: 'predator', x: -24, z: -38, hp: 3, dmg: 12, speed: 4.3, color: 0x2e1712 },
      { id: 'night_1', name: 'Penjaga Bayangan Malam', type: 'night', x: 22, z: 72, hp: 4, dmg: 16, speed: 4.8, color: 0x1a1429 },
      { id: 'night_2', name: 'Penjaga Bayangan Malam', type: 'night', x: -28, z: 68, hp: 4, dmg: 16, speed: 4.8, color: 0x1a1429 },
      { id: 'night_3', name: 'Penjaga Reruntuhan', type: 'night', x: 34, z: -60, hp: 5, dmg: 18, speed: 5.0, color: 0x24112b }
    ];

    configs.forEach((cfg, idx) => {
      const mesh = this._createThreatMesh(cfg);
      const y = this.world.getTerrainHeight(cfg.x, cfg.z);
      mesh.position.set(cfg.x, y, cfg.z);
      this.scene.add(mesh);

      this.threats.push({
        ...cfg,
        homeX: cfg.x,
        homeZ: cfg.z,
        maxHp: cfg.hp,
        alive: true,
        respawnTimer: 0,
        attackCooldown: 0,
        fenceHitCooldown: 0,
        hitFlashTimer: 0,
        animPhase: idx * 1.3,
        mesh
      });
    });
  }

  _createThreatMesh(cfg) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.82,
      emissive: cfg.type === 'night' ? 0x2a0845 : 0x1a0505,
      emissiveIntensity: cfg.type === 'night' ? 0.65 : 0.25
    });

    if (cfg.type === 'predator') {
      const snoutMat = new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.75 });
      const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.35 });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

      // Tubuh babi hutan buas (Capsule membulat & berotot)
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.76, 8, 16), mat);
      torso.rotation.x = Math.PI / 2;
      torso.scale.set(1.0, 1.0, 1.12);
      torso.position.set(0, 0.64, 0);
      torso.castShadow = true;
      group.add(torso);

      // Surai punggung (ridge)
      const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.65, 6, 10), snoutMat);
      mane.rotation.x = Math.PI / 2;
      mane.position.set(0, 1.02, 0.05);
      group.add(mane);

      // Kepala membulat
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mat);
      head.scale.set(0.95, 0.95, 1.18);
      head.position.set(0, 0.72, 0.68);
      head.castShadow = true;
      group.add(head);

      // Moncong
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.2, 12), snoutMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 0.66, 1.02);
      group.add(snout);

      // Mata merah menyala, telinga, & taring panjang
      [-0.2, 0.2].forEach((sx) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 8), mat);
        ear.position.set(sx, 0.98, 0.58);
        ear.rotation.set(0.25, 0, sx < 0 ? 0.35 : -0.35);
        group.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), eyeMat);
        eye.position.set(sx, 0.79, 0.88);
        group.add(eye);

        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 8), tuskMat);
        tusk.position.set(sx * 0.85, 0.63, 1.04);
        tusk.rotation.set(0.65, 0, sx < 0 ? 0.45 : -0.45);
        group.add(tusk);
      });

      // 4 Kaki beranimasi
      const legs = [];
      [
        [-0.23, 0.42], [0.23, 0.42],
        [-0.23, -0.40], [0.23, -0.40]
      ].forEach(([lx, lz]) => {
        const pivot = new THREE.Group();
        pivot.position.set(lx, 0.48, lz);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.46, 10), mat);
        leg.position.y = -0.23;
        leg.castShadow = true;
        pivot.add(leg);
        group.add(pivot);
        legs.push(pivot);
      });
      group.userData.legs = legs;
    } else {
      // Sosok Penjaga Bayangan Malam dengan jubah melayang
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.85, 16), mat);
      cloak.position.y = 0.95;
      cloak.castShadow = true;
      group.add(cloak);

      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), mat);
      hood.position.set(0, 1.62, 0.04);
      group.add(hood);

      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eyeL.position.set(-0.11, 1.62, 0.26);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.11;
      group.add(eyeL, eyeR);
    }

    return group;
  }

  playerAttack(characterCtrl, isRangedThrow = false) {
    const pPos = characterCtrl.group.position;
    const tool = this.survival.equippedTool;
    const range = isRangedThrow ? 11.5 : tool === 'tombak_bambu' ? 4.8 : 3.8;
    const damage =
      tool === 'tombak_bambu' ? 2 :
      tool === 'parang_kayu' ? 2 : 1;

    for (const t of this.threats) {
      if (!t.alive || !t.mesh.visible) continue;
      const dist = Math.hypot(pPos.x - t.mesh.position.x, pPos.z - t.mesh.position.z);
      if (dist <= range) {
        t.hp -= damage;
        t.hitFlashTimer = 0.2;

        const pushAngle = Math.atan2(t.mesh.position.x - pPos.x, t.mesh.position.z - pPos.z);
        t.mesh.position.x += Math.sin(pushAngle) * 1.4;
        t.mesh.position.z += Math.cos(pushAngle) * 1.4;

        if (t.hp <= 0) {
          t.alive = false;
          t.mesh.visible = false;
          t.respawnTimer = 75;
          if (t.type === 'predator') {
            this.inventory.addItem('daging_buruan', 2);
            return { ok: true, msg: `⚔️ ${t.name} dikalahkan! (+2 Daging Mentah)` };
          } else {
            this.inventory.addItem('serat', 2);
            this.inventory.addItem('tanaman_obat', 1);
            return { ok: true, msg: `⚔️ ${t.name} berhasil dipukul mundur!` };
          }
        }
        return { ok: true, msg: `⚔️ Mengenai ${t.name}! (Sisa HP: ${t.hp}/${t.maxHp})` };
      }
    }
    return null;
  }

  update(delta, playerPos, isNight, isPlayerSheltered, isMysterySolved, onPlayerDamaged) {
    for (const t of this.threats) {
      if (!t.alive) {
        t.respawnTimer -= delta;
        if (t.respawnTimer <= 0) {
          t.alive = true;
          t.hp = t.maxHp;
          t.mesh.position.set(t.homeX, this.world.getTerrainHeight(t.homeX, t.homeZ), t.homeZ);
        }
        continue;
      }

      if (t.type === 'night') {
        const shouldActive = isNight && !isMysterySolved;
        t.mesh.visible = shouldActive;
        if (!shouldActive) continue;
      } else {
        t.mesh.visible = true;
      }

      if (t.attackCooldown > 0) t.attackCooldown -= delta;
      if (t.fenceHitCooldown > 0) t.fenceHitCooldown -= delta;

      if (t.hitFlashTimer > 0) {
        t.hitFlashTimer -= delta;
        t.mesh.scale.setScalar(1.12);
      } else {
        t.mesh.scale.setScalar(1.0);
      }

      const distToPlayer = Math.hypot(playerPos.x - t.mesh.position.x, playerPos.z - t.mesh.position.z);
      const aggroRange = t.type === 'night' ? 24 : 15;

      if (distToPlayer <= aggroRange && !isPlayerSheltered) {
        const angle = Math.atan2(playerPos.x - t.mesh.position.x, playerPos.z - t.mesh.position.z);
        t.mesh.rotation.y = angle;

        const nextX = t.mesh.position.x + Math.sin(angle) * t.speed * delta;
        const nextZ = t.mesh.position.z + Math.cos(angle) * t.speed * delta;
        const hitFence = this.building.structures.find(
          (s) => s.type === 'pagar_bambu' && Math.hypot(nextX - s.x, nextZ - s.z) < 2.0
        );

        if (hitFence) {
          if (t.fenceHitCooldown <= 0) {
            t.hp -= 1;
            t.hitFlashTimer = 0.2;
            t.fenceHitCooldown = 1.5;
            if (t.hp <= 0) {
              t.alive = false;
              t.mesh.visible = false;
              t.respawnTimer = 75;
            }
          }
        } else if (distToPlayer > 1.85) {
          const nextY = this.world.getTerrainHeight(nextX, nextZ);
          if (nextY > WATER_LEVEL + 0.3) {
            t.mesh.position.set(nextX, nextY, nextZ);
            t.animPhase += delta * 14;
            const legs = t.mesh.userData.legs || [];
            legs.forEach((leg, i) => {
              leg.rotation.x = Math.sin(t.animPhase) * 0.55 * (i % 2 === 0 ? 1 : -1);
            });
          }
        } else if (t.attackCooldown <= 0) {
          t.attackCooldown = 1.8;
          this.survival.takeDamage(t.dmg);
          if (typeof onPlayerDamaged === 'function') {
            onPlayerDamaged(t.name, t.dmg);
          }
        }
      }
    }
  }
}
