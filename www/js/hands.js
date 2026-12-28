/**
 * hands.js
 * Upgraded cartoon-outlined first-person hands with realistic anatomy,
 * cel-shading, and open-hand release animation when giving dheel (Send Line).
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

        // Left guide hand
        const leftX = w * 0.27 + this.steerAnim * w * 0.035 + Math.sin(this.time * 7) * this.pullAnim * 5;
        const leftY = h * 0.67 + this.pullAnim * h * 0.09 - this.sendAnim * h * 0.07 + this.tapPulse * 12;

        // Right spool/release hand
        const rightX = w * 0.46 + this.steerAnim * w * 0.025 + this.sendAnim * w * 0.03;
        const rightY = h * 0.79 + this.pullAnim * h * 0.12 - this.sendAnim * h * 0.11 + this.tapPulse * 16;

        return { leftX, leftY, rightX, rightY };
    }

    draw(dt, input, kiteScreenPos) {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        ctx.clearRect(0, 0, w, h);

        const grip = this.getGripScreenPos(dt, input);

        // Draw taut/loose string between hands and toward kite
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.lineWidth = Math.max(2, w * 0.0022);
        ctx.beginPath();
        ctx.moveTo(w * 0.55, h + 12);
        ctx.lineTo(grip.rightX, grip.rightY);
        ctx.lineTo(grip.leftX, grip.leftY);
        if (kiteScreenPos) {
            ctx.lineTo(
                THREE.MathUtils.lerp(grip.leftX, kiteScreenPos.x, 0.2),
                THREE.MathUtils.lerp(grip.leftY, kiteScreenPos.y, 0.2)
            );
        }
        ctx.stroke();

        // Slip/release motion lines when giving dheel (Send Line)
        if (this.sendAnim > 0.2) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * this.sendAnim})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const offset = ((this.time * 180 + i * 28) % 84);
                const sx = THREE.MathUtils.lerp(grip.rightX, grip.leftX, offset / 84);
                const sy = THREE.MathUtils.lerp(grip.rightY, grip.leftY, offset / 84);
                ctx.beginPath();
                ctx.arc(sx, sy, 6 + i * 3, 0, Math.PI * 1.3);
                ctx.stroke();
            }
        }
        ctx.restore();

        const scale = Math.min(w, h) / 700;

        // Left guide hand (semi-open when sending line)
        this._drawDetailedHand(
            ctx,
            grip.leftX,
            grip.leftY,
            scale,
            -0.32 + this.steerAnim * 0.14,
            true,
            this.sendAnim * 0.6
        );

        // Right hand (opens wide on dheel to show rope released!)
        this._drawDetailedHand(
            ctx,
            grip.rightX,
            grip.rightY,
            scale * 1.06,
            0.22 + this.pullAnim * 0.14 - this.sendAnim * 0.18,
            false,
            this.sendAnim
        );

        return grip;
    }

    _drawDetailedHand(ctx, x, y, s, angle, isLeft, openAmount) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(s, s);

        const skinBase = '#eab083';
        const skinShadow = '#cf8c5c';
        const outline = '#1b130e';

        ctx.lineWidth = 3.6;
        ctx.strokeStyle = outline;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // 1. Forearm with cel-shaded side
        ctx.fillStyle = skinBase;
        ctx.beginPath();
        if (isLeft) {
            ctx.moveTo(-25, 22);
            ctx.quadraticCurveTo(-65, 160, -145, 345);
            ctx.lineTo(-55, 365);
            ctx.quadraticCurveTo(-8, 175, 26, 24);
        } else {
            ctx.moveTo(-24, 20);
            ctx.quadraticCurveTo(10, 170, 62, 355);
            ctx.lineTo(155, 335);
            ctx.quadraticCurveTo(80, 150, 28, 16);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Forearm shading strip
        ctx.fillStyle = skinShadow;
        ctx.beginPath();
        if (isLeft) {
            ctx.moveTo(8, 28);
            ctx.quadraticCurveTo(-18, 175, -72, 358);
            ctx.lineTo(-55, 362);
            ctx.quadraticCurveTo(-8, 175, 25, 25);
        } else {
            ctx.moveTo(12, 20);
            ctx.quadraticCurveTo(64, 155, 134, 336);
            ctx.lineTo(152, 332);
            ctx.quadraticCurveTo(78, 150, 27, 17);
        }
        ctx.closePath();
        ctx.fill();

        // 2. Palm
        ctx.fillStyle = skinBase;
        ctx.beginPath();
        ctx.ellipse(0, 2, 30, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Palm crease
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, 6);
        ctx.quadraticCurveTo(0, 13, 14, 5);
        ctx.stroke();

        // 3. Fingers — curl when gripping, spread & extend when releasing (openAmount -> 1)
        ctx.lineWidth = 3.2;
        const spread = openAmount * 0.45;
        const fingerLen = 13 + openAmount * 22;
        const fingerY = -14 - openAmount * 14;

        for (let i = 0; i < 4; i++) {
            const idx = i - 1.5;
            const fx = idx * (11 + openAmount * 4);
            const fy = fingerY + Math.abs(idx) * (2.5 + openAmount * 3);
            const fRot = idx * spread * (isLeft ? -1 : 1) + (isLeft ? 0.12 : -0.12);

            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(fRot);

            ctx.fillStyle = skinBase;
            ctx.beginPath();
            ctx.ellipse(0, 0, 6.8, fingerLen * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Fingernail on open/extended fingers
            if (openAmount > 0.25) {
                ctx.fillStyle = '#f8d7be';
                ctx.beginPath();
                ctx.ellipse(0, -fingerLen * 0.35, 3.6, 4.2, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 4. Thumb — pinches string when closed, opens outward on dheel
        const thumbX = (isLeft ? 23 : -23) * (1 + openAmount * 0.45);
        const thumbY = -5 - openAmount * 6;
        const thumbRot = (isLeft ? -0.45 : 0.45) * (1 + openAmount * 0.7);

        ctx.save();
        ctx.translate(thumbX, thumbY);
        ctx.rotate(thumbRot);
        ctx.fillStyle = skinBase;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12.5, 7.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.restore();
    }
}
