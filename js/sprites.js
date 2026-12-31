// Photorealistic Sprite Loader with Automatic Border Flood-Fill Background Removal & Tight Cropping
export const SPRITES = {};

const SPRITE_FILES = {
  bread: { src: './assets/bread.jpg', minLum: 222, maxSpread: 26 },
  egg: { src: './assets/egg.jpg', minLum: 240, maxSpread: 14 },
  ham: { src: './assets/ham.jpg', minLum: 220, maxSpread: 28 },
  bacon: { src: './assets/bacon.jpg', minLum: 222, maxSpread: 26 },
  veggie: { src: './assets/veggie.jpg', minLum: 220, maxSpread: 28 },
  cheese: { src: './assets/cheese.jpg', minLum: 222, maxSpread: 26 },
};

// Procedural glossy 3D-shaded sauce drizzle sprites (Ketchup, Mayo, Mustard)
function createSauceDrizzleSprite(baseColor, darkColor, highlightColor, phaseOffset = 0, angleDeg = 0) {
  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.translate(-size / 2, -size / 2);

  const drawWave = () => {
    ctx.beginPath();
    const rows = 4;
    const startY = 44 + phaseOffset;
    const stepY = 30;
    for (let i = 0; i <= rows; i++) {
      const y = startY + i * stepY;
      const xLeft = 34;
      const xRight = size - 34;
      if (i === 0) {
        ctx.moveTo(xLeft, y);
      } else {
        const prevY = startY + (i - 1) * stepY;
        const ctrlX = i % 2 === 1 ? xRight + 14 : xLeft - 14;
        const targetX = i % 2 === 1 ? xRight : xLeft;
        ctx.quadraticCurveTo(ctrlX, (prevY + y) / 2, targetX, y);
      }
    }
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 4;
  drawWave();
  ctx.strokeStyle = darkColor;
  ctx.lineWidth = 22;
  ctx.stroke();
  ctx.restore();

  // Main glossy sauce body
  drawWave();
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = 17;
  ctx.stroke();

  // Specular wet sheen highlight
  ctx.save();
  ctx.translate(-2, -3);
  drawWave();
  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.65;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return canvas.toDataURL('image/png');
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function processWhiteBgToTransparent(img, minLum = 222, maxSpread = 26) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  const visited = new Uint8Array(size * size);
  const isBg = new Uint8Array(size * size);

  const checkBg = (idx) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const spread = maxC - minC;
    const lum = (r + g + b) / 3;
    return lum >= minLum && spread <= maxSpread;
  };

  // BFS flood-fill from all 4 borders
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;

  const enqueue = (x, y) => {
    const idx = y * size + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (checkBg(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < size; x++) {
    enqueue(x, 0);
    enqueue(x, size - 1);
  }
  for (let y = 1; y < size - 1; y++) {
    enqueue(0, y);
    enqueue(size - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;
    if (x > 0) enqueue(x - 1, y);
    if (x < size - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < size - 1) enqueue(x, y + 1);
  }

  // Apply transparency + soft 1px feathering on boundary
  let minX = size, minY = size, maxX = 0, maxY = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const p = idx * 4;
      if (isBg[idx]) {
        data[p + 3] = 0;
      } else {
        // Check if adjacent to background for subtle anti-alias feather
        let bgNeighbors = 0;
        if (x > 0 && isBg[idx - 1]) bgNeighbors++;
        if (x < size - 1 && isBg[idx + 1]) bgNeighbors++;
        if (y > 0 && isBg[idx - size]) bgNeighbors++;
        if (y < size - 1 && isBg[idx + size]) bgNeighbors++;

        if (bgNeighbors > 0) {
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          if (lum > minLum - 22) {
            data[p + 3] = Math.round(255 * (1 - bgNeighbors * 0.2));
          }
        }
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tight crop with small padding so sprites fill slots nicely
  if (maxX <= minX || maxY <= minY) {
    return canvas.toDataURL('image/png');
  }
  const pad = 6;
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(size - cx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(size - cy, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d').drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  return out.toDataURL('image/png');
}

// Procedural Golden Bread & Sauce Bomb special power-block sprites
function createGoldenBreadSprite(baseImg) {
  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Golden radial aura
  const grad = ctx.createRadialGradient(size / 2, size / 2, 18, size / 2, size / 2, 92);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  grad.addColorStop(0.65, 'rgba(250, 204, 21, 0.55)');
  grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (baseImg) {
    ctx.save();
    ctx.filter = 'brightness(1.25) saturate(1.8) sepia(0.35)';
    ctx.drawImage(baseImg, 18, 18, size - 36, size - 36);
    ctx.restore();
  }

  // Sparkle stars
  const drawStar = (cx, cy, r) => {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a + Math.PI / 4) * (r * 0.28), cy + Math.sin(a + Math.PI / 4) * (r * 0.28));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawStar(44, 42, 18);
  drawStar(158, 52, 14);
  drawStar(148, 152, 16);

  return canvas.toDataURL('image/png');
}

function createSauceBombSprite() {
  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Fiery glowing aura
  const grad = ctx.createRadialGradient(size / 2, size / 2, 15, size / 2, size / 2, 90);
  grad.addColorStop(0, 'rgba(254, 215, 170, 0.9)');
  grad.addColorStop(0.55, 'rgba(239, 68, 68, 0.45)');
  grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Draw 3 mini squeeze bottles (Ketchup red, Mayo cream, Mustard yellow)
  const bottles = [
    { x: 58, y: 108, rot: -0.22, color: '#ef4444', cap: '#991b1b' },
    { x: 142, y: 108, rot: 0.22, color: '#eab308', cap: '#a16207' },
    { x: 100, y: 98, rot: 0, color: '#fef9c3', cap: '#d97706' },
  ];

  for (const b of bottles) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    // Nozzle
    ctx.fillStyle = b.cap;
    ctx.beginPath();
    ctx.moveTo(-7, -42);
    ctx.lineTo(0, -64);
    ctx.lineTo(7, -42);
    ctx.closePath();
    ctx.fill();
    // Bottle body
    ctx.fillStyle = b.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-24, -42, 48, 86, 14);
    ctx.fill();
    ctx.stroke();
    // Gloss stripe
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.roundRect(-14, -32, 8, 64, 4);
    ctx.fill();
    ctx.restore();
  }

  // "BOMB" badge
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(42, 134, 116, 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💥 소스폭탄', 100, 152);

  return canvas.toDataURL('image/png');
}

function createTintedBreadSprite(baseImg, filterStr, herbDots = false, grainDots = false) {
  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (baseImg) {
    ctx.save();
    ctx.filter = filterStr;
    ctx.drawImage(baseImg, 14, 14, size - 28, size - 28);
    ctx.restore();
  }

  // Wholewheat oat/grain specks
  if (grainDots) {
    ctx.fillStyle = '#fde68a';
    const pts = [[55,65],[135,58],[82,115],[145,122],[68,148],[115,82],[95,142],[125,152]];
    for (const [x, y] of pts) {
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 2.6, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Garlic butter glaze + green parsley flecks
  if (herbDots) {
    const g = ctx.createRadialGradient(100, 100, 12, 100, 100, 74);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.52)');
    g.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#16a34a';
    const pts = [[62,68],[132,72],[95,94],[74,126],[128,130],[105,62],[85,145],[142,102]];
    for (const [x, y] of pts) {
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return canvas.toDataURL('image/png');
}

export async function preloadAllSprites() {
  // Generate crisp 3-color sauce drizzle & special block sprites
  SPRITES.ketchup = createSauceDrizzleSprite('#dc2626', '#991b1b', '#fca5a5', -6, -8);
  SPRITES.mayo = createSauceDrizzleSprite('#fefce8', '#d6cfc0', '#ffffff', 4, 8);
  SPRITES.mustard = createSauceDrizzleSprite('#eab308', '#a16207', '#fef08a', -2, -24);
  SPRITES.saucebomb = createSauceBombSprite();

  const entries = Object.entries(SPRITE_FILES);
  await Promise.all(
    entries.map(async ([id, cfg]) => {
      try {
        const img = await loadImage(cfg.src);
        SPRITES[id] = processWhiteBgToTransparent(img, cfg.minLum, cfg.maxSpread);
      } catch {
        SPRITES[id] = null;
      }
    })
  );

  // Build Golden, Wholewheat, and Garlic breads from processed transparent bread sprite
  if (SPRITES.bread) {
    try {
      const breadImg = await loadImage(SPRITES.bread);
      SPRITES.goldbread = createGoldenBreadSprite(breadImg);
      SPRITES.wholewheat = createTintedBreadSprite(breadImg, 'brightness(0.76) saturate(1.15) sepia(0.45)', false, true);
      SPRITES.garlic = createTintedBreadSprite(breadImg, 'brightness(1.12) saturate(1.25) hue-rotate(8deg)', true, false);
    } catch {
      SPRITES.goldbread = SPRITES.bread;
      SPRITES.wholewheat = SPRITES.bread;
      SPRITES.garlic = SPRITES.bread;
    }
  }
}
