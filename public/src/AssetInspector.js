import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export const ASSET_MANIFEST = [
  { id: 'karakter_anto', name: 'Karakter Anto', category: 'Character', path: './assets/characters/karakter%20anto.glb' },
  { id: 'rumah_boyang', name: 'Rumah Boyang Mandar', category: 'Building', path: './assets/buildings/rumah_boyang_mandar.glb' },
  { id: 'sandeq_boat', name: 'Perahu Sandeq', category: 'Vehicle', path: './assets/vehicles/sandeq_boat_mandar.glb' },
  { id: 'forest_tree', name: 'Pohon Hutan', category: 'Environment', path: './assets/environment/mandar_forest_tree.glb' },
  { id: 'banana_tree', name: 'Pohon Pisang', category: 'Environment', path: './assets/environment/mandar_banana_tree.glb' },
  { id: 'coconut_palm', name: 'Pohon Kelapa', category: 'Environment', path: './assets/environment/mandar_coconut_palm.glb' },
  { id: 'bamboo_cluster', name: 'Rumpun Bambu', category: 'Environment', path: './assets/environment/mandar_bamboo_cluster.glb' },
  { id: 'medicinal_plant', name: 'Tanaman Obat', category: 'Environment', path: './assets/environment/mandar_medicinal_plant.glb' },
  { id: 'tropical_fern', name: 'Pakis Tropis', category: 'Environment', path: './assets/environment/mandar_tropical_fern.glb' },
  { id: 'edible_plant', name: 'Tanaman Pangan', category: 'Environment', path: './assets/environment/mandar_edible_plant.glb' },
  { id: 'tropical_bushes', name: 'Semak Tropis', category: 'Environment', path: './assets/environment/mandar_tropical_bushes.glb' },
  { id: 'coastal_plant', name: 'Tanaman Pesisir', category: 'Environment', path: './assets/environment/mandar_coastal_plant.glb' },
  { id: 'wild_grass', name: 'Rumput Liar', category: 'Environment', path: './assets/environment/mandar_wild_grass.glb' }
];

export class AssetInspector {
  constructor() {
    this.loader = new GLTFLoader();

    // Dukungan Draco otomatis jika ada file GLB yang terkompresi
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.loader.setDRACOLoader(dracoLoader);
  }

  /**
   * Memuat GLB dan menganalisis isi internalnya
   */
  loadAndInspect(assetItem, onProgress = null) {
    return new Promise((resolve, reject) => {
      this.loader.load(
        assetItem.path,
        (gltf) => {
          const report = this.analyzeGLTF(assetItem, gltf);
          resolve({ gltf, report });
        },
        (xhr) => {
          if (onProgress && xhr.total > 0) {
            onProgress(Math.round((xhr.loaded / xhr.total) * 100));
          }
        },
        (error) => {
          reject(error);
        }
      );
    });
  }

  analyzeGLTF(assetItem, gltf) {
    const root = gltf.scene;
    let meshCount = 0;
    let skinnedMeshCount = 0;
    let triangleCount = 0;
    let boneCount = 0;
    const materials = new Set();
    const textures = new Set();

    root.traverse((obj) => {
      if (obj.isBone) boneCount++;

      if (obj.isMesh) {
        meshCount++;
        if (obj.isSkinnedMesh) skinnedMeshCount++;

        obj.castShadow = true;
        obj.receiveShadow = true;

        const geom = obj.geometry;
        if (geom) {
          if (geom.index) {
            triangleCount += geom.index.count / 3;
          } else if (geom.attributes.position) {
            triangleCount += geom.attributes.position.count / 3;
          }
        }

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
          if (!mat) return;
          materials.add(mat);
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'].forEach((key) => {
            if (mat[key]) textures.add(mat[key]);
          });
        });
      }
    });

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);

    const animations = (gltf.animations || []).map((clip) => ({
      name: clip.name || '(Tanpa Nama)',
      duration: Number(clip.duration.toFixed(2))
    }));

    return {
      id: assetItem.id,
      name: assetItem.name,
      path: assetItem.path,
      meshes: meshCount,
      skinnedMeshes: skinnedMeshCount,
      bones: boneCount,
      hasSkeleton: boneCount > 0 || skinnedMeshCount > 0,
      triangles: Math.round(triangleCount),
      materials: materials.size,
      textures: textures.size,
      dimensions: {
        width: Number(size.x.toFixed(2)),
        height: Number(size.y.toFixed(2)),
        depth: Number(size.z.toFixed(2))
      },
      animations
    };
  }
}
