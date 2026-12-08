import * as THREE from 'three';

export class CinematicSystem {
  constructor(camera, worldManager, characterController, cameraController) {
    this.camera = camera;
    this.world = worldManager;
    this.character = characterController;
    this.cameraCtrl = cameraController;

    this.isPlaying = false;
    this.timer = 0;
    this.duration = 17.5;
    this.onCompleteCallback = null;

    this.spawnPos = new THREE.Vector3(-18, 0, 92);
    this.camPos = new THREE.Vector3();
    this.lookTarget = new THREE.Vector3();

    this.bones = {};
    this.baseBoneRot = new Map();
    this.baseModelY = 0;
    this.currentHeadHeight = 0.25;
  }

  _findSafeBeachSpot() {
    const candidates = [
      [-18, 92], [-22, 90], [-15, 90], [-25, 88], [-16, 86]
    ];
    for (const [cx, cz] of candidates) {
      const h = this.world.getTerrainHeight(cx, cz);
      if (h >= 1.35 && h <= 2.6) {
        const pos = new THREE.Vector3(cx, h, cz);
        this.world.resolveHorizontalCollisions(pos, 0.55, 1.75);
        pos.y = this.world.getTerrainHeight(pos.x, pos.z);
        return pos;
      }
    }
    const fallbackY = Math.max(1.5, this.world.getTerrainHeight(-18, 90));
    return new THREE.Vector3(-18, fallbackY, 90);
  }

  _cacheCharacterBones() {
    this.bones = {};
    this.baseBoneRot.clear();
    if (!this.character.visualModel) return;

    this.baseModelY = this.character.visualModel.position.y;

    this.character.visualModel.traverse((node) => {
      if (!node.isBone) return;
      const n = node.name.toLowerCase();
      if (n.includes('hips') && !this.bones.hips) this.bones.hips = node;
      else if (n.includes('spine2') && !this.bones.spine2) this.bones.spine2 = node;
      else if (n.includes('spine1') && !this.bones.spine1) this.bones.spine1 = node;
      else if (n.includes('spine') && !this.bones.spine) this.bones.spine = node;
      else if (n.includes('neck') && !this.bones.neck) this.bones.neck = node;
      else if (n.includes('head') && !n.includes('top') && !this.bones.head) this.bones.head = node;
      else if (n.includes('leftarm') && !n.includes('fore') && !this.bones.leftArm) this.bones.leftArm = node;
      else if (n.includes('rightarm') && !n.includes('fore') && !this.bones.rightArm) this.bones.rightArm = node;
      else if (n.includes('leftforearm') && !this.bones.leftForeArm) this.bones.leftForeArm = node;
      else if (n.includes('rightforearm') && !this.bones.rightForeArm) this.bones.rightForeArm = node;
      else if (n.includes('leftupleg') && !this.bones.leftUpLeg) this.bones.leftUpLeg = node;
      else if (n.includes('rightupleg') && !this.bones.rightUpLeg) this.bones.rightUpLeg = node;
      else if (n.includes('leftleg') && !n.includes('up') && !this.bones.leftLeg) this.bones.leftLeg = node;
      else if (n.includes('rightleg') && !n.includes('up') && !this.bones.rightLeg) this.bones.rightLeg = node;
    });

    Object.values(this.bones).forEach((bone) => {
      this.baseBoneRot.set(bone, bone.rotation.clone());
    });
  }

  _resetBones() {
    for (const [bone, rot] of this.baseBoneRot.entries()) {
      bone.rotation.copy(rot);
    }
    if (this.character.visualModel) {
      this.character.visualModel.rotation.set(0, 0, 0);
      this.character.visualModel.position.set(
        this.character.visualModel.position.x,
        this.baseModelY,
        this.character.visualModel.position.z
      );
    }
  }

  _smoothstep(edge0, edge1, x) {
    const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  _bellCurve(a, b, x) {
    if (x <= a || x >= b) return 0;
    const t = (x - a) / (b - a);
    return Math.sin(t * Math.PI);
  }

  _addBoneRot(bone, rx, ry, rz) {
    if (!bone) return;
    const base = this.baseBoneRot.get(bone);
    if (base) {
      bone.rotation.set(base.x + rx, base.y + ry, base.z + rz);
    }
  }

  /**
   * Animasi bangun alami dengan sumbu sendi Mixamo yang sudah dikoreksi:
   * - Terbaring tengkurap/miring menempel di atas pasir pantai (bukan melayang)
   * - Mendorong tubuh dengan kedua lengan bertumpu ke pasir -> bangkit berlutut -> berdiri tegak
   */
  _applyNaturalWakeUp(t) {
    this._resetBones();
    const m = this.character.visualModel;
    if (!m) return;

    const breathe = Math.sin(t * 2.3);

    // Tahapan transisi postur
    const pPushUp = this._smoothstep(6.2, 8.8, t);       // 0: terbaring di pasir -> 1: bertumpu tangan & lutut
    const pRiseToStand = this._smoothstep(8.6, 11.8, t); // 0: bertumpu -> 1: berdiri tegak penuh

    const lieWeight = 1 - pPushUp;
    const braceWeight = pPushUp * (1 - pRiseToStand);
    const standWeight = pRiseToStand;

    // 1. Posisi & kemiringan badan menempel ke pasir (tengkurap miring -> bangkit)
    // Menggunakan +Math.PI * 0.46 (tengkurap miring ke pasir, sehingga tas punggung menghadap ke atas & tubuh menempel pasir)
    const pitchAngle =
      Math.PI * 0.45 * lieWeight +
      0.52 * braceWeight +
      0.0 * standWeight;

    const rollAngle =
      0.28 * lieWeight +
      Math.sin(t * 2.6) * 0.04 * braceWeight;

    // Ketinggian badan disesuaikan agar tubuh terbaring rata di atas pasir & kaki menapak saat berdiri
    const verticalOffset =
      0.22 * lieWeight +
      0.04 * braceWeight +
      Math.abs(breathe) * 0.012 * standWeight;

    m.rotation.set(pitchAngle, 0, rollAngle);
    m.position.y = this.baseModelY + verticalOffset;

    this.currentHeadHeight =
      0.26 * lieWeight +
      0.85 * braceWeight +
      1.52 * standWeight;

    // 2. Tulang belakang & kepala
    const lookAroundYaw =
      t >= 12.0 && t < 15.5
        ? Math.sin(((t - 12.0) / 3.5) * Math.PI * 2) * 0.62
        : this._bellCurve(5.2, 7.2, t) * 0.35;

    // Saat terbaring tengkurap, kepala menoleh ke samping agar wajah terlihat jelas & tidak masuk ke pasir
    const headSideTurn = 0.72 * lieWeight + lookAroundYaw;
    const headLift = -0.35 * lieWeight - 0.32 * braceWeight - 0.02 * standWeight;

    const spineArch = -0.18 * braceWeight + breathe * 0.02;
    this._addBoneRot(this.bones.spine, spineArch, 0, 0);
    this._addBoneRot(this.bones.spine1, spineArch * 0.8, lookAroundYaw * 0.15, 0);
    this._addBoneRot(this.bones.spine2, spineArch * 0.6, lookAroundYaw * 0.25, 0);

    this._addBoneRot(this.bones.neck, headLift * 0.45, headSideTurn * 0.45, -0.15 * lieWeight);
    this._addBoneRot(this.bones.head, headLift * 0.55, headSideTurn * 0.55, -0.18 * lieWeight);

    // 3. Sendi Paha & Lutut (Sumbu Mixamo: Paha ke depan = +X, Lutut menekuk alami ke belakang = -X)
    const leftHipFlex =
      0.18 * lieWeight +
      0.72 * braceWeight;
    const rightHipFlex =
      0.06 * lieWeight +
      0.42 * braceWeight;

    // Nilai NEGATIF (-X) agar lutut menekuk alami ke belakang, BUKAN ke depan!
    const leftKneeBend =
      -0.28 * lieWeight -
      1.15 * braceWeight;
    const rightKneeBend =
      -0.12 * lieWeight -
      0.75 * braceWeight;

    this._addBoneRot(this.bones.leftUpLeg, leftHipFlex, 0, 0);
    this._addBoneRot(this.bones.rightUpLeg, rightHipFlex, 0, 0);
    this._addBoneRot(this.bones.leftLeg, leftKneeBend, 0, 0);
    this._addBoneRot(this.bones.rightLeg, rightKneeBend, 0, 0);

    // 4. Lengan & Siku (bertumpu mendorong pasir saat bangun, lalu menyentuh pelipis saat baru berdiri)
    const rubHeadWeight = this._bellCurve(11.6, 14.2, t);

    const leftArmPitch =
      -0.35 * lieWeight -
      0.85 * braceWeight +
      breathe * 0.02 * standWeight;
    const leftArmRoll =
      0.32 * lieWeight +
      0.18 * braceWeight;
    const leftElbowBend =
      -0.45 * lieWeight -
      0.35 * braceWeight;

    const rightArmPitch =
      -0.25 * lieWeight -
      0.78 * braceWeight -
      1.25 * rubHeadWeight +
      breathe * 0.02 * standWeight;
    const rightArmRoll =
      -0.36 * lieWeight -
      0.18 * braceWeight -
      0.24 * rubHeadWeight;
    const rightElbowBend =
      -0.38 * lieWeight -
      0.35 * braceWeight -
      1.35 * rubHeadWeight;

    this._addBoneRot(this.bones.leftArm, leftArmPitch, 0, leftArmRoll);
    this._addBoneRot(this.bones.leftForeArm, leftElbowBend, 0, 0);

    this._addBoneRot(this.bones.rightArm, rightArmPitch, -0.22 * rubHeadWeight, rightArmRoll);
    this._addBoneRot(this.bones.rightForeArm, rightElbowBend, 0, 0);
  }

  startOpening(onComplete = null) {
    this.isPlaying = true;
    this.timer = 0;
    this.onCompleteCallback = onComplete;

    this.spawnPos.copy(this._findSafeBeachSpot());
    this.character.group.position.copy(this.spawnPos);
    this.character.group.rotation.set(0, Math.PI, 0);
    this.character.velocity.set(0, 0, 0);

    this._cacheCharacterBones();
    this._applyNaturalWakeUp(0);

    this.camPos.set(-32, 22, 168);
    this.lookTarget.set(-14, 4.5, 90);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.lookTarget);
  }

  skip() {
    if (!this.isPlaying) return;
    this._finish();
  }

  _finish() {
    this.isPlaying = false;
    this._resetBones();

    const groundY = this.world.getTerrainHeight(this.spawnPos.x, this.spawnPos.z);
    this.character.group.position.set(this.spawnPos.x, groundY, this.spawnPos.z);
    this.character.group.rotation.set(0, Math.PI, 0);

    this.cameraCtrl.yaw = Math.PI;
    this.cameraCtrl.pitch = 0.22;
    this.cameraCtrl.distance = 5.8;
    this.cameraCtrl.initialized = false;

    if (typeof this.onCompleteCallback === 'function') {
      this.onCompleteCallback();
    }
  }

  update(delta) {
    if (!this.isPlaying) return;

    this.timer += delta;
    const t = this.timer;

    if (t >= this.duration) {
      this._finish();
      return;
    }

    const groundY = this.world.getTerrainHeight(this.spawnPos.x, this.spawnPos.z);
    this.character.group.position.set(this.spawnPos.x, groundY, this.spawnPos.z);

    if (this.character.animCtrl) {
      this.character.animCtrl.setState('idle');
      this.character.animCtrl.update(delta);
    }

    this._applyNaturalWakeUp(t);

    const desiredCam = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    // --- ADEGAN 1 (0 - 4.0 dtk): Lautan luas bergerak menuju pantai pulau ---
    if (t < 4.0) {
      const p = this._smoothstep(0.0, 4.0, t);
      desiredCam.set(
        THREE.MathUtils.lerp(-32, this.spawnPos.x - 4.2, p),
        THREE.MathUtils.lerp(22, groundY + 3.6, p),
        THREE.MathUtils.lerp(168, this.spawnPos.z + 13, p)
      );
      desiredLook.set(
        THREE.MathUtils.lerp(-14, this.spawnPos.x, p),
        THREE.MathUtils.lerp(4.5, groundY + this.currentHeadHeight, p),
        THREE.MathUtils.lerp(90, this.spawnPos.z, p)
      );
    }
    // --- ADEGAN 2 (4.0 - 7.2 dtk): Mendekati bibir pantai & karakter terbaring di pasir ---
    else if (t < 7.2) {
      const p = this._smoothstep(4.0, 7.2, t);
      desiredCam.set(
        THREE.MathUtils.lerp(this.spawnPos.x - 4.2, this.spawnPos.x + 2.2, p),
        THREE.MathUtils.lerp(groundY + 3.6, groundY + 1.05, p),
        THREE.MathUtils.lerp(this.spawnPos.z + 13, this.spawnPos.z + 2.3, p)
      );
      desiredLook.set(this.spawnPos.x, groundY + this.currentHeadHeight, this.spawnPos.z);
    }
    // --- ADEGAN 3 (7.2 - 12.0 dtk): Bertumpu lengan & lutut lalu bangkit berdiri ---
    else if (t < 12.0) {
      const p = this._smoothstep(7.2, 12.0, t);
      const orbitAngle = p * 0.4;
      const dist = THREE.MathUtils.lerp(2.3, 3.0, p);
      desiredCam.set(
        this.spawnPos.x + Math.cos(orbitAngle) * 2.1,
        groundY + this.currentHeadHeight + 0.32,
        this.spawnPos.z + dist
      );
      desiredLook.set(this.spawnPos.x, groundY + this.currentHeadHeight - 0.06, this.spawnPos.z);
    }
    // --- ADEGAN 4 (12.0 - 15.2 dtk): Memegangi pelipis & menoleh mengamati sekeliling pulau ---
    else if (t < 15.2) {
      const p = (t - 12.0) / 3.2;
      desiredCam.set(
        this.spawnPos.x + 1.9 - p * 1.1,
        groundY + 1.82,
        this.spawnPos.z + 3.0 + p * 0.8
      );
      desiredLook.set(this.spawnPos.x, groundY + 1.44, this.spawnPos.z);

      const bodyYaw = Math.sin(p * Math.PI * 2) * 0.35;
      this.character.group.rotation.y = Math.PI + bodyYaw;
    }
    // --- ADEGAN 5 (15.2 - 17.5 dtk): Cinematic wide shot & transisi ke gameplay ---
    else {
      const p = this._smoothstep(15.2, 17.5, t);
      desiredCam.set(
        THREE.MathUtils.lerp(this.spawnPos.x + 0.8, this.spawnPos.x, p),
        THREE.MathUtils.lerp(groundY + 1.82, groundY + 2.75, p),
        THREE.MathUtils.lerp(this.spawnPos.z + 3.8, this.spawnPos.z + 5.7, p)
      );
      desiredLook.set(this.spawnPos.x, groundY + 1.45, this.spawnPos.z);

      this.character.group.rotation.y = THREE.MathUtils.lerp(
        this.character.group.rotation.y,
        Math.PI,
        Math.min(1, delta * 5)
      );
    }

    const smooth = 1 - Math.exp(-5.5 * delta);
    this.camPos.lerp(desiredCam, smooth);
    this.lookTarget.lerp(desiredLook, smooth);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.lookTarget);
  }
}