export const ITEM_CATALOG = {
  // Bahan Alam
  kayu: { name: 'Kayu Hutan', category: 'bahan', icon: '🪵', desc: 'Batang kayu kuat untuk peralatan dan api unggun.' },
  bambu: { name: 'Bambu Mapilli', category: 'bahan', icon: '🎋', desc: 'Bambu lentur dan kuat khas tepian Sungai Mapilli.' },
  batu: { name: 'Batu Kali', category: 'bahan', icon: '🪨', desc: 'Batu keras untuk mata parang, tombak, dan tungku.' },
  serat: { name: 'Serat Tumbuhan', category: 'bahan', icon: '🌿', desc: 'Serat alami untuk dianyam menjadi tali pengikat.' },
  daun: { name: 'Daun Tropis', category: 'bahan', icon: '🍃', desc: 'Daun lebar untuk bahan bakar dan atap pelindung.' },
  tanaman_obat: { name: 'Daun Herbal', category: 'bahan', icon: '🌱', desc: 'Tumbuhan obat tradisional masyarakat Mandar.' },
  benih_pangan: { name: 'Benih Pangan', category: 'benih', icon: '🌾', desc: 'Tekan [T] di tanah berumput untuk menanam kebun.' },

  // Makanan & Minuman
  kelapa: { name: 'Air Kelapa Muda', category: 'konsumsi', icon: '🥥', desc: 'Segar menghilangkan dahaga (+32 Thirst, +10 Hunger).', thirst: 32, hunger: 10 },
  pisang: { name: 'Pisang Raja', category: 'konsumsi', icon: '🍌', desc: 'Buah manis penambah tenaga (+22 Hunger, +10 Stamina).', hunger: 22, stamina: 10 },
  ikan_segar: { name: 'Ikan Segar', category: 'bahan', icon: '🐟', desc: 'Hasil pancingan laut/sungai. Sebaiknya dibakar dulu.' },
  daging_buruan: { name: 'Daging Mentah', category: 'bahan', icon: '🥩', desc: 'Hasil berburu. Masak terlebih dahulu agar bergizi.' },
  ikan_bakar: { name: 'Ikan Bakar Mandar', category: 'konsumsi', icon: '🍢', desc: 'Ikan bakar gurih (+38 Hunger, +12 Health).', hunger: 38, health: 12 },
  daging_bakar: { name: 'Daging Panggang', category: 'konsumsi', icon: '🍖', desc: 'Daging matang berenergi tinggi (+45 Hunger, +18 Health).', hunger: 45, health: 18 },
  ramuan_mandar: { name: 'Ramuan Herbal Mandar', category: 'konsumsi', icon: '🧪', desc: 'Racikan penyembuh luka (+50 Health, +30 Stamina).', health: 50, stamina: 30 },

  // Peralatan Survival Mandar
  parang_kayu: { name: 'Parang Batu Mandar', category: 'alat', icon: '🪓', desc: 'Alat tebang kayu & bambu lebih cepat (Slot 2).' },
  tombak_bambu: { name: 'Tombak Bambu', category: 'alat', icon: '🔱', desc: 'Senjata berburu hewan liar jarak dekat & lempar (Slot 3).' },
  pancing_bambu: { name: 'Joran Pancing Bambu', category: 'alat', icon: '🎣', desc: 'Alat memancing ikan di laut dan sungai (Slot 4).' }
};

export class InventorySystem {
  constructor(survivalSystem) {
    this.survival = survivalSystem;
    this.items = new Map();
    this.listeners = [];

    // Bekal awal terdampar di pantai
    this.addItem('kelapa', 1);
    this.addItem('benih_pangan', 2);
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  _notify() {
    for (const fn of this.listeners) fn(this);
  }

  addItem(itemId, qty = 1) {
    if (!ITEM_CATALOG[itemId]) return false;
    const current = this.items.get(itemId) || 0;
    this.items.set(itemId, current + qty);
    this._notify();
    return true;
  }

  removeItem(itemId, qty = 1) {
    const current = this.items.get(itemId) || 0;
    if (current < qty) return false;
    const next = current - qty;
    if (next <= 0) this.items.delete(itemId);
    else this.items.set(itemId, next);
    this._notify();
    return true;
  }

  getCount(itemId) {
    return this.items.get(itemId) || 0;
  }

  hasItems(requirements) {
    return Object.entries(requirements).every(([id, reqQty]) => this.getCount(id) >= reqQty);
  }

  useItem(itemId) {
    const info = ITEM_CATALOG[itemId];
    if (!info || this.getCount(itemId) <= 0) return { ok: false, msg: 'Item tidak tersedia.' };

    if (info.category === 'konsumsi') {
      this.removeItem(itemId, 1);
      if (info.hunger) this.survival.eat(info.hunger);
      if (info.thirst) this.survival.drink(info.thirst);
      if (info.health) this.survival.heal(info.health);
      if (info.stamina) this.survival.restoreStamina(info.stamina);
      return { ok: true, msg: `Mengonsumsi ${info.name}.` };
    }

    if (info.category === 'alat') {
      this.survival.equippedTool = itemId;
      this._notify();
      return { ok: true, msg: `Memegang ${info.name} di tangan.` };
    }

    return { ok: false, msg: `${info.name} adalah bahan crafting.` };
  }

  getAllEntries() {
    const list = [];
    for (const [id, count] of this.items.entries()) {
      list.push({ id, count, ...ITEM_CATALOG[id] });
    }
    return list;
  }
}