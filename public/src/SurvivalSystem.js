export class SurvivalSystem {
  constructor() {
    this.health = 100;
    this.maxHealth = 100;

    this.stamina = 100;
    this.maxStamina = 100;

    this.hunger = 85;
    this.maxHunger = 100;

    this.thirst = 80;
    this.maxThirst = 100;

    this.isExhausted = false;
    this.equippedTool = 'tangan'; // 'tangan' | 'parang_kayu' | 'tombak_bambu' | 'pancing_bambu'

    // Status lingkungan & perlindungan (Tahap 6)
    this.isSheltered = false;
    this.exposureStatus = 'aman'; // 'terlindung' | 'aman' | 'dingin_malam' | 'kehujanan' | 'badai_berbahaya'
  }

  canSprint() {
    return this.stamina > 5 && !this.isExhausted;
  }

  consumeStamina(amount) {
    this.stamina = Math.max(0, this.stamina - amount);
    if (this.stamina <= 0) this.isExhausted = true;
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  eat(amount) {
    this.hunger = Math.min(this.maxHunger, this.hunger + amount);
  }

  drink(amount) {
    this.thirst = Math.min(this.maxThirst, this.thirst + amount);
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  restoreStamina(amount) {
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
    if (this.stamina >= 25) this.isExhausted = false;
  }

  update(delta, { isMoving, isSprinting, isSwimming, isSheltered = false, weather = 'cerah', isNight = false }) {
    this.isSheltered = isSheltered;

    // Evaluasi status paparan cuaca & malam
    if (isSheltered) {
      this.exposureStatus = 'terlindung';
    } else if (weather === 'badai') {
      this.exposureStatus = 'badai_berbahaya';
    } else if (weather === 'hujan') {
      this.exposureStatus = 'kehujanan';
    } else if (isNight) {
      this.exposureStatus = 'dingin_malam';
    } else {
      this.exposureStatus = 'aman';
    }

    // 1. Stamina: pemulihan lebih cepat saat berlindung, melambat saat kehujanan/badai
    const weatherStaminaPenalty =
      this.exposureStatus === 'badai_berbahaya' ? 0.45 :
      this.exposureStatus === 'kehujanan' ? 0.7 :
      this.exposureStatus === 'dingin_malam' ? 0.85 : 1.0;

    if (isSprinting && isMoving) {
      this.stamina = Math.max(0, this.stamina - 16 * delta);
      if (this.stamina <= 0) this.isExhausted = true;
    } else if (isSwimming && isMoving) {
      this.stamina = Math.max(0, this.stamina - 5 * delta);
    } else {
      const baseRegen = isSheltered ? 24 : isMoving ? 10 : 18;
      this.stamina = Math.min(this.maxStamina, this.stamina + baseRegen * weatherStaminaPenalty * delta);
      if (this.stamina >= 25) this.isExhausted = false;
    }

    // 2. Lapar & Haus berkurang bertahap
    const activityMul = isSprinting ? 1.6 : isMoving ? 1.15 : isSheltered ? 0.5 : 0.7;
    this.hunger = Math.max(0, this.hunger - 0.12 * activityMul * delta);
    this.thirst = Math.max(0, this.thirst - 0.18 * activityMul * delta);

    // 3. Kesehatan: berkurang jika kelaparan/kehausan atau terpapar badai di luar pondok
    if (this.hunger <= 0 || this.thirst <= 0) {
      this.health = Math.max(0, this.health - 1.4 * delta);
    } else if (this.exposureStatus === 'badai_berbahaya') {
      this.health = Math.max(0, this.health - 0.75 * delta);
    } else if (isSheltered && this.hunger > 45 && this.thirst > 45 && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 1.1 * delta);
    } else if (this.hunger > 65 && this.thirst > 65 && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 0.45 * delta);
    }
  }
}
