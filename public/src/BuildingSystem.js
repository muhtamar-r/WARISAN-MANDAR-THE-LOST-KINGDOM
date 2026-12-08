import * as THREE from 'three';
import { WATER_LEVEL, BOYANG_POS } from './WorldManager.js';

export const BUILDING_BLUEPRINTS = [
  {
    id: 'pondok_mandar',
    slot: '1',
    name: 'Pondok Pelindung Mandar',
    icon: '🏕️',
    desc: 'Tempat berlindung dari hujan, badai, hawa malam, & zona aman dari musuh.',
    radius: 4.2,
    ingredients: { kayu: 4, bambu: 4, daun: 4, serat: 2 }
  },
  {
    id: 'pagar_bambu',
    slot: '2',
    name: 'Pagar Bambu Runcing',
    icon: '🚧',
    desc: 'Menghalangi dan melukai hewan buas / ancaman malam yang mendekati markas.',
    radius: 2.4,
    ingredients: { bambu: 3, serat: 2 }
  },
  {
    id: 'peti_kayu',
    slot: '3',
    name: 'Peti Penyimpanan Kayu',
    icon: '📦',
    desc: 'Tekan [E] di dekat peti untuk menyimpan cadangan bahan dan makanan.',
    radius: 2.6,
    ingredients: { kayu: 4, batu: 2 }
  },
  {
    id: 'tempat_tidur',
    slot: '4',
    name: 'Balai-Balai Tidur Bambu',
    icon: '🛏️',
    desc: 'Tekan [E] untuk beristirahat melewati malam hingga pukul 06:00 WITA.',
    radius: 2.6,
    ingredients: { bambu: 3, daun: 3, serat: 2 }
  }
];

export class BuildingSystem {
  constructor(scene, worldManager, inventorySystem) {
    this.scene = scene;
    this.world = worldManager;
    this.inventory = inventorySystem;

    this.isBuildMode = false;
    this.selectedIndex = 0;
    this.buildRotation = 0;
    this.canPlaceCurrent = false;

    this.structures = [];
    this.nearestStructure = null;

    this.previewGroup = new THREE.Group();
    this.previewGroup.visible = false;
    this.scene.add(this.previewGroup);

    this.validMat = new THREE.MeshBasicMaterial({
      color: 0x52b788,
      transparent: true,
      opacity: 0.55,
      wireframe: false
    });
    this.invalidMat = new THREE.MeshBasicMaterial({
      color: 0xe63946,
      transparent: true,
      opacity: 0.55,
      wireframe: false
    });

    this._rebuildPreviewMesh();
  }

  getSelectedBlueprint() {
    return BUILDING_BLUEPRINTS[this.selectedIndex];
  }

  toggleBuildMode(forceState = null) {
    this.isBuildMode = forceState !== null ? forceState : !this.isBuildMode;
    this.previewGroup.visible = this.isBuildMode;
    if (this.isBuildMode) {
      this._rebuildPreviewMesh();
    }
    return this.isBuildMode;
  }

  selectBlueprintByIndex(idx) {
    if (idx < 0 || idx >= BUILDING_BLUEPRINTS.length) return;
    this.selectedIndex = idx;
    this._rebuildPreviewMesh();
  }

  rotateBlueprint() {
    this.buildRotation += Math.PI / 4;
  }

  _rebuildPreviewMesh() {
    while (this.previewGroup.children.length > 0) {
      this.previewGroup.remove(this.previewGroup.children[0]);
    }
    const bp = this.getSelectedBlueprint();
    const mesh = this._createStructureMesh(bp.id, true);
    this.previewGroup.add(mesh);
  }

  _createStructureMesh(type, isGhost = false) {
    const group = new THREE.Group();

    const bambooMat = isGhost ? this.validMat : new THREE.MeshStandardMaterial({ color: 0x8d9b4f, roughness: 0.85 });
    const woodMat = isGhost ? this.validMat : new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 });
    const thatchMat = isGhost ? this.validMat : new THREE.MeshStandardMaterial({ color: 0x9e7b47, roughness: 0.95 });
    const clothMat = isGhost ? this.validMat : new THREE.MeshStandardMaterial({ color: 0x2b4c6f, roughness: 0.8 });

    if (type === 'pondok_mandar') {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 4.4), bambooMat);
      floor.position.y = 0.45;
      floor.castShadow = !isGhost;
      floor.receiveShadow = !isGhost;
      group.add(floor);

      const postPositions = [
        [-1.95, -1.95], [1.95, -1.95],
        [-1.95, 1.95], [1.95, 1.95]
      ];
      postPositions.forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), woodMat);
        post.position.set(px, 1.37, pz);
        post.castShadow = !isGhost;
        group.add(post);
      });

      const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.5, 0.12), bambooMat);
      backWall.position.set(0, 1.25, -1.95);
      backWall.castShadow = !isGhost;
      group.add(backWall);

      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 3.9), bambooMat);
      leftWall.position.set(-1.95, 1.1, 0);
      group.add(leftWall);

      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.2, 3.9), bambooMat);
      rightWall.position.set(1.95, 1.1, 0);
      group.add(rightWall);

      const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 4.9), thatchMat);
      roofLeft.position.set(-1.15, 3.15, 0);
      roofLeft.rotation.z = 0.52;
      roofLeft.castShadow = !isGhost;
      group.add(roofLeft);

      const roofRight = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 4.9), thatchMat);
      roofRight.position.set(1.15, 3.15, 0);
      roofRight.rotation.z = -0.52;
      roofRight.castShadow = !isGhost;
      group.add(roofRight);
    } else if (type === 'pagar_bambu') {
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), woodMat);
      railTop.position.y = 1.15;
      group.add(railTop);

      const railBot = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.12), woodMat);
      railBot.position.y = 0.45;
      group.add(railBot);

      for (let i = -4; i <= 4; i++) {
        const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.65, 6), bambooMat);
        stake.position.set(i * 0.38, 0.82, 0);
        stake.castShadow = !isGhost;
        group.add(stake);
      }
    } else if (type === 'peti_kayu') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.78), woodMat);
      box.position.y = 0.36;
      box.castShadow = !isGhost;
      group.add(box);

      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.16, 0.84), thatchMat);
      lid.position.y = 0.78;
      lid.castShadow = !isGhost;
      group.add(lid);
    } else if (type === 'tempat_tidur') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.36, 2.25), bambooMat);
      frame.position.y = 0.28;
      frame.castShadow = !isGhost;
      group.add(frame);

      const mat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 2.05), clothMat);
      mat.position.y = 0.5;
      group.add(mat);

      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.38), thatchMat);
      pillow.position.set(0, 0.58, -0.75);
      group.add(pillow);
    }

    return group;
  }

  _applyPreviewMaterial(mat) {
    this.previewGroup.traverse((child) => {
      if (child.isMesh) {
        child.material = mat;
      }
    });
  }

  _registerStructurePhysics(st) {
    if (st._physicsRegistered) return;
    st._physicsRegistered = true;

    const rotY = st.rotY || 0;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx, lz) => ({
      x: st.x + lx * cosR + lz * sinR,
      z: st.z - lx * sinR + lz * cosR
    });

    if (st.type === 'pondok_mandar') {
      this.world.addWalkablePlatform(st.x, st.z, 2.2, 2.2, rotY, st.y + 0.56);

      const back = toWorld(0, -1.95);
      this.world.addBoxCollider(back.x, back.z, 2.05, 0.14, rotY, st.y, st.y + 2.6, { nodeRef: st });

      const left = toWorld(-1.95, 0);
      this.world.addBoxCollider(left.x, left.z, 0.14, 1.95, rotY, st.y, st.y + 2.6, { nodeRef: st });

      const right = toWorld(1.95, 0);
      this.world.addBoxCollider(right.x, right.z, 0.14, 1.95, rotY, st.y, st.y + 2.6, { nodeRef: st });
    } else if (st.type === 'pagar_bambu') {
      this.world.addBoxCollider(st.x, st.z, 1.72, 0.22, rotY, st.y - 0.2, st.y + 1.8, { nodeRef: st });
    } else if (st.type === 'peti_kayu') {
      this.world.addBoxCollider(st.x, st.z, 0.68, 0.44, rotY, st.y - 0.2, st.y + 1.0, { nodeRef: st });
    } else if (st.type === 'tempat_tidur') {
      this.world.addBoxCollider(st.x, st.z, 0.72, 1.15, rotY, st.y - 0.2, st.y + 0.85, { nodeRef: st });
    }
  }

  tryPlaceBuilding(characterCtrl) {
    if (!this.isBuildMode) return null;

    const bp = this.getSelectedBlueprint();
    if (!this.inventory.hasItems(bp.ingredients)) {
      return { ok: false, msg: `Bahan tidak cukup untuk membuat ${bp.name}!` };
    }

    if (!this.canPlaceCurrent) {
      return { ok: false, msg: 'Lokasi tidak valid (terlalu dekat air atau menabrak bangunan lain).' };
    }

    for (const [itemId, qty] of Object.entries(bp.ingredients)) {
      this.inventory.removeItem(itemId, qty);
    }

    const pos = this.previewGroup.position;
    const solidMesh = this._createStructureMesh(bp.id, false);
    solidMesh.position.copy(pos);
    solidMesh.rotation.y = this.buildRotation;
    this.scene.add(solidMesh);

    const newStructure = {
      id: `${bp.id}_${Date.now()}`,
      type: bp.id,
      name: bp.name,
      x: pos.x,
      y: pos.y,
      z: pos.z,
      rotY: this.buildRotation,
      radius: bp.radius,
      mesh: solidMesh,
      storage: new Map()
    };

    this._registerStructurePhysics(newStructure);
    this.structures.push(newStructure);
    characterCtrl.playAction('collect', 0.15);

    return { ok: true, msg: `🔨 ${bp.name} berhasil dibangun!` };
  }

  isPlayerSheltered(playerPos, isNearCampfire = false) {
    if (isNearCampfire) return true;

    if (Math.hypot(playerPos.x - BOYANG_POS.x, playerPos.z - BOYANG_POS.z) <= 10.5) {
      return true;
    }

    return this.structures.some(
      (s) => s.type === 'pondok_mandar' && Math.hypot(playerPos.x - s.x, playerPos.z - s.z) <= s.radius
    );
  }

  update(playerPos, playerRotY) {
    for (const s of this.structures) {
      if (!s._physicsRegistered) {
        this._registerStructurePhysics(s);
      }
    }

    if (this.isBuildMode) {
      const dist = 3.6;
      const px = playerPos.x + Math.sin(playerRotY) * dist;
      const pz = playerPos.z + Math.cos(playerRotY) * dist;
      const py = this.world.getTerrainHeight(px, pz);

      this.previewGroup.position.set(px, py, pz);
      this.previewGroup.rotation.y = this.buildRotation;

      const bp = this.getSelectedBlueprint();
      const hasMaterials = this.inventory.hasItems(bp.ingredients);
      const onDryLand = py > WATER_LEVEL + 0.65;
      const notOverlappingBoyang = Math.hypot(px - BOYANG_POS.x, pz - BOYANG_POS.z) > 10.5;
      const notOverlapping = !this.structures.some(
        (s) => Math.hypot(px - s.x, pz - s.z) < 2.2
      );

      this.canPlaceCurrent = hasMaterials && onDryLand && notOverlappingBoyang && notOverlapping;
      this._applyPreviewMaterial(this.canPlaceCurrent ? this.validMat : this.invalidMat);
    }

    let closest = null;
    let minDist = Infinity;

    for (const s of this.structures) {
      if (s.type !== 'peti_kayu' && s.type !== 'tempat_tidur') continue;
      const d = Math.hypot(playerPos.x - s.x, playerPos.z - s.z);
      if (d <= s.radius && d < minDist) {
        minDist = d;
        closest = s;
      }
    }
    this.nearestStructure = closest;
  }
}
