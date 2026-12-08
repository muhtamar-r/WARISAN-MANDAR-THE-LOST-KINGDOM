import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { BOYANG_POS } from './WorldManager.js';

const VEGETATION_CONFIG = [
  { id: 'coconut_palm', path: './assets/environment/mandar_coconut_palm.glb', targetHeight: 8.5, count: 65, biome: 'coast', trunkRadius: 0.48 },
  { id: 'coastal_plant', path: './assets/environment/mandar_coastal_plant.glb', targetHeight: 0.9, count: 85, biome: 'coast', trunkRadius: 0 },
  { id: 'forest_tree', path: './assets/environment/mandar_forest_tree.glb', targetHeight: 9.2, count: 140, biome: 'forest', trunkRadius: 0.56 },
  { id: 'banana_tree', path: './assets/environment/mandar_banana_tree.glb', targetHeight: 3.8, count: 48, biome: 'forest_low', trunkRadius: 0.36 },
  { id: 'bamboo_cluster', path: './assets/environment/mandar_bamboo_cluster.glb', targetHeight: 6.5, count: 55, biome: 'river', trunkRadius: 0.62 },
  { id: 'tropical_bushes', path: './assets/environment/mandar_tropical_bushes.glb', targetHeight: 1.4, count: 110, biome: 'inland', trunkRadius: 0 },
  { id: 'tropical_fern', path: './assets/environment/mandar_tropical_fern.glb', targetHeight: 0.95, count: 130, biome: 'forest', trunkRadius: 0 },
  { id: 'edible_plant', path: './assets/environment/mandar_edible_plant.glb', targetHeight: 0.9, count: 45, biome: 'inland', trunkRadius: 0 },
  { id: 'medicinal_plant', path: './assets/environment/mandar_medicinal_plant.glb', targetHeight: 0.85, count: 35, biome: 'forest', trunkRadius: 0 },
  { id: 'wild_grass', path: './assets/environment/mandar_wild_grass.glb', targetHeight: 0.65, count: 320, biome: 'grass', trunkRadius: 0 }
];

function seededRandom(seed) {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

export class VegetationManager {
  constructor(scene, worldManager) {
    this.scene = scene;
    this.world = worldManager;
    this.windUniforms = {
      uWindTime: { value: 0 },
      uWindStrength: { value: 1.0 }
    };

    this.loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(dracoLoader);
  }

  async loadAndScatterAll(onProgress) {
    let loaded = 0;

    for (const cfg of VEGETATION_CONFIG) {
      if (onProgress) {
        onProgress(`Menyebar vegetasi: ${cfg.id} (${loaded + 1}/${VEGETATION_CONFIG.length})...`);
      }

      try {
        const gltf = await new Promise((resolve, reject) => {
          this.loader.load(cfg.path, resolve, undefined, reject);
        });

        const placements = this.generateBiomePlacements(cfg, loaded * 1000 + 17);
        this.createInstancedFromGLTF(gltf.scene, placements, cfg.targetHeight, cfg.trunkRadius > 0);

        if (cfg.trunkRadius > 0) {
          for (const p of placements) {
            this.world.addCylinderCollider(
              p.x,
              p.z,
              cfg.trunkRadius * p.scaleVar,
              p.y - 0.5,
              p.y + cfg.targetHeight * p.scaleVar
            );
          }
        }
      } catch (err) {
        console.error(`Gagal memuat vegetasi ${cfg.path}:`, err);
      }

      loaded++;
    }
  }

  generateBiomePlacements(cfg, seedOffset) {
    const list = [];
    const maxAttempts = cfg.count * 12;

    for (let i = 0; i < maxAttempts && list.length < cfg.count; i++) {
      const s = seedOffset + i * 7;
      let x = (seededRandom(s) - 0.5) * 320;
      let z = (seededRandom(s + 1) - 0.5) * 320;

      if (cfg.biome === 'river') {
        z = -20 + seededRandom(s + 1) * 115;
        const riverCenterX = 16 + Math.sin(z * 0.055) * 11;
        const side = seededRandom(s + 2) > 0.5 ? 1 : -1;
        x = riverCenterX + side * (7.5 + seededRandom(s) * 11);
      }

      const y = this.world.getTerrainHeight(x, z);

      if (y < 0.65) continue;
      if (Math.hypot(x - BOYANG_POS.x, z - BOYANG_POS.z) < 15) continue;
      if (Math.hypot(x - 38, z + 76) < 14) continue;
      if (Math.hypot(x + 72, z + 56) < 10) continue;
      if (Math.hypot(x - 2, z - 108) < 9) continue;

      if (cfg.biome === 'coast' && (y < 0.7 || y > 3.2)) continue;
      if (cfg.biome === 'forest' && (y < 3.5 || y > 20)) continue;
      if (cfg.biome === 'forest_low' && (y < 2.4 || y > 10)) continue;
      if (cfg.biome === 'inland' && (y < 2.2 || y > 16)) continue;
      if (cfg.biome === 'grass' && (y < 1.8 || y > 17)) continue;
      if (cfg.biome === 'river' && (y < 0.8 || y > 7.5)) continue;

      const scaleVar = 0.78 + seededRandom(s + 3) * 0.45;
      const rotY = seededRandom(s + 4) * Math.PI * 2;
      list.push({ x, y, z, scaleVar, rotY });
    }

    return list;
  }

  createInstancedFromGLTF(rootScene, placements, targetHeight, alignToTrunkBase = false) {
    if (placements.length === 0) return;

    rootScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rootScene);
    const size = new THREE.Vector3();
    box.getSize(size);

    const autoScale = targetHeight / Math.max(size.y, 0.01);
    let anchorX = (box.min.x + box.max.x) * 0.5;
    let anchorZ = (box.min.z + box.max.z) * 0.5;

    if (alignToTrunkBase) {
      const baseThresholdY = box.min.y + size.y * 0.22;
      let sumX = 0;
      let sumZ = 0;
      let count = 0;
      const tmpV = new THREE.Vector3();

      rootScene.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry || !obj.geometry.attributes.position) return;
        const posAttr = obj.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          tmpV.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
          if (tmpV.y <= baseThresholdY) {
            sumX += tmpV.x;
            sumZ += tmpV.z;
            count++;
          }
        }
      });

      if (count > 0) {
        anchorX = sumX / count;
        anchorZ = sumZ / count;
      }
    }

    const shiftMatrix = new THREE.Matrix4().makeTranslation(-anchorX, -box.min.y, -anchorZ);
    const scaleMatrix = new THREE.Matrix4().makeScale(autoScale, autoScale, autoScale);

    const subMeshes = [];
    rootScene.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        subMeshes.push(obj);
      }
    });

    const dummy = new THREE.Object3D();
    const finalMat = new THREE.Matrix4();
    const baseYArray = new Float32Array(placements.length);
    for (let i = 0; i < placements.length; i++) {
      baseYArray[i] = placements[i].y;
    }

    subMeshes.forEach((mesh) => {
      const normalizedLocal = scaleMatrix.clone().multiply(shiftMatrix).multiply(mesh.matrixWorld);
      const geom = mesh.geometry.clone();
      geom.setAttribute('aBaseY', new THREE.InstancedBufferAttribute(baseYArray, 1));

      const sourceMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const windMats = sourceMats.map((m) => this.applyWindShader(m.clone()));
      const finalMaterial = Array.isArray(mesh.material) ? windMats : windMats[0];

      const instanced = new THREE.InstancedMesh(geom, finalMaterial, placements.length);
      instanced.castShadow = targetHeight > 1.5;
      instanced.receiveShadow = true;

      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        dummy.position.set(p.x, p.y - 0.08, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.setScalar(p.scaleVar);
        dummy.updateMatrix();

        finalMat.multiplyMatrices(dummy.matrix, normalizedLocal);
        instanced.setMatrixAt(i, finalMat);
      }

      instanced.instanceMatrix.needsUpdate = true;
      instanced.computeBoundingSphere();
      this.scene.add(instanced);
    });
  }

  applyWindShader(material) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this.windUniforms.uWindTime;
      shader.uniforms.uWindStrength = this.windUniforms.uWindStrength;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
        attribute float aBaseY;
        uniform float uWindTime;
        uniform float uWindStrength;`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 worldPosWind = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          worldPosWind = instanceMatrix * worldPosWind;
        #endif
        worldPosWind = modelMatrix * worldPosWind;
        float windH = clamp((worldPosWind.y - aBaseY) * 0.25, 0.0, 2.2);
        float windPhase = uWindTime * 1.8 + worldPosWind.x * 0.3 + worldPosWind.z * 0.3;
        worldPosWind.x += sin(windPhase) * uWindStrength * windH * 0.14;
        worldPosWind.z += cos(windPhase * 0.85) * uWindStrength * windH * 0.09;
        vec4 mvPosition = viewMatrix * worldPosWind;
        gl_Position = projectionMatrix * mvPosition;`
      );
    };
    return material;
  }

  update(delta, windStrength = 1.0) {
    this.windUniforms.uWindTime.value += delta * (0.8 + windStrength * 0.6);
    this.windUniforms.uWindStrength.value = windStrength;
  }
}
