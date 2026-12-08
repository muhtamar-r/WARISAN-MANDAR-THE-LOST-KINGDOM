import * as THREE from 'three';
import { MANDAR_ARTIFACTS } from './ArtifactSystem.js';

const SAVE_STORAGE_KEY = 'warisan_mandar_save_v1';

export class SaveSystem {
  constructor(modules) {
    this.scene = modules.scene;
    this.world = modules.worldManager;
    this.env = modules.environmentManager;
    this.survival = modules.survivalSystem;
    this.inventory = modules.inventorySystem;
    this.resource = modules.resourceSystem;
    this.building = modules.buildingSystem;
    this.manuscript = modules.manuscriptSystem;
    this.artifact = modules.artifactSystem;
    this.symbolPuzzle = modules.symbolPuzzleSystem || null;
    this.sailing = modules.sailingSystem;
    this.character = modules.characterController;

    this.autoSaveTimer = 0;
    this.autoSaveInterval = 60; // Auto-save tiap 60 detik
  }

  hasSaveData() {
    try {
      return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
    } catch {
      return false;
    }
  }

  getSaveSummary() {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      return {
        savedAt: data.savedAt || '-',
        regionName: data.regionName || 'Pulau Tammajarra',
        daysSurvived: data.env?.daysSurvived ?? 1,
        artifactsCount: Array.isArray(data.artifactsCollected) ? data.artifactsCollected.length : 0,
        manuscriptsCount: Array.isArray(data.manuscripts) ? data.manuscripts.length : 0
      };
    } catch {
      return null;
    }
  }

  clearSave() {
    try {
      localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch (err) {
      console.warn('Gagal menghapus save data:', err);
    }
  }

  /**
   * Menyimpan seluruh progres permainan ke localStorage
   */
  saveGame(isAuto = false) {
    if (!this.character || !this.character.isLoaded) return { ok: false, msg: 'Dunia belum siap.' };

    const pPos = this.character.group.position;
    const region = this.world.getRegionAt(pPos.x, pPos.z);
    const boat = this.world.sailableBoat;

    const payload = {
      version: 1,
      savedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      regionName: region.name,
      player: {
        x: pPos.x,
        y: pPos.y,
        z: pPos.z,
        rotY: this.character.group.rotation.y,
        isCrouching: this.character.isCrouching
      },
      survival: {
        health: this.survival.health,
        stamina: this.survival.stamina,
        hunger: this.survival.hunger,
        thirst: this.survival.thirst,
        equippedTool: this.survival.equippedTool
      },
      env: {
        timeOfDay: this.env.timeOfDay,
        daysSurvived: this.env.daysSurvived,
        weather: this.env.weather
      },
      inventory: Object.fromEntries(this.inventory.items.entries()),
      structures: this.building.structures.map((s) => ({
        id: s.id,
        type: s.type,
        name: s.name,
        x: s.x,
        y: s.y,
        z: s.z,
        rotY: s.rotY,
        radius: s.radius,
        storage: Object.fromEntries(s.storage.entries())
      })),
      campfires: this.resource.campfires.map((cf) => ({
        x: cf.x,
        z: cf.z
      })),
      manuscripts: Array.from(this.manuscript.collectedIds),
      artifactsCollected: Array.from(this.artifact.collectedIds),
      artifactsPlaced: Array.from(this.artifact.placedOnAltarIds),
      isMysterySolved: this.artifact.isMysterySolved,
      symbolsCollected: this.symbolPuzzle ? Array.from(this.symbolPuzzle.collectedIds) : [],
      symbolGateUnlocked: this.symbolPuzzle ? this.symbolPuzzle.gateUnlocked : false,
      sailing: {
        isSailing: this.sailing.isSailing,
        endingTriggered: this.sailing.endingTriggered,
        boatX: boat ? boat.position.x : 134,
        boatZ: boat ? boat.position.z : 38,
        boatRotY: boat ? boat.rotation.y : Math.PI * 0.75
      }
    };

    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
      return {
        ok: true,
        msg: isAuto
          ? `💾 Auto-Save tersimpan (${payload.savedAt} WITA).`
          : `💾 Permainan berhasil disimpan! (${region.name} • Hari ${payload.env.daysSurvived})`
      };
    } catch (err) {
      console.error('Save error:', err);
      return { ok: false, msg: '⚠️ Gagal menyimpan permainan ke browser.' };
    }
  }

  /**
   * Memuat dan membangun ulang seluruh progres dari localStorage
   */
  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return { ok: false, msg: 'Belum ada data simpanan.' };

      const data = JSON.parse(raw);

      // 1. Pulihkan Lingkungan & Waktu
      if (data.env) {
        this.env.timeOfDay = data.env.timeOfDay ?? 9.5;
        this.env.daysSurvived = data.env.daysSurvived ?? 1;
        this.env.setWeather(data.env.weather || 'cerah');
      }

      // 2. Pulihkan Status Survival
      if (data.survival) {
        this.survival.health = Math.max(10, data.survival.health ?? 100);
        this.survival.stamina = data.survival.stamina ?? 100;
        this.survival.hunger = data.survival.hunger ?? 85;
        this.survival.thirst = data.survival.thirst ?? 80;
        this.survival.equippedTool = data.survival.equippedTool || 'tangan';
      }

      // 3. Pulihkan Isi Tas
      if (data.inventory) {
        this.inventory.items.clear();
        for (const [itemId, qty] of Object.entries(data.inventory)) {
          if (qty > 0) this.inventory.items.set(itemId, qty);
        }
        this.inventory._notify();
      }

      // 4. Pulihkan Bangunan & Isi Peti Kayu
      for (const oldSt of this.building.structures) {
        if (oldSt.mesh) this.scene.remove(oldSt.mesh);
      }
      this.building.structures = [];

      if (Array.isArray(data.structures)) {
        for (const st of data.structures) {
          const solidMesh = this.building._createStructureMesh(st.type, false);
          solidMesh.position.set(st.x, st.y, st.z);
          solidMesh.rotation.y = st.rotY || 0;
          this.scene.add(solidMesh);

          this.building.structures.push({
            id: st.id,
            type: st.type,
            name: st.name,
            x: st.x,
            y: st.y,
            z: st.z,
            rotY: st.rotY || 0,
            radius: st.radius || 3.0,
            mesh: solidMesh,
            storage: new Map(Object.entries(st.storage || {}))
          });
        }
      }

      // 5. Pulihkan Api Unggun
      for (const cf of this.resource.campfires) {
        if (cf.flame && cf.flame.parent) this.scene.remove(cf.flame.parent);
      }
      this.resource.campfires = [];

      if (Array.isArray(data.campfires)) {
        for (const cf of data.campfires) {
          this.resource.placeCampfire(new THREE.Vector3(cf.x, 0, cf.z - 2.2), 0);
        }
      }

      // 6. Pulihkan Naskah Lontaraq
      this.manuscript.collectedIds = new Set(data.manuscripts || []);
      for (const m of this.manuscript.entries) {
        const isCol = this.manuscript.collectedIds.has(m.id);
        m.collected = isCol;
        m.mesh.visible = !isCol;
      }

      // 7. Pulihkan 7 Artefak & Altar Istana Tua
      this.artifact.collectedIds = new Set(data.artifactsCollected || []);
      this.artifact.placedOnAltarIds = new Set(data.artifactsPlaced || []);
      this.artifact.isMysterySolved = Boolean(data.isMysterySolved);

      for (const a of this.artifact.artifacts) {
        const isCol = this.artifact.collectedIds.has(a.id);
        a.collected = isCol;
        a.relicMesh.visible = !isCol;
        a.light.visible = !isCol;
      }

      // Bersihkan ornamen lama di atas altar lalu pasang ulang sesuai simpanan
      const altarGroup = this.artifact.altarVisualGroup;
      for (let i = altarGroup.children.length - 1; i >= 0; i--) {
        const child = altarGroup.children[i];
        if (child !== this.artifact.altarBeacon) {
          altarGroup.remove(child);
        }
      }

      this.artifact.placedOnAltarIds.forEach((id) => {
        const artData = MANDAR_ARTIFACTS.find((a) => a.id === id);
        const idx = MANDAR_ARTIFACTS.findIndex((a) => a.id === id);
        if (artData) {
          const angle = (idx / 7) * Math.PI * 2;
          const orb = this.artifact._createRelicGeometry(artData.shape, artData.color);
          orb.scale.setScalar(0.75);
          orb.position.set(Math.cos(angle) * 0.95, 0.45, Math.sin(angle) * 0.95);
          altarGroup.add(orb);
        }
      });
      this.artifact.altarBeacon.visible = this.artifact.isMysterySolved;

      // 7b. Pulihkan koleksi 14 simbol puzzle (save lama tetap kompatibel).
      if (this.symbolPuzzle) {
        this.symbolPuzzle.collectedIds = new Set(data.symbolsCollected || []);
        for (const symbol of this.symbolPuzzle.entries) {
          symbol.mesh.visible = !this.symbolPuzzle.collectedIds.has(symbol.id);
        }
        this.symbolPuzzle.gateUnlocked = Boolean(data.symbolGateUnlocked) || this.symbolPuzzle.getProgress().complete;
      }

      // 8. Pulihkan Posisi Perahu Sandeq & Karakter Anto
      const boat = this.world.sailableBoat;
      if (boat && data.sailing) {
        boat.position.x = data.sailing.boatX ?? 134;
        boat.position.z = data.sailing.boatZ ?? 38;
        boat.rotation.y = data.sailing.boatRotY ?? Math.PI * 0.75;
      }

      const wasSailing = Boolean(data.sailing?.isSailing);
      this.sailing.isSailing = wasSailing;
      this.sailing.endingTriggered = Boolean(data.sailing?.endingTriggered);
      this.sailing.speed = 0;
      this.character.isSailing = wasSailing;

      if (wasSailing && boat) {
        this.sailing._syncPlayerToDeck(boat, this.character);
      } else if (data.player) {
        this.character.group.position.set(data.player.x, data.player.y + 0.1, data.player.z);
        this.character.group.rotation.y = data.player.rotY || 0;
        this.character.isCrouching = Boolean(data.player.isCrouching);
        this.character.velocity.set(0, 0, 0);
      }

      return {
        ok: true,
        msg: `📂 Progres dimuat! Selamat datang kembali di ${data.regionName} (Hari ${this.env.daysSurvived}).`
      };
    } catch (err) {
      console.error('Load error:', err);
      return { ok: false, msg: '⚠️ Data simpanan rusak atau tidak dapat dibaca.' };
    }
  }

  update(delta, isGameActive, onAutoSaveMsg) {
    if (!isGameActive) return;
    this.autoSaveTimer += delta;
    if (this.autoSaveTimer >= this.autoSaveInterval) {
      this.autoSaveTimer = 0;
      const res = this.saveGame(true);
      if (res.ok && typeof onAutoSaveMsg === 'function') {
        onAutoSaveMsg(res.msg);
      }
    }
  }
}
