/**
 * kite.js
 * 3D Patang/Kite mesh generator, procedural Basant textures,
 * dynamic catenary string (manjha), and flight/cut physics.
 */

export const KITE_SKINS = [
    { id: 'classic', name: 'Lahori Red', primary: '#e63946', secondary: '#ffffff', accent: '#ffd166' },
    { id: 'basant', name: 'Basant Gold', primary: '#ffb703', secondary: '#1d3557', accent: '#fb8500' },
    { id: 'emerald', name: 'Green Chakkar', primary: '#06d6a0', secondary: '#ffffff', accent: '#073b4c' },
    { id: 'royal', name: 'Royal Blue', primary: '#3a86ff', secondary: '#ffbe0b', accent: '#ff006e' },
    { id: 'sunset', name: 'Neon Pink', primary: '#ff006e', secondary: '#ffbe0b', accent: '#8338ec' }
];

function createKiteTexture(skin) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = skin.primary;
    ctx.fillRect(0, 0, 256, 256);

    // Diagonal quarter / Basant pattern
    ctx.fillStyle = skin.secondary;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(256, 128);
    ctx.lineTo(128, 256);
    ctx.closePath();
    ctx.fill();

    // Center diamond / circle motif
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.arc(128, 128, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skin.primary;
    ctx.beginPath();
    ctx.arc(128, 128, 20, 0, Math.PI * 2);
    ctx.fill();

    // Crisp border & spine lines
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 5;
    ctx.strokeRect(2, 2, 252, 252);

    const tex = new THREE.CanvasTexture(canvas);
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
        this.tension = 0.2; // 0..1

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

        // Diamond patang body
        const tex = createKiteTexture(this.skin);
        const bodyGeo = new THREE.PlaneGeometry(2.3, 2.3);
        const bodyMat = new THREE.MeshLambertMaterial({
            map: tex,
            side: THREE.DoubleSide
        });
        const diamond = new THREE.Mesh(bodyGeo, bodyMat);
        diamond.rotation.z = Math.PI / 4;
        diamond.castShadow = true;
        this.group.add(diamond);

        // Tail / Puchhal
        const tailGeo = new THREE.ConeGeometry(0.42, 0.9, 3);
        const tailMat = new THREE.MeshLambertMaterial({
            color: this.skin.accent,
            side: THREE.DoubleSide
        });
        this.tail = new THREE.Mesh(tailGeo, tailMat);
        this.tail.position.set(0, -1.95, 0);
        this.tail.rotation.z = Math.PI;
        this.group.add(this.tail);

        // Bamboo spine
        const spineMat = new THREE.MeshBasicMaterial({ color: 0x3b2f2f });
        const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.04), spineMat);
        this.group.add(spine);

        // Scale slightly larger for player readability
        const scale = this.isPlayer ? 1.05 : 0.95;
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
            color: this.isPlayer ? 0xffffff : 0xe5e7eb,
            transparent: true,
            opacity: this.isPlayer ? 0.95 : 0.72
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

        const sag = (1 - this.tension * 0.85) * sagAmount * (this.lineLength * 0.055);
        for (let i = 0; i <= this.stringSegments; i++) {
            const t = i / this.stringSegments;
            const x = THREE.MathUtils.lerp(start.x, end.x, t);
            const y = THREE.MathUtils.lerp(start.y, end.y, t) - Math.sin(t * Math.PI) * sag;
            const z = THREE.MathUtils.lerp(start.z, end.z, t);
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
        }
        this.stringLine.geometry.attributes.position.needsUpdate = true;
    }

    updatePlayer(dt, input, time) {
        if (this.state === 'cut') {
            this._updateCutFall(dt, time);
            return;
        }

        // Pull (swipe down / S) vs Send (swipe up / W)
        const pullSpeed = 20;
        const sendSpeed = 22;

        if (input.pull > 0) {
            this.lineLength = Math.max(this.minLine, this.lineLength - pullSpeed * input.pull * dt);
            this.tension = THREE.MathUtils.lerp(this.tension, 0.95, dt * 8);
        } else if (input.send > 0) {
            this.lineLength = Math.min(this.maxLine, this.lineLength + sendSpeed * input.send * dt);
            this.tension = THREE.MathUtils.lerp(this.tension, 0.1, dt * 6);
        } else {
            this.tension = THREE.MathUtils.lerp(this.tension, 0.35, dt * 4);
        }

        // Lateral & vertical steering
        const steerSpeed = 26 + this.tension * 10;
        const targetVx = input.steerX * steerSpeed;
        const targetVy = input.steerY * 18 + (input.send > 0 ? 5 : 0) - (input.pull > 0 ? 3 : 0);

        this.vel.x = THREE.MathUtils.lerp(this.vel.x, targetVx, dt * 6);
        this.vel.y = THREE.MathUtils.lerp(this.vel.y, targetVy, dt * 5);

        // Wind sway
        const windX = Math.sin(time * 1.4) * 0.9;
        const windY = Math.cos(time * 1.9) * 0.7;

        this.pos.x += (this.vel.x + windX) * dt;
        this.pos.y += (this.vel.y + windY) * dt;

        // Clamp within rooftop sky arena
        this.pos.x = THREE.MathUtils.clamp(this.pos.x, -42, 42);
        this.pos.y = THREE.MathUtils.clamp(this.pos.y, 2.5, 34);

        // Z follows line length smoothly
        const targetZ = -this.lineLength;
        this.pos.z = THREE.MathUtils.lerp(this.pos.z, targetZ, dt * 5);

        // Visual banking & pitch
        this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, -this.vel.x * 0.032, dt * 8);
        this.pitchAngle = THREE.MathUtils.lerp(
            this.pitchAngle,
            (input.pull > 0 ? -0.35 : input.send > 0 ? 0.25 : 0.05),
            dt * 6
        );

        this.group.position.copy(this.pos);
        this.group.rotation.set(this.pitchAngle, Math.sin(time * 2) * 0.08, this.bankAngle);
        this.tail.rotation.y = Math.sin(time * 14) * 0.35;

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
