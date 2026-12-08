import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { WATER_LEVEL, BOYANG_POS } from './WorldManager.js';
import { AnimationController } from './AnimationController.js';

export class CharacterController {
  constructor(scene, worldManager, cameraController, survivalSystem, environmentManager = null) {
    this.scene = scene;
    this.world = worldManager;
    this.cameraCtrl = cameraController;
    this.survival = survivalSystem;
    this.env = environmentManager;
    this.audio = null;

    this.group = new THREE.Group();
    this.group.name = 'PlayerAntoRoot';
    this.scene.add(this.group);

    this.visualModel = null;
    this.animCtrl = null;
    this.isLoaded = false;
    this.toolMeshes = {};
    this.lastEquippedTool = null;

    this.velocity = new THREE.Vector3();
    this.walkSpeed = 5.4;
    this.runSpeed = 9.4;
    this.crouchSpeed = 2.6;
    this.swimSpeed = 4.2;
    this.jumpForce = 8.4;
    this.gravity = 22.0;

    this.isGrounded = false;
    this.isSwimming = false;
    this.isCrouching = false;
    this.isSailing = false;
    this.stepTimer = 0;
    this.keys = {};

    this.interactables = [
      { name: 'Perahu Sandeq Terdampar', x: -6, z: 114, radius: 6.5, info: 'Perahu Sandeq milikmu rusak dihantam badai. Cari perahu Sandeq yang utuh di Tanjung Sandeq (Timur).' },
      { name: 'Rumah Boyang Mandar', x: BOYANG_POS.x, z: BOYANG_POS.z, radius: 10.0, info: 'Rumah panggung tradisional Mandar di Lembang Tua. Naiki tangganya untuk masuk berlindung di dalam.' },
      { name: 'Mulut Goa Pitu', x: -72, z: -56, radius: 7.0, info: 'Gua kuno yang gelap dan lembab. Rumornya menyimpan naskah Lontaraq.' },
      { name: 'Altar Istana Tua', x: 38, z: -76, radius: 9.5, info: 'Reruntuhan Istana Kerajaan Tammajarra (kerajaan fiktif terinspirasi budaya Mandar).' }
    ];
    this.nearestInteractable = null;

    this.loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(dracoLoader);

    this.bindInput();
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      if (this.isSailing) return;

      if (e.code === 'ControlLeft' || e.code === 'KeyX') {
        this.isCrouching = !this.isCrouching;
      }

      if (e.code === 'Space' && this.isGrounded && !this.isSwimming) {
        this.isCrouching = false;
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        if (this.animCtrl) this.animCtrl.playAction('jump', 0.12);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  playAction(actionName, fadeDuration = 0.15, onComplete = null) {
    if (!this.animCtrl) return;
    this.animCtrl.playAction(actionName, fadeDuration, onComplete);
  }

  async load(onStatus) {
    if (onStatus) onStatus('Memuat Karakter Utama (karakter anto.glb)...');

    const gltf = await new Promise((resolve, reject) => {
      this.loader.load(
        './assets/characters/karakter%20anto.glb',
        resolve,
        (xhr) => {
          if (onStatus && xhr.total > 0) {
            const pct = Math.round((xhr.loaded / xhr.total) * 100);
            onStatus(`Memuat Karakter Anto... (${pct}%)`);
          }
        },
        reject
      );
    });

    const model = gltf.scene;
    model.position.set(0, 0, 0);
    model.scale.setScalar(1);

    this.animCtrl = new AnimationController(model, gltf.animations || []);
    this.animCtrl.update(0.016);
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 1.75 / Math.max(size.y, 0.01);
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);

    let lowestSoleY = null;
    let hipsPos = null;
    let rightHandBone = null;
    const boneWorldPos = new THREE.Vector3();

    model.traverse((node) => {
      if (!node.isBone) return;
      const name = node.name.toLowerCase();

      if (name.includes('hips')) {
        hipsPos = new THREE.Vector3();
        node.getWorldPosition(hipsPos);
      } else if (name.includes('toe')) {
        node.getWorldPosition(boneWorldPos);
        const soleY = boneWorldPos.y - 0.03;
        if (lowestSoleY === null || soleY < lowestSoleY) lowestSoleY = soleY;
      } else if (name.includes('foot')) {
        node.getWorldPosition(boneWorldPos);
        const soleY = boneWorldPos.y - 0.08;
        if (lowestSoleY === null || soleY < lowestSoleY) lowestSoleY = soleY;
      } else if (name.includes('righthand') && !name.includes('thumb') && !name.includes('index')) {
        rightHandBone = node;
      }
    });

    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);

    const centerX = hipsPos ? hipsPos.x : center.x;
    const centerZ = hipsPos ? hipsPos.z : center.z;
    const finalMinY = lowestSoleY !== null ? lowestSoleY : scaledBox.min.y;

    model.position.set(-centerX, -finalMinY, -centerZ);

    this.visualModel = model;
    this.group.add(this.visualModel);

    if (rightHandBone) {
      this._setupHandTools(rightHandBone);
    }

    this.spawnOnBeach();
    this.isLoaded = true;
  }

  spawnOnBeach() {
    const candidates = [
      [-18, 92], [-22, 90], [-15, 90], [-25, 88], [-16, 86]
    ];
    for (const [cx, cz] of candidates) {
      const h = this.world.getTerrainHeight(cx, cz);
      if (h >= 1.35 && h <= 2.6) {
        this.teleportTo(cx, cz);
        return;
      }
    }
    this.teleportTo(-18, 90);
  }

  _setupHandTools(handBone) {
    handBone.updateWorldMatrix(true, false);
    const worldScale = new THREE.Vector3();
    handBone.getWorldScale(worldScale);
    const invScale = 1 / Math.max(worldScale.y, 0.001);

    const socket = new THREE.Group();
    socket.scale.setScalar(invScale);
    handBone.add(socket);

    const parang = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.28, 6),
      new THREE.MeshStandardMaterial({ color: 0x5d4037 })
    );
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.42, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x90a4ae, roughness: 0.4 })
    );
    blade.position.set(0, 0.3, 0.02);
    parang.add(handle, blade);
    parang.visible = false;
    socket.add(parang);

    const tombak = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.024, 1.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x8bc34a })
    );
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0x78909c })
    );
    tip.position.y = 1.02;
    tombak.add(shaft, tip);
    tombak.visible = false;
    socket.add(tombak);

    const pancing = new THREE.Group();
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.022, 1.9, 6),
      new THREE.MeshStandardMaterial({ color: 0xa1887f })
    );
    rod.position.y = 0.85;
    rod.rotation.x = 0.25;
    pancing.add(rod);
    pancing.visible = false;
    socket.add(pancing);

    this.toolMeshes = {
      parang_kayu: parang,
      tombak_bambu: tombak,
      pancing_bambu: pancing
    };
  }

  _syncEquippedToolVisual() {
    const tool = this.survival.equippedTool;
    if (tool === this.lastEquippedTool) return;
    this.lastEquippedTool = tool;

    Object.entries(this.toolMeshes).forEach(([key, mesh]) => {
      mesh.visible = key === tool;
    });
  }

  teleportTo(x, z) {
    if (this.isSailing) return;
    let targetX = x;
    let targetZ = z;
    if (Math.abs(x) < 10 && targetZ > 95) {
      targetX = -18;
      targetZ = 92;
    }
    const waterY = this.env ? this.env.getWaterHeightAt(targetX, targetZ) : WATER_LEVEL;
    const groundY = Math.max(this.world.getTerrainHeight(targetX, targetZ), waterY);
    this.group.position.set(targetX, groundY + 0.1, targetZ);
    this.world.resolveHorizontalCollisions(this.group.position, 0.48, 1.75);
    this.velocity.set(0, 0, 0);
  }

  update(delta, { isSheltered = false, weather = 'cerah', isNight = false } = {}) {
    if (!this.isLoaded) return;

    this._syncEquippedToolVisual();

    if (this.isSailing) {
      this.survival.update(delta, {
        isMoving: false,
        isSprinting: false,
        isSwimming: false,
        isSheltered,
        weather,
        isNight
      });
      this.animCtrl.setState('idle');
      this.animCtrl.update(delta);
      this.nearestInteractable = null;
      return;
    }

    const forward = this.cameraCtrl.getForwardVector();
    const right = this.cameraCtrl.getRightVector();
    const moveDir = new THREE.Vector3();

    if (this.keys['KeyW']) moveDir.add(forward);
    if (this.keys['KeyS']) moveDir.sub(forward);
    if (this.keys['KeyD']) moveDir.add(right);
    if (this.keys['KeyA']) moveDir.sub(right);

    const isMoving = moveDir.lengthSq() > 0.001;
    if (isMoving) {
      moveDir.normalize();
      this.animCtrl.cancelFishing();
    }

    const wantsSprint = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !this.isSwimming && !this.isCrouching;
    const isSprinting = isMoving && wantsSprint && this.survival.canSprint();

    const currentSpeed = this.isSwimming
      ? this.swimSpeed
      : this.isCrouching
        ? this.crouchSpeed
        : isSprinting
          ? this.runSpeed
          : this.walkSpeed;

    const moveX = moveDir.x * currentSpeed * delta;
    const moveZ = moveDir.z * currentSpeed * delta;
    const moveDist = Math.hypot(moveX, moveZ);
    const subSteps = Math.max(1, Math.ceil(moveDist / 0.14));
    const stepX = moveX / subSteps;
    const stepZ = moveZ / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.group.position.x += stepX;
      this.group.position.z += stepZ;
      this.world.resolveHorizontalCollisions(this.group.position, 0.48, 1.75);

      if (this.isGrounded && !this.isSwimming) {
        const stepGroundY = this.world.getWalkableHeight(
          this.group.position.x,
          this.group.position.z,
          this.group.position.y
        );
        if (stepGroundY > this.group.position.y && stepGroundY <= this.group.position.y + 0.58) {
          this.group.position.y = stepGroundY;
        }
      }
    }

    const worldLimit = 225;
    this.group.position.x = THREE.MathUtils.clamp(this.group.position.x, -worldLimit, worldLimit);
    this.group.position.z = THREE.MathUtils.clamp(this.group.position.z, -worldLimit, worldLimit);

    if (isMoving) {
      const targetAngle = Math.atan2(moveDir.x, moveDir.z);
      const currentRot = this.group.rotation.y;
      let diff = targetAngle - currentRot;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.group.rotation.y += diff * Math.min(1, delta * 11);
    }

    const groundY = this.world.getWalkableHeight(
      this.group.position.x,
      this.group.position.z,
      this.group.position.y
    );
    const waterSurfaceY = this.env
      ? this.env.getWaterHeightAt(this.group.position.x, this.group.position.z)
      : WATER_LEVEL;
    const waterDepth = waterSurfaceY - groundY;
    const swimThreshold = this.isSwimming ? 0.92 : 1.12;
    const wasSwimming = this.isSwimming;

    if (waterDepth > swimThreshold) {
      this.isSwimming = true;
      this.isGrounded = false;
      this.isCrouching = false;
      this.velocity.y = 0;

      if (!wasSwimming && this.audio) {
        this.audio.playSfx('splash');
      }

      const floatOffset = this.keys['Space'] ? -0.95 : -1.18;
      const targetWaterY = waterSurfaceY + floatOffset;
      this.group.position.y = THREE.MathUtils.lerp(
        this.group.position.y,
        targetWaterY,
        Math.min(1, delta * 10)
      );
    } else {
      this.isSwimming = false;
      this.velocity.y -= this.gravity * delta;
      this.group.position.y += this.velocity.y * delta;

      if (this.group.position.y <= groundY) {
        this.group.position.y = groundY;
        this.velocity.y = 0;
        this.isGrounded = true;
      } else {
        this.isGrounded = false;
      }
    }

    if (isMoving && this.isGrounded && !this.isSwimming) {
      this.stepTimer -= delta;
      if (this.stepTimer <= 0) {
        if (this.audio) this.audio.playSfx('step');
        this.stepTimer = isSprinting ? 0.32 : this.isCrouching ? 0.62 : 0.48;
      }
    } else {
      this.stepTimer = 0.08;
    }

    this.survival.update(delta, {
      isMoving,
      isSprinting,
      isSwimming: this.isSwimming,
      isSheltered,
      weather,
      isNight
    });

    if (this.isSwimming) {
      this.animCtrl.setState(isMoving ? 'swim' : 'tread_water');
    } else if (!this.isGrounded) {
      this.animCtrl.setState('jump');
    } else if (isMoving) {
      if (this.isCrouching) {
        this.animCtrl.setState('crouch_walk');
      } else {
        this.animCtrl.setState(isSprinting ? 'run' : 'walk');
      }
    } else if (this.animCtrl.currentState !== 'fishing_idle') {
      this.animCtrl.setState('idle');
    }
    this.animCtrl.update(delta);

    this.nearestInteractable = null;
    for (const obj of this.interactables) {
      const dist = Math.hypot(this.group.position.x - obj.x, this.group.position.z - obj.z);
      if (dist <= obj.radius) {
        this.nearestInteractable = obj;
        break;
      }
    }
  }
}