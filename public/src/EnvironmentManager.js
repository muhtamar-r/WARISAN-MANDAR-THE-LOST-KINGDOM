import * as THREE from 'three';
import { WATER_LEVEL } from './WorldManager.js';

export class EnvironmentManager {
  constructor(scene) {
    this.scene = scene;

    this.timeOfDay = 9.5;
    this.daysSurvived = 1;
    this.timeSpeed = 0.0167;
    this.nightSpeedMultiplier = 1.5;
    this.weather = 'cerah';
    this.windStrength = 1.0;
    this.lastElapsedTime = 0;

    this.clouds = [];
    this.lightningTimer = 0;

    this.setupLighting();
    this.setupOcean();
    this.setupClouds();
    this.setupRain();
  }

  getWaveAmplitude() {
    // Amplitudo gelombang diperhalus agar tidak menyapu jauh ke atas pasir daratan
    return this.weather === 'badai' ? 0.36 : this.weather === 'hujan' ? 0.20 : 0.09;
  }

  getWaterHeightAt(x, z, elapsedTime = this.lastElapsedTime) {
    const waveAmp = this.getWaveAmplitude();
    const wy = Math.sin(x * 0.04 + elapsedTime * 1.6) * waveAmp +
               Math.cos(z * 0.035 + elapsedTime * 1.3) * waveAmp * 0.7;
    // Turunkan muka air dasar -0.18m agar garis pantai tetap kering dan realistis
    return (WATER_LEVEL - 0.18) + wy;
  }

  setupLighting() {
    this.scene.background = new THREE.Color(0x88c4e8);
    this.scene.fog = new THREE.FogExp2(0x88c4e8, 0.0028);

    this.hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x3b4d35, 0.8);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 2.2);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 155;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(9, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff5c0, fog: false })
    );
    this.scene.add(this.sunMesh);
  }

  setupOcean() {
    const oceanGeo = new THREE.PlaneGeometry(1400, 1400, 128, 128);
    oceanGeo.rotateX(-Math.PI / 2);

    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0e6e8c,
      roughness: 0.18,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88
    });

    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.position.y = WATER_LEVEL - 0.18;
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);
  }

  setupClouds() {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.0,
      transparent: true,
      opacity: 0.85
    });

    for (let i = 0; i < 22; i++) {
      const cloudGroup = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(8 + (p % 2) * 3, 1), cloudMat);
        puff.position.set((p - 1) * 7.5, (p % 2) * 2.2, ((p * 3) % 2) * 3);
        puff.scale.set(1.5, 0.55, 1.1);
        cloudGroup.add(puff);
      }
      cloudGroup.position.set(
        (Math.random() - 0.5) * 480,
        68 + Math.random() * 24,
        (Math.random() - 0.5) * 480
      );
      this.scene.add(cloudGroup);
      this.clouds.push({
        group: cloudGroup,
        speed: 1.2 + Math.random() * 1.5
      });
    }
  }

  setupRain() {
    const rainCount = 2600;
    const positions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 180;
      positions[i * 3 + 1] = Math.random() * 70;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const rainMat = new THREE.PointsMaterial({
      color: 0xc8e4f5,
      size: 0.35,
      transparent: true,
      opacity: 0.65
    });

    this.rainParticles = new THREE.Points(rainGeo, rainMat);
    this.rainParticles.visible = false;
    this.scene.add(this.rainParticles);
  }

  setWeather(weatherType) {
    this.weather = weatherType;
    this.rainParticles.visible = weatherType === 'hujan' || weatherType === 'badai';
    if (weatherType === 'cerah') this.windStrength = 0.9;
    else if (weatherType === 'mendung') this.windStrength = 1.4;
    else if (weatherType === 'hujan') this.windStrength = 2.0;
    else if (weatherType === 'badai') this.windStrength = 3.4;
  }

  getFormattedTime() {
    const hours = Math.floor(this.timeOfDay) % 24;
    const mins = Math.floor((this.timeOfDay % 1) * 60);
    return `Hari ${this.daysSurvived} • ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  update(delta, elapsedTime, cameraPos) {
    this.lastElapsedTime = elapsedTime;

    const isNight = this.timeOfDay >= 18.5 || this.timeOfDay < 5.5;
    const currentTimeSpeed = isNight ? this.timeSpeed * this.nightSpeedMultiplier : this.timeSpeed;
    const nextTime = this.timeOfDay + delta * currentTimeSpeed;
    if (nextTime >= 24) {
      this.daysSurvived += 1;
    }
    this.timeOfDay = nextTime % 24;

    const sunAngle = ((this.timeOfDay - 6) / 24) * Math.PI * 2;
    const sunDist = 210;
    const sunX = Math.cos(sunAngle) * sunDist;
    const sunY = Math.sin(sunAngle) * sunDist;
    const sunZ = -55;

    this.sunLight.position.set(sunX, Math.max(sunY, -30), sunZ);
    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunMesh.visible = sunY > -15 && this.weather !== 'badai';

    const dayFactor = THREE.MathUtils.clamp((Math.sin(sunAngle) + 0.15) / 1.15, 0, 1);
    const sunsetFactor = THREE.MathUtils.clamp(1 - Math.abs(Math.sin(sunAngle)) * 4.0, 0, 1);

    const nightSky = new THREE.Color(0x091322);
    const daySky = new THREE.Color(0x7cc0e8);
    const sunsetSky = new THREE.Color(0xe68854);
    const stormSky = new THREE.Color(0x2a3742);

    const skyColor = nightSky.clone().lerp(daySky, dayFactor);
    skyColor.lerp(sunsetSky, sunsetFactor * 0.65);

    if (this.weather === 'mendung') skyColor.lerp(stormSky, 0.45);
    else if (this.weather === 'hujan') skyColor.lerp(stormSky, 0.68);
    else if (this.weather === 'badai') skyColor.lerp(stormSky, 0.85);

    this.scene.background.copy(skyColor);
    this.scene.fog.color.copy(skyColor);

    const baseFog = this.weather === 'badai' ? 0.0075 : this.weather === 'hujan' ? 0.0052 : 0.0024;
    this.scene.fog.density = baseFog;

    const weatherDim = this.weather === 'badai' ? 0.35 : this.weather === 'hujan' ? 0.55 : this.weather === 'mendung' ? 0.72 : 1.0;
    this.sunLight.intensity = Math.max(0.15, dayFactor * 2.3 * weatherDim);
    this.hemiLight.intensity = Math.max(0.22, (0.35 + dayFactor * 0.6) * weatherDim);

    if (this.weather === 'badai') {
      this.lightningTimer -= delta;
      if (this.lightningTimer <= 0) {
        this.sunLight.intensity = 5.5;
        this.scene.background.setHex(0x9bb8cc);
        this.lightningTimer = 3.5 + Math.random() * 5.0;
      }
    }

    const oceanPos = this.oceanMesh.geometry.attributes.position;
    const waveAmp = this.getWaveAmplitude();
    for (let i = 0; i < oceanPos.count; i++) {
      const vx = oceanPos.getX(i);
      const vz = oceanPos.getZ(i);
      const wy = Math.sin(vx * 0.04 + elapsedTime * 1.6) * waveAmp +
                 Math.cos(vz * 0.035 + elapsedTime * 1.3) * waveAmp * 0.7;
      oceanPos.setY(i, wy);
    }
    oceanPos.needsUpdate = true;

    for (const c of this.clouds) {
      c.group.position.x += c.speed * this.windStrength * delta;
      if (c.group.position.x > 260) c.group.position.x = -260;
    }

    if (this.rainParticles.visible && cameraPos) {
      this.rainParticles.position.set(cameraPos.x, 0, cameraPos.z);
      const rPos = this.rainParticles.geometry.attributes.position;
      const fallSpeed = this.weather === 'badai' ? 52 : 34;
      for (let i = 0; i < rPos.count; i++) {
        let py = rPos.getY(i) - fallSpeed * delta;
        if (py < 0) py = 65;
        rPos.setY(i, py);
      }
      rPos.needsUpdate = true;
    }
  }
}