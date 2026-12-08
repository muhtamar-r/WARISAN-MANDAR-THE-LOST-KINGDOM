import { ITEM_CATALOG } from './InventorySystem.js';

export const CRAFTING_RECIPES = [
  {
    id: 'parang_kayu',
    resultId: 'parang_kayu',
    resultQty: 1,
    requiresFire: false,
    ingredients: { kayu: 2, batu: 2, serat: 1 }
  },
  {
    id: 'tombak_bambu',
    resultId: 'tombak_bambu',
    resultQty: 1,
    requiresFire: false,
    ingredients: { bambu: 2, batu: 1, serat: 2 }
  },
  {
    id: 'pancing_bambu',
    resultId: 'pancing_bambu',
    resultQty: 1,
    requiresFire: false,
    ingredients: { bambu: 2, serat: 2 }
  },
  {
    id: 'api_unggun',
    resultId: 'api_unggun',
    isWorldPlaceable: true,
    name: 'Api Unggun Survival',
    icon: '🔥',
    desc: 'Membangun perapian di depanmu untuk memasak ikan & daging.',
    requiresFire: false,
    ingredients: { kayu: 3, batu: 2, daun: 2 }
  },
  {
    id: 'ikan_bakar',
    resultId: 'ikan_bakar',
    resultQty: 1,
    requiresFire: true,
    ingredients: { ikan_segar: 1, kayu: 1 }
  },
  {
    id: 'daging_bakar',
    resultId: 'daging_bakar',
    resultQty: 1,
    requiresFire: true,
    ingredients: { daging_buruan: 1, kayu: 1 }
  },
  {
    id: 'ramuan_mandar',
    resultId: 'ramuan_mandar',
    resultQty: 1,
    requiresFire: false,
    ingredients: { tanaman_obat: 2, kelapa: 1 }
  }
];

export class CraftingSystem {
  constructor(inventorySystem) {
    this.inventory = inventorySystem;
  }

  getRecipesStatus(isNearFire = false) {
    return CRAFTING_RECIPES.map((rec) => {
      const meta = rec.isWorldPlaceable ? rec : ITEM_CATALOG[rec.resultId];
      const hasMat = this.inventory.hasItems(rec.ingredients);
      const fireOk = !rec.requiresFire || isNearFire;
      return {
        ...rec,
        name: meta.name,
        icon: meta.icon,
        desc: meta.desc,
        canCraft: hasMat && fireOk,
        missingFire: rec.requiresFire && !isNearFire
      };
    });
  }

  craft(recipeId, isNearFire = false, onPlaceCampfire = null) {
    const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return { ok: false, msg: 'Resep tidak ditemukan.' };

    if (rec.requiresFire && !isNearFire) {
      return { ok: false, msg: 'Kamu harus berada di dekat Api Unggun untuk memasak!' };
    }

    if (!this.inventory.hasItems(rec.ingredients)) {
      return { ok: false, msg: 'Bahan di dalam tas belum mencukupi.' };
    }

    // Kurangi bahan dari tas
    for (const [matId, qty] of Object.entries(rec.ingredients)) {
      this.inventory.removeItem(matId, qty);
    }

    if (rec.isWorldPlaceable && typeof onPlaceCampfire === 'function') {
      onPlaceCampfire();
      return { ok: true, msg: 'Api Unggun berhasil dinyalakan di depanmu!' };
    }

    this.inventory.addItem(rec.resultId, rec.resultQty || 1);
    const itemName = ITEM_CATALOG[rec.resultId]?.name || rec.resultId;
    return { ok: true, msg: `Berhasil membuat ${itemName}!` };
  }
}