import * as THREE from 'three';

export class PlayerController {
  constructor(playerMesh, animController, options = {}) {
    this.player = playerMesh;
    this.anim = animController;

    // Pengaturan kecepatan & ketinggian permukaan air
    this.walkSpeed = options.walkSpeed ?? 4.0;
    this.runSpeed = options.runSpeed ?? 7.5;
    this.crouchSpeed = options.crouchSpeed ?? 2.0;
    this.swimSpeed = options.swimSpeed ?? 3.2;
    this.waterLevel = options.waterLevel ?? 0.0;
    this.getTerrainHeight = options.getTerrainHeight ?? (() => 0);

    // Status pemain
    this.keys = {};
    this.isCrouching = false;
    this.isGrounded = true;
    this.velocityY = 0;
    this.gravity = -22.0;
    this.jumpForce = 8.5;

    this._moveDir = new THREE.Vector3();
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys[code] = true;

      // Toggle jalan merunduk (C)
      if (code === 'KeyC') {
        this.isCrouching = !this.isCrouching;
      }

      // Lompat (Space) - hanya di darat
      if (code === 'Space' && this.isGrounded && !this._isInWater()) {
        this.isCrouching = false;
        this.isGrounded = false;
        this.velocityY = this.jumpForce;
        this.anim.playAction('jump');
      }

      // Mengambil item / resource (E)
      if (code === 'KeyE') {
        this.anim.playAction('collect');
      }

      // Memeriksa artefak / Lontaraq (F)
      if (code === 'KeyF') {
        this.anim.playAction('inspect');
      }

      // Memancing (G) -> lempar kail lalu otomatis masuk Fishing Idle
      if (code === 'KeyG') {
        this.anim.playAction('fishing_cast');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Aksi menebang & menombak dengan Mouse
    window.addEventListener('mousedown', (e) => {
      // Abaikan klik jika sedang membuka UI/menu
      if (e.target.tagName !== 'CANVAS') return;

      if (e.button === 0) {
        // Klik Kiri: Tebas mendatar (chop) atau tebas ke bawah jika tahan Shift (chop_down)
        if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) {
          this.anim.playAction('chop_down');
        } else {
          this.anim.playAction('chop');
        }
      } else if (e.button === 2) {
        // Klik Kanan: Tusuk tombak (spear_stab) atau lempar tombak jika tahan Shift (spear_throw)
        if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) {
          this.anim.playAction('spear_throw');
        } else {
          this.anim.playAction('spear_stab');
        }
      }
    });

    // Matikan menu klik kanan standar browser di atas kanvas game
    window.addEventListener('contextmenu', (e) => {
      if (e.target.tagName === 'CANVAS') e.preventDefault();
    });
  }

  _isInWater() {
    const groundY = this.getTerrainHeight(this.player.position.x, this.player.position.z);
    return groundY < this.waterLevel - 0.6;
  }

  update(delta, cameraYaw = 0) {
    // Hitung arah input WASD
    let forward = 0;
    let right = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) forward += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) forward -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) right += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) right -= 1;

    const isMoving = forward !== 0 || right !== 0;
    const isRunning = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && !this.isCrouching;
    const inWater = this._isInWater();

    // Batalkan pose memancing jika pemain mulai bergerak
    if (isMoving) {
      this.anim.cancelFishing();
    }

    // Tentukan kecepatan gerak
    let speed = this.walkSpeed;
    if (inWater) {
      speed = this.swimSpeed;
    } else if (this.isCrouching) {
      speed = this.crouchSpeed;
    } else if (isRunning) {
      speed = this.runSpeed;
    }

    // Gerakkan posisi & putar arah hadap karakter
    if (isMoving) {
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);

      this._moveDir.set(
        -forward * sin + right * cos,
        0,
        -forward * cos - right * sin
      ).normalize();

      this.player.position.x += this._moveDir.x * speed * delta;
      this.player.position.z += this._moveDir.z * speed * delta;

      // Putar karakter menghadap arah jalan dengan mulus
      const targetAngle = Math.atan2(this._moveDir.x, this._moveDir.z);
      const currentAngle = this.player.rotation.y;
      const diff = Math.atan2(Math.sin(targetAngle - currentAngle), Math.cos(targetAngle - currentAngle));
      this.player.rotation.y += diff * Math.min(1, delta * 12);
    }

    // Atur ketinggian Y (berenang vs daratan/lompat)
    const terrainY = this.getTerrainHeight(this.player.position.x, this.player.position.z);

    if (inWater) {
      this.isGrounded = false;
      this.velocityY = 0;
      const swimSurfaceY = this.waterLevel - 1.1;
      this.player.position.y = THREE.MathUtils.lerp(this.player.position.y, swimSurfaceY, delta * 6);
    } else {
      if (!this.isGrounded) {
        this.velocityY += this.gravity * delta;
        this.player.position.y += this.velocityY * delta;

        if (this.player.position.y <= terrainY) {
          this.player.position.y = terrainY;
          this.velocityY = 0;
          this.isGrounded = true;
        }
      } else {
        this.player.position.y = terrainY;
      }
    }

    // Pilih animasi gerakan sesuai kondisi saat ini
    if (inWater) {
      this.anim.play(isMoving ? 'swim' : 'tread_water');
    } else if (this.isGrounded) {
      if (!isMoving) {
        if (this.anim.currentState !== 'fishing_idle') {
          this.anim.play('idle');
        }
      } else if (this.isCrouching) {
        this.anim.play('crouch_walk');
      } else if (isRunning) {
        this.anim.play('run');
      } else {
        this.anim.play('walk');
      }
    }

    // Update frame animasi
    this.anim.update(delta);
  }
}