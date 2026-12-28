/**
 * kite.js
 * 3D Patang/Kite mesh generator, procedural Basant textures,
 * dynamic catenary string (manjha), and flight/cut physics.
 */

import { KITES_CATALOG } from './kites_catalog.js';

export const KITE_SKINS = KITES_CATALOG;

const textureLoader = new THREE.TextureLoader();
const textureCache = new Map();

function getKiteTexture(skin) {
    if (textureCache.has(skin.path)) {
        return textureCache.get(skin.path);
    }
    const tex = textureLoader.load(skin.path);
    textureCache.set(skin.path, tex);
    return tex;
}

export class KiteEntity {
    constructor(scene, skin, isPlayer = false, anchorPos = new THREE.Vector3(0, -0.5, -1)) {
        this.scene = scene;
        this.skin = skin;
        this.isPlayer = isPlayer;
        this.anchorPos = anchorPos.clone();

        this.state = 'flying'; // 'flying' | 'cut'
        this.lineLength = isPlayer ? 36 : 28 + Math.random() * 18;
        this.minLine = 16;
        this.maxLine = 74;

        // Spherical-ish offsets relative to anchor
        this.pos = new THREE.Vector3(
            isPlayer ? 0 : (Math.random() - 0.5) * 32,
            isPlayer ? 12 : 9 + Math.random() * 14,
            isPlayer ? -36 : anchorPos.z - (20 + Math.random() * 18)
        );
        this.vel = new THREE.Vector3();
        this.bankAngle = 0;
        this.pitchAngle = 0;
        this.spinAngle = 0;
        this.spinVelocity = 0;
        this.tapBoost = 0;
        this.tension = 0.2; // 0..1
        this.hitsTaken = 0;
        this.maxHits = 2 + Math.floor(Math.random() * 2); // 2 or 3 touches to cut
        this.hitCooldown = 0;
        this.stringPoints = [];
        for (let i = 0; i <= 16; i++) {
            this.stringPoints.push(new THREE.Vector3());
        }

        // AI parameters
        this.aiTimer = Math.random() * 10;
        this.aiTargetX = this.pos.x;
        this.aiTargetY = this.pos.y;
        this.aiAggro = 0.4 + Math.random() * 0.6;

        this._buildMesh();
        this._buildString();
    }

    _buildMesh() {
        this.group = new THREE.Group();

        // High-res transparent PNG kite silhouette
        const tex = getKiteTexture(this.skin);
        const bodyGeo = new THREE.PlaneGeometry(3.1, 3.1);
        const bodyMat = new THREE.MeshLambertMaterial({
            map: tex,
            transparent: true,
            alphaTest: 0.15,
            side: THREE.DoubleSide
        });
        const kitePlane = new THREE.Mesh(bodyGeo, bodyMat);
        kitePlane.castShadow = true;
        this.group.add(kitePlane);

        // Subtle fluttering tail ribbon
        const tailColors = {
            Common: 0xfbbf24,
            Uncommon: 0x34d399,
            Rare: 0x60a5fa,
            Epic: 0xc084fc,
            Legendary: 0xfde047
        };
        const tailGeo = new THREE.ConeGeometry(0.28, 0.75, 3);
        const tailMat = new THREE.MeshLambertMaterial({
            color: tailColors[this.skin.rarity] || 0xfbbf24,
            side: THREE.DoubleSide
        });
        this.tail = new THREE.Mesh(tailGeo, tailMat);
        this.tail.position.set(0, -1.7, 0);
        this.tail.rotation.z = Math.PI;
        this.group.add(this.tail);

        // Scale slightly larger for player readability
        const scale = this.isPlayer ? 1.1 : 0.98;
        this.group.scale.set(scale, scale, scale);
        this.group.position.copy(this.pos);
        this.scene.add(this.group);
    }

    _buildString() {
        this.stringSegments = 16;
        const points = [];
        for (let i = 0; i <= this.stringSegments; i++) {
            points.push(new THREE.Vector3());
        }
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({
            color: this.isPlayer ? 0xec008c : 0xe5e7eb,
            transparent: true,
            opacity: this.isPlayer ? 0.96 : 0.72
        });
        this.stringLine = new THREE.Line(geo, mat);
        this.scene.add(this.stringLine);
    }

    updateStringGeometry(sagAmount = 1.0) {
        if (this.state === 'cut') {
            this.stringLine.visible = false;
            return;
        }
        this.stringLine.visible = true;
        const positions = this.stringLine.geometry.attributes.position.array;
        const start = this.anchorPos;
        const end = this.pos;

        const sag = (1 - this.tension * 0.85) * sagAmount * (this.lineLength * 0.065);
        for (let i = 0; i <= this.stringSegments; i++) {
            const t = i / this.stringSegments;
            const x = THREE.MathUtils.lerp(start.x, end.x, t);
            const y = THREE.MathUtils.lerp(start.y, end.y, t) - Math.sin(t * Math.PI) * sag;
            const z = THREE.MathUtils.lerp(start.z, end.z, t);
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            this.stringPoints[i].set(x, y, z);
        }
        this.stringLine.geometry.attributes.position.needsUpdate = true;
    }

    triggerTapMove() {
        if (this.state === 'cut') return;
        this.tapBoost = 1.0;
        // Propel kite along its current nose heading (ruh)
        const heading = this.bankAngle + this.spinAngle;
        const dirX = -Math.sin(heading);
        const dirY = Math.cos(heading);
        this.vel.x += dirX * 14;
        this.vel.y += dirY * 11;
        this.tension = Math.min(1, this.tension + 0.35);
    }

    updatePlayer(dt, input, time) {
        if (this.state === 'cut') {
            this._updateCutFall(dt, time);
            return;
        }

        // Pull (swipe down / S) vs Send / Dila (swipe up / W)
        const pullSpeed = 22;
        const sendSpeed = 24;

        if (input.pull > 0) {
            this.lineLength = Math.max(this.minLine, this.lineLength - pullSpeed * input.pull * dt);
            this.tension = THREE.MathUtils.lerp(this.tension, 0.96, dt * 9);
        } else if (input.send > 0) {
            this.lineLength = Math.min(this.maxLine, this.lineLength + sendSpeed * input.send * dt);
            this.tension = THREE.MathUtils.lerp(this.tension, 0.05, dt * 7);
        } else {
            this.tension = THREE.MathUtils.lerp(this.tension, 0.38, dt * 4);
        }

        // Aerodynamic steering: taut line gives crisp slicing control, slack line drifts with wind
        const steerAuthority = 18 + this.tension * 18;
        const targetVx = input.steerX * steerAuthority;
        const targetVy = input.steerY * 18 + (input.send > 0 ? 7.5 : 0) - (input.pull > 0 ? 2.5 : 0);

        const responsiveness = input.send > 0 ? 3.2 : 6.8;
        this.vel.x = THREE.MathUtils.lerp(this.vel.x, targetVx, dt * responsiveness);
        this.vel.y = THREE.MathUtils.lerp(this.vel.y, targetVy, dt * responsiveness);

        // Realistic Basant wind gusts & thermal lift
        const gust = Math.sin(time * 0.7) * 0.6 + 0.4;
        const windX = Math.sin(time * 1.45) * (1.2 + gust) + (input.send > 0 ? Math.sin(time * 4.5) * 2.2 : 0);
        const windY = Math.cos(time * 1.85) * 0.9 + (1 - this.tension) * 1.4;

        this.pos.x += (this.vel.x + windX) * dt;
        this.pos.y += (this.vel.y + windY) * dt;

        // Clamp within rooftop sky arena
        this.pos.x = THREE.MathUtils.clamp(this.pos.x, -42, 42);
        this.pos.y = THREE.MathUtils.clamp(this.pos.y, 2.5, 34);

        // Z follows line length smoothly
        const targetZ = -this.lineLength;
        this.pos.z = THREE.MathUtils.lerp(this.pos.z, targetZ, dt * 5.5);

        // Spin (chakkar) at a natural, readable speed when rope is loosened (dila / Send Line)
        this.tapBoost = THREE.MathUtils.lerp(this.tapBoost, 0, dt * 8);
        if (input.send > 0 || this.tension < 0.22) {
            const spinDir = this.vel.x >= 0 ? 1 : -1;
            const targetSpinVel = spinDir * (1.8 + input.send * 1.8);
            this.spinVelocity = THREE.MathUtils.lerp(this.spinVelocity, targetSpinVel, dt * 4);
            this.spinAngle += this.spinVelocity * dt;
        } else {
            // Pulling or tapping locks the kite toward its current heading
            this.spinVelocity = THREE.MathUtils.lerp(this.spinVelocity, 0, dt * 10);
            this.spinAngle += this.spinVelocity * dt;
            if (input.pull > 0) {
                const twoPi = Math.PI * 2;
                const nearest = Math.round(this.spinAngle / twoPi) * twoPi;
                this.spinAngle = THREE.MathUtils.lerp(this.spinAngle, nearest, dt * 8);
            }
        }

        // Visual banking & pitch
        this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, -this.vel.x * 0.036, dt * 8);
        this.pitchAngle = THREE.MathUtils.lerp(
            this.pitchAngle,
            (input.pull > 0 ? -0.38 : input.send > 0 ? 0.35 : 0.06),
            dt * 6
        );

        this.group.position.copy(this.pos);
        this.group.rotation.set(
            this.pitchAngle,
            Math.sin(time * 2.1) * 0.1,
            this.bankAngle + this.spinAngle
        );
        this.tail.rotation.y = Math.sin(time * (12 + this.tension * 10)) * 0.4;

        this.updateStringGeometry(1.0);
    }

    updateAI(dt, time, playerPos) {
        if (this.state === 'cut') {
            this._updateCutFall(dt, time);
            return;
        }

        this.aiTimer -= dt;
        if (this.aiTimer <= 0) {
            this.aiTimer = 1.8 + Math.random() * 2.5;
            // Sometimes drift toward player's airspace to initiate pecha
            if (playerPos && Math.random() < this.aiAggro * 0.55) {
                this.aiTargetX = THREE.MathUtils.clamp(playerPos.x + (Math.random() - 0.5) * 14, -36, 36);
                this.aiTargetY = THREE.MathUtils.clamp(playerPos.y + (Math.random() - 0.5) * 8, 5, 28);
            } else {
                this.aiTargetX = (Math.random() - 0.5) * 60;
                this.aiTargetY = 6 + Math.random() * 20;
            }
        }

        const dx = this.aiTargetX - this.pos.x;
        const dy = this.aiTargetY - this.pos.y;
        this.vel.x = THREE.MathUtils.lerp(this.vel.x, THREE.MathUtils.clamp(dx * 0.9, -14, 14), dt * 2.5);
        this.vel.y = THREE.MathUtils.lerp(this.vel.y, THREE.MathUtils.clamp(dy * 0.9, -10, 10), dt * 2.5);

        this.pos.x += this.vel.x * dt;
        this.pos.y += this.vel.y * dt;

        // Keep AI kite within reasonable Z range
        this.pos.z = THREE.MathUtils.clamp(
            this.pos.z + Math.sin(time * 0.8 + this.aiAggro * 5) * 2.2 * dt,
            -68,
            -18
        );

        this.tension = 0.4 + Math.sin(time * 3 + this.aiAggro * 4) * 0.25;
        this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, -this.vel.x * 0.035, dt * 6);

        this.group.position.copy(this.pos);
        this.group.rotation.set(0.1, Math.sin(time * 2.3) * 0.12, this.bankAngle);
        this.tail.rotation.y = Math.sin(time * 12) * 0.35;

        this.updateStringGeometry(1.1);
    }

    cut() {
        if (this.state === 'cut') return;
        this.state = 'cut';
        this.vel.set((Math.random() - 0.5) * 6, -2, -3);
        this.stringLine.visible = false;
    }

    _updateCutFall(dt, time) {
        this.vel.y -= 5.5 * dt;
        this.vel.x += Math.sin(time * 5) * 4 * dt;
        this.pos.addScaledVector(this.vel, dt);
        this.group.position.copy(this.pos);
        this.group.rotation.z += 3.5 * dt;
        this.group.rotation.x += 1.8 * dt;
    }

    dispose() {
        this.scene.remove(this.group);
        this.scene.remove(this.stringLine);
    }
}
