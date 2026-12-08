import * as THREE from 'three';

// Pemetaan nama NLA Track / Action dari Blender (.glb) -> key standar di game
const BLENDER_TO_GAME_MAP = {
  'idle': 'idle',
  'walking': 'walk',
  'running': 'run',
  'crouched walking': 'crouch_walk',
  'jump': 'jump',
  'swimming': 'swim',
  'treading water': 'tread_water',
  'standing melee attack horizontal': 'chop',
  'standing melee attack downward': 'chop_down',
  'picking up': 'collect',
  'fishing cast': 'fishing_cast',
  'fishing idle': 'fishing_idle',
  'inspecting': 'inspect',
  'stabbing': 'spear_stab',
  'throw in': 'spear_throw',
};

// Animasi aksi satu kali jalan (tidak di-loop)
const ONE_SHOT_ACTIONS = new Set([
  'jump',
  'chop',
  'chop_down',
  'collect',
  'fishing_cast',
  'inspect',
  'spear_stab',
  'spear_throw',
]);

export class AnimationController {
  constructor(model, animations = []) {
    this.model = model;
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = {};
    this.currentState = null;
    this.isPlayingOneShot = false;

    this.fixCharacterMaterial();
    this._registerClips(animations);

    // Kembali ke idle / fishing_idle otomatis setelah animasi aksi selesai
    this.mixer.addEventListener('finished', (e) => {
      const finishedAction = e.action;
      this.isPlayingOneShot = false;

      if (finishedAction === this.actions['fishing_cast'] && this.actions['fishing_idle']) {
        this.play('fishing_idle', 0.2, true);
      } else {
        this.play('idle', 0.25, true);
      }
    });

    // Pastikan animasi awal saat spawn adalah Idle (bukan Walking index 0)
    if (this.actions['idle']) {
      this.play('idle', 0.01, true);
    }
  }

  fixCharacterMaterial() {
    this.model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((mat) => {
          if (!mat) return;
          if (typeof mat.metalness === 'number' && mat.metalness > 0.2) {
            mat.metalness = 0.05;
          }
          if (typeof mat.roughness === 'number' && mat.roughness < 0.5) {
            mat.roughness = 0.75;
          }
          mat.needsUpdate = true;
        });
      }
    });
  }

  _registerClips(animations) {
    const loadedSummary = [];

    for (const clip of animations) {
      // Hapus akhiran ".001" bawaan Blender jika ada
      const cleanName = clip.name.replace(/\.\d+$/, '').trim().toLowerCase();
      const gameKey = BLENDER_TO_GAME_MAP[cleanName] || cleanName;
      const action = this.mixer.clipAction(clip);

      if (ONE_SHOT_ACTIONS.has(gameKey)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }

      this.actions[gameKey] = action;
      loadedSummary.push(`${clip.name} -> [${gameKey}]`);
    }

    console.log(`✅ Berhasil memuat ${loadedSummary.length} animasi Anto:`, loadedSummary);
  }

  // Alias agar kompatibel dengan pemanggilan setState() di CharacterController
  setState(stateName) {
    if (stateName === 'jump') {
      if (this.currentState !== 'jump') {
        this.playAction('jump', 0.12);
      }
      return;
    }

    // Jika baru mendarat dari lompatan, langsung transisi ke gerak darat
    if (this.currentState === 'jump' && this.isPlayingOneShot) {
      this.isPlayingOneShot = false;
    }

    this.play(stateName, 0.2, false);
  }

  play(stateName, fadeDuration = 0.2, force = false) {
    if (this.isPlayingOneShot && !force) return;

    // Fallback aman jika animasi spesifik tidak ditemukan
    let nextAction = this.actions[stateName];
    if (!nextAction && stateName === 'tread_water') nextAction = this.actions['swim'] || this.actions['idle'];
    if (!nextAction && stateName === 'crouch_walk') nextAction = this.actions['walk'];
    if (!nextAction) return;

    if (this.currentState === stateName && nextAction.isRunning()) return;

    const prevAction = this.actions[this.currentState];
    this.currentState = stateName;

    nextAction.reset();
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeDuration, true);
    }
  }

  playAction(actionName, fadeDuration = 0.15, onComplete = null) {
    const action = this.actions[actionName];
    if (!action) {
      console.warn(`⚠️ Animasi aksi "${actionName}" tidak ditemukan di model GLB.`);
      return;
    }

    const prevAction = this.actions[this.currentState];
    this.currentState = actionName;
    this.isPlayingOneShot = true;

    action.reset();
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.play();

    if (prevAction && prevAction !== action) {
      prevAction.crossFadeTo(action, fadeDuration, true);
    }

    if (typeof onComplete === 'function') {
      const handleFinish = (e) => {
        if (e.action === action) {
          this.mixer.removeEventListener('finished', handleFinish);
          onComplete();
        }
      };
      this.mixer.addEventListener('finished', handleFinish);
    }
  }

  cancelFishing() {
    if (this.currentState === 'fishing_idle' || this.currentState === 'fishing_cast') {
      this.isPlayingOneShot = false;
      this.play('idle', 0.2, true);
    }
  }

  update(delta) {
    this.mixer.update(delta);
  }
}