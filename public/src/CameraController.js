import * as THREE from 'three';

export class CameraController {
  constructor(camera, domElement, worldManager) {
    this.camera = camera;
    this.domElement = domElement;
    this.world = worldManager;

    this.mode = 'TPV';
    this.yaw = Math.PI;
    this.pitch = 0.22;
    this.distance = 5.8;
    this.minDistance = 2.2;
    this.maxDistance = 12.0;
    this.sensitivity = 0.0023;
    this.isPointerLocked = false;
    this.uiBlocked = false;

    this.currentPos = new THREE.Vector3();
    this.currentLookAt = new THREE.Vector3();
    this.initialized = false;
    this.camRaycaster = new THREE.Raycaster();

    this.bindEvents();
  }

  bindEvents() {
    this.domElement.addEventListener('click', () => {
      if (!this.isPointerLocked && !this.uiBlocked) {
        this.domElement.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
      const hint = document.getElementById('pointer-hint');
      if (hint) {
        hint.style.display = this.isPointerLocked || this.uiBlocked ? 'none' : 'block';
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isPointerLocked || this.uiBlocked) return;
      this.yaw -= e.movementX * this.sensitivity;
      this.pitch += e.movementY * this.sensitivity;

      const minPitch = this.mode === 'FPV' ? -1.25 : -0.35;
      const maxPitch = this.mode === 'FPV' ? 1.25 : 1.18;
      this.pitch = THREE.MathUtils.clamp(this.pitch, minPitch, maxPitch);
    });

    this.domElement.addEventListener('wheel', (e) => {
      if (this.mode !== 'TPV' || this.uiBlocked) return;
      this.distance = THREE.MathUtils.clamp(
        this.distance + e.deltaY * 0.005,
        this.minDistance,
        this.maxDistance
      );
    }, { passive: true });
  }

  setUIBlocked(blocked) {
    this.uiBlocked = blocked;
    if (blocked && document.pointerLockElement) {
      document.exitPointerLock();
    }
    const hint = document.getElementById('pointer-hint');
    if (hint) {
      hint.style.display = blocked || this.isPointerLocked ? 'none' : 'block';
    }
  }

  toggleMode() {
    this.mode = this.mode === 'TPV' ? 'FPV' : 'TPV';
    this.pitch = THREE.MathUtils.clamp(this.pitch, -0.8, 0.8);
    return this.mode;
  }

  getForwardVector(target = new THREE.Vector3()) {
    target.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    return target;
  }

  getRightVector(target = new THREE.Vector3()) {
    target.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
    return target;
  }

  update(delta, playerPosition, playerVisualMesh) {
    const eyeHeight = 1.58;

    if (this.mode === 'FPV') {
      if (playerVisualMesh) playerVisualMesh.visible = false;

      const fpvPos = new THREE.Vector3(
        playerPosition.x,
        playerPosition.y + eyeHeight,
        playerPosition.z
      );

      const lookDir = new THREE.Vector3(
        -Math.sin(this.yaw) * Math.cos(this.pitch),
        -Math.sin(this.pitch),
        -Math.cos(this.yaw) * Math.cos(this.pitch)
      );

      this.camera.position.copy(fpvPos);
      this.camera.lookAt(fpvPos.clone().add(lookDir));
      return;
    }

    if (playerVisualMesh) playerVisualMesh.visible = true;

    const targetLook = new THREE.Vector3(
      playerPosition.x,
      playerPosition.y + 1.45,
      playerPosition.z
    );

    const horizDist = this.distance * Math.cos(this.pitch);
    const vertOffset = this.distance * Math.sin(this.pitch);

    const desiredPos = new THREE.Vector3(
      targetLook.x + Math.sin(this.yaw) * horizDist,
      targetLook.y + vertOffset,
      targetLook.z + Math.cos(this.yaw) * horizDist
    );

    // Pencegah kamera tembus tanah
    const groundAtCam = Math.max(this.world.getTerrainHeight(desiredPos.x, desiredPos.z), 0.1);
    if (desiredPos.y < groundAtCam + 0.65) {
      desiredPos.y = groundAtCam + 0.65;
    }

    // Pencegah kamera terhalang atap/dinding saat berada di dalam Rumah Boyang Mandar
    if (this.world.boyangMesh && this.world.boyangBounds) {
      if (
        playerPosition.x >= this.world.boyangBounds.min.x - 4 &&
        playerPosition.x <= this.world.boyangBounds.max.x + 4 &&
        playerPosition.z >= this.world.boyangBounds.min.z - 4 &&
        playerPosition.z <= this.world.boyangBounds.max.z + 4
      ) {
        const camDir = desiredPos.clone().sub(targetLook);
        const maxCamDist = camDir.length();
        if (maxCamDist > 0.1) {
          camDir.normalize();
          this.camRaycaster.set(targetLook, camDir);
          this.camRaycaster.far = maxCamDist;
          const hits = this.camRaycaster.intersectObject(this.world.boyangMesh, true);
          if (hits.length > 0 && hits[0].distance < maxCamDist) {
            const safeDist = Math.max(1.35, hits[0].distance - 0.35);
            desiredPos.copy(targetLook).addScaledVector(camDir, safeDist);
          }
        }
      }
    }

    if (!this.initialized) {
      this.currentPos.copy(desiredPos);
      this.currentLookAt.copy(targetLook);
      this.initialized = true;
    } else {
      const smooth = 1 - Math.exp(-14 * delta);
      this.currentPos.lerp(desiredPos, smooth);
      this.currentLookAt.lerp(targetLook, smooth);
    }

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }
}
