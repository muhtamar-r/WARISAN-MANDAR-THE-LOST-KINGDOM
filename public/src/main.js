import * as THREE from 'three';
import { WorldManager, REGIONS } from './WorldManager.js';
import { VegetationManager } from './VegetationManager.js';
import { EnvironmentManager } from './EnvironmentManager.js';
import { CameraController } from './CameraController.js';
import { SurvivalSystem } from './SurvivalSystem.js';
import { InventorySystem, ITEM_CATALOG } from './InventorySystem.js';
import { CraftingSystem } from './CraftingSystem.js';
import { ResourceSystem } from './ResourceSystem.js';
import { BuildingSystem, BUILDING_BLUEPRINTS } from './BuildingSystem.js';
import { ThreatSystem } from './ThreatSystem.js';
import { ManuscriptSystem } from './ManuscriptSystem.js';
import { ArtifactSystem } from './ArtifactSystem.js';
import { SymbolPuzzleSystem } from './SymbolPuzzleSystem.js';
import { QuestSystem } from './QuestSystem.js';
import { SailingSystem } from './SailingSystem.js';
import { SaveSystem } from './SaveSystem.js';
import { AudioManager } from './AudioManager.js';
import { MinimapSystem } from './MinimapSystem.js';
import { CinematicSystem } from './CinematicSystem.js';
import { CharacterController } from './CharacterController.js';

// 1. Setup Renderer
const container = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

// 2. Setup Scene & Kamera
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 950);

// 3. Inisialisasi Seluruh Modul
const worldManager = new WorldManager(scene);
const environmentManager = new EnvironmentManager(scene);
const vegetationManager = new VegetationManager(scene, worldManager);
const survivalSystem = new SurvivalSystem();
const inventorySystem = new InventorySystem(survivalSystem);
const craftingSystem = new CraftingSystem(inventorySystem);
const resourceSystem = new ResourceSystem(scene, worldManager, environmentManager, inventorySystem, survivalSystem);
const buildingSystem = new BuildingSystem(scene, worldManager, inventorySystem);
const threatSystem = new ThreatSystem(scene, worldManager, survivalSystem, buildingSystem, inventorySystem);
const manuscriptSystem = new ManuscriptSystem(scene, worldManager);
const artifactSystem = new ArtifactSystem(scene, worldManager);
const symbolPuzzleSystem = new SymbolPuzzleSystem(scene, worldManager);
const questSystem = new QuestSystem(manuscriptSystem, artifactSystem);
const sailingSystem = new SailingSystem(worldManager, environmentManager, artifactSystem);
const audioManager = new AudioManager();
const cameraController = new CameraController(camera, renderer.domElement, worldManager);
const characterController = new CharacterController(
  scene,
  worldManager,
  cameraController,
  survivalSystem,
  environmentManager
);
characterController.audio = audioManager;

const cinematicSystem = new CinematicSystem(camera, worldManager, characterController, cameraController);

const saveSystem = new SaveSystem({
  scene,
  worldManager,
  environmentManager,
  survivalSystem,
  inventorySystem,
  resourceSystem,
  buildingSystem,
  manuscriptSystem,
  artifactSystem,
  symbolPuzzleSystem,
  sailingSystem,
  characterController
});

const minimapCanvas = document.getElementById('minimap-canvas');
const minimapSystem = new MinimapSystem(minimapCanvas, worldManager);

let isGameStarted = false;
let isGameOver = false;
let isHudHidden = false;

// Referensi Elemen UI
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');
const titleScreen = document.getElementById('title-screen');
const saveSlotInfo = document.getElementById('save-slot-info');
const btnNewGame = document.getElementById('btn-new-game');
const btnContinueGame = document.getElementById('btn-continue-game');
const introVideoOverlay = document.getElementById('intro-video-overlay');
const introVideo = document.getElementById('intro-video');
const btnSkipIntroVideo = document.getElementById('btn-skip-intro-video');

const cinemaBars = document.getElementById('cinema-bars');
const btnSkipCutscene = document.getElementById('btn-skip-cutscene');

const gameoverModal = document.getElementById('gameover-modal');
const btnGameoverLoad = document.getElementById('btn-gameover-load');
const btnGameoverRespawn = document.getElementById('btn-gameover-respawn');
const btnGameoverMenu = document.getElementById('btn-gameover-menu');

const hudTopLeft = document.getElementById('hud-top-left');
const hudSurvival = document.getElementById('hud-survival');
const hudHotbar = document.getElementById('hotbar');
const hudControls = document.getElementById('hud-controls');
const minimapBox = document.getElementById('minimap-box');
const crosshairEl = document.getElementById('crosshair');
const pointerHintEl = document.getElementById('pointer-hint');
const fpsCounterEl = document.getElementById('hud-fps');

const regionSelect = document.getElementById('region-select');
const regionNameHUD = document.getElementById('hud-region-name');
const regionDescHUD = document.getElementById('hud-region-desc');
const timeHUD = document.getElementById('hud-time');
const shelterHUD = document.getElementById('hud-shelter');
const questTitleHUD = document.getElementById('hud-quest-title');
const questObjHUD = document.getElementById('hud-quest-obj');
const camModeHUD = document.getElementById('hud-cam-mode');
const weatherSelect = document.getElementById('weather-select');
const qualitySelect = document.getElementById('quality-select');
const timeSlider = document.getElementById('time-slider');
const btnQuickSave = document.getElementById('btn-quick-save');
const btnToggleAudio = document.getElementById('btn-toggle-audio');
const volumeSlider = document.getElementById('volume-slider');

const barHealth = document.getElementById('bar-health');
const barStamina = document.getElementById('bar-stamina');
const barHunger = document.getElementById('bar-hunger');
const barThirst = document.getElementById('bar-thirst');
const interactPrompt = document.getElementById('interact-prompt');
const buildBanner = document.getElementById('build-banner');
const sailingHud = document.getElementById('sailing-hud');
const sailingSpeedText = document.getElementById('sailing-speed-text');
const toastMsg = document.getElementById('toast-msg');
const damageVignette = document.getElementById('damage-vignette');

const bagModal = document.getElementById('bag-modal');
const invListEl = document.getElementById('inventory-list');
const craftListEl = document.getElementById('crafting-list');
const btnOpenBag = document.getElementById('btn-open-bag');
const btnCloseBag = document.getElementById('btn-close-bag');
const btnToggleBuild = document.getElementById('btn-toggle-build');
let isBagOpen = false;

const chestModal = document.getElementById('chest-modal');
const chestBagListEl = document.getElementById('chest-bag-list');
const chestStorageListEl = document.getElementById('chest-storage-list');
const btnCloseChest = document.getElementById('btn-close-chest');
let activeChestStructure = null;

const journalModal = document.getElementById('journal-modal');
const journalContentEl = document.getElementById('journal-content');
const btnOpenJournal = document.getElementById('btn-open-journal');
const btnCloseJournal = document.getElementById('btn-close-journal');
let isJournalOpen = false;
let activeJournalTab = 'quests';

const epilogueModal = document.getElementById('epilogue-modal');
const btnCloseEpilogue = document.getElementById('btn-close-epilogue');
const btnChooseSandbox = document.getElementById('btn-choose-sandbox');

const finaleModal = document.getElementById('finale-modal');
const finaleStatsEl = document.getElementById('finale-stats');
const btnFinaleContinue = document.getElementById('btn-finale-continue');
const btnFinaleRestart = document.getElementById('btn-finale-restart');

REGIONS.forEach((r) => {
  const opt = document.createElement('option');
  opt.value = r.id;
  opt.textContent = r.name;
  regionSelect.appendChild(opt);
});

regionSelect.addEventListener('change', (e) => {
  if (sailingSystem.isSailing) {
    showToast('Turun dari Perahu Sandeq [E] terlebih dahulu sebelum teleportasi!');
    regionSelect.blur();
    return;
  }
  const r = REGIONS.find((item) => item.id === e.target.value);
  if (r) characterController.teleportTo(r.x, r.z);
  regionSelect.blur();
});

weatherSelect.addEventListener('change', (e) => {
  environmentManager.setWeather(e.target.value);
  weatherSelect.blur();
});

timeSlider.addEventListener('input', (e) => {
  environmentManager.timeOfDay = parseFloat(e.target.value);
});

function applyGraphicsQuality(level) {
  if (level === 'low') {
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    camera.far = 550;
  } else if (level === 'medium') {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
    renderer.shadowMap.enabled = true;
    environmentManager.sunLight.shadow.mapSize.set(1024, 1024);
    environmentManager.sunLight.shadow.map?.dispose();
    environmentManager.sunLight.shadow.map = null;
    camera.far = 750;
  } else {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    environmentManager.sunLight.shadow.mapSize.set(2048, 2048);
    environmentManager.sunLight.shadow.map?.dispose();
    environmentManager.sunLight.shadow.map = null;
    camera.far = 950;
  }
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

qualitySelect?.addEventListener('change', (e) => {
  applyGraphicsQuality(e.target.value);
  showToast(`⚙️ Kualitas grafis diubah ke mode ${e.target.options[e.target.selectedIndex].text}.`);
  qualitySelect.blur();
});

btnToggleAudio?.addEventListener('click', () => {
  audioManager.init();
  const muted = audioManager.toggleMute();
  btnToggleAudio.textContent = muted ? '🔇 Audio Mati [M]' : '🔊 Audio Aktif [M]';
  btnToggleAudio.blur();
});

volumeSlider?.addEventListener('input', (e) => {
  audioManager.init();
  audioManager.setVolume(parseFloat(e.target.value));
});

function setGameplayHudVisible(visible) {
  const val = visible ? '' : 'none';
  if (hudTopLeft) hudTopLeft.style.display = val;
  if (hudSurvival) hudSurvival.style.display = val;
  if (hudHotbar) hudHotbar.style.display = val;
  if (hudControls) hudControls.style.display = val;
  if (minimapBox) minimapBox.style.display = val;
  if (crosshairEl) crosshairEl.style.display = val;
}

function toggleHudVisibility() {
  isHudHidden = !isHudHidden;
  setGameplayHudVisible(!isHudHidden);
  showToast(isHudHidden ? '📷 Mode Bersih aktif (Tekan [H] untuk menampilkan HUD kembali)' : '🖥️ HUD ditampilkan kembali');
}

let toastTimeout = null;
function showToast(text) {
  if (!text) return;
  toastMsg.textContent = text;
  toastMsg.style.opacity = '1';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastMsg.style.opacity = '0';
  }, 4400);
}

let damageFlashTimeout = null;
function triggerDamageFlash(attackerName, dmg) {
  audioManager.playSfx('hurt');
  damageVignette.style.opacity = '1';
  showToast(`⚠️ Diserang ${attackerName}! (-${dmg} Health)`);
  clearTimeout(damageFlashTimeout);
  damageFlashTimeout = setTimeout(() => {
    damageVignette.style.opacity = '0';
  }, 350);
}

function refreshTitleScreenSaveInfo() {
  const summary = saveSystem.getSaveSummary();
  if (summary) {
    btnContinueGame.style.display = 'inline-block';
    saveSlotInfo.textContent = `Simpanan Terakhir: ${summary.regionName} • Hari ${summary.daysSurvived} • ${summary.artifactsCount}/7 Pusaka (${summary.savedAt} WITA)`;
  } else {
    btnContinueGame.style.display = 'none';
    saveSlotInfo.textContent = 'Belum ada progres tersimpan di perangkat ini.';
  }
}

function startGameplaySession(playOpeningCutscene = false) {
  audioManager.init();
  isGameStarted = true;
  isGameOver = false;
  titleScreen.style.display = 'none';
  gameoverModal.style.display = 'none';
  updateHotbarUI();

  if (playOpeningCutscene) {
    setGameplayHudVisible(false);
    if (pointerHintEl) pointerHintEl.style.display = 'none';
    if (cinemaBars) cinemaBars.style.display = 'block';
    cameraController.setUIBlocked(true);

    cinematicSystem.startOpening(() => {
      if (cinemaBars) cinemaBars.style.display = 'none';
      setGameplayHudVisible(true);
      cameraController.setUIBlocked(false);
      showToast('🏝️ Kamu terdampar di pulau asing! Klik layar untuk mengontrol kamera.');
    });
  } else {
    if (cinemaBars) cinemaBars.style.display = 'none';
    setGameplayHudVisible(true);
    cameraController.setUIBlocked(false);
  }
}

btnSkipCutscene?.addEventListener('click', () => {
  cinematicSystem.skip();
});

function beginNewAdventureAfterIntro() {
  if (introVideo) {
    introVideo.pause();
    introVideo.currentTime = 0;
  }
  if (introVideoOverlay) introVideoOverlay.style.display = 'none';
  saveSystem.clearSave();
  startGameplaySession(true);
}

function playNewAdventureIntro() {
  audioManager.init();
  if (!introVideo || !introVideoOverlay) {
    beginNewAdventureAfterIntro();
    return;
  }
  introVideoOverlay.style.display = 'flex';
  introVideo.volume = 0.90;
  introVideo.currentTime = 0;
  const playAttempt = introVideo.play();
  if (playAttempt && typeof playAttempt.catch === 'function') {
    playAttempt.catch(() => beginNewAdventureAfterIntro());
  }
}

introVideo?.addEventListener('ended', beginNewAdventureAfterIntro);
introVideo?.addEventListener('error', beginNewAdventureAfterIntro);
btnSkipIntroVideo?.addEventListener('click', beginNewAdventureAfterIntro);

btnNewGame.addEventListener('click', playNewAdventureIntro);

btnContinueGame.addEventListener('click', () => {
  const res = saveSystem.loadGame();
  if (res.ok) {
    weatherSelect.value = environmentManager.weather;
    startGameplaySession(false);
    showToast(res.msg);
  } else {
    showToast(res.msg);
  }
});

btnQuickSave?.addEventListener('click', () => {
  if (!isGameStarted || isGameOver || cinematicSystem.isPlaying) return;
  const res = saveSystem.saveGame(false);
  audioManager.playSfx('collect');
  showToast(res.msg);
  btnQuickSave.blur();
});

function triggerGameOver() {
  isGameOver = true;
  closeAllModals();
  btnGameoverLoad.style.display = saveSystem.hasSaveData() ? 'inline-block' : 'none';
  gameoverModal.style.display = 'flex';
  cameraController.setUIBlocked(true);
}

btnGameoverLoad.addEventListener('click', () => {
  const res = saveSystem.loadGame();
  if (res.ok) {
    weatherSelect.value = environmentManager.weather;
    isGameOver = false;
    gameoverModal.style.display = 'none';
    cameraController.setUIBlocked(false);
    updateHotbarUI();
    showToast(res.msg);
  }
});

btnGameoverRespawn.addEventListener('click', () => {
  sailingSystem.isSailing = false;
  characterController.isSailing = false;
  survivalSystem.health = 70;
  survivalSystem.stamina = 100;
  survivalSystem.hunger = 65;
  survivalSystem.thirst = 65;
  characterController.spawnOnBeach();

  isGameOver = false;
  gameoverModal.style.display = 'none';
  cameraController.setUIBlocked(false);
  showToast('🌅 Kamu tersadar kembali di pasir Pantai Terdampar.');
});

btnGameoverMenu.addEventListener('click', () => {
  window.location.reload();
});

function closeAllModals() {
  isBagOpen = false;
  isJournalOpen = false;
  activeChestStructure = null;
  bagModal.style.display = 'none';
  chestModal.style.display = 'none';
  journalModal.style.display = 'none';
  epilogueModal.style.display = 'none';
  finaleModal.style.display = 'none';
  if (isGameStarted && !isGameOver && !cinematicSystem.isPlaying) {
    cameraController.setUIBlocked(false);
  }
}

function openFinaleEndingModal() {
  closeAllModals();
  audioManager.playSfx('fanfare');
  environmentManager.setWeather('cerah');
  environmentManager.timeOfDay = 6.5;
  saveSystem.saveGame(true);

  finaleStatsEl.innerHTML = `
    <div class="info-stat"><span>⏳ Lama Bertahan Hidup</span><strong>${environmentManager.daysSurvived} Hari</strong></div>
    <div class="info-stat"><span>📜 Naskah Lontaraq Dibaca</span><strong>${manuscriptSystem.collectedIds.size} / 7 Naskah</strong></div>
    <div class="info-stat"><span>✨ Artefak Pusaka Disatukan</span><strong>${artifactSystem.placedOnAltarIds.size} / 7 Pusaka</strong></div>
    <div class="info-stat"><span>🏕️ Struktur Bangunan Didirikan</span><strong>${buildingSystem.structures.length} Bangunan</strong></div>
  `;

  finaleModal.style.display = 'flex';
  cameraController.setUIBlocked(true);
}

function renderJournalModal() {
  document.querySelectorAll('.j-tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeJournalTab);
  });

  if (activeJournalTab === 'quests') {
    const q = questSystem.getProgressSummary();
    const finaleDone = sailingSystem.endingTriggered;
    journalContentEl.innerHTML = `
      <div style="background:#162636;border:1px solid #f0b95b;border-radius:8px;padding:12px;margin-bottom:12px;">
        <div style="color:#f0b95b;font-weight:700;font-size:14px;">${q.solved ? '⛵ Misi Akhir: Berlayar Membawa Warisan' : q.activeTitle}</div>
        <div style="color:#d8e6f2;font-size:12.5px;margin-top:4px;">${q.solved ? 'Naiki Perahu Sandeq di Tanjung Sandeq [E] dan berlayar keluar menuju cakrawala laut lepas untuk menamatkan cerita!' : q.activeObjective}</div>
      </div>
      ${q.stages.map((st) => `
        <div class="bag-row">
          <div>
            <strong>${st.done ? '✅' : '⏳'} ${st.title}</strong>
            <div class="item-sub">${st.desc}</div>
          </div>
          <span class="qty-badge">${st.progress}</span>
        </div>
      `).join('')}
      <div class="bag-row">
        <div>
          <strong>${finaleDone ? '✅' : '⛵'} 4. Pelayaran Sandeq Menuju Cakrawala</strong>
          <div class="item-sub">Setelah 7 pusaka bersatu, kemudikan Perahu Sandeq ke laut lepas untuk membawa pulang warisan sejarah Mandar.</div>
        </div>
        <span class="qty-badge">${finaleDone ? 'Selesai' : q.solved ? 'Siap Berlayar' : 'Terkunci'}</span>
      </div>
    `;
  } else if (activeJournalTab === 'lontaraq') {
    const list = manuscriptSystem.getAllWithStatus();
    journalContentEl.innerHTML = list.map((m) => `
      <div class="bag-row" style="flex-direction:column;align-items:flex-start;">
        <div style="width:100%;display:flex;justify-content:space-between;">
          <strong>📜 Naskah ${m.number}: ${m.title}</strong>
          <span class="qty-badge">${m.collected ? 'Ditemukan' : m.regionName}</span>
        </div>
        ${m.collected ? `
          <div style="color:#f0b95b;font-size:14px;margin-top:6px;letter-spacing:1px;">${m.lontaraqScript}</div>
          <div class="item-sub" style="margin-top:4px;font-style:italic;">${m.translation}</div>
          <div class="item-req">${m.clue}</div>
        ` : `
          <div class="item-sub">Belum ditemukan. Jelajahi wilayah ${m.regionName} untuk mencari gulungan naskah ini.</div>
        `}
      </div>
    `).join('');
  } else if (activeJournalTab === 'artifacts') {
    const list = artifactSystem.getAllWithStatus();
    journalContentEl.innerHTML = list.map((a) => `
      <div class="bag-row">
        <div>
          <strong>${a.collected ? '✨' : '🔒'} ${a.name}</strong>
          <div class="item-sub">${a.collected ? a.lore : `Lokasi petunjuk: ${a.region}`}</div>
        </div>
        <span class="qty-badge">${a.placed ? 'Di Altar' : a.collected ? 'Di Tas' : 'Belum Ditemukan'}</span>
      </div>
    `).join('');
  } else if (activeJournalTab === 'symbols') {
    const progress = symbolPuzzleSystem.getProgress();
    const items = symbolPuzzleSystem.getAllWithStatus();
    journalContentEl.innerHTML = `
      <div style="background:#162636;border:1px solid #4cc9f0;border-radius:8px;padding:12px;margin-bottom:12px;">
        <strong style="color:#4cc9f0;">Puzzle Simbol Mandar — Koleksi Opsional</strong>
        <div class="item-sub" style="margin-top:5px;">Simbol merupakan collectible fiksi dalam permainan, bukan artefak sejarah yang diklaim autentik.</div>
        <div style="margin-top:8px;color:#d8e6f2;">Pesisir: ${progress.pesisir}/7 · Pegunungan: ${progress.pegunungan}/7 · Total: ${progress.total}/14</div>
      </div>
      <h3 style="color:#4cc9f0;margin:10px 0;">Pitu Ba'bana Binanga</h3>
      ${items.filter(x => x.group === 'pesisir').map(x => `<div class="bag-row"><strong>${x.collected ? '✅' : '🔒'} ${x.name}</strong><span class="qty-badge">${x.collected ? 'Ditemukan' : 'Belum'}</span></div>`).join('')}
      <h3 style="color:#80ed99;margin:14px 0 10px;">Pitu Ulunna Salu</h3>
      ${items.filter(x => x.group === 'pegunungan').map(x => `<div class="bag-row"><strong>${x.collected ? '✅' : '🔒'} ${x.name}</strong><span class="qty-badge">${x.collected ? 'Ditemukan' : 'Belum'}</span></div>`).join('')}
      ${progress.complete ? '<p style="color:#80ed99;margin-top:12px;">✨ Semua simbol berhasil dikumpulkan!</p>' : ''}
    `;
  }
}

function toggleJournalModal(forceState = null, tab = null) {
  const nextState = forceState !== null ? forceState : !isJournalOpen;
  closeAllModals();
  if (tab) activeJournalTab = tab;
  isJournalOpen = nextState;
  journalModal.style.display = isJournalOpen ? 'flex' : 'none';
  cameraController.setUIBlocked(isJournalOpen);
  if (isJournalOpen) renderJournalModal();
}

document.querySelectorAll('.j-tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeJournalTab = btn.dataset.tab;
    renderJournalModal();
  });
});

function renderBagAndCrafting() {
  const pPos = characterController.group.position;
  const nearFire = resourceSystem.isNearCampfire(pPos);

  const entries = inventorySystem.getAllEntries();
  if (entries.length === 0) {
    invListEl.innerHTML = '<p style="color:#8ea4b8;font-size:12px;">Tas masih kosong. Tekan [E] di dekat pohon, batu, atau tanaman.</p>';
  } else {
    invListEl.innerHTML = entries
      .map((item) => {
        const canUse = item.category === 'konsumsi' || item.category === 'alat';
        const btnLabel = item.category === 'konsumsi' ? 'Makan/Minum' : item.category === 'alat' ? 'Pegang' : '';
        return `
          <div class="bag-row">
            <div>
              <strong>${item.icon} ${item.name}</strong> <span class="qty-badge">x${item.count}</span>
              <div class="item-sub">${item.desc}</div>
            </div>
            ${canUse ? `<button class="mini-btn" data-use="${item.id}">${btnLabel}</button>` : ''}
          </div>
        `;
      })
      .join('');

    invListEl.querySelectorAll('[data-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = inventorySystem.useItem(btn.dataset.use);
        if (res.ok) audioManager.playSfx('collect');
        showToast(res.msg);
        updateHotbarUI();
        renderBagAndCrafting();
      });
    });
  }

  const recipes = craftingSystem.getRecipesStatus(nearFire);
  craftListEl.innerHTML = recipes
    .map((rec) => {
      const ingText = Object.entries(rec.ingredients)
        .map(([k, v]) => `${ITEM_CATALOG[k]?.name || k} (${inventorySystem.getCount(k)}/${v})`)
        .join(', ');
      return `
        <div class="bag-row">
          <div>
            <strong>${rec.icon} ${rec.name}</strong>
            <div class="item-sub">${rec.desc}</div>
            <div class="item-req">Bahan: ${ingText} ${rec.missingFire ? '<span style="color:#ff8fa3;">(Butuh Api Unggun)</span>' : ''}</div>
          </div>
          <button class="mini-btn craft-btn" data-craft="${rec.id}" ${rec.canCraft ? '' : 'disabled'}>Buat</button>
        </div>
      `;
    })
    .join('');

  craftListEl.querySelectorAll('[data-craft]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = craftingSystem.craft(btn.dataset.craft, nearFire, () => {
        resourceSystem.placeCampfire(characterController.group.position, characterController.group.rotation.y);
      });
      if (res.ok) audioManager.playSfx('build');
      showToast(res.msg);
      updateHotbarUI();
      renderBagAndCrafting();
    });
  });
}

function toggleBagModal(forceState = null) {
  const nextState = forceState !== null ? forceState : !isBagOpen;
  closeAllModals();
  isBagOpen = nextState;
  bagModal.style.display = isBagOpen ? 'flex' : 'none';
  cameraController.setUIBlocked(isBagOpen);
  if (isBagOpen) renderBagAndCrafting();
}

function openChestModal(structure) {
  closeAllModals();
  activeChestStructure = structure;
  chestModal.style.display = 'flex';
  cameraController.setUIBlocked(true);
  renderChestModal();
}

function renderChestModal() {
  if (!activeChestStructure) return;

  const bagEntries = inventorySystem.getAllEntries();
  chestBagListEl.innerHTML = bagEntries.length === 0
    ? '<p style="color:#8ea4b8;font-size:12px;">Tas kosong.</p>'
    : bagEntries.map((item) => `
        <div class="bag-row">
          <div><strong>${item.icon} ${item.name}</strong> <span class="qty-badge">x${item.count}</span></div>
          <button class="mini-btn craft-btn" data-store="${item.id}">Simpan 1 →</button>
        </div>
      `).join('');

  chestBagListEl.querySelectorAll('[data-store]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.store;
      if (inventorySystem.removeItem(id, 1)) {
        const cur = activeChestStructure.storage.get(id) || 0;
        activeChestStructure.storage.set(id, cur + 1);
        audioManager.playSfx('collect');
        renderChestModal();
      }
    });
  });

  const chestEntries = [];
  for (const [id, count] of activeChestStructure.storage.entries()) {
    chestEntries.push({ id, count, ...ITEM_CATALOG[id] });
  }

  chestStorageListEl.innerHTML = chestEntries.length === 0
    ? '<p style="color:#8ea4b8;font-size:12px;">Peti masih kosong.</p>'
    : chestEntries.map((item) => `
        <div class="bag-row">
          <div><strong>${item.icon} ${item.name}</strong> <span class="qty-badge">x${item.count}</span></div>
          <button class="mini-btn" data-take="${item.id}">← Ambil 1</button>
        </div>
      `).join('');

  chestStorageListEl.querySelectorAll('[data-take]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.take;
      const cur = activeChestStructure.storage.get(id) || 0;
      if (cur > 0) {
        if (cur - 1 <= 0) activeChestStructure.storage.delete(id);
        else activeChestStructure.storage.set(id, cur - 1);
        inventorySystem.addItem(id, 1);
        audioManager.playSfx('collect');
        renderChestModal();
      }
    });
  });
}

btnOpenBag.addEventListener('click', () => toggleBagModal());
btnCloseBag.addEventListener('click', closeAllModals);
btnCloseChest.addEventListener('click', closeAllModals);
btnOpenJournal.addEventListener('click', () => toggleJournalModal());
btnCloseJournal.addEventListener('click', closeAllModals);

btnCloseEpilogue.addEventListener('click', () => {
  closeAllModals();
  showToast('⛵ Menujulah ke Tanjung Sandeq [E] untuk berlayar membawa pulang warisan Tammajarra!');
});

btnChooseSandbox.addEventListener('click', () => {
  closeAllModals();
  saveSystem.saveGame(true);
  showToast('🏝️ Ending Penjaga Tanah Tammajarra dipilih! Kamu bebas menjelajah dan berlayar tanpa batas.');
});

btnFinaleContinue.addEventListener('click', () => {
  closeAllModals();
  showToast('⛵ Mode Jelajah Bebas aktif! Kamu dapat terus berlayar dengan Perahu Sandeq.');
});

btnFinaleRestart.addEventListener('click', () => {
  saveSystem.clearSave();
  window.location.reload();
});

btnToggleBuild.addEventListener('click', () => {
  if (sailingSystem.isSailing) {
    showToast('Tidak bisa membangun di atas perahu yang sedang berlayar.');
    return;
  }
  buildingSystem.toggleBuildMode();
  updateHotbarUI();
});

inventorySystem.onChange(() => {
  updateHotbarUI();
  if (isBagOpen) renderBagAndCrafting();
});

function updateHotbarUI() {
  if (buildingSystem.isBuildMode) {
    const bp = buildingSystem.getSelectedBlueprint();
    const reqText = Object.entries(bp.ingredients)
      .map(([k, v]) => `${ITEM_CATALOG[k]?.name || k} (${inventorySystem.getCount(k)}/${v})`)
      .join(', ');
    buildBanner.style.display = 'block';
    buildBanner.innerHTML = `🔨 <strong>MODE BANGUN:</strong> ${bp.icon} ${bp.name} — Bahan: ${reqText}<br><span style="font-size:11px;color:#c5d7e5;">[1-4] Pilih Bangunan | [R] Putar Arah | [Klik Kiri] Bangun | [V] Keluar</span>`;

    BUILDING_BLUEPRINTS.forEach((item, idx) => {
      const el = document.getElementById(`slot-${idx + 1}`);
      if (!el) return;
      el.textContent = `[${idx + 1}] ${item.icon} ${item.name.split(' ')[0]}`;
      el.classList.toggle('active', buildingSystem.selectedIndex === idx);
    });
  } else {
    buildBanner.style.display = 'none';
    const slots = [
      { key: '1', id: 'tangan', label: '✋ Tangan' },
      { key: '2', id: 'parang_kayu', label: `🪓 Parang (${inventorySystem.getCount('parang_kayu')})` },
      { key: '3', id: 'tombak_bambu', label: `🔱 Tombak (${inventorySystem.getCount('tombak_bambu')})` },
      { key: '4', id: 'pancing_bambu', label: `🎣 Pancing (${inventorySystem.getCount('pancing_bambu')})` }
    ];

    slots.forEach((s) => {
      const el = document.getElementById(`slot-${s.key}`);
      if (!el) return;
      el.textContent = `[${s.key}] ${s.label}`;
      el.classList.toggle('active', survivalSystem.equippedTool === s.id);
    });
  }
}

window.addEventListener('keydown', (e) => {
  if (!isGameStarted || isGameOver) return;

  if (cinematicSystem.isPlaying) {
    if (e.code === 'Space' || e.code === 'Escape') {
      cinematicSystem.skip();
    }
    return;
  }

  if (e.code === 'KeyH') {
    toggleHudVisibility();
    return;
  }

  if (e.code === 'KeyM') {
    const muted = audioManager.toggleMute();
    if (btnToggleAudio) {
      btnToggleAudio.textContent = muted ? '🔇 Audio Mati [M]' : '🔊 Audio Aktif [M]';
    }
    return;
  }

  const anyModalOpen =
    isBagOpen ||
    isJournalOpen ||
    Boolean(activeChestStructure) ||
    epilogueModal.style.display === 'flex' ||
    finaleModal.style.display === 'flex';

  if (e.code === 'KeyK' && !anyModalOpen) {
    const res = saveSystem.saveGame(false);
    audioManager.playSfx('collect');
    showToast(res.msg);
    return;
  }

  if (e.code === 'KeyJ') {
    if (buildingSystem.isBuildMode) buildingSystem.toggleBuildMode(false);
    toggleJournalModal();
    return;
  }

  if (e.code === 'KeyI' || e.code === 'KeyB') {
    if (buildingSystem.isBuildMode) buildingSystem.toggleBuildMode(false);
    toggleBagModal();
    return;
  }

  if (anyModalOpen) {
    if (e.code === 'Escape' || (activeChestStructure && e.code === 'KeyE')) {
      closeAllModals();
    }
    return;
  }

  if (e.code === 'Space' && characterController.isGrounded && !characterController.isSwimming && !sailingSystem.isSailing) {
    audioManager.playSfx('jump');
  }

  if (e.code === 'KeyV' && !sailingSystem.isSailing) {
    buildingSystem.toggleBuildMode();
    updateHotbarUI();
    return;
  }

  if (e.code === 'KeyR' && buildingSystem.isBuildMode) {
    buildingSystem.rotateBlueprint();
    return;
  }

  if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
    const idx = parseInt(e.code.replace('Digit', ''), 10) - 1;
    if (buildingSystem.isBuildMode) {
      buildingSystem.selectBlueprintByIndex(idx);
      updateHotbarUI();
    } else {
      if (idx === 0) survivalSystem.equippedTool = 'tangan';
      else if (idx === 1 && inventorySystem.getCount('parang_kayu') > 0) survivalSystem.equippedTool = 'parang_kayu';
      else if (idx === 2 && inventorySystem.getCount('tombak_bambu') > 0) survivalSystem.equippedTool = 'tombak_bambu';
      else if (idx === 3 && inventorySystem.getCount('pancing_bambu') > 0) survivalSystem.equippedTool = 'pancing_bambu';
      updateHotbarUI();
    }
    return;
  }

  if (e.code === 'KeyC') {
    const mode = cameraController.toggleMode();
    camModeHUD.textContent = mode === 'TPV' ? 'Kamera: Third Person (C)' : 'Kamera: First Person (C)';
  }

  if (e.code === 'KeyE') {
    const pPos = characterController.group.position;

    if (sailingSystem.isSailing) {
      const res = sailingSystem.disembarkBoat(characterController);
      if (res) {
        audioManager.playSfx('splash');
        showToast(res.msg);
      }
      return;
    }

    if (sailingSystem.canBoard) {
      if (buildingSystem.isBuildMode) buildingSystem.toggleBuildMode(false);
      const res = sailingSystem.boardBoat(characterController);
      if (res) {
        audioManager.playSfx('splash');
        showToast(res.msg);
      }
      return;
    }

    if (artifactSystem.isNearAltar(pPos)) {
      const res = artifactSystem.interactWithAltar(characterController);
      showToast(res.msg);
      if (res.solved) {
        audioManager.playSfx('fanfare');
        saveSystem.saveGame(true);
        epilogueModal.style.display = 'flex';
        cameraController.setUIBlocked(true);
      } else if (res.ok) {
        audioManager.playSfx('relic');
      }
    } else if (artifactSystem.nearestArtifact) {
      const res = artifactSystem.collectNearest(characterController);
      if (res) {
        audioManager.playSfx('relic');
        showToast(res.msg);
      }
    } else if (manuscriptSystem.nearestManuscript) {
      const res = manuscriptSystem.collectNearest(characterController);
      if (res) {
        audioManager.playSfx('relic');
        showToast(res.msg);
      }
    } else if (symbolPuzzleSystem.nearestSymbol) {
      const res = symbolPuzzleSystem.collectNearest(characterController);
      if (res) {
        audioManager.playSfx('relic');
        symbolPuzzleSystem.tryUnlockGate();
        showToast(res.msg);
        if (isJournalOpen) renderJournalModal();
      }
    } else if (buildingSystem.nearestStructure) {
      const st = buildingSystem.nearestStructure;
      if (st.type === 'peti_kayu') {
        openChestModal(st);
      } else if (st.type === 'tempat_tidur') {
        environmentManager.timeOfDay = 6.0;
        environmentManager.daysSurvived += 1;
        survivalSystem.heal(45);
        survivalSystem.restoreStamina(100);
        audioManager.playSfx('fanfare');
        saveSystem.saveGame(true);
        showToast('🛏️ Kamu beristirahat hingga pagi (06:00 WITA) & progres tersimpan otomatis!');
      }
    } else if (resourceSystem.nearestNode) {
      const res = resourceSystem.harvestNearest(characterController);
      if (res) {
        audioManager.playSfx('collect');
        showToast(res.msg);
      }
    } else if (characterController.nearestInteractable) {
      characterController.playAction('inspect');
      audioManager.playSfx('collect');
      showToast(`${characterController.nearestInteractable.name} — ${characterController.nearestInteractable.info}`);
    } else {
      characterController.playAction('collect');
    }
  }

  if (e.code === 'KeyF' && !sailingSystem.isSailing) {
    characterController.playAction('inspect');
  }

  if (e.code === 'KeyG' && !sailingSystem.isSailing) {
    const res = resourceSystem.toggleFishing(characterController);
    if (res) {
      audioManager.playSfx('splash');
      showToast(res.msg);
    }
  }

  if (e.code === 'KeyT' && !sailingSystem.isSailing) {
    const res = resourceSystem.plantCrop(characterController.group.position, characterController);
    if (res) {
      audioManager.playSfx('collect');
      showToast(res.msg);
    }
  }
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (!isGameStarted || isGameOver || cinematicSystem.isPlaying) return;

  const anyModalOpen =
    isBagOpen ||
    isJournalOpen ||
    Boolean(activeChestStructure) ||
    epilogueModal.style.display === 'flex' ||
    finaleModal.style.display === 'flex';
  if (anyModalOpen || sailingSystem.isSailing) return;

  if (buildingSystem.isBuildMode) {
    if (e.button === 0) {
      const res = buildingSystem.tryPlaceBuilding(characterController);
      if (res) {
        if (res.ok) audioManager.playSfx('build');
        showToast(res.msg);
        updateHotbarUI();
      }
    } else if (e.button === 2) {
      buildingSystem.toggleBuildMode(false);
      updateHotbarUI();
    }
    return;
  }

  if (e.button === 0) {
    characterController.playAction(e.shiftKey ? 'chop_down' : 'chop');
    audioManager.playSfx('chop');
    const hitThreat = threatSystem.playerAttack(characterController, false);
    if (hitThreat) {
      showToast(hitThreat.msg);
    } else if (resourceSystem.nearestNode) {
      const res = resourceSystem.harvestNearest(characterController);
      if (res) showToast(res.msg);
    }
  } else if (e.button === 2) {
    audioManager.playSfx('spear');
    const hitThreat = threatSystem.playerAttack(characterController, e.shiftKey);
    if (hitThreat) {
      characterController.playAction(e.shiftKey ? 'spear_throw' : 'spear_stab', 0.12);
      showToast(hitThreat.msg);
    } else {
      const res = resourceSystem.huntAttack(characterController, e.shiftKey);
      if (res) showToast(res.msg);
    }
  }
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

async function initGame() {
  try {
    cameraController.setUIBlocked(true);
    loadingText.textContent = 'Membangun kontur pulau, Rumah Boyang, Perahu Sandeq, & Peta Bahari...';
    worldManager.buildTerrain();

    await worldManager.loadLandmarks((msg) => (loadingText.textContent = msg));
    await vegetationManager.loadAndScatterAll((msg) => (loadingText.textContent = msg));
    await characterController.load((msg) => (loadingText.textContent = msg));

    updateHotbarUI();
    refreshTitleScreenSaveInfo();

    loadingOverlay.style.opacity = '0';
    setTimeout(() => {
      loadingOverlay.style.display = 'none';
      titleScreen.style.display = 'flex';
    }, 400);
  } catch (err) {
    console.error('Gagal booting game:', err);
    loadingText.style.color = '#ff8fa3';
    loadingText.textContent = `Gagal memuat game: ${err.message || err}`;
  }
}

initGame();

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsTimer = 0;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsed = clock.getElapsedTime();

  fpsFrames += 1;
  fpsTimer += delta;
  if (fpsTimer >= 1.0) {
    if (fpsCounterEl) fpsCounterEl.textContent = `${Math.round(fpsFrames / fpsTimer)} FPS`;
    fpsFrames = 0;
    fpsTimer = 0;
  }

  environmentManager.update(delta, elapsed, camera.position);
  worldManager.update(elapsed);
  vegetationManager.update(delta, environmentManager.windStrength);

  const pPos = characterController.group.position;
  const isNight = environmentManager.timeOfDay >= 19.0 || environmentManager.timeOfDay < 5.5;
  const terrainY = worldManager.getTerrainHeight(pPos.x, pPos.z);

  audioManager.update(delta, {
    weather: environmentManager.weather,
    isNight,
    distFromCoast: Math.max(0, terrainY * 14),
    isSailing: sailingSystem.isSailing
  });

  if (cinematicSystem.isPlaying) {
    cinematicSystem.update(delta);
    renderer.render(scene, camera);
    return;
  }

  if (isGameStarted && !isGameOver) {
    const nearFire = resourceSystem.isNearCampfire(pPos);
    const isSheltered = buildingSystem.isPlayerSheltered(pPos, nearFire);

    sailingSystem.update(delta, elapsed, characterController, characterController.keys, openFinaleEndingModal);

    characterController.update(delta, {
      isSheltered,
      weather: environmentManager.weather,
      isNight
    });

    resourceSystem.update(delta, elapsed, pPos);
    buildingSystem.update(pPos, characterController.group.rotation.y);
    threatSystem.update(
      delta,
      pPos,
      isNight,
      isSheltered || sailingSystem.isSailing,
      artifactSystem.isMysterySolved,
      triggerDamageFlash
    );
    manuscriptSystem.update(delta, elapsed, pPos);
    artifactSystem.update(delta, elapsed, pPos);
    symbolPuzzleSystem.update(delta, elapsed, pPos);

    saveSystem.update(delta, true, showToast);

    if (survivalSystem.health <= 0) {
      triggerGameOver();
    }
  } else if (characterController.animCtrl) {
    characterController.animCtrl.update(delta);
  }

  cameraController.update(delta, pPos, characterController.visualModel);

  minimapSystem.update({
    playerPos: pPos,
    cameraYaw: cameraController.yaw,
    structures: buildingSystem.structures,
    manuscripts: manuscriptSystem.entries,
    artifacts: artifactSystem.artifacts,
    boat: worldManager.sailableBoat
  });

  const currentRegion = worldManager.getRegionAt(pPos.x, pPos.z);
  regionNameHUD.textContent = currentRegion.name;
  regionDescHUD.textContent = currentRegion.desc;
  timeHUD.textContent = `Waktu: ${environmentManager.getFormattedTime()} WITA`;
  if (document.activeElement !== timeSlider) {
    timeSlider.value = environmentManager.timeOfDay.toFixed(1);
  }

  const qSummary = questSystem.getProgressSummary();
  if (qSummary.solved) {
    questTitleHUD.textContent = '⛵ Misi Akhir: Berlayar ke Cakrawala';
    questObjHUD.textContent = 'Kemudikan Perahu Sandeq (Tanjung Sandeq) menuju laut lepas untuk menamatkan cerita!';
  } else {
    questTitleHUD.textContent = qSummary.activeTitle;
    questObjHUD.textContent = qSummary.activeObjective;
  }

  if (sailingSystem.isSailing) {
    sailingHud.style.display = 'block';
    const knots = Math.abs(sailingSystem.speed * 1.4).toFixed(1);
    const goalHint = artifactSystem.isMysterySolved
      ? '✨ 7 Pusaka Bersatu! Berlayar terus ke laut lepas untuk Ending!'
      : 'Arahkan ke Barat Daya (lihat Peta Radar) untuk menuju Pulau Kecil di Laut.';
    sailingSpeedText.innerHTML = `⛵ <strong>PERAHU SANDEQ</strong> — Kecepatan: ${knots} Knot<br><span style="font-size:11px;color:#c5d7e5;">[W/S] Layar | [A/D] Kemudi | [Shift] Angin Kencang | [E] Turun ke Pantai • ${goalHint}</span>`;
  } else {
    sailingHud.style.display = 'none';
  }

  if (sailingSystem.isSailing) {
    shelterHUD.textContent = '⛵ Mengarungi Laut Mandar';
    shelterHUD.style.color = '#4cc9f0';
  } else if (artifactSystem.isMysterySolved) {
    shelterHUD.textContent = '✨ Pulau Damai (Diberkahi 7 Pusaka)';
    shelterHUD.style.color = '#ffd166';
  } else if (survivalSystem.exposureStatus === 'terlindung') {
    shelterHUD.textContent = '🛡️ Terlindung (Zona Aman)';
    shelterHUD.style.color = '#74c69d';
  } else if (survivalSystem.exposureStatus === 'badai_berbahaya') {
    shelterHUD.textContent = '⛈️ Terpapar Badai! Cari Pondok!';
    shelterHUD.style.color = '#ff6b6b';
  } else if (survivalSystem.exposureStatus === 'kehujanan') {
    shelterHUD.textContent = '🌧️ Kehujanan (Stamina melambat)';
    shelterHUD.style.color = '#62c3e5';
  } else if (survivalSystem.exposureStatus === 'dingin_malam') {
    shelterHUD.textContent = '🌙 Malam Hari (Waspada Penjaga Malam)';
    shelterHUD.style.color = '#f4d35e';
  } else {
    shelterHUD.textContent = '☀️ Kondisi Cuaca Aman';
    shelterHUD.style.color = '#9bb3c7';
  }

  barHealth.style.width = `${survivalSystem.health}%`;
  barStamina.style.width = `${survivalSystem.stamina}%`;
  barHunger.style.width = `${survivalSystem.hunger}%`;
  barThirst.style.width = `${survivalSystem.thirst}%`;

  if (!isGameStarted || isGameOver || sailingSystem.isSailing) {
    interactPrompt.style.display = 'none';
  } else if (sailingSystem.canBoard) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = '[E] Naiki & Kemudikan Perahu Sandeq';
  } else if (artifactSystem.isNearAltar(pPos)) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] Satukan Pusaka di Altar Istana Tua (${artifactSystem.placedOnAltarIds.size}/7)`;
  } else if (artifactSystem.nearestArtifact) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] Ambil Pusaka: ${artifactSystem.nearestArtifact.name}`;
  } else if (manuscriptSystem.nearestManuscript) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] Baca ${manuscriptSystem.nearestManuscript.title}`;
  } else if (symbolPuzzleSystem.nearestSymbol) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] Ambil ${symbolPuzzleSystem.nearestSymbol.name}`;
  } else if (buildingSystem.nearestStructure) {
    const st = buildingSystem.nearestStructure;
    interactPrompt.style.display = 'block';
    interactPrompt.textContent =
      st.type === 'peti_kayu'
        ? '[E] Buka Peti Penyimpanan Kayu'
        : '[E] Tidur / Istirahat Hingga Pagi';
  } else if (resourceSystem.fishingState === 'bite') {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = '🐟 Ikan menyambar! Tekan [G] untuk menarik pancing!';
  } else if (resourceSystem.nearestNode) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] / Klik Kiri: Ambil ${resourceSystem.nearestNode.label}`;
  } else if (characterController.nearestInteractable) {
    interactPrompt.style.display = 'block';
    interactPrompt.textContent = `[E] Periksa ${characterController.nearestInteractable.name}`;
  } else {
    interactPrompt.style.display = 'none';
  }

  renderer.render(scene, camera);
}

animate();
