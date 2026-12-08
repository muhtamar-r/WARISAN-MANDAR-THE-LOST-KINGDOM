import * as THREE from 'three';
import { WATER_LEVEL } from './WorldManager.js';

export class SailingSystem {
  constructor(worldManager, environmentManager, artifactSystem) {
    this.world = worldManager;
    this.env = environmentManager;
    this.artifacts = artifactSystem;

    this.isSailing = false;
    this.canBoard = false;
    this.speed = 0;
    this.maxSpeed = 14.5;
    this.boostSpeed = 21.5;
    this.turnSpeed = 1.35;
    this.endingTriggered = false;
  }

  /**
   * Menaiki Perahu Sandeq
   */
  boardBoat(characterCtrl) {
    const boat = this.world.sailableBoat;
    if (!boat || this.isSailing) return null;

    this.isSailing = true;
    this.speed = 0;
    characterCtrl.isSailing = true;
    characterCtrl.isSwimming = false;
    characterCtrl.isGrounded = false;
    characterCtrl.isCrouching = false;

    this._syncPlayerToDeck(boat, characterCtrl);

    return {
      ok: true,
      msg: '⛵ Kamu naik ke Perahu Sandeq! Gunakan [W/S] Layar, [A/D] Kemudi, [Shift] Angin Kencang, [E] Turun ke Pantai.'
    };
  }

  /**
   * Turun dari Perahu Sandeq ke daratan terdekat
   */
  disembarkBoat(characterCtrl) {
    const boat = this.world.sailableBoat;
    if (!boat || !this.isSailing) return null;

    // Cari titik daratan kering di sekitar perahu (radius 4m - 10m)
    let landingSpot = null;
    const radii = [4.5, 6.5, 8.5, 10.5];
    for (const r of radii) {
      for (let i = 0; i < 16; i++) {
        const angle = (i / 16) * Math.PI * 2;
        const tx = boat.position.x + Math.cos(angle) * r;
        const tz = boat.position.z + Math.sin(angle) * r;
        const ty = this.world.getTerrainHeight(tx, tz);
        if (ty >= WATER_LEVEL + 0.15 && ty <= WATER_LEVEL + 4.5) {
          landingSpot = { x: tx, y: ty, z: tz };
          break;
        }
      }
      if (landingSpot) break;
    }

    if (!landingSpot) {
      return {
        ok: false,
        msg: '⚠️ Merapatlah lebih dekat ke bibir pantai atau pulau sebelum turun dari Perahu Sandeq!'
      };
    }

    this.isSailing = false;
    this.speed = 0;
    characterCtrl.isSailing = false;
    characterCtrl.group.position.set(landingSpot.x, landingSpot.y + 0.1, landingSpot.z);
    characterCtrl.velocity.set(0, 0, 0);

    return {
      ok: true,
      msg: '🏖️ Kamu merapat dan turun dari Perahu Sandeq ke daratan.'
    };
  }

  _syncPlayerToDeck(boat, characterCtrl) {
    characterCtrl.group.position.set(
      boat.position.x,
      boat.position.y + 0.58,
      boat.position.z
    );
    characterCtrl.group.rotation.y = boat.rotation.y;
  }

  update(delta, elapsed, characterCtrl, keys, onTriggerHorizonEnding) {
    const boat = this.world.sailableBoat;
    if (!boat) return;

    const waterY = this.env
      ? this.env.getWaterHeightAt(boat.position.x, boat.position.z)
      : WATER_LEVEL;

    // 1. Jika belum berlayar: cek jarak pemain untuk prompt naik perahu & gerakkan ombak ringan
    if (!this.isSailing) {
      boat.position.y = waterY - 0.15;
      boat.rotation.z = Math.sin(elapsed * 1.3) * 0.04;
      boat.rotation.x = Math.cos(elapsed * 1.1) * 0.03;

      const dist = Math.hypot(
        characterCtrl.group.position.x - boat.position.x,
        characterCtrl.group.position.z - boat.position.z
      );
      this.canBoard = dist <= 6.8;
      return;
    }

    // 2. Mode Berlayar Aktif: Baca input layar & kemudi
    this.canBoard = false;
    let throttle = 0;
    let steer = 0;

    if (keys['KeyW'] || keys['ArrowUp']) throttle += 1;
    if (keys['KeyS'] || keys['ArrowDown']) throttle -= 0.55;
    if (keys['KeyA'] || keys['ArrowLeft']) steer += 1;
    if (keys['KeyD'] || keys['ArrowRight']) steer -= 1;

    const isBoosting = (keys['ShiftLeft'] || keys['ShiftRight']) && throttle > 0;
    const topSpeed = isBoosting ? this.boostSpeed : this.maxSpeed;
    const targetSpeed = throttle * topSpeed;

    // Akselerasi & hambatan air laut
    const accelRate = throttle !== 0 ? 7.5 : 3.2;
    this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, Math.min(1, delta * accelRate * 0.45));

    // Kemudi berputar saat perahu bergerak (atau berputar pelan di tempat)
    const steerEffectiveness = Math.max(0.35, Math.min(1, Math.abs(this.speed) / 6.0));
    const reverseSign = this.speed < -0.5 ? -1 : 1;
    boat.rotation.y += steer * this.turnSpeed * steerEffectiveness * reverseSign * delta;

    // Hitung pergerakan posisi horizontal
    const forwardX = Math.sin(boat.rotation.y);
    const forwardZ = Math.cos(boat.rotation.y);
    const nextX = boat.position.x + forwardX * this.speed * delta;
    const nextZ = boat.position.z + forwardZ * this.speed * delta;

    // Cegah perahu naik ke daratan tinggi (kandas)
    const groundAtNext = this.world.getTerrainHeight(nextX, nextZ);
    if (groundAtNext < WATER_LEVEL - 0.35) {
      boat.position.x = THREE.MathUtils.clamp(nextX, -340, 340);
      boat.position.z = THREE.MathUtils.clamp(nextZ, -340, 340);
    } else {
      // Sentuh pasir pantai -> hentikan laju dengan lembut
      this.speed *= -0.15;
    }

    // Daya apung mengikuti gelombang laut + kemiringan layar saat berbelok
    boat.position.y = waterY - 0.14;
    const targetRoll = steer * 0.09 + Math.sin(elapsed * 1.8) * 0.035;
    const targetPitch = -Math.min(0.08, Math.abs(this.speed) * 0.003) + Math.cos(elapsed * 1.5) * 0.025;
    boat.rotation.z = THREE.MathUtils.lerp(boat.rotation.z, targetRoll, Math.min(1, delta * 5));
    boat.rotation.x = THREE.MathUtils.lerp(boat.rotation.x, targetPitch, Math.min(1, delta * 5));

    // Posisikan Anto berdiri gagah di atas geladak Sandeq
    this._syncPlayerToDeck(boat, characterCtrl);

    // 3. Cek Pemicu True Ending (berlayar ke laut lepas setelah 7 Pusaka bersatu)
    const distFromIslandCenter = Math.hypot(boat.position.x, boat.position.z);
    if (this.artifacts.isMysterySolved && distFromIslandCenter >= 235 && !this.endingTriggered) {
      this.endingTriggered = true;
      this.speed = 0;
      if (typeof onTriggerHorizonEnding === 'function') {
        onTriggerHorizonEnding();
      }
    }
  }
}
