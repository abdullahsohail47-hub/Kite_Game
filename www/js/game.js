/**
 * game.js
 * Main game loop, camera zoom, touch/mouse/keyboard controls,
 * AI kite spawning, Pecha (string-crossing) combat, and level progression.
 */

import { createEnvironment } from './environment.js';
import { KiteEntity, KITE_SKINS } from './kite.js';
import { HandsOverlay } from './hands.js';
import { SoundManager } from './audio.js';

const LEVELS = [
    { level: 1, target: 5, aiCount: 4, aiAggro: 0.45 },
    { level: 2, target: 8, aiCount: 5, aiAggro: 0.65 },
    { level: 3, target: 12, aiCount: 6, aiAggro: 0.85 }
];

class BasantGame {
    constructor() {
        this.canvas3d = document.getElementById('game-canvas');
        this.handsCanvas = document.getElementById('hands-canvas');
        this.handsOverlay = new HandsOverlay(this.handsCanvas);
        this.sound = new SoundManager();

        // UI Elements
        this.cropCountEl = document.getElementById('crop-count');
        this.targetCountEl = document.getElementById('target-count');
        this.livesCountEl = document.getElementById('lives-count');
        this.levelBadgeEl = document.getElementById('level-badge');
        this.zoomBtn = document.getElementById('zoom-btn');
        this.muteBtn = document.getElementById('mute-btn');
        this.backBtn = document.getElementById('back-btn');
        this.pechaBarWrap = document.getElementById('pecha-bar-wrap');
        this.pechaBarFill = document.getElementById('pecha-bar-fill');
        this.boKataBanner = document.getElementById('bo-kata-banner');

        this.howToModal = document.getElementById('howto-modal');
        this.resultModal = document.getElementById('result-modal');
        this.resultTitle = document.getElementById('result-title');
        this.resultDesc = document.getElementById('result-desc');
        this.resultBtn = document.getElementById('result-btn');
        this.skinPickerEl = document.getElementById('skin-picker');

        // Game state
        this.isPlaying = false;
        this.isZoomed = false;
        this.currentLevelIdx = 0;
        this.selectedSkinIdx = 0;
        this.crops = 0;
        this.lives = 3;
        this.aiKites = [];
        this.playerKite = null;
        this.activePecha = null; // { aiKite, progress, sparkTimer }

        // Input state
        this.input = { pull: 0, send: 0, steerX: 0, steerY: 0 };
        this.keys = {};
        this.pointer = { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0 };

        this._initThree();
        this._initUI();
        this._initControls();
        this._resize();
        window.addEventListener('resize', () => this._resize());

        this.lastTime = performance.now();
        requestAnimationFrame((t) => this._loop(t));
    }

    _initThree() {
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 450);
        this.camera.position.set(0, 0.2, 0.5);
        this.camera.lookAt(0, 8, -35);

        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas3d, antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        this.env = createEnvironment(this.scene);
    }

    _initUI() {
        // Render kite skin selector in How-To / Start modal
        KITE_SKINS.forEach((skin, idx) => {
            const btn = document.createElement('button');
            btn.className = 'skin-chip' + (idx === 0 ? ' active' : '');
            btn.style.background = `linear-gradient(135deg, ${skin.primary} 50%, ${skin.secondary} 50%)`;
            btn.title = skin.name;
            btn.addEventListener('click', () => {
                document.querySelectorAll('.skin-chip').forEach(c => c.classList.remove('active'));
                btn.classList.add('active');
                this.selectedSkinIdx = idx;
                if (this.playerKite) {
                    this.playerKite.dispose();
                    this.playerKite = new KiteEntity(this.scene, KITE_SKINS[idx], true);
                }
            });
            this.skinPickerEl.appendChild(btn);
        });

        document.getElementById('howto-ok-btn').addEventListener('click', () => {
            this.sound.init();
            this.sound.resume();
            this.howToModal.classList.add('hidden');
            this.startLevel(this.currentLevelIdx);
        });

        this.zoomBtn.addEventListener('click', () => {
            this.isZoomed = !this.isZoomed;
            this.zoomBtn.classList.toggle('active', this.isZoomed);
        });

        this.muteBtn.addEventListener('click', () => {
            this.sound.init();
            const muted = this.sound.toggleMute();
            this.muteBtn.textContent = muted ? '🔇' : '🔊';
        });

        this.backBtn.addEventListener('click', () => {
            this.isPlaying = false;
            this.howToModal.classList.remove('hidden');
        });

        this.resultBtn.addEventListener('click', () => {
            this.resultModal.classList.add('hidden');
            if (this.crops >= LEVELS[this.currentLevelIdx].target) {
                this.currentLevelIdx = (this.currentLevelIdx + 1) % LEVELS.length;
            }
            this.startLevel(this.currentLevelIdx);
        });
    }

    _initControls() {
        // Keyboard controls (PC)
        window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
        window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

        // Touch / Mouse controls on canvas
        const targetEl = this.handsCanvas;
        const onStart = (x, y) => {
            this.sound.init();
            this.sound.resume();
            this.pointer.active = true;
            this.pointer.startX = x;
            this.pointer.startY = y;
            this.pointer.lastX = x;
            this.pointer.lastY = y;
        };

        const onMove = (x, y) => {
            if (!this.pointer.active) return;
            const dx = (x - this.pointer.lastX) / Math.max(window.innerWidth * 0.12, 40);
            const totalDy = (y - this.pointer.startY) / Math.max(window.innerHeight * 0.15, 50);

            this.input.steerX = THREE.MathUtils.clamp(this.input.steerX + dx * 1.4, -1, 1);

            if (totalDy > 0.2) {
                // Swiping Down -> Pull Line
                this.input.pull = THREE.MathUtils.clamp(totalDy, 0, 1);
                this.input.send = 0;
            } else if (totalDy < -0.2) {
                // Swiping Up -> Send Line
                this.input.send = THREE.MathUtils.clamp(-totalDy, 0, 1);
                this.input.pull = 0;
            } else {
                this.input.pull = 0;
                this.input.send = 0;
            }

            this.pointer.lastX = x;
            this.pointer.lastY = y;
        };

        const onEnd = () => {
            this.pointer.active = false;
            this.input.pull = 0;
            this.input.send = 0;
        };

        targetEl.addEventListener('mousedown', (e) => onStart(e.clientX, e.clientY));
        window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
        window.addEventListener('mouseup', onEnd);

        targetEl.addEventListener('touchstart', (e) => {
            if (e.touches.length > 0) {
                onStart(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });
        targetEl.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0) {
                onMove(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { passive: true });
        targetEl.addEventListener('touchend', onEnd);
    }

    startLevel(levelIdx) {
        const cfg = LEVELS[levelIdx];
        this.crops = 0;
        this.lives = 3;
        this.activePecha = null;
        this.pechaBarWrap.classList.add('hidden');

        // Clear old kites
        if (this.playerKite) this.playerKite.dispose();
        this.aiKites.forEach(k => k.dispose());
        this.aiKites = [];

        this.playerKite = new KiteEntity(this.scene, KITE_SKINS[this.selectedSkinIdx], true);

        for (let i = 0; i < cfg.aiCount; i++) {
            this._spawnAIKite(cfg.aiAggro);
        }

        this._updateHUD();
        this.isPlaying = true;
    }

    _spawnAIKite(aggro) {
        const flyers = this.env.npcFlyers;
        const anchor = flyers.length > 0
            ? flyers[Math.floor(Math.random() * flyers.length)].anchorPos
            : new THREE.Vector3((Math.random() - 0.5) * 30, 0, -25);
        const skin = KITE_SKINS[Math.floor(Math.random() * KITE_SKINS.length)];
        const ai = new KiteEntity(this.scene, skin, false, anchor);
        ai.aiAggro = aggro;
        this.aiKites.push(ai);
    }

    _updateHUD() {
        const cfg = LEVELS[this.currentLevelIdx];
        this.cropCountEl.textContent = this.crops;
        this.targetCountEl.textContent = `TARGET ${cfg.target}`;
        this.livesCountEl.textContent = '🪁'.repeat(Math.max(0, this.lives));
        this.levelBadgeEl.textContent = `LVL ${cfg.level}`;
    }

    _resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        this.handsOverlay.resize(w, h);
    }

    _readKeyboardInput(dt) {
        let kbSteer = 0;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) kbSteer -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) kbSteer += 1;

        if (kbSteer !== 0) {
            this.input.steerX = THREE.MathUtils.lerp(this.input.steerX, kbSteer, dt * 8);
        } else if (!this.pointer.active) {
            this.input.steerX = THREE.MathUtils.lerp(this.input.steerX, 0, dt * 4);
        }

        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            this.input.pull = 1;
            this.input.send = 0;
        } else if (this.keys['ArrowUp'] || this.keys['KeyW']) {
            this.input.send = 1;
            this.input.pull = 0;
        } else if (!this.pointer.active) {
            this.input.pull = 0;
            this.input.send = 0;
        }
    }

    _checkPecha(dt) {
        if (!this.playerKite || this.playerKite.state === 'cut') {
            this.pechaBarWrap.classList.add('hidden');
            return;
        }

        // Find closest flying AI kite in 3D airspace
        let closest = null;
        let minDist = Infinity;
        for (const ai of this.aiKites) {
            if (ai.state === 'cut') continue;
            const d = this.playerKite.pos.distanceTo(ai.pos);
            if (d < minDist) {
                minDist = d;
                closest = ai;
            }
        }

        const pechaRadius = 6.2;
        if (closest && minDist < pechaRadius) {
            if (!this.activePecha || this.activePecha.aiKite !== closest) {
                this.activePecha = { aiKite: closest, progress: 0.5, sparkTimer: 0 };
            }

            // Tug-of-war: pulling (kheench) or sharp lateral steer gives cutting power
            const playerPower = 0.5 + this.input.pull * 0.95 + Math.abs(this.input.steerX) * 0.35 - this.input.send * 0.25;
            const aiPower = 0.55 + closest.aiAggro * 0.45;
            const delta = (playerPower - aiPower) * dt * 1.15;

            this.activePecha.progress = THREE.MathUtils.clamp(this.activePecha.progress + delta, 0, 1);
            this.activePecha.sparkTimer -= dt;
            if (this.activePecha.sparkTimer <= 0) {
                this.sound.playPechaSpark();
                this.activePecha.sparkTimer = 0.14;
            }

            this.pechaBarWrap.classList.remove('hidden');
            this.pechaBarFill.style.width = `${Math.round(this.activePecha.progress * 100)}%`;

            if (this.activePecha.progress >= 1.0) {
                // Player cuts AI kite!
                closest.cut();
                this.crops += 1;
                this.sound.playCutSuccess();
                this._showBoKata();
                this._updateHUD();
                this.activePecha = null;
                this.pechaBarWrap.classList.add('hidden');

                // Check level win
                if (this.crops >= LEVELS[this.currentLevelIdx].target) {
                    this.isPlaying = false;
                    this.resultTitle.textContent = 'BASANT CHAMPION!';
                    this.resultDesc.textContent = `You cut ${this.crops} kites and cleared Level ${LEVELS[this.currentLevelIdx].level}!`;
                    this.resultBtn.textContent = 'NEXT LEVEL';
                    this.resultModal.classList.remove('hidden');
                } else {
                    // Respawn a new AI kite after a moment
                    setTimeout(() => {
                        if (this.isPlaying) {
                            this._spawnAIKite(LEVELS[this.currentLevelIdx].aiAggro);
                        }
                    }, 1800);
                }
            } else if (this.activePecha.progress <= 0.0) {
                // AI cuts Player kite!
                this.playerKite.cut();
                this.lives -= 1;
                this.sound.playPlayerCut();
                this._updateHUD();
                this.activePecha = null;
                this.pechaBarWrap.classList.add('hidden');

                if (this.lives <= 0) {
                    this.isPlaying = false;
                    this.resultTitle.textContent = 'DOR KAT GAYI!';
                    this.resultDesc.textContent = `You cut ${this.crops} kites before running out of kites.`;
                    this.resultBtn.textContent = 'TRY AGAIN';
                    this.resultModal.classList.remove('hidden');
                } else {
                    setTimeout(() => {
                        if (this.isPlaying) {
                            this.playerKite.dispose();
                            this.playerKite = new KiteEntity(this.scene, KITE_SKINS[this.selectedSkinIdx], true);
                        }
                    }, 1400);
                }
            }
        } else {
            this.activePecha = null;
            this.pechaBarWrap.classList.add('hidden');
        }
    }

    _showBoKata() {
        this.boKataBanner.classList.remove('hidden');
        this.boKataBanner.classList.remove('pop');
        void this.boKataBanner.offsetWidth;
        this.boKataBanner.classList.add('pop');
        setTimeout(() => {
            this.boKataBanner.classList.add('hidden');
        }, 1200);
    }

    _loop(now) {
        const dt = Math.min((now - this.lastTime) / 1000, 0.05);
        this.lastTime = now;
        const time = now / 1000;

        this.env.update(time);

        if (this.isPlaying) {
            this._readKeyboardInput(dt);

            // Smoothly follow player's kite with camera & handle Zoom button
            if (this.playerKite) {
                const targetFov = this.isZoomed ? 34 : 62;
                this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, dt * 6);
                this.camera.updateProjectionMatrix();

                const lookTarget = new THREE.Vector3(
                    this.playerKite.pos.x * 0.45,
                    Math.max(4, this.playerKite.pos.y * 0.65),
                    this.playerKite.pos.z
                );
                this.camera.lookAt(lookTarget);

                // Project kite to screen for foreground hand string alignment
                const kiteProj = this.playerKite.pos.clone().project(this.camera);
                const kiteScreen = {
                    x: (kiteProj.x * 0.5 + 0.5) * this.handsCanvas.width,
                    y: (-kiteProj.y * 0.5 + 0.5) * this.handsCanvas.height
                };
                const grip = this.handsOverlay.draw(dt, this.input, kiteScreen);

                // Unproject left hand grip into 3D world space for seamless string start
                const ndcX = (grip.leftX / this.handsCanvas.width) * 2 - 1;
                const ndcY = -(grip.leftY / this.handsCanvas.height) * 2 + 1;
                const gripWorld = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(this.camera);
                const dir = gripWorld.sub(this.camera.position).normalize();
                this.playerKite.anchorPos.copy(this.camera.position).addScaledVector(dir, 2.5);

                this.playerKite.updatePlayer(dt, this.input, time);
            }

            // Update AI kites
            for (let i = this.aiKites.length - 1; i >= 0; i--) {
                const ai = this.aiKites[i];
                ai.updateAI(dt, time, this.playerKite ? this.playerKite.pos : null);
                if (ai.state === 'cut' && ai.pos.y < -25) {
                    ai.dispose();
                    this.aiKites.splice(i, 1);
                }
            }

            this._checkPecha(dt);
        } else {
            // Idle sky pan when in menu
            this.handsOverlay.draw(dt, { pull: 0, send: 0, steerX: 0 }, null);
        }

        this.renderer.render(this.scene, this.camera);
        requestAnimationFrame((t) => this._loop(t));
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new BasantGame();
});
