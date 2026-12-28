/**
 * game.js
 * Main game loop, camera zoom, touch/mouse/keyboard controls,
 * AI kite spawning, Pecha (string-crossing) combat, and level progression.
 */

import { createEnvironment } from './environment.js';
import { KiteEntity, KITE_SKINS } from './kite.js';
import { HandsOverlay } from './hands.js';
import { SoundManager } from './audio.js';
import { adsManager } from './ads.js';

const LEVELS = [
    { level: 1, name: 'EASY', target: 5, aiCount: 4, aiAggro: 0.42, bonus: 100 },
    { level: 2, name: 'MEDIUM', target: 8, aiCount: 5, aiAggro: 0.65, bonus: 200 },
    { level: 3, name: 'HARD', target: 12, aiCount: 6, aiAggro: 0.88, bonus: 350 }
];

class BasantGame {
    constructor() {
        this.canvas3d = document.getElementById('game-canvas');
        this.handsCanvas = document.getElementById('hands-canvas');
        this.handsOverlay = new HandsOverlay(this.handsCanvas);
        this.sound = new SoundManager();

        // UI Elements
        this.hudEl = document.getElementById('hud');
        this.mainMenuEl = document.getElementById('main-menu');
        this.modeModal = document.getElementById('mode-modal');
        this.settingsModal = document.getElementById('settings-modal');
        this.coinCountEl = document.getElementById('coin-count');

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

        this.kiteSelectModal = document.getElementById('kite-select-modal');
        this.kiteGridEl = document.getElementById('kite-grid');
        this.resultModal = document.getElementById('result-modal');
        this.resultCard = document.getElementById('result-card');
        this.resultEmoji = document.getElementById('result-emoji');
        this.resultTitle = document.getElementById('result-title');
        this.resultDesc = document.getElementById('result-desc');
        this.statCropsEl = document.getElementById('stat-crops');
        this.statCoinsEl = document.getElementById('stat-coins');
        this.resultBtn = document.getElementById('result-btn');

        // Game state
        this.isPlaying = false;
        this.isZoomed = false;
        this.pendingStartFromMenu = false;
        this.currentLevelIdx = 0;
        this.matchCount = 0;
        this.selectedSkinIdx = 0;
        this.coins = parseInt(localStorage.getItem('basant_coins') || '500', 10);
        this.sessionCoins = 0;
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
        this._initIdleRewardTimer();
        adsManager.init();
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

        // Glowing 3D Pecha Spark at rope-crossing point
        const sparkGeo = new THREE.SphereGeometry(0.42, 8, 8);
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
        this.pechaSpark = new THREE.Mesh(sparkGeo, sparkMat);
        this.pechaSpark.visible = false;
        this.scene.add(this.pechaSpark);
    }

    _initIdleRewardTimer() {
        this.lastActivity = Date.now();
        const resetIdle = () => { this.lastActivity = Date.now(); };
        ['pointerdown', 'touchstart', 'mousedown', 'keydown', 'click'].forEach(evt => {
            window.addEventListener(evt, resetIdle, { passive: true });
        });

        setInterval(() => {
            if (this.sound.inBackground || document.hidden) {
                this.lastActivity = Date.now();
                return;
            }
            if (Date.now() - this.lastActivity >= 60000) {
                this.lastActivity = Date.now();
                adsManager.showRewarded(() => {
                    this._addCoins(50);
                    this._showRewardToast('+50 Coins Added! 🪙');
                });
            }
        }, 1000);
    }

    _showRewardToast(msg) {
        const toast = document.getElementById('reward-toast');
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 2600);
    }

    _addCoins(amount) {
        this.coins += amount;
        this.sessionCoins += amount;
        localStorage.setItem('basant_coins', String(this.coins));
        this.coinCountEl.textContent = this.coins;
    }

    _showMainMenu() {
        this.isPlaying = false;
        this.hudEl.classList.add('hidden');
        this.modeModal.classList.add('hidden');
        this.kiteSelectModal.classList.add('hidden');
        this.settingsModal.classList.add('hidden');
        this.resultModal.classList.add('hidden');
        this.mainMenuEl.classList.remove('hidden');
    }

    _renderKiteGrid(rarityFilter = 'All') {
        this.kiteGridEl.innerHTML = '';
        KITE_SKINS.forEach((skin, idx) => {
            if (rarityFilter !== 'All' && skin.rarity !== rarityFilter) return;
            const card = document.createElement('button');
            card.className = 'kite-card' + (idx === this.selectedSkinIdx ? ' active' : '');
            card.innerHTML = `
                <img src="${skin.path}" alt="${skin.name}" loading="lazy" />
                <span class="kite-card-name">${skin.name}</span>
                <span class="kite-card-meta rarity-${skin.rarity}">${skin.rarity} · ${skin.shape}</span>
            `;
            card.addEventListener('click', () => {
                this.selectedSkinIdx = idx;
                this.kiteSelectModal.classList.add('hidden');

                if (this.pendingStartFromMenu) {
                    this.pendingStartFromMenu = false;
                    this.mainMenuEl.classList.add('hidden');
                    this.hudEl.classList.remove('hidden');
                    this.startLevel(this.currentLevelIdx);
                } else if (this.playerKite && this.playerKite.state === 'flying') {
                    const prevPos = this.playerKite.pos.clone();
                    const prevLen = this.playerKite.lineLength;
                    this.playerKite.dispose();
                    this.playerKite = new KiteEntity(this.scene, skin, true);
                    this.playerKite.pos.copy(prevPos);
                    this.playerKite.lineLength = prevLen;
                }
            });
            this.kiteGridEl.appendChild(card);
        });
    }

    _initUI() {
        this.coinCountEl.textContent = this.coins;
        this._renderKiteGrid('All');

        // Main Menu: PLAY -> Mode Selection
        document.getElementById('menu-play-btn').addEventListener('click', () => {
            this.sound.init();
            this.sound.resume();
            this.modeModal.classList.remove('hidden');
        });

        // Main Menu: Rate Us, More Games, Settings
        document.getElementById('btn-rate').addEventListener('click', () => {
            window.open('https://play.google.com/store/apps/details?id=com.kite.game.basant.wali.game.festival', '_blank');
        });
        document.getElementById('btn-more').addEventListener('click', () => {
            window.open('https://play.google.com/store/apps', '_blank');
        });
        document.getElementById('btn-settings').addEventListener('click', () => {
            this.settingsModal.classList.remove('hidden');
        });
        document.getElementById('close-settings-btn').addEventListener('click', () => {
            this.settingsModal.classList.add('hidden');
        });

        const settingsSoundBtn = document.getElementById('settings-sound-toggle');
        const syncMuteUI = (muted) => {
            this.muteBtn.textContent = muted ? '🔇' : '🔊';
            settingsSoundBtn.textContent = muted ? 'OFF 🔇' : 'ON 🔊';
            settingsSoundBtn.classList.toggle('active', !muted);
        };
        settingsSoundBtn.addEventListener('click', () => {
            this.sound.init();
            syncMuteUI(this.sound.toggleMute());
        });

        // Mode Selection: Easy / Medium / Hard -> Patang Selection
        document.getElementById('close-mode-btn').addEventListener('click', () => {
            this.modeModal.classList.add('hidden');
        });
        document.querySelectorAll('.mode-card').forEach(card => {
            card.addEventListener('click', () => {
                this.currentLevelIdx = parseInt(card.dataset.mode, 10);
                this.modeModal.classList.add('hidden');
                this.pendingStartFromMenu = true;
                this._renderKiteGrid('All');
                this.kiteSelectModal.classList.remove('hidden');
            });
        });

        // Patang Selection tabs & close
        document.querySelectorAll('.rarity-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.rarity-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                this._renderKiteGrid(tab.dataset.rarity);
            });
        });
        document.getElementById('kites-btn').addEventListener('click', () => {
            this.pendingStartFromMenu = false;
            this._renderKiteGrid(document.querySelector('.rarity-tab.active')?.dataset.rarity || 'All');
            this.kiteSelectModal.classList.remove('hidden');
        });
        document.getElementById('close-kites-btn').addEventListener('click', () => {
            this.kiteSelectModal.classList.add('hidden');
        });

        this.zoomBtn.addEventListener('click', () => {
            this.isZoomed = !this.isZoomed;
            this.zoomBtn.classList.toggle('active', this.isZoomed);
        });

        this.muteBtn.addEventListener('click', () => {
            this.sound.init();
            syncMuteUI(this.sound.toggleMute());
        });

        this.backBtn.addEventListener('click', () => {
            this._showMainMenu();
        });

        document.getElementById('result-menu-btn').addEventListener('click', () => {
            this._showMainMenu();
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
        window.addEventListener('keydown', (e) => {
            if (!this.keys[e.code] && e.code === 'Space' && this.isPlaying && this.playerKite) {
                this.playerKite.triggerTapMove();
                this.handsOverlay.triggerTap();
            }
            this.keys[e.code] = true;
        });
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

            if (this.isPlaying && this.playerKite) {
                this.playerKite.triggerTapMove();
                this.handsOverlay.triggerTap();
            }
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
        this.env.setBackdrop(this.matchCount);
        this.matchCount += 1;
        this.crops = 0;
        this.sessionCoins = 0;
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
        this.levelBadgeEl.textContent = cfg.name;
    }

    _showResultModal(isWin) {
        const cfg = LEVELS[this.currentLevelIdx];
        this.isPlaying = false;
        this.resultCard.classList.remove('win', 'fail');
        this.resultCard.classList.add(isWin ? 'win' : 'fail');
        this.resultEmoji.textContent = isWin ? '🏆' : '💔';
        this.resultTitle.textContent = isWin ? 'LEVEL COMPLETE!' : 'LEVEL FAILED!';
        this.resultDesc.textContent = isWin
            ? `Shabash! You cleared ${cfg.name} mode!`
            : `Dor kat gayi in ${cfg.name} mode. Try again!`;
        this.statCropsEl.textContent = `${this.crops} / ${cfg.target}`;
        this.statCoinsEl.textContent = `+${this.sessionCoins} 🪙`;
        this.resultBtn.textContent = isWin ? 'NEXT MODE ▶' : 'TRY AGAIN ↻';
        this.resultModal.classList.remove('hidden');
        if (isWin) {
            adsManager.showInterstitial();
        }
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

    _getRopeContact(playerPts, ai) {
        let minDist = Infinity;
        let contactPoint = null;
        const aiPts = ai.stringPoints;

        // Check player's rope against AI's rope AND AI's kite body
        for (let i = 2; i < playerPts.length; i++) {
            const p = playerPts[i];

            const kiteBodyDist = p.distanceTo(ai.pos);
            if (kiteBodyDist < minDist) {
                minDist = kiteBodyDist;
                contactPoint = p;
            }

            for (let j = 2; j < aiPts.length; j++) {
                const q = aiPts[j];
                const d = p.distanceTo(q);
                if (d < minDist) {
                    minDist = d;
                    contactPoint = p;
                }
            }
        }
        return { minDist, contactPoint };
    }

    _checkPecha(dt) {
        if (!this.playerKite || this.playerKite.state === 'cut') {
            this.pechaBarWrap.classList.add('hidden');
            this.pechaSpark.visible = false;
            return;
        }

        const cutRadius = 3.2;
        for (const ai of this.aiKites) {
            if (ai.state === 'cut') continue;
            if (ai.hitCooldown > 0) {
                ai.hitCooldown -= dt;
                continue;
            }

            const ropeHit = this._getRopeContact(this.playerKite.stringPoints, ai);
            const kiteDist = this.playerKite.pos.distanceTo(ai.pos);
            const effectiveDist = Math.min(ropeHit.minDist, kiteDist);

            if (effectiveDist < cutRadius) {
                ai.hitCooldown = 0.55; // Prevent same overlap counting multiple hits at once

                if (ropeHit.contactPoint) {
                    this.pechaSpark.visible = true;
                    this.pechaSpark.position.copy(ropeHit.contactPoint);
                    setTimeout(() => { this.pechaSpark.visible = false; }, 350);
                }

                // Random chance (~22%, slightly higher if not pulling) that player's kite gets cut!
                const playerLoseChance = this.input.pull > 0.3 ? 0.14 : 0.25;
                if (Math.random() < playerLoseChance) {
                    this.playerKite.cut();
                    this.lives -= 1;
                    this.sound.playPlayerCut();
                    this._updateHUD();
                    this.pechaBarWrap.classList.add('hidden');

                    if (this.lives <= 0) {
                        this._showResultModal(false);
                    } else {
                        this._showBanner('DOR KAT GAYI! 💔', '#ef4444');
                        setTimeout(() => {
                            if (this.isPlaying) {
                                this.playerKite.dispose();
                                this.playerKite = new KiteEntity(this.scene, KITE_SKINS[this.selectedSkinIdx], true);
                            }
                        }, 1400);
                    }
                    break;
                }

                // Otherwise, damage AI kite (takes 2 or 3 touches to cut)
                ai.hitsTaken += 1;
                this.sound.playPechaSpark();

                // Update Pecha bar to show remaining hits on this kite
                const pct = Math.min(100, Math.round((ai.hitsTaken / ai.maxHits) * 100));
                this.pechaBarWrap.classList.remove('hidden');
                this.pechaBarFill.style.width = `${pct}%`;

                if (ai.hitsTaken >= ai.maxHits) {
                    ai.cut();
                    this.crops += 1;
                    this._addCoins(25);
                    this.sound.playCutSuccess();
                    this._showBoKata();
                    this._updateHUD();
                    setTimeout(() => { this.pechaBarWrap.classList.add('hidden'); }, 500);

                    if (this.crops >= LEVELS[this.currentLevelIdx].target) {
                        this._addCoins(LEVELS[this.currentLevelIdx].bonus);
                        this._showResultModal(true);
                    } else {
                        setTimeout(() => {
                            if (this.isPlaying) {
                                this._spawnAIKite(LEVELS[this.currentLevelIdx].aiAggro);
                            }
                        }, 1500);
                    }
                }
                break;
            }
        }
    }

    _showBanner(text, color = '#b7e832') {
        this.boKataBanner.textContent = text;
        this.boKataBanner.style.color = color;
        this.boKataBanner.classList.remove('hidden');
        this.boKataBanner.classList.remove('pop');
        void this.boKataBanner.offsetWidth;
        this.boKataBanner.classList.add('pop');
        setTimeout(() => {
            this.boKataBanner.classList.add('hidden');
        }, 1200);
    }

    _showBoKata() {
        this._showBanner('BO KATA! ✂️🪁', '#b7e832');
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
