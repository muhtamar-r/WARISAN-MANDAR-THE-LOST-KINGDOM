import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export const WATER_LEVEL = 0.0;

// Koordinat resmi Rumah Boyang Mandar di Lembang Tua (lahan datar & bebas batu)
export const BOYANG_POS = { x: 68, z: 14 };

export const REGIONS = [
  { id: 'pantai_terdampar', name: '1. Pantai Terdampar', x: 0, z: 108, desc: 'Pantai berpasir tempat perahu terdampar setelah badai.' },
  { id: 'hutan_lemo', name: '2. Hutan Lemo', x: -58, z: 32, desc: 'Hutan tropis lebat kaya kayu, buah, dan tanaman obat.' },
  { id: 'sungai_mapilli', name: '3. Sungai Mapilli', x: 18, z: 36, desc: 'Aliran sungai jernih dikelilingi rumpun bambu.' },
  { id: 'lembang_tua', name: '4. Lembang Tua', x: BOYANG_POS.x, z: BOYANG_POS.z, desc: 'Pemukiman tua dengan Rumah Boyang tradisional Mandar.' },
  { id: 'tanjung_sandeq', name: '5. Tanjung Sandeq', x: 112, z: 34, desc: 'Tanjung berangin tempat berlabuhnya perahu Sandeq.' },
  { id: 'goa_pitu', name: '6. Goa Pitu', x: -72, z: -56, desc: 'Tebing berbatu dengan mulut gua kuno yang misterius.' },
  { id: 'bukit_tammajarra', name: '7. Bukit Tammajarra', x: -8, z: -52, desc: 'Perbukitan tinggi dengan panorama seluruh pulau.' },
  { id: 'istana_tua', name: '8. Istana Tua', x: 38, z: -76, desc: 'Reruntuhan istana kerajaan fiktif Tammajarra.' },
  { id: 'pulau_kecil', name: '9. Pulau Kecil di Laut', x: -138, z: 122, desc: 'Pulau kecil terpisah di seberang lautan.' }
];

function hash2D(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uz = fz * fz * (3.0 - 2.0 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves = 4) {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amp * (valueNoise(x * freq, z * freq) * 2 - 1);
    freq *= 2.05;
    amp *= 0.5;
  }
  return value;
}

export class WorldManager {
  constructor(scene) {
    this.scene = scene;
    this.terrainSize = 440;
    this.terrainSegments = 180;
    this.sailableBoat = null;

    this.colliders = [];
    this.walkablePlatforms = [];
    this.boyangMesh = null;
    this.boyangBounds = null;
    this.raycaster = new THREE.Raycaster();

    this.loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(dracoLoader);
  }

  addCylinderCollider(x, z, radius, minY = -20, maxY = 60, extra = {}) {
    this.colliders.push({
      type: 'cylinder',
      x,
      z,
      radius,
      minY,
      maxY,
      ...extra
    });
  }

  addBoxCollider(x, z, halfW, halfD, rotY = 0, minY = -20, maxY = 60, extra = {}) {
    this.colliders.push({
      type: 'box',
      x,
      z,
      halfW,
      halfD,
      rotY,
      cos: Math.cos(-rotY),
      sin: Math.sin(-rotY),
      minY,
      maxY,
      ...extra
    });
  }

  addWalkablePlatform(x, z, halfW, halfD, rotY, topY) {
    this.walkablePlatforms.push({
      x,
      z,
      halfW,
      halfD,
      rotY,
      cos: Math.cos(-rotY),
      sin: Math.sin(-rotY),
      topY
    });
  }

  /**
   * Menghitung ketinggian pijakan aktual menggunakan 5 titik telapak kaki
   * agar Anto mulus menaiki anak tangga terbuka Rumah Boyang Mandar
   */
  getWalkableHeight(x, z, currentY = 0) {
    let surfaceY = this.getTerrainHeight(x, z);

    // 1. Cek platform datar (Istana Tua & Pondok Pelindung)
    for (const p of this.walkablePlatforms) {
      const dx = x - p.x;
      const dz = z - p.z;
      const localX = dx * p.cos - dz * p.sin;
      const localZ = dx * p.sin + dz * p.cos;
      if (Math.abs(localX) <= p.halfW && Math.abs(localZ) <= p.halfD) {
        if (p.topY <= currentY + 0.85 && p.topY > surfaceY) {
          surfaceY = p.topY;
        }
      }
    }

    // 2. Cek anak tangga & lantai panggung Rumah Boyang Mandar dengan 5 titik kaki
    if (this.boyangMesh && this.boyangBounds) {
      if (
        x >= this.boyangBounds.min.x - 1.5 &&
        x <= this.boyangBounds.max.x + 1.5 &&
        z >= this.boyangBounds.min.z - 1.5 &&
        z <= this.boyangBounds.max.z + 1.5
      ) {
        const footOffsets = [
          [0, 0],
          [0.22, 0],
          [-0.22, 0],
          [0, 0.22],
          [0, -0.22]
        ];
        const rayOriginY = currentY + 0.88;
        const maxStepUp = currentY + 0.58;

        for (const [ox, oz] of footOffsets) {
          this.raycaster.set(
            new THREE.Vector3(x + ox, rayOriginY, z + oz),
            new THREE.Vector3(0, -1, 0)
          );
          this.raycaster.far = 3.6;

          const hits = this.raycaster.intersectObject(this.boyangMesh, true);
          for (const hit of hits) {
            // Pastikan permukaan cukup datar untuk dipijak (bukan sisi dinding tegak)
            const normalY = hit.face ? Math.abs(hit.face.normal.y) : 1;
            if (normalY >= 0.45 && hit.point.y <= maxStepUp && hit.point.y > surfaceY) {
              surfaceY = hit.point.y;
              break;
            }
          }
        }
      }
    }

    return surfaceY;
  }

  /**
   * Mendorong karakter keluar dari seluruh objek padat (batu, pohon, perahu, pagar, dinding rumah)
   */
  resolveHorizontalCollisions(pos, playerRadius = 0.48, playerHeight = 1.75) {
    const footClearanceY = pos.y + 0.36;
    const headY = pos.y + playerHeight;

    for (let iter = 0; iter < 3; iter++) {
      // 1. Cek seluruh collider objek statis & bangunan pemain
      for (const col of this.colliders) {
        if (col.nodeRef && col.nodeRef.mesh && !col.nodeRef.mesh.visible) continue;
        if (headY < col.minY || footClearanceY > col.maxY) continue;

        if (col.type === 'cylinder') {
          const dx = pos.x - col.x;
          const dz = pos.z - col.z;
          const minDist = playerRadius + col.radius;
          const distSq = dx * dx + dz * dz;

          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const overlap = minDist - dist;
              pos.x += (dx / dist) * overlap;
              pos.z += (dz / dist) * overlap;
            } else {
              pos.x += minDist;
            }
          }
        } else if (col.type === 'box') {
          this._resolveSingleBox(pos, col.x, col.z, col.halfW, col.halfD, col.rotY, playerRadius);
        }
      }

      // 2. Collider lambung Perahu Sandeq di Tanjung Sandeq (saat sedang tidak dinaiki)
      if (this.sailableBoat) {
        const bx = this.sailableBoat.position.x;
        const bz = this.sailableBoat.position.z;
        const by = this.sailableBoat.position.y;
        if (headY >= by - 0.5 && footClearanceY <= by + 2.2) {
          this._resolveSingleBox(pos, bx, bz, 1.05, 3.35, this.sailableBoat.rotation.y, playerRadius);
        }
      }

      // 3. Deteksi dinding & tiang Rumah Boyang Mandar pada ketinggian pinggang (0.85m) & bahu (1.38m)
      // Radius 0.24m (lebar bahu 48cm) agar Anto tidak tembus dinding tapi muat melewati pintu masuk!
      if (this.boyangMesh && this.boyangBounds) {
        if (
          pos.x >= this.boyangBounds.min.x - 1.0 &&
          pos.x <= this.boyangBounds.max.x + 1.0 &&
          pos.z >= this.boyangBounds.min.z - 1.0 &&
          pos.z <= this.boyangBounds.max.z + 1.0
        ) {
          const wallBodyRadius = 0.24;
          const checkHeights = [pos.y + 0.85, pos.y + 1.38];
          const dirs = [
            [1, 0], [-1, 0], [0, 1], [0, -1],
            [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]
          ];

          for (const checkY of checkHeights) {
            const origin = new THREE.Vector3(pos.x, checkY, pos.z);
            for (const [rx, rz] of dirs) {
              this.raycaster.set(origin, new THREE.Vector3(rx, 0, rz));
              this.raycaster.far = wallBodyRadius;
              const hits = this.raycaster.intersectObject(this.boyangMesh, true);
              if (hits.length > 0) {
                const hit = hits[0];
                const normalY = hit.face ? Math.abs(hit.face.normal.y) : 0;
                if (normalY < 0.65) {
                  const overlap = wallBodyRadius - hit.distance;
                  if (overlap > 0) {
                    pos.x -= rx * overlap;
                    pos.z -= rz * overlap;
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  _resolveSingleBox(pos, bx, bz, halfW, halfD, rotY, playerRadius) {
    const cos = Math.cos(-rotY);
    const sin = Math.sin(-rotY);
    const dx = pos.x - bx;
    const dz = pos.z - bz;
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    const clampedX = THREE.MathUtils.clamp(localX, -halfW, halfW);
    const clampedZ = THREE.MathUtils.clamp(localZ, -halfD, halfD);

    const diffX = localX - clampedX;
    const diffZ = localZ - clampedZ;
    const distSq = diffX * diffX + diffZ * diffZ;

    if (distSq < playerRadius * playerRadius) {
      let pushLocalX = 0;
      let pushLocalZ = 0;

      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const overlap = playerRadius - dist;
        pushLocalX = (diffX / dist) * overlap;
        pushLocalZ = (diffZ / dist) * overlap;
      } else {
        const penX = halfW - Math.abs(localX);
        const penZ = halfD - Math.abs(localZ);
        if (penX < penZ) {
          pushLocalX = (localX >= 0 ? 1 : -1) * (penX + playerRadius);
        } else {
          pushLocalZ = (localZ >= 0 ? 1 : -1) * (penZ + playerRadius);
        }
      }

      const invCos = cos;
      const invSin = -sin;
      pos.x += pushLocalX * invCos - pushLocalZ * invSin;
      pos.z += pushLocalX * invSin + pushLocalZ * invCos;
    }
  }

  getTerrainHeight(x, z) {
    const dx = x * 0.92;
    const dz = z * 0.96;
    const distMain = Math.sqrt(dx * dx + dz * dz);
    const angle = Math.atan2(z, x);

    const tanjungBonus = Math.exp(-Math.pow((x - 108) / 36, 2) - Math.pow((z - 34) / 26, 2)) * 22;
    const coastNoise = fbm(Math.cos(angle) * 1.6 + 3.1, Math.sin(angle) * 1.6 + 7.4, 3) * 18;
    const islandRadius = 118 + coastNoise + tanjungBonus;

    let h = 0;
    if (distMain < islandRadius + 28) {
      const t = Math.max(0, 1 - distMain / islandRadius);
      h = Math.pow(t, 0.72) * 11.5 - 3.2;
      h += fbm(x * 0.022, z * 0.022, 4) * 3.8 * Math.min(1, t * 2.2);
    } else {
      h = -6.5;
    }

    const bukitDistSq = Math.pow((x + 8) / 42, 2) + Math.pow((z + 52) / 36, 2);
    h += Math.exp(-bukitDistSq) * 20.5;

    const istanaDistSq = Math.pow((x - 38) / 28, 2) + Math.pow((z + 76) / 26, 2);
    h += Math.exp(-istanaDistSq) * 14.0;

    const goaDistSq = Math.pow((x + 72) / 26, 2) + Math.pow((z + 56) / 24, 2);
    h += Math.exp(-goaDistSq) * 13.5;

    const lembangBlend = Math.exp(
      -(Math.pow((x - BOYANG_POS.x) / 26, 2) + Math.pow((z - BOYANG_POS.z) / 26, 2))
    );
    h = THREE.MathUtils.lerp(h, 4.8, lembangBlend * 0.92);

    const pantaiBlend = Math.exp(-(Math.pow(x / 32, 2) + Math.pow((z - 108) / 22, 2)));
    h = THREE.MathUtils.lerp(h, 1.35, pantaiBlend * 0.65);

    if (z > -32 && z < 112) {
      const riverCenterX = 16 + Math.sin(z * 0.055) * 11;
      const distToRiver = Math.abs(x - riverCenterX);
      const riverWidth = 8.5 + (z + 32) * 0.03;
      if (distToRiver < riverWidth * 2.2) {
        const riverFactor = Math.exp(-Math.pow(distToRiver / riverWidth, 2));
        h -= riverFactor * 6.8;
      }
    }

    const distSmall = Math.sqrt(Math.pow(x + 138, 2) + Math.pow(z - 122, 2));
    if (distSmall < 38) {
      const ts = Math.max(0, 1 - distSmall / 28);
      const smallH = Math.pow(ts, 0.75) * 7.8 - 2.5 + fbm(x * 0.05, z * 0.05, 2) * 1.2;
      h = Math.max(h, smallH);
    }

    return h;
  }

  getRegionAt(x, z) {
    if (Math.hypot(x, z) > 195) {
      return {
        id: 'laut_lepas',
        name: '🌊 Laut Lepas Mandar',
        x,
        z,
        desc: 'Perairan dalam berangin kencang di luar gugusan pulau.'
      };
    }

    let nearest = REGIONS[0];
    let minDist = Infinity;
    for (const r of REGIONS) {
      const d = Math.hypot(x - r.x, z - r.z);
      if (d < minDist) {
        minDist = d;
        nearest = r;
      }
    }
    return nearest;
  }

  buildTerrain() {
    const geom = new THREE.PlaneGeometry(
      this.terrainSize,
      this.terrainSize,
      this.terrainSegments,
      this.terrainSegments
    );
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const colDeepSand = new THREE.Color(0x9e8c68);
    const colSand = new THREE.Color(0xdcc796);
    const colGrass = new THREE.Color(0x4c7c3e);
    const colLushForest = new THREE.Color(0x2f592c);
    const colRock = new THREE.Color(0x6c6e68);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getTerrainHeight(x, z);
      pos.setY(i, y);

      const hRight = this.getTerrainHeight(x + 2, z);
      const hFwd = this.getTerrainHeight(x, z + 2);
      const slope = Math.hypot(hRight - y, hFwd - y) / 2;

      if (y < 0.2) {
        tmpColor.copy(colDeepSand);
      } else if (y < 2.2) {
        tmpColor.copy(colSand).lerp(colGrass, THREE.MathUtils.clamp((y - 1.1) / 1.1, 0, 1));
      } else if (slope > 0.58 || y > 21) {
        tmpColor.copy(colRock);
      } else if (y > 7.5) {
        tmpColor.copy(colLushForest);
      } else {
        const n = (fbm(x * 0.04, z * 0.04, 2) + 1) * 0.5;
        tmpColor.copy(colGrass).lerp(colLushForest, n * 0.65);
      }

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02
    });

    this.terrainMesh = new THREE.Mesh(geom, mat);
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.name = 'PulauUtamaTerrain';
    this.scene.add(this.terrainMesh);
  }

  async loadLandmarks(onStatus) {
    if (onStatus) onStatus('Memuat Rumah Boyang Mandar (Lembang Tua)...');
    try {
      const boyangGLTF = await this.loadGLB('./assets/buildings/rumah_boyang_mandar.glb');
      const rumahUtama = boyangGLTF.scene;
      this.normalizeAndPlace(rumahUtama, BOYANG_POS.x, BOYANG_POS.z, 9.5, -Math.PI * 0.35);

      rumahUtama.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            m.side = THREE.DoubleSide;
          });
        }
      });

      this.scene.add(rumahUtama);
      rumahUtama.updateMatrixWorld(true);
      this.boyangMesh = rumahUtama;
      this.boyangBounds = new THREE.Box3().setFromObject(rumahUtama);
    } catch (err) {
      console.error('Gagal memuat rumah_boyang_mandar.glb:', err);
    }

    if (onStatus) onStatus('Memuat Perahu Sandeq (Pantai Terdampar & Tanjung Sandeq)...');
    try {
      const sandeqGLTF = await this.loadGLB('./assets/vehicles/sandeq_boat_mandar.glb');

      const sandeqStranded = sandeqGLTF.scene;
      const strandedRotY = Math.PI * 0.22;
      this.normalizeAndPlace(sandeqStranded, -6, 114, 7.2, strandedRotY);
      sandeqStranded.rotation.z = 0.16;
      sandeqStranded.rotation.x = -0.05;
      this.scene.add(sandeqStranded);

      const strandedGroundY = this.getTerrainHeight(-6, 114);
      this.addBoxCollider(-6, 114, 1.15, 3.45, strandedRotY, strandedGroundY - 0.5, strandedGroundY + 2.5);

      const sandeqFloating = sandeqGLTF.scene.clone(true);
      this.normalizeAndPlace(sandeqFloating, 134, 38, 7.2, Math.PI * 0.75, WATER_LEVEL - 0.15);
      this.scene.add(sandeqFloating);
      this.sailableBoat = sandeqFloating;
    } catch (err) {
      console.error('Gagal memuat sandeq_boat_mandar.glb:', err);
    }

    this.buildProceduralRocks();
    this.buildIstanaTuaPlaceholder();
    this.buildGoaPituPlaceholder();
  }

  loadGLB(path) {
    return new Promise((resolve, reject) => {
      this.loader.load(path, resolve, undefined, reject);
    });
  }

  normalizeAndPlace(model, x, z, targetHeight, rotationY = 0, forcedY = null) {
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const scale = targetHeight / Math.max(size.y, 0.01);
    model.scale.setScalar(scale);

    model.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    const groundY = forcedY !== null ? forcedY : this.getTerrainHeight(x, z);
    model.position.set(
      x - scaledCenter.x + model.position.x,
      groundY - scaledBox.min.y + model.position.y,
      z - scaledCenter.z + model.position.z
    );
    model.rotation.y = rotationY;
  }

  buildProceduralRocks() {
    const rockGeo = new THREE.DodecahedronGeometry(1, 1);
    const pos = rockGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.82 + hash2D(vx * 11.3 + vy * 5.7, vz * 9.1) * 0.34;
      pos.setXYZ(i, vx * n, vy * n * 0.75, vz * n);
    }
    rockGeo.computeVertexNormals();

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x6b6f6a,
      roughness: 0.95,
      flatShading: true
    });

    const rockCount = 110;
    const rockInstanced = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rockInstanced.castShadow = true;
    rockInstanced.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    for (let attempt = 0; attempt < 550 && placed < rockCount; attempt++) {
      const rx = (hash2D(attempt * 3.1, 1.7) - 0.5) * 320;
      const rz = (hash2D(2.9, attempt * 4.3) - 0.5) * 320;
      const ry = this.getTerrainHeight(rx, rz);
      if (ry < 0.3) continue;

      if (Math.hypot(rx - BOYANG_POS.x, rz - BOYANG_POS.z) < 18) continue;
      if (Math.hypot(rx - 38, rz + 76) < 16) continue;
      if (Math.hypot(rx + 72, rz + 56) < 12) continue;
      if (Math.hypot(rx - 2, rz - 108) < 14) continue;
      if (Math.hypot(rx + 6, rz - 114) < 12) continue;

      const s = 0.7 + hash2D(attempt, attempt * 2.1) * 2.4;
      dummy.position.set(rx, ry + s * 0.25, rz);
      dummy.rotation.set(
        hash2D(attempt, 1) * Math.PI,
        hash2D(attempt, 2) * Math.PI,
        hash2D(attempt, 3) * Math.PI
      );
      dummy.scale.set(s * 1.2, s * 0.85, s);
      dummy.updateMatrix();
      rockInstanced.setMatrixAt(placed++, dummy.matrix);

      // Radius collider diperbesar agar sesuai penuh dengan lebar visual batu
      this.addCylinderCollider(rx, rz, s * 1.25, ry - 0.5, ry + s * 1.6);
    }

    rockInstanced.count = placed;
    rockInstanced.instanceMatrix.needsUpdate = true;
    this.scene.add(rockInstanced);
  }

  buildIstanaTuaPlaceholder() {
    const group = new THREE.Group();
    const cx = 38;
    const cz = -76;
    const cy = this.getTerrainHeight(cx, cz);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x7d7a6e, roughness: 0.92 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x4b5e43, roughness: 0.95 });

    const base1 = new THREE.Mesh(new THREE.BoxGeometry(20, 1.4, 20), stoneMat);
    base1.position.set(0, 0.4, 0);
    base1.receiveShadow = true;
    base1.castShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 14), mossMat);
    base2.position.set(0, 1.5, 0);
    base2.receiveShadow = true;
    base2.castShadow = true;
    group.add(base2);

    const base1TopY = cy - 0.6 + 0.4 + 0.7;
    const base2TopY = cy - 0.6 + 1.5 + 0.5;
    this.addWalkablePlatform(cx, cz, 10.0, 10.0, 0, base1TopY);
    this.addWalkablePlatform(cx, cz, 7.0, 7.0, 0, base2TopY);

    const pillarPositions = [
      [-5.5, -5.5, 6.2], [5.5, -5.5, 4.8], [-5.5, 5.5, 5.5], [5.5, 5.5, 3.6],
      [-5.5, 0, 5.9], [5.5, 0, 4.2], [0, -5.5, 6.6], [0, 5.5, 2.5]
    ];
    pillarPositions.forEach(([px, pz, ph]) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, ph, 8), stoneMat);
      pillar.position.set(px, 2.0 + ph / 2, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      group.add(pillar);

      this.addCylinderCollider(cx + px, cz + pz, 0.78, base2TopY, base2TopY + ph);
    });

    const altar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 2.6), stoneMat);
    altar.position.set(0, 2.7, 0);
    altar.castShadow = true;
    altar.receiveShadow = true;
    group.add(altar);
    this.addBoxCollider(cx, cz, 1.4, 1.4, 0, base2TopY, base2TopY + 1.5);

    group.position.set(cx, cy - 0.6, cz);
    this.scene.add(group);
  }

  buildGoaPituPlaceholder() {
    const group = new THREE.Group();
    const cx = -72;
    const cz = -56;
    const cy = this.getTerrainHeight(cx, cz);
    const rotY = Math.PI * 0.25;

    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x565a55, roughness: 0.95, flatShading: true });
    const darkMat = new THREE.MeshBasicMaterial({ color: 0x090c0e });

    const archLeft = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), cliffMat);
    archLeft.position.set(-3.8, 2.5, 0);
    archLeft.scale.set(1.1, 1.5, 1.2);
    archLeft.castShadow = true;
    group.add(archLeft);

    const archRight = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), cliffMat);
    archRight.position.set(3.8, 2.5, 0);
    archRight.scale.set(1.1, 1.5, 1.2);
    archRight.castShadow = true;
    group.add(archRight);

    const archTop = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 1), cliffMat);
    archTop.position.set(0, 6.2, -0.5);
    archTop.scale.set(1.6, 0.9, 1.3);
    archTop.castShadow = true;
    group.add(archTop);

    const caveHole = new THREE.Mesh(new THREE.CircleGeometry(3.3, 12), darkMat);
    caveHole.position.set(0, 2.4, 0.6);
    group.add(caveHole);

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    this.addCylinderCollider(cx - 3.8 * cosR, cz + 3.8 * sinR, 3.3, cy - 1, cy + 7);
    this.addCylinderCollider(cx + 3.8 * cosR, cz - 3.8 * sinR, 3.3, cy - 1, cy + 7);

    group.position.set(cx, cy - 1.2, cz);
    group.rotation.y = rotY;
    this.scene.add(group);
  }

  update() {}
}
