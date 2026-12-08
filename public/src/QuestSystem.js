export class QuestSystem {
  constructor(manuscriptSystem, artifactSystem) {
    this.manuscripts = manuscriptSystem;
    this.artifacts = artifactSystem;
  }

  getProgressSummary() {
    const lCount = this.manuscripts.collectedIds.size;
    const aCount = this.artifacts.collectedIds.size;
    const pCount = this.artifacts.placedOnAltarIds.size;
    const solved = this.artifacts.isMysterySolved;

    let activeTitle;
    let activeObjective;
    if (lCount < 7) {
      activeTitle = `Misi I: Jejak Kerajaan yang Hilang (${lCount}/7)`;
      activeObjective = `Temukan seluruh Naskah Lontaraq (${lCount}/7). Baca petunjuk dengan [J].`;
    } else if (aCount < 7) {
      activeTitle = `Misi II: Menelusuri 7 Pusaka (${aCount}/7)`;
      activeObjective = `Temukan seluruh Artefak Pusaka (${aCount}/7) berdasarkan petunjuk naskah.`;
    } else if (!solved) {
      activeTitle = `Misi III: Ritual Altar Istana Tua (${pCount}/7)`;
      activeObjective = 'Bawa ketujuh Artefak Pusaka ke Altar Istana Tua dan tekan [E].';
    } else {
      activeTitle = 'Misteri Tammajarra Terungkap!';
      activeObjective = 'Naiki Perahu Sandeq dan berlayarlah menuju laut lepas untuk menamatkan cerita.';
    }

    const stages = [
      { title: '1. Kumpulkan 7 Lembaran Naskah Lontaraq', desc: 'Temukan gulungan naskah di berbagai wilayah pulau untuk membaca petunjuk pusaka.', progress: `${lCount} / 7 Naskah`, done: lCount >= 7 },
      { title: '2. Temukan 7 Artefak Pusaka', desc: 'Gunakan petunjuk naskah untuk menemukan tujuh artefak dalam cerita fiksi permainan.', progress: `${aCount} / 7 Pusaka`, done: aCount >= 7 },
      { title: '3. Satukan Pusaka di Altar Istana Tua', desc: 'Letakkan seluruh artefak yang ditemukan pada altar.', progress: `${pCount} / 7 Terpasang`, done: solved }
    ];
    return { lCount, aCount, pCount, solved, activeTitle, activeObjective, stages };
  }
}
