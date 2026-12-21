export type ThemeKey = 'cyber' | 'matrix' | 'amber' | 'truecolor';
export type ForceMode = 'repel' | 'vortex' | 'ripple';
export type CharsetKey = 'ascii' | 'hex' | 'blocks';

interface AvatarParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  px: number;
  py: number;
  pz: number;
  lum: number;
  r: number;
  g: number;
  b: number;
  edge: number;
  phase: number;
  freqX: number;
  freqY: number;
  amp: number;
}

interface WordParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  // Normalized within wordmark box (0..1)
  ux: number;
  uy: number;
  lum: number;
  phase: number;
  freq: number;
}

interface IntroCharParticle {
  char: string;
  line: 0 | 1;
  col: number;
  totalCols: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  phase: number;
  glitchChar: string;
  glitchTimer: number;
}

interface FlowByte {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  text: string;
  phase: number;
  mutateAt: number;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  char: string;
}

interface Shockwave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

const CHARSETS: Record<CharsetKey, string> = {
  ascii: ' .·:`,-~=+*#%@',
  hex: ' .·:-=+0123456789ABCDEF',
  blocks: ' ·░▒▓█',
};

const BYTE_TOKENS = [
  '00', '01', '10', '11', '0x', '7F', 'A4', 'C9', 'E2', 'FF', '3B', '8D',
  '::', '>>', '<<', '++', '..', '==', '**', '##', '0', '1', '.', '+', ':',
];

const MUTATE_ASCII = '0123456789ABCDEFabcdef@#%*+=-:~<>[]{}';
const SESSION_AVATAR_KEY = 'ascii-flowing-bytes-avatar-v3';
const COLOR_TIERS = 16;

function themeColorForTier(theme: ThemeKey, lum: number): { fg: string; glow: string } {
  if (theme === 'cyber') {
    let r: number, g: number, b: number;
    if (lum < 0.35) {
      const t = lum / 0.35;
      r = 55 + 88 * t;
      g = 48 + 38 * t;
      b = 152 + 86 * t;
    } else if (lum < 0.75) {
      const t = (lum - 0.35) / 0.4;
      r = 143 - 87 * t;
      g = 86 + 118 * t;
      b = 238 + 14 * t;
    } else {
      const t = (lum - 0.75) / 0.25;
      r = 56 + 195 * t;
      g = 204 + 50 * t;
      b = 252 + 3 * t;
    }
    return {
      fg: `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`,
      glow: 'rgba(56, 189, 248, 0.85)',
    };
  }

  if (theme === 'matrix') {
    const g = Math.min(255, Math.round(70 + lum * 185));
    const r = Math.min(235, Math.round(lum > 0.78 ? (lum - 0.78) * 760 : 8 + lum * 28));
    const b = Math.min(210, Math.round(lum > 0.82 ? (lum - 0.82) * 600 : 20 + lum * 48));
    return {
      fg: `rgb(${r},${g},${b})`,
      glow: 'rgba(74, 222, 128, 0.85)',
    };
  }

  if (theme === 'amber') {
    let r: number, g: number, b: number;
    if (lum < 0.45) {
      const t = lum / 0.45;
      r = 118 + 106 * t;
      g = 38 + 70 * t;
      b = 20 + 24 * t;
    } else {
      const t = (lum - 0.45) / 0.55;
      r = 224 + 31 * t;
      g = 108 + 136 * t;
      b = 44 + 185 * t;
    }
    return {
      fg: `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`,
      glow: 'rgba(251, 191, 36, 0.85)',
    };
  }

  const v = Math.round(80 + lum * 175);
  return {
    fg: `rgb(${v},${Math.min(255, v + 12)},255)`,
    glow: 'rgba(147, 197, 253, 0.78)',
  };
}

const THEME_ACCENTS: Record<
  ThemeKey,
  { rgb: string; stream: string; line1: string; line2: string; pulse: string }
> = {
  cyber: {
    rgb: '56, 189, 248',
    stream: 'rgba(125, 211, 252, 0.25)',
    line1: 'rgba(232, 244, 255, 0.92)',
    line2: 'rgba(138, 165, 206, 0.76)',
    pulse: '#7dd3fc',
  },
  matrix: {
    rgb: '34, 197, 94',
    stream: 'rgba(74, 222, 128, 0.24)',
    line1: 'rgba(220, 252, 231, 0.92)',
    line2: 'rgba(110, 184, 134, 0.78)',
    pulse: '#4ade80',
  },
  amber: {
    rgb: '245, 158, 11',
    stream: 'rgba(251, 191, 36, 0.24)',
    line1: 'rgba(254, 243, 199, 0.92)',
    line2: 'rgba(196, 158, 108, 0.78)',
    pulse: '#fbbf24',
  },
  truecolor: {
    rgb: '147, 197, 253',
    stream: 'rgba(165, 180, 252, 0.25)',
    line1: 'rgba(241, 245, 249, 0.92)',
    line2: 'rgba(148, 163, 184, 0.78)',
    pulse: '#93c5fd',
  },
};

export interface UniverseConfig {
  name: string;
  introLine1: string;
  introLine2: string;
  avatarPath: string | null;
}

export class AsciiUniverseEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private off: HTMLCanvasElement;
  private octx: CanvasRenderingContext2D;
  private offSize = 72;

  private atlas: HTMLCanvasElement;
  private actx: CanvasRenderingContext2D;
  private atlasCell = 28;

  private config: UniverseConfig;
  private width = 1280;
  private height = 800;
  private dpr = 1;
  private rafId = 0;
  private lastTime = 0;
  private destroyed = false;

  private theme: ThemeKey = 'cyber';
  private force: ForceMode = 'repel';
  private charset: CharsetKey = 'ascii';
  private zeroG = false;
  private driftScale = 1.0;

  private mouse = { x: -9999, y: -9999, nx: 0, ny: 0, active: false };
  private avatarParticles: AvatarParticle[] = [];
  private edgeParticles: AvatarParticle[] = [];
  private wordParticles: WordParticle[] = [];
  private introChars: IntroCharParticle[] = [];
  private flowBytes: FlowByte[] = [];
  private embers: Ember[] = [];
  private waves: Shockwave[] = [];
  private uploadedImage: HTMLImageElement | null = null;

  constructor(canvas: HTMLCanvasElement, config: UniverseConfig) {
    this.canvas = canvas;
    this.config = config;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('Unable to acquire 2D context');
    this.ctx = ctx;

    this.off = document.createElement('canvas');
    this.off.width = this.offSize;
    this.off.height = this.offSize;
    this.octx = this.off.getContext('2d', { willReadFrequently: true })!;

    this.atlas = document.createElement('canvas');
    this.actx = this.atlas.getContext('2d')!;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.driftScale = 0.35;
    }

    this.resize();
    this.buildGlyphAtlas();
    this.initFlowBytes();
    this.buildWordmarkParticles(false);
    this.buildIntroParticles(false);
    this.bindEvents();

    // Re-sample wordmark once webfonts settle for crisp geometric strokes
    document.fonts?.ready?.then(() => {
      if (!this.destroyed) {
        this.buildGlyphAtlas();
        this.buildWordmarkParticles(true);
        this.layoutIntroParticles();
      }
    });

    const restored = this.tryRestoreSessionAvatar();
    if (!restored && config.avatarPath) {
      this.loadImageUrl(config.avatarPath).catch(() => this.rebuildAvatar(false));
    } else if (!restored) {
      this.rebuildAvatar(false);
    }

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  // ---- Layout Geometry (Left Floating Avatar + Right Flowing ASCII Typography) ----

  private getLayout() {
    const isMobile = this.width < 880;
    if (isMobile) {
      const radius = Math.min(this.width * 0.35, this.height * 0.22);
      const avatarX = this.width * 0.5;
      const avatarY = this.height * 0.31;
      const wordW = Math.min(this.width * 0.78, 340);
      const wordH = wordW * 0.29;
      const wordX = (this.width - wordW) * 0.5;
      const wordY = this.height * 0.57;
      return {
        isMobile,
        avatarX,
        avatarY,
        radius,
        wordX,
        wordY,
        wordW,
        wordH,
        introX: this.width * 0.5,
        introY: wordY + wordH + 26,
      };
    }

    const radius = Math.min(this.width * 0.20, this.height * 0.37, 290);
    const avatarX = this.width * 0.31;
    const avatarY = this.height * 0.50;

    const rightX = Math.max(avatarX + radius + 56, this.width * 0.54);
    const wordW = Math.min(this.width - rightX - 48, 410);
    const wordH = Math.min(118, wordW * 0.30);
    const blockH = wordH + 74;
    const wordY = this.height * 0.50 - blockH * 0.5;

    return {
      isMobile,
      avatarX,
      avatarY,
      radius,
      wordX: rightX,
      wordY,
      wordW,
      wordH,
      introX: rightX + 2,
      introY: wordY + wordH + 28,
    };
  }

  // ---- Pre-Rendered Glowing Glyph Sprite Atlas (Locked 60fps) ----

  private buildGlyphAtlas() {
    const chars = CHARSETS[this.charset];
    const cols = chars.length;
    const rows = COLOR_TIERS;
    const cell = this.atlasCell;

    this.atlas.width = cols * cell;
    this.atlas.height = rows * cell;
    const g = this.actx;
    g.clearRect(0, 0, this.atlas.width, this.atlas.height);
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    const fontPx = Math.round(cell * 0.54);
    g.font = `600 ${fontPx}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;

    for (let row = 0; row < rows; row++) {
      const lum = row / (rows - 1);
      const { fg, glow } = themeColorForTier(this.theme, lum);
      g.fillStyle = fg;

      if (lum > 0.6) {
        g.shadowColor = glow;
        g.shadowBlur = Math.round((lum - 0.52) * 14);
      } else {
        g.shadowBlur = 0;
      }

      for (let col = 0; col < cols; col++) {
        const ch = chars[col];
        if (ch === ' ') continue;
        g.fillText(ch, col * cell + cell * 0.5, row * cell + cell * 0.52);
      }
    }
    g.shadowBlur = 0;
  }

  // ---- Events & Hidden Keyboard Controls (Zero UI Chrome!) ----

  private bindEvents() {
    window.addEventListener('resize', this.onResize, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('pointerleave', this.onPointerLeave, { passive: true });
    window.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);
  }

  private onResize = () => {
    this.resize();
    this.initFlowBytes();
    this.layoutIntroParticles();
  };

  private onPointerMove = (e: PointerEvent) => {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.mouse.nx = (e.clientX / Math.max(1, this.width) - 0.5) * 2;
    this.mouse.ny = (e.clientY / Math.max(1, this.height) - 0.5) * 2;
    this.mouse.active = true;
  };

  private onPointerLeave = () => {
    this.mouse.active = false;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.triggerShockwave(e.clientX, e.clientY, 13);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === ' ') {
      e.preventDefault();
      const l = this.getLayout();
      this.triggerShockwave(l.avatarX, l.avatarY, 15);
    } else if (k === '1') {
      this.setTheme('cyber');
    } else if (k === '2') {
      this.setTheme('matrix');
    } else if (k === '3') {
      this.setTheme('amber');
    } else if (k === '4') {
      this.setTheme('truecolor');
    } else if (k === 'g') {
      this.setZeroG(!this.zeroG);
    } else if (k === 'f') {
      const modes: ForceMode[] = ['repel', 'vortex', 'ripple'];
      this.force = modes[(modes.indexOf(this.force) + 1) % modes.length];
    } else if (k === 'c') {
      const sets: CharsetKey[] = ['ascii', 'hex', 'blocks'];
      this.charset = sets[(sets.indexOf(this.charset) + 1) % sets.length];
      this.buildGlyphAtlas();
    } else if (k === 'u') {
      document.getElementById('global-avatar-input')?.click();
    }
  };

  public resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public setTheme(theme: ThemeKey) {
    this.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    this.buildGlyphAtlas();
  }

  public setZeroG(enabled: boolean) {
    this.zeroG = enabled;
    if (enabled) {
      for (let i = 0; i < this.avatarParticles.length; i++) {
        this.avatarParticles[i].vx += (Math.random() - 0.5) * 2.4;
        this.avatarParticles[i].vy += (Math.random() - 0.5) * 2.4;
      }
      for (let i = 0; i < this.wordParticles.length; i++) {
        this.wordParticles[i].vx += (Math.random() - 0.5) * 2.0;
        this.wordParticles[i].vy += (Math.random() - 0.5) * 2.0;
      }
    }
  }

  public triggerShockwave(cx: number, cy: number, power = 13) {
    this.waves.push({
      x: cx,
      y: cy,
      r: 8,
      maxR: Math.max(this.width, this.height) * 0.62,
      alpha: 0.72,
    });

    const applyImpulse = (p: { x: number; y: number; vx: number; vy: number }, scale = 1) => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy) + 1;
      const imp = (power * 100 * scale) / (dist + 38);
      p.vx += (dx / dist) * imp + (Math.random() - 0.5) * 3.4 * scale;
      p.vy += (dy / dist) * imp + (Math.random() - 0.5) * 3.4 * scale;
    };

    for (let i = 0; i < this.avatarParticles.length; i++) {
      applyImpulse(this.avatarParticles[i], 1.0);
    }
    for (let i = 0; i < this.wordParticles.length; i++) {
      applyImpulse(this.wordParticles[i], 0.9);
    }
    for (let i = 0; i < this.introChars.length; i++) {
      const ic = this.introChars[i];
      applyImpulse(ic, 0.75);
      ic.glitchTimer = 0.35 + Math.random() * 0.35;
    }
  }

  // ---- Avatar Upload & Persistence ----

  public async loadImageFile(file: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        this.loadImageUrl(dataUrl)
          .then(() => {
            try {
              if (dataUrl.length < 1_800_000) {
                sessionStorage.setItem(SESSION_AVATAR_KEY, dataUrl);
              }
            } catch {}
            resolve();
          })
          .catch(reject);
      };
      reader.readAsDataURL(file);
    });
  }

  public async loadImageUrl(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.uploadedImage = img;
        this.rebuildAvatar(true);
        const l = this.getLayout();
        this.triggerShockwave(l.avatarX, l.avatarY, 11);
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load avatar'));
      img.src = url;
    });
  }

  private tryRestoreSessionAvatar(): boolean {
    try {
      const dataUrl = sessionStorage.getItem(SESSION_AVATAR_KEY);
      if (!dataUrl) return false;
      this.loadImageUrl(dataUrl).catch(() => this.rebuildAvatar(false));
      return true;
    } catch {
      return false;
    }
  }

  // ---- Flowing Background Byte Currents ----

  private initFlowBytes() {
    this.flowBytes = [];
    const count = Math.min(145, Math.max(75, Math.floor((this.width * this.height) / 11500)));
    for (let i = 0; i < count; i++) {
      const z = 0.25 + Math.random() * 0.9;
      this.flowBytes.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        z,
        // Gentle horizontal byte-stream current flowing right & slightly upward
        vx: (0.22 + Math.random() * 0.48) * z,
        vy: (-0.08 + (Math.random() - 0.5) * 0.14) * z,
        text: BYTE_TOKENS[i % BYTE_TOKENS.length],
        phase: Math.random() * Math.PI * 2,
        mutateAt: performance.now() + 800 + Math.random() * 3500,
      });
    }
  }

  // ---- Sculpted Avatar Sampling ----

  private drawProceduralPortrait() {
    const s = this.offSize;
    const g = this.octx;
    g.clearRect(0, 0, s, s);
    g.fillStyle = '#000000';
    g.fillRect(0, 0, s, s);

    // Subtle cool monitor ambient backlight behind silhouette
    const backGlow = g.createRadialGradient(s * 0.44, s * 0.42, 3, s * 0.5, s * 0.48, s * 0.48);
    backGlow.addColorStop(0, 'rgba(60, 140, 220, 0.22)');
    backGlow.addColorStop(0.7, 'rgba(50, 70, 140, 0.06)');
    backGlow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = backGlow;
    g.fillRect(0, 0, s, s);

    // 1. Broad, structured Tech Hoodie shoulders (no V-necklace!)
    const hoodieGrad = g.createLinearGradient(s * 0.08, s * 0.64, s * 0.90, s * 0.96);
    hoodieGrad.addColorStop(0, '#a6d2f5');
    hoodieGrad.addColorStop(0.28, '#526896');
    hoodieGrad.addColorStop(0.68, '#1e253e');
    hoodieGrad.addColorStop(1, '#3b4a7a');
    g.fillStyle = hoodieGrad;
    g.beginPath();
    g.moveTo(s * 0.07, s * 0.96);
    g.lineTo(s * 0.11, s * 0.78);
    g.quadraticCurveTo(s * 0.16, s * 0.68, s * 0.34, s * 0.66);
    g.lineTo(s * 0.66, s * 0.66);
    g.quadraticCurveTo(s * 0.84, s * 0.68, s * 0.89, s * 0.78);
    g.lineTo(s * 0.93, s * 0.96);
    g.closePath();
    g.fill();

    // Raised hoodie collar + hood folds wrapping shoulders
    const hoodFoldGrad = g.createLinearGradient(s * 0.28, s * 0.60, s * 0.72, s * 0.74);
    hoodFoldGrad.addColorStop(0, '#cfe8ff');
    hoodFoldGrad.addColorStop(0.5, '#4c6290');
    hoodFoldGrad.addColorStop(1, '#2a355c');
    g.fillStyle = hoodFoldGrad;
    g.beginPath();
    g.moveTo(s * 0.29, s * 0.68);
    g.quadraticCurveTo(s * 0.32, s * 0.59, s * 0.40, s * 0.61);
    g.lineTo(s * 0.60, s * 0.61);
    g.quadraticCurveTo(s * 0.68, s * 0.59, s * 0.71, s * 0.68);
    g.quadraticCurveTo(s * 0.50, s * 0.75, s * 0.29, s * 0.68);
    g.closePath();
    g.fill();

    // Subtle vertical hoodie zipper seam & drawstrings
    g.strokeStyle = 'rgba(180, 220, 255, 0.55)';
    g.lineWidth = 1.0;
    g.beginPath();
    g.moveTo(s * 0.50, s * 0.71);
    g.lineTo(s * 0.50, s * 0.92);
    g.moveTo(s * 0.44, s * 0.70);
    g.lineTo(s * 0.43, s * 0.84);
    g.moveTo(s * 0.56, s * 0.70);
    g.lineTo(s * 0.57, s * 0.84);
    g.stroke();

    // 2. Neck (stronger, shadowed under jaw)
    const neckGrad = g.createLinearGradient(s * 0.40, s * 0.54, s * 0.60, s * 0.68);
    neckGrad.addColorStop(0, '#80a8da');
    neckGrad.addColorStop(0.55, '#3b4e7c');
    neckGrad.addColorStop(1, '#19203a');
    g.fillStyle = neckGrad;
    g.fillRect(s * 0.41, s * 0.55, s * 0.18, s * 0.14);

    // 3. Over-Ear Studio Headphones Band (iconic engineer silhouette)
    g.strokeStyle = '#9ecfff';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(s * 0.50, s * 0.37, s * 0.245, Math.PI * 1.04, Math.PI * 1.96);
    g.stroke();

    // Headphone earcups (left brightly lit by monitor, right rim-lit)
    g.fillStyle = '#c8e8ff';
    g.beginPath();
    g.roundRect(s * 0.235, s * 0.32, s * 0.062, s * 0.17, 2.5);
    g.fill();

    g.fillStyle = '#5c78b8';
    g.beginPath();
    g.roundRect(s * 0.703, s * 0.32, s * 0.062, s * 0.17, 2.5);
    g.fill();
    // Subtle glowing accent strip on earcups
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(s * 0.252, s * 0.355);
    g.lineTo(s * 0.252, s * 0.455);
    g.moveTo(s * 0.748, s * 0.355);
    g.lineTo(s * 0.748, s * 0.455);
    g.stroke();

    // 4. Angular Male / Tech-Engineer Head & Crisp Jawline
    const faceGrad = g.createRadialGradient(s * 0.38, s * 0.35, 2, s * 0.54, s * 0.44, s * 0.27);
    faceGrad.addColorStop(0, '#f4fbff');
    faceGrad.addColorStop(0.32, '#9ac9f0');
    faceGrad.addColorStop(0.68, '#415585');
    faceGrad.addColorStop(1, '#181e36');
    g.fillStyle = faceGrad;
    g.beginPath();
    g.moveTo(s * 0.31, s * 0.28);
    g.lineTo(s * 0.31, s * 0.45);
    g.lineTo(s * 0.36, s * 0.56);
    g.lineTo(s * 0.45, s * 0.615);
    g.lineTo(s * 0.55, s * 0.615);
    g.lineTo(s * 0.64, s * 0.56);
    g.lineTo(s * 0.69, s * 0.45);
    g.lineTo(s * 0.69, s * 0.28);
    g.quadraticCurveTo(s * 0.50, s * 0.18, s * 0.31, s * 0.28);
    g.closePath();
    g.fill();

    // 5. Short Modern Swept-Up Engineer Hair (clean cropped sides, textured top)
    const hairGrad = g.createLinearGradient(s * 0.30, s * 0.14, s * 0.68, s * 0.31);
    hairGrad.addColorStop(0, '#c2e4ff');
    hairGrad.addColorStop(0.42, '#4a629c');
    hairGrad.addColorStop(1, '#1a203b');
    g.fillStyle = hairGrad;
    g.beginPath();
    g.moveTo(s * 0.295, s * 0.31);
    g.lineTo(s * 0.30, s * 0.22);
    g.lineTo(s * 0.36, s * 0.165);
    g.lineTo(s * 0.44, s * 0.185);
    g.lineTo(s * 0.51, s * 0.155);
    g.lineTo(s * 0.62, s * 0.175);
    g.lineTo(s * 0.695, s * 0.23);
    g.lineTo(s * 0.705, s * 0.31);
    g.lineTo(s * 0.65, s * 0.27);
    g.lineTo(s * 0.48, s * 0.255);
    g.lineTo(s * 0.34, s * 0.285);
    g.closePath();
    g.fill();

    // Crisp rim light on right temple & angular jaw
    g.strokeStyle = '#c4a7ff';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(s * 0.69, s * 0.44);
    g.lineTo(s * 0.64, s * 0.555);
    g.lineTo(s * 0.55, s * 0.61);
    g.stroke();

    // 6. Sharp Rectangular Tech Glasses with Monitor Glare Reflection
    g.fillStyle = '#050812';
    g.strokeStyle = '#f2fbff';
    g.lineWidth = 1.5;
    // Left rectangular lens
    g.beginPath();
    g.roundRect(s * 0.335, s * 0.365, s * 0.145, s * 0.070, 1.4);
    g.fill();
    g.stroke();
    // Right rectangular lens
    g.beginPath();
    g.roundRect(s * 0.520, s * 0.365, s * 0.145, s * 0.070, 1.4);
    g.fill();
    g.stroke();
    // Crisp straight bridge & side temples
    g.beginPath();
    g.moveTo(s * 0.480, s * 0.392);
    g.lineTo(s * 0.520, s * 0.392);
    g.moveTo(s * 0.305, s * 0.390);
    g.lineTo(s * 0.335, s * 0.390);
    g.moveTo(s * 0.665, s * 0.390);
    g.lineTo(s * 0.695, s * 0.390);
    g.stroke();

    // Diagonal bright code-monitor reflection across lenses
    g.strokeStyle = '#7dd3fc';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(s * 0.360, s * 0.420);
    g.lineTo(s * 0.408, s * 0.376);
    g.moveTo(s * 0.422, s * 0.420);
    g.lineTo(s * 0.445, s * 0.398);
    g.moveTo(s * 0.545, s * 0.420);
    g.lineTo(s * 0.593, s * 0.376);
    g.moveTo(s * 0.607, s * 0.420);
    g.lineTo(s * 0.630, s * 0.398);
    g.stroke();

    // Nose bridge highlight & calm straight confident mouth
    g.strokeStyle = '#e8f7ff';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(s * 0.495, s * 0.435);
    g.lineTo(s * 0.488, s * 0.495);
    g.lineTo(s * 0.510, s * 0.498);
    g.stroke();

    g.strokeStyle = '#b4defa';
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(s * 0.445, s * 0.545);
    g.lineTo(s * 0.555, s * 0.542);
    g.stroke();

    // Subtle bottom fade so hoodie base dissolves cleanly into floating bytes
    const fade = g.createLinearGradient(0, s * 0.80, 0, s * 0.97);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = fade;
    g.fillRect(0, s * 0.80, s, s * 0.18);
  }

  private drawUploadedPortrait(img: HTMLImageElement) {
    const s = this.offSize;
    const g = this.octx;
    g.clearRect(0, 0, s, s);
    g.fillStyle = '#000000';
    g.fillRect(0, 0, s, s);

    const minSide = Math.min(img.width, img.height);
    const sx = (img.width - minSide) / 2;
    const sy = (img.height - minSide) / 2;
    g.drawImage(img, sx, sy, minSide, minSide, 0, 0, s, s);

    const mask = g.createRadialGradient(s * 0.5, s * 0.5, s * 0.28, s * 0.5, s * 0.5, s * 0.5);
    mask.addColorStop(0, 'rgba(0,0,0,0)');
    mask.addColorStop(0.72, 'rgba(0,0,0,0.22)');
    mask.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = mask;
    g.fillRect(0, 0, s, s);
  }

  private rebuildAvatar(morph = true) {
    if (this.uploadedImage) {
      this.drawUploadedPortrait(this.uploadedImage);
    } else {
      this.drawProceduralPortrait();
    }

    const s = this.offSize;
    const data = this.octx.getImageData(0, 0, s, s).data;
    const lumGrid = new Float32Array(s * s);
    const nonZero: number[] = [];

    for (let i = 0; i < s * s; i++) {
      const idx = i * 4;
      const l = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;
      lumGrid[i] = l;
      if (l > 0.05) nonZero.push(l);
    }

    nonZero.sort((a, b) => a - b);
    const pLow = nonZero[Math.floor(nonZero.length * 0.04)] ?? 0.05;
    const pHigh = nonZero[Math.floor(nonZero.length * 0.985)] ?? 0.95;
    const span = Math.max(0.25, pHigh - pLow);

    const prev = this.avatarParticles;
    const next: AvatarParticle[] = [];
    const edges: AvatarParticle[] = [];
    const { avatarX, avatarY, radius } = this.getLayout();

    let count = 0;
    for (let gy = 0; gy < s; gy++) {
      for (let gx = 0; gx < s; gx++) {
        const i = gy * s + gx;
        const raw = lumGrid[i];
        if (raw < 0.065) continue;

        let edgeGrad = 0;
        if (gx > 0 && gx < s - 1 && gy > 0 && gy < s - 1) {
          const dx = lumGrid[i + 1] - lumGrid[i - 1];
          const dy = lumGrid[i + s] - lumGrid[i - s];
          edgeGrad = Math.min(0.16, Math.hypot(dx, dy) * 0.25);
        }

        const linear = Math.max(0, Math.min(1, (raw - pLow * 0.55) / span));
        const lum = Math.max(0.14, Math.min(1, Math.pow(linear, 0.92) * 0.88 + 0.08 + edgeGrad));

        const idx = i * 4;
        const px = (gx / (s - 1)) * 2 - 1;
        const py = (gy / (s - 1)) * 2 - 1;
        const pz = (lum - 0.4) * 0.52;
        const edge = Math.min(1, Math.hypot(px, py));

        const existing = prev.length > 0 ? prev[count % prev.length] : null;
        count++;

        let p: AvatarParticle;
        if (morph && existing) {
          p = {
            x: existing.x,
            y: existing.y,
            z: existing.z,
            vx: existing.vx + (Math.random() - 0.5) * 1.4,
            vy: existing.vy + (Math.random() - 0.5) * 1.4,
            vz: existing.vz,
            px,
            py,
            pz,
            lum,
            r: data[idx],
            g: data[idx + 1],
            b: data[idx + 2],
            edge,
            phase: existing.phase,
            freqX: existing.freqX,
            freqY: existing.freqY,
            amp: existing.amp,
          };
        } else {
          const ang = Math.random() * Math.PI * 2;
          const dist = radius * (0.35 + Math.random() * 1.15);
          p = {
            x: avatarX + Math.cos(ang) * dist,
            y: avatarY + Math.sin(ang) * dist,
            z: (Math.random() - 0.5) * 120,
            vx: (Math.random() - 0.5) * 2.2,
            vy: (Math.random() - 0.5) * 2.2,
            vz: 0,
            px,
            py,
            pz,
            lum,
            r: data[idx],
            g: data[idx + 1],
            b: data[idx + 2],
            edge,
            phase: Math.random() * Math.PI * 2,
            freqX: 0.65 + Math.random() * 1.15,
            freqY: 0.55 + Math.random() * 1.2,
            amp: 1.0 + Math.random() * 2.2,
          };
        }

        next.push(p);
        if (edge > 0.48) edges.push(p);
      }
    }

    this.avatarParticles = next;
    this.edgeParticles = edges.length > 0 ? edges : next;
  }

  // ---- Flowing ASCII Wordmark Particles (Right-Upper Big Name) ----

  private buildWordmarkParticles(morph = true) {
    const cols = 48;
    const rows = 14;
    const tmp = document.createElement('canvas');
    tmp.width = cols;
    tmp.height = rows;
    const g = tmp.getContext('2d', { willReadFrequently: true })!;
    g.clearRect(0, 0, cols, rows);

    const text = this.config.name.trim() || 'NIC';
    g.fillStyle = '#ffffff';
    g.textBaseline = 'middle';
    g.textAlign = 'left';

    let sampleFont = rows * 1.08;
    const makeFont = (px: number) =>
      `900 ${px}px "Space Grotesk", "Arial Black", -apple-system, BlinkMacSystemFont, sans-serif`;
    g.font = makeFont(sampleFont);
    const letterGap = 2.6;

    const measureSpaced = (str: string) => {
      let total = 0;
      for (let i = 0; i < str.length; i++) {
        total += g.measureText(str[i]).width;
        if (i < str.length - 1) total += letterGap;
      }
      return total;
    };

    while (measureSpaced(text) > cols * 0.9 && sampleFont > 7) {
      sampleFont -= 0.5;
      g.font = makeFont(sampleFont);
    }

    const totalW = measureSpaced(text);
    let cursorX = this.width < 880 ? (cols - totalW) * 0.5 : 0.6;
    const midY = rows * 0.52;

    for (let i = 0; i < text.length; i++) {
      g.fillText(text[i], cursorX, midY);
      cursorX += g.measureText(text[i]).width + letterGap;
    }

    const img = g.getImageData(0, 0, cols, rows).data;
    const layout = this.getLayout();
    const prev = this.wordParticles;
    const next: WordParticle[] = [];

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const alpha = img[(r * cols + c) * 4 + 3] / 255;
        if (alpha < 0.18) continue;

        const ux = (c + 0.5) / cols;
        const uy = (r + 0.5) / rows;
        const tx = layout.wordX + ux * layout.wordW;
        const ty = layout.wordY + uy * layout.wordH;
        const existing = prev.length > 0 ? prev[idx % prev.length] : null;
        idx++;

        if (morph && existing) {
          next.push({
            x: existing.x,
            y: existing.y,
            vx: existing.vx,
            vy: existing.vy,
            ux,
            uy,
            lum: Math.min(1, 0.45 + alpha * 0.55),
            phase: existing.phase,
            freq: existing.freq,
          });
        } else {
          next.push({
            x: tx + (Math.random() - 0.5) * 32,
            y: ty + (Math.random() - 0.5) * 32,
            vx: 0,
            vy: 0,
            ux,
            uy,
            lum: Math.min(1, 0.45 + alpha * 0.55),
            phase: Math.random() * Math.PI * 2,
            freq: 0.85 + Math.random() * 1.15,
          });
        }
      }
    }

    this.wordParticles = next;
  }

  // ---- Pure ASCII Intro Lines as Flowing Byte Particles ----

  private buildIntroParticles(morph = true) {
    const lines = [this.config.introLine1, this.config.introLine2];
    const next: IntroCharParticle[] = [];

    lines.forEach((line, lineIdx) => {
      const chars = Array.from(line);
      chars.forEach((ch, col) => {
        if (ch === ' ') return;
        next.push({
          char: ch,
          line: lineIdx as 0 | 1,
          col,
          totalCols: chars.length,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          tx: 0,
          ty: 0,
          phase: col * 0.22 + lineIdx * 1.4,
          glitchChar: ch,
          glitchTimer: morph ? 0 : 0.25 + col * 0.025,
        });
      });
    });

    this.introChars = next;
    this.layoutIntroParticles(true);
  }

  private layoutIntroParticles(resetPos = false) {
    const layout = this.getLayout();
    const isMobile = layout.isMobile;
    const step0 = isMobile ? 7.4 : 8.8;
    const step1 = isMobile ? 6.8 : 7.8;

    for (let i = 0; i < this.introChars.length; i++) {
      const p = this.introChars[i];
      const step = p.line === 0 ? step0 : step1;
      const lineW = p.totalCols * step;
      const startX = isMobile ? layout.introX - lineW * 0.5 : layout.introX;
      p.tx = startX + p.col * step + step * 0.5;
      p.ty = layout.introY + p.line * 26;

      if (resetPos) {
        p.x = p.tx + (Math.random() - 0.5) * 16;
        p.y = p.ty + (Math.random() - 0.5) * 16;
      }
    }
  }

  private spawnEmber() {
    if (this.edgeParticles.length === 0 || this.embers.length > 60) return;
    const src = this.edgeParticles[Math.floor(Math.random() * this.edgeParticles.length)];
    const l = this.getLayout();
    const dx = src.x - l.avatarX;
    const dy = src.y - l.avatarY;
    const dist = Math.hypot(dx, dy) + 1;

    this.embers.push({
      x: src.x,
      y: src.y,
      // Drift gently rightward into the flowing byte stream!
      vx: (dx / dist) * (0.25 + Math.random() * 0.45) + 0.35 + Math.random() * 0.3,
      vy: (dy / dist) * (0.18 + Math.random() * 0.32) - 0.14,
      life: 0,
      maxLife: 1.5 + Math.random() * 2.2,
      char: BYTE_TOKENS[Math.floor(Math.random() * BYTE_TOKENS.length)],
    });
  }

  // ---- Main Unified 60fps Render Loop ----

  private loop = (now: number) => {
    if (this.destroyed) return;

    const dt = Math.min(0.033, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const t = now * 0.001;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const accent = THEME_ACCENTS[this.theme];
    const layout = this.getLayout();

    // 1. Flowing Cosmic Byte Streams across the Deep-Space Void
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '10.5px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = accent.stream;

    for (let i = 0; i < this.flowBytes.length; i++) {
      const b = this.flowBytes[i];
      b.x += b.vx;
      b.y += b.vy + Math.sin(t * 0.8 + b.phase) * 0.16;

      if (b.x > this.width + 24) {
        b.x = -24;
        b.y = Math.random() * this.height;
      }
      if (b.y < -18) b.y = this.height + 18;
      if (b.y > this.height + 18) b.y = -18;

      if (now > b.mutateAt) {
        b.text = BYTE_TOKENS[Math.floor(Math.random() * BYTE_TOKENS.length)];
        b.mutateAt = now + 1200 + Math.random() * 4200;
      }

      const px = b.x + (this.mouse.active ? -this.mouse.nx * 14 * b.z : 0);
      const py = b.y + (this.mouse.active ? -this.mouse.ny * 10 * b.z : 0);
      ctx.fillText(b.text, px, py);

      if (this.mouse.active) {
        const dx = px - this.mouse.x;
        const dy = py - this.mouse.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < 145 * 145) {
          const alpha = (1 - Math.sqrt(dSq) / 145) * 0.18;
          ctx.strokeStyle = `rgba(${accent.rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(this.mouse.x, this.mouse.y);
          ctx.stroke();
          ctx.fillStyle = accent.stream;
        }
      }
    }

    // 2. Shockwave Rings
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += 430 * dt;
      w.alpha *= 0.935;
      if (w.alpha < 0.018 || w.r > w.maxR) {
        this.waves.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${accent.rgb}, ${(w.alpha * 0.42).toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // 3. Drifting Byte Embers streaming softly off the avatar into the void
    if (Math.random() < 0.5) this.spawnEmber();
    ctx.font = '9.5px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.life += dt;
      if (em.life >= em.maxLife) {
        this.embers.splice(i, 1);
        continue;
      }
      em.x += em.vx;
      em.y += em.vy + Math.sin(t * 2.2 + i) * 0.15;
      const a = Math.sin((em.life / em.maxLife) * Math.PI) * 0.52;
      ctx.fillStyle = `rgba(${accent.rgb}, ${a.toFixed(3)})`;
      ctx.fillText(em.char, em.x, em.y);
    }

    const chars = CHARSETS[this.charset];
    const charLen = chars.length;
    const cell = this.atlasCell;
    const springK = this.zeroG ? 0.009 : 0.085;
    const damping = this.zeroG ? 0.97 : 0.83;
    const interactR = 108;
    const interactRSq = interactR * interactR;

    // Helper for applying active mouse force field to any particle
    const applyMouseForce = (p: { x: number; y: number; vx: number; vy: number }, mult = 1) => {
      if (!this.mouse.active) return;
      const dx = p.x - this.mouse.x;
      const dy = p.y - this.mouse.y;
      const dSq = dx * dx + dy * dy;
      if (dSq >= interactRSq || dSq <= 0.1) return;
      const dist = Math.sqrt(dSq);
      const falloff = 1 - dist / interactR;
      const nx = dx / dist;
      const ny = dy / dist;

      if (this.force === 'repel') {
        const f = falloff * falloff * 6.0 * mult;
        p.vx += nx * f;
        p.vy += ny * f;
      } else if (this.force === 'vortex') {
        const swirl = falloff * 4.8 * mult;
        p.vx += -ny * swirl - nx * falloff * 0.8 * mult;
        p.vy += nx * swirl - ny * falloff * 0.8 * mult;
      } else {
        const wave = Math.sin(dist * 0.19 - t * 13) * falloff * 4.0 * mult;
        p.vx += nx * wave;
        p.vy += ny * wave;
      }
    };

    // 4. Floating ASCII Avatar Particles (Left Stage)
    const isTrueColor = this.theme === 'truecolor';
    const driftMult = this.driftScale * (this.zeroG ? 4.4 : 1.0);
    const tiltY = this.mouse.active ? this.mouse.nx * 0.17 : Math.sin(t * 0.45) * 0.065;
    const tiltX = this.mouse.active ? -this.mouse.ny * 0.12 : Math.cos(t * 0.38) * 0.045;
    const cosY = Math.cos(tiltY);
    const sinY = Math.sin(tiltY);
    const cosX = Math.cos(tiltX);
    const sinX = Math.sin(tiltX);

    const drawSize = Math.max(12, Math.min(20, ((layout.radius * 2) / this.offSize) * 1.95));
    const halfDraw = drawSize * 0.5;

    if (isTrueColor) {
      const fontPx = Math.max(7, Math.min(11, Math.round((layout.radius * 2) / this.offSize) + 1));
      ctx.font = `600 ${fontPx}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
    }

    for (let i = 0; i < this.avatarParticles.length; i++) {
      const p = this.avatarParticles[i];
      const x0 = p.px * layout.radius;
      const y0 = p.py * layout.radius;
      const z0 = p.pz * layout.radius;

      const rx = x0 * cosY + z0 * sinY;
      const rz1 = -x0 * sinY + z0 * cosY;
      const ry = y0 * cosX - rz1 * sinX;
      const rz = y0 * sinX + rz1 * cosX;
      const persp = 720 / (720 - rz);

      const edgeBoost = 0.72 + p.edge * 1.85;
      const floatX = Math.sin(t * p.freqX + p.phase) * p.amp * edgeBoost * driftMult;
      const floatY = Math.cos(t * p.freqY + p.phase * 1.37) * p.amp * edgeBoost * driftMult;

      p.vx += (layout.avatarX + rx * persp + floatX - p.x) * springK;
      p.vy += (layout.avatarY + ry * persp + floatY - p.y) * springK;
      p.vz += (rz - p.z) * 0.06;

      applyMouseForce(p, 1.0);

      p.vx *= damping;
      p.vy *= damping;
      p.vz *= 0.86;
      p.x += p.vx;
      p.y += p.vy;
      p.z += p.vz;

      const speed = Math.abs(p.vx) + Math.abs(p.vy);
      // Periodic traveling byte wave across the portrait
      const wavePulse = Math.sin(p.px * 4 - t * 2.4) > 0.94 ? 0.12 : 0;
      const lum = Math.max(0.08, Math.min(1, p.lum + speed * 0.032 + wavePulse));

      let ci = Math.max(1, Math.min(charLen - 1, Math.floor(lum * (charLen - 1))));
      if (wavePulse > 0 || (speed > 2.2 && Math.random() < 0.22) || Math.random() < 0.003) {
        ci = Math.max(1, Math.min(charLen - 1, ci + (Math.random() < 0.5 ? -1 : 1)));
      }

      if (isTrueColor) {
        const lift = 1.15 + speed * 0.02;
        const r = Math.min(255, Math.round(p.r * lift + 10));
        const g = Math.min(255, Math.round(p.g * lift + 10));
        const b = Math.min(255, Math.round(p.b * lift + 12));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillText(chars[ci], p.x, p.y);
      } else {
        const tier = Math.min(COLOR_TIERS - 1, Math.max(0, Math.floor(lum * (COLOR_TIERS - 1))));
        ctx.drawImage(
          this.atlas,
          ci * cell,
          tier * cell,
          cell,
          cell,
          p.x - halfDraw,
          p.y - halfDraw,
          drawSize,
          drawSize
        );
      }
    }

    // 5. Flowing ASCII Byte Wordmark Particles (Right-Upper Big Name)
    const wordDraw = Math.max(12, Math.min(18, (layout.wordW / 48) * 1.9));
    const halfWord = wordDraw * 0.5;
    const wordSpring = this.zeroG ? 0.015 : 0.135;
    const wordDamp = this.zeroG ? 0.955 : 0.79;
    const wordDrift = this.zeroG ? 4.5 : 0.9 * this.driftScale;

    // Traveling luminous byte wave sweeping continuously across NIC
    const sweepPos = ((t * 0.42) % 1.8) - 0.3;

    for (let i = 0; i < this.wordParticles.length; i++) {
      const p = this.wordParticles[i];
      const tx = layout.wordX + p.ux * layout.wordW;
      const ty = layout.wordY + p.uy * layout.wordH;

      const fx = Math.sin(t * p.freq + p.phase) * wordDrift;
      const fy = Math.cos(t * p.freq * 1.15 + p.phase) * wordDrift;

      p.vx += (tx + fx - p.x) * wordSpring;
      p.vy += (ty + fy - p.y) * wordSpring;

      applyMouseForce(p, 0.85);

      p.vx *= wordDamp;
      p.vy *= wordDamp;
      p.x += p.vx;
      p.y += p.vy;

      const speed = Math.abs(p.vx) + Math.abs(p.vy);
      const distSweep = Math.abs(p.ux - sweepPos);
      const inWave = distSweep < 0.09;
      const waveBoost = inWave ? (1 - distSweep / 0.09) * 0.35 : 0;

      // Subtle diagonal color gradient + flowing wave brightness
      const lum = Math.max(0.35, Math.min(1, p.lum * 0.85 + (1 - p.ux) * 0.15 + waveBoost + speed * 0.05));
      let ci = Math.max(2, Math.min(charLen - 1, Math.floor(lum * (charLen - 1))));
      if (inWave || (speed > 1.4 && Math.random() < 0.3) || Math.random() < 0.008) {
        ci = Math.max(2, Math.min(charLen - 1, Math.floor(Math.random() * (charLen - 2)) + 2));
      }

      const tier = Math.min(COLOR_TIERS - 1, Math.max(4, Math.floor(lum * (COLOR_TIERS - 1))));
      ctx.drawImage(
        this.atlas,
        ci * cell,
        tier * cell,
        cell,
        cell,
        p.x - halfWord,
        p.y - halfWord,
        wordDraw,
        wordDraw
      );
    }

    // 6. Pure ASCII 2-Line Intro as Flowing Floating Bytes (Same Physics Field!)
    const introSweep = ((t * 0.32) % 2.4) - 0.25;
    const introSpring = this.zeroG ? 0.018 : 0.16;
    const introDamp = this.zeroG ? 0.945 : 0.78;
    const introDrift = this.zeroG ? 3.8 : 0.85 * this.driftScale;

    for (let i = 0; i < this.introChars.length; i++) {
      const p = this.introChars[i];
      const normCol = p.col / Math.max(1, p.totalCols);
      const waveY = Math.sin(t * 1.9 - p.col * 0.24 + p.line * 1.5) * introDrift;
      const waveX = Math.cos(t * 1.3 + p.phase) * introDrift * 0.45;

      p.vx += (p.tx + waveX - p.x) * introSpring;
      p.vy += (p.ty + waveY - p.y) * introSpring;

      applyMouseForce(p, 0.72);

      p.vx *= introDamp;
      p.vy *= introDamp;
      p.x += p.vx;
      p.y += p.vy;

      const speed = Math.abs(p.vx) + Math.abs(p.vy);
      const sweepDist = Math.abs(normCol - (introSweep - p.line * 0.18));
      const inSweep = sweepDist < 0.065;

      if (p.glitchTimer > 0) p.glitchTimer -= dt;
      if (inSweep || speed > 1.5) {
        p.glitchTimer = Math.max(p.glitchTimer, 0.12);
      }

      let displayChar = p.char;
      const isFlowing = p.glitchTimer > 0 || Math.random() < 0.0025;
      if (isFlowing) {
        if (Math.random() < 0.45 || p.glitchChar === p.char) {
          p.glitchChar = MUTATE_ASCII[Math.floor(Math.random() * MUTATE_ASCII.length)];
        }
        displayChar = p.glitchChar;
      }

      const fontPx = p.line === 0 ? (layout.isMobile ? 12 : 14) : (layout.isMobile ? 10.5 : 12);
      ctx.font = `${p.line === 0 ? 500 : 400} ${fontPx}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = inSweep || speed > 1.5
        ? accent.pulse
        : p.line === 0
          ? accent.line1
          : accent.line2;

      ctx.fillText(displayChar, p.x, p.y);
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('keydown', this.onKeyDown);
  }
}
