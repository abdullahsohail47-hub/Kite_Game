/**
 * hands.js
 * Renders the 2D cartoon-outlined first-person hands holding the kite string
 * (matching the style in kite game basant Festival.mp4) and animates Pull/Send.
 */

export class HandsOverlay {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.pullAnim = 0;
        this.sendAnim = 0;
        this.steerAnim = 0;
        this.time = 0;
    }

    resize(w, h) {
        this.canvas.width = w;
        this.canvas.height = h;
    }

    /**
     * Returns normalized screen coordinates (0..1) of the primary string grip
     * so the 3D string can start right from the player's hand!
     */
    getGripScreenPos(dt, input) {
        this.time += dt;
        this.pullAnim = THREE.MathUtils.lerp(this.pullAnim, input.pull, dt * 10);
        this.sendAnim = THREE.MathUtils.lerp(this.sendAnim, input.send, dt * 10);
        this.steerAnim = THREE.MathUtils.lerp(this.steerAnim, input.steerX, dt * 8);

        const w = this.canvas.width;
        const h = this.canvas.height;

        // Left hand grips the taut line near bottom-left-center
        const leftX = w * 0.28 + this.steerAnim * w * 0.03 + Math.sin(this.time * 6) * this.pullAnim * 6;
        const leftY = h * 0.68 + this.pullAnim * h * 0.09 - this.sendAnim * h * 0.06;

        // Right hand pulls/feeds the line near bottom-right-center
        const rightX = w * 0.44 + this.steerAnim * w * 0.02;
        const rightY = h * 0.80 + this.pullAnim * h * 0.11 - this.sendAnim * h * 0.09;

        return { leftX, leftY, rightX, rightY };
    }

    draw(dt, input, kiteScreenPos) {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;
        ctx.clearRect(0, 0, w, h);

        const grip = this.getGripScreenPos(dt, input);

        // Draw short taut string segment between right spool hand and left guide hand
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(2, w * 0.0022);
        ctx.beginPath();
        ctx.moveTo(w * 0.52, h + 10);
        ctx.lineTo(grip.rightX, grip.rightY);
        ctx.lineTo(grip.leftX, grip.leftY);
        if (kiteScreenPos) {
            // Subtle foreground line continuation
            ctx.lineTo(
                THREE.MathUtils.lerp(grip.leftX, kiteScreenPos.x, 0.18),
                THREE.MathUtils.lerp(grip.leftY, kiteScreenPos.y, 0.18)
            );
        }
        ctx.stroke();
        ctx.restore();

        const scale = Math.min(w, h) / 720;

        // Draw Left Hand (upper/forward guide hand)
        this._drawCartoonHand(ctx, grip.leftX, grip.leftY, scale, -0.35 + this.steerAnim * 0.15, true);

        // Draw Right Hand (lower pulling/feeding hand)
        this._drawCartoonHand(ctx, grip.rightX, grip.rightY, scale * 1.05, 0.25 + this.pullAnim * 0.15, false);

        return grip;
    }

    _drawCartoonHand(ctx, x, y, s, angle, isLeft) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(s, s);

        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1f1612';
        ctx.fillStyle = '#e5a97c';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        // Forearm extending off-screen bottom
        ctx.beginPath();
        if (isLeft) {
            ctx.moveTo(-26, 20);
            ctx.lineTo(-140, 340);
            ctx.lineTo(-55, 360);
            ctx.lineTo(28, 25);
        } else {
            ctx.moveTo(-24, 18);
            ctx.lineTo(65, 350);
            ctx.lineTo(155, 330);
            ctx.lineTo(30, 15);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Palm / Fist gripping the dor
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Curled fingers
        for (let i = -1; i <= 2; i++) {
            ctx.beginPath();
            ctx.ellipse(i * 11 - 4, -14 + Math.abs(i) * 2, 7.5, 11, isLeft ? 0.15 : -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        // Thumb pinching string
        ctx.beginPath();
        ctx.ellipse(isLeft ? 22 : -22, -6, 12, 8, isLeft ? -0.4 : 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Subtle knuckle lines
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 4);
        ctx.quadraticCurveTo(0, 10, 12, 4);
        ctx.stroke();

        ctx.restore();
    }
}
