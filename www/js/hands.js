/**
 * hands.js
 * Renders the custom Charkhi & Hands artwork (./assets/hands_charkhi.png)
 * with Pull, Tap, and Dheel (rope release / unspooling) visual effects.
 */

export class HandsOverlay {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.pullAnim = 0;
        this.sendAnim = 0;
        this.steerAnim = 0;
        this.tapPulse = 0;
        this.time = 0;

        this.img = new Image();
        this.imgLoaded = false;
        this.img.onload = () => { this.imgLoaded = true; };
        this.img.src = './assets/hands_charkhi.png';
    }

    resize(w, h) {
        this.canvas.width = w;
        this.canvas.height = h;
    }

    triggerTap() {
        this.tapPulse = 1.0;
    }

    getGripScreenPos(dt, input) {
        this.time += dt;
        this.pullAnim = THREE.MathUtils.lerp(this.pullAnim, input.pull, dt * 11);
        this.sendAnim = THREE.MathUtils.lerp(this.sendAnim, input.send, dt * 11);
        this.steerAnim = THREE.MathUtils.lerp(this.steerAnim, input.steerX, dt * 8);
        this.tapPulse = THREE.MathUtils.lerp(this.tapPulse, 0, dt * 12);

        const w = this.canvas.width;
        const h = this.canvas.height;

        // Compute image draw rectangle anchored at bottom-center
        const drawH = Math.min(h * 0.66, w * 0.56);
        const drawW = drawH * 1.5; // 1536x1024 aspect = 1.5

        const vibX = this.pullAnim > 0.2 ? Math.sin(this.time * 42) * 2.5 * this.pullAnim : 0;
        const vibY = this.pullAnim > 0.2 ? Math.cos(this.time * 38) * 2.0 * this.pullAnim : 0;

        const baseX = (w - drawW) * 0.42 + this.steerAnim * w * 0.04 + vibX;
        const baseY = h - drawH + 14 + this.pullAnim * h * 0.06 - this.sendAnim * h * 0.05 + this.tapPulse * 14 + vibY;

        // Exact coordinates on the 1536x1024 artwork
        const pinchX = baseX + drawW * 0.79;
        const pinchY = baseY + drawH * 0.27;
        const spoolX = baseX + drawW * 0.31;
        const spoolY = baseY + drawH * 0.65;

        return {
            leftX: pinchX,
            leftY: pinchY,
            spoolX,
            spoolY,
            baseX,
            baseY,
            drawW,
            drawH
        };
    }

    draw(dt, input, kiteScreenPos) {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        ctx.clearRect(0, 0, w, h);

        const grip = this.getGripScreenPos(dt, input);

        // Draw foreground continuation of the pink dor from pinch to kite direction
        if (kiteScreenPos) {
            ctx.save();
            ctx.strokeStyle = 'rgba(236, 0, 140, 0.92)';
            ctx.lineWidth = Math.max(2.5, w * 0.0024);
            ctx.beginPath();
            ctx.moveTo(grip.leftX, grip.leftY);
            ctx.lineTo(
                THREE.MathUtils.lerp(grip.leftX, kiteScreenPos.x, 0.22),
                THREE.MathUtils.lerp(grip.leftY, kiteScreenPos.y, 0.22)
            );
            ctx.stroke();
            ctx.restore();
        }

        // Draw the user's Hands + Charkhi artwork
        if (this.imgLoaded) {
            ctx.save();
            ctx.drawImage(this.img, grip.baseX, grip.baseY, grip.drawW, grip.drawH);
            ctx.restore();
        }

        // DHEEL (Rope Release) Effect: spinning charkhi arcs + flowing slip streaks
        if (this.sendAnim > 0.12) {
            this._drawDheelEffects(ctx, grip, kiteScreenPos);
        }

        // PULL (Kheench) Effect: subtle taut spark/glow at pinch
        if (this.pullAnim > 0.25) {
            ctx.save();
            ctx.strokeStyle = `rgba(255, 220, 100, ${0.55 * this.pullAnim})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(grip.leftX, grip.leftY, 12 + Math.sin(this.time * 25) * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        return grip;
    }

    _drawDheelEffects(ctx, grip, kiteScreenPos) {
        const alpha = Math.min(1, this.sendAnim * 1.1);
        ctx.save();

        // 1. Spinning Charkhi blur rings around the spool
        const r = grip.drawH * 0.14;
        for (let i = 0; i < 3; i++) {
            const startAng = this.time * (10 + i * 3) + i * 2.1;
            ctx.strokeStyle = i % 2 === 0
                ? `rgba(255, 215, 64, ${0.65 * alpha})`
                : `rgba(255, 64, 160, ${0.65 * alpha})`;
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(grip.spoolX, grip.spoolY, r + i * 7, startAng, startAng + Math.PI * 0.75);
            ctx.stroke();
        }

        // 2. Flowing release streaks shooting from the right-hand pinch toward the kite
        const targetX = kiteScreenPos ? kiteScreenPos.x : grip.leftX + 180;
        const targetY = kiteScreenPos ? kiteScreenPos.y : grip.leftY - 140;
        const dx = targetX - grip.leftX;
        const dy = targetY - grip.leftY;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;

        for (let i = 0; i < 4; i++) {
            const travel = ((this.time * 240 + i * 45) % 160);
            const sx = grip.leftX + ux * travel + (i - 1.5) * -uy * 6;
            const sy = grip.leftY + uy * travel + (i - 1.5) * ux * 6;
            const ex = sx + ux * 26;
            const ey = sy + uy * 26;

            ctx.strokeStyle = i % 2 === 0
                ? `rgba(255, 255, 255, ${0.7 * alpha})`
                : `rgba(255, 105, 180, ${0.8 * alpha})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }

        // 3. Soft "DHEEL!" wind ring around fingers
        const pulseR = 14 + ((this.time * 60) % 24);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 * alpha * (1 - (pulseR - 14) / 24)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(grip.leftX, grip.leftY, pulseR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}
