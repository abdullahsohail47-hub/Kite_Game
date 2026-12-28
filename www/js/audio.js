/**
 * audio.js
 * Zero-dependency Web Audio API synthesizer for Basant wind,
 * string pull/send zip, pecha sparks, and "Bo Kata!" victory chime.
 * Automatically silences when app goes to background.
 */

export class SoundManager {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.inBackground = false;
        this.windGain = null;
        this.initialized = false;
        this._bindLifecycle();
    }

    _bindLifecycle() {
        const onBg = () => this.setBackgrounded(true);
        const onFg = () => this.setBackgrounded(false);

        document.addEventListener('visibilitychange', () => {
            this.setBackgrounded(document.hidden);
        });
        window.addEventListener('blur', onBg);
        window.addEventListener('focus', onFg);
        window.addEventListener('pagehide', onBg);
        window.addEventListener('pageshow', onFg);
        document.addEventListener('pause', onBg);
        document.addEventListener('resume', onFg);
    }

    setBackgrounded(isBg) {
        this.inBackground = isBg;
        if (!this.ctx) return;
        if (isBg) {
            if (this.windGain) {
                this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
            }
            if (this.ctx.state === 'running') {
                this.ctx.suspend();
            }
        } else if (!this.muted) {
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            if (this.windGain) {
                this.windGain.gain.setTargetAtTime(0.045, this.ctx.currentTime, 0.1);
            }
        }
    }

    init() {
        if (this.initialized) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.initialized = true;
        this._startWindAmbience();
    }

    resume() {
        if (this.ctx && !this.muted && !this.inBackground && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.windGain && this.ctx) {
            this.windGain.gain.setTargetAtTime((this.muted || this.inBackground) ? 0 : 0.045, this.ctx.currentTime, 0.1);
        }
        return this.muted;
    }

    _startWindAmbience() {
        const bufferSize = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = 1.2;

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = (this.muted || this.inBackground) ? 0 : 0.045;

        noise.connect(filter);
        filter.connect(this.windGain);
        this.windGain.connect(this.ctx.destination);
        noise.start();
    }

    playCutSuccess() {
        if (this.muted || this.inBackground || !this.ctx) return;
        const now = this.ctx.currentTime;

        const freqs = [523.25, 659.25, 783.99, 1046.5];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, now + idx * 0.055);
            gain.gain.setValueAtTime(0.14, now + idx * 0.055);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.35);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.055);
            osc.stop(now + idx * 0.055 + 0.36);
        });
    }

    playPlayerCut() {
        if (this.muted || this.inBackground || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.4);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
    }

    playPechaSpark() {
        if (this.muted || this.inBackground || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(900 + Math.random() * 500, now);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.07);
    }
}
