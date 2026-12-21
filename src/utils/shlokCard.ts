import type {GitaChapter, GitaVerse, LanguageMode, ReadingTheme, UiLocale} from '../types/gita';

export interface ShlokCardOptions {
  theme: ReadingTheme;
  language: LanguageMode;
  uiLocale: UiLocale;
}

export interface RenderedShlokCard {
  blob: Blob;
  dataUrl: string;
  filename: string;
}

interface CardPalette {
  bg: string;
  bgGlow: string;
  frameOuter: string;
  frameInner: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  divider: string;
}

const PALETTES: Record<ReadingTheme, CardPalette> = {
  parchment: {
    bg: '#FBF8F1',
    bgGlow: 'rgba(184, 74, 23, 0.06)',
    frameOuter: '#D8CCB4',
    frameInner: '#E7DEC9',
    accent: '#B84A17',
    textPrimary: '#1E1B18',
    textSecondary: '#443D36',
    textMuted: '#6C6357',
    divider: '#D6C7AE',
  },
  warm: {
    bg: '#FAF2E6',
    bgGlow: 'rgba(194, 81, 27, 0.08)',
    frameOuter: '#D4BC9A',
    frameInner: '#E6D4BC',
    accent: '#C2511B',
    textPrimary: '#261E17',
    textSecondary: '#4E3F32',
    textMuted: '#756250',
    divider: '#D4BC9A',
  },
  night: {
    bg: '#161412',
    bgGlow: 'rgba(224, 125, 66, 0.11)',
    frameOuter: '#3F3830',
    frameInner: '#2E2923',
    accent: '#E07D42',
    textPrimary: '#F0E9DA',
    textSecondary: '#CFC5B5',
    textMuted: '#9B9080',
    divider: '#3C352E',
  },
};

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines?: number,
): string[] {
  const paragraphs = text
    .replace(/\r/g, '')
    .split('\n')
    .map(p => p.trim())
    .filter(Boolean);

  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
        }
        current = word;
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  if (maxLines && lines.length > maxLines) {
    const clipped = lines.slice(0, maxLines);
    let last = clipped[maxLines - 1];
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    clipped[maxLines - 1] = `${last}…`;
    return clipped;
  }

  return lines;
}

function loadAppIcon(): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/app-icon.png';
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderShlokCard(
  verse: GitaVerse,
  chapter: GitaChapter | undefined,
  options: ShlokCardOptions,
): Promise<RenderedShlokCard> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading promise rejects
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable');
  }

  const palette = PALETTES[options.theme] || PALETTES.parchment;
  const isHiUi = options.uiLocale === 'hi';
  const showHindi = (options.language === 'both' || options.language === 'hi') && Boolean(verse.hindi);
  const showEnglish =
    (options.language === 'both' || options.language === 'en') && Boolean(verse.english);

  // 1. Background fill + subtle editorial radial glow
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 240, 40, width / 2, 320, 680);
  glow.addColorStop(0, palette.bgGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2. Museum-editorial double hairline frame
  ctx.strokeStyle = palette.frameOuter;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 24);
  ctx.stroke();

  ctx.strokeStyle = palette.frameInner;
  ctx.lineWidth = 1.25;
  drawRoundedRect(ctx, 56, 56, width - 112, height - 112, 16);
  ctx.stroke();

  // Subtle corner diamond accents
  const corners = [
    [56, 56],
    [width - 56, 56],
    [56, height - 56],
    [width - 56, height - 56],
  ];
  ctx.fillStyle = palette.accent;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const contentWidth = width - 208; // 872px measure
  const centerX = width / 2;

  // 3. Top Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = palette.accent;
  ctx.font = '600 26px "Noto Serif Devanagari", Georgia, serif';
  ctx.fillText('॥ श्रीमद्भगवद्गीता ॥', centerX, 126);

  const chapterSubtitle = isHiUi
    ? `अध्याय ${verse.chapter} · श्लोक ${verse.verse}${chapter ? ` · ${chapter.name}` : ''}`
    : `Chapter ${verse.chapter} · Verse ${verse.verse}${
        chapter ? ` · ${chapter.name_transliterated}` : ''
      }`;

  ctx.fillStyle = palette.textMuted;
  ctx.font = isHiUi
    ? '500 24px "Noto Serif Devanagari", sans-serif'
    : '500 23px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(chapterSubtitle, centerX, 174);

  // Thin top ornament line
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 160, 212);
  ctx.lineTo(centerX + 160, 212);
  ctx.stroke();

  // 4. Adaptive vertical layout so long shloks & translations fit harmoniously without clipping
  const topBound = 248;
  const bottomBound = 1170;
  const availableHeight = bottomBound - topBound;

  const scales = [1, 0.92, 0.84, 0.76, 0.68];
  let chosen = {
    sanskritFontSize: 44,
    sanskritLineHeight: 72,
    sanskritLines: [] as string[],
    hindiFontSize: 30,
    hindiLineHeight: 48,
    hindiLines: [] as string[],
    englishFontSize: 28,
    englishLineHeight: 43,
    englishLines: [] as string[],
    blockGap: 42,
    totalHeight: 0,
  };

  for (const s of scales) {
    const sanskritFontSize = Math.round(44 * s);
    const sanskritLineHeight = Math.round(70 * s);
    const hindiFontSize = Math.round((showEnglish ? 29 : 34) * s);
    const hindiLineHeight = Math.round((showEnglish ? 47 : 55) * s);
    const englishFontSize = Math.round((showHindi ? 27 : 32) * s);
    const englishLineHeight = Math.round((showHindi ? 42 : 50) * s);
    const blockGap = Math.round(38 * s);

    ctx.font = `600 ${sanskritFontSize}px "Noto Serif Devanagari", serif`;
    const sanskritLines = wrapTextLines(ctx, verse.sanskrit, contentWidth, 8);

    ctx.font = `400 ${hindiFontSize}px "Noto Serif Devanagari", serif`;
    const hindiLines = showHindi
      ? wrapTextLines(ctx, verse.hindi, contentWidth, showEnglish ? 7 : 12)
      : [];

    ctx.font = `400 ${englishFontSize}px "Cormorant Garamond", Georgia, serif`;
    const englishLines = showEnglish
      ? wrapTextLines(ctx, verse.english, contentWidth, showHindi ? 7 : 12)
      : [];

    let total = sanskritLines.length * sanskritLineHeight;
    if (hindiLines.length > 0) {
      total += blockGap + 26 + hindiLines.length * hindiLineHeight;
    }
    if (englishLines.length > 0) {
      total += blockGap + 26 + englishLines.length * englishLineHeight;
    }

    chosen = {
      sanskritFontSize,
      sanskritLineHeight,
      sanskritLines,
      hindiFontSize,
      hindiLineHeight,
      hindiLines,
      englishFontSize,
      englishLineHeight,
      englishLines,
      blockGap,
      totalHeight: total,
    };

    if (total <= availableHeight) break;
  }

  let cursorY = topBound + Math.max(0, (availableHeight - chosen.totalHeight) / 2);

  // Draw Sanskrit Shlok
  ctx.fillStyle = palette.textPrimary;
  ctx.font = `600 ${chosen.sanskritFontSize}px "Noto Serif Devanagari", serif`;
  for (const line of chosen.sanskritLines) {
    cursorY += chosen.sanskritLineHeight * 0.5;
    ctx.fillText(line, centerX, cursorY);
    cursorY += chosen.sanskritLineHeight * 0.5;
  }

  // Ornamental Divider between Sanskrit & Meanings
  if (chosen.hindiLines.length > 0 || chosen.englishLines.length > 0) {
    cursorY += chosen.blockGap * 0.5;
    ctx.strokeStyle = palette.divider;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(centerX - 180, cursorY);
    ctx.lineTo(centerX - 18, cursorY);
    ctx.moveTo(centerX + 18, cursorY);
    ctx.lineTo(centerX + 180, cursorY);
    ctx.stroke();

    // Small center diamond
    ctx.fillStyle = palette.accent;
    ctx.save();
    ctx.translate(centerX, cursorY);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();

    cursorY += chosen.blockGap * 0.5;
  }

  // Draw Hindi Meaning
  if (chosen.hindiLines.length > 0) {
    ctx.fillStyle = palette.accent;
    ctx.font = '600 20px "Noto Serif Devanagari", sans-serif';
    ctx.fillText('हिन्दी भावार्थ', centerX, cursorY + 10);
    cursorY += 32;

    ctx.fillStyle = palette.textSecondary;
    ctx.font = `400 ${chosen.hindiFontSize}px "Noto Serif Devanagari", serif`;
    for (const line of chosen.hindiLines) {
      cursorY += chosen.hindiLineHeight * 0.5;
      ctx.fillText(line, centerX, cursorY);
      cursorY += chosen.hindiLineHeight * 0.5;
    }

    if (chosen.englishLines.length > 0) {
      cursorY += chosen.blockGap * 0.7;
    }
  }

  // Draw English Meaning
  if (chosen.englishLines.length > 0) {
    ctx.fillStyle = palette.accent;
    ctx.font = '600 18px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('ENGLISH MEANING', centerX, cursorY + 10);
    cursorY += 32;

    ctx.fillStyle = palette.textSecondary;
    ctx.font = `500 ${chosen.englishFontSize}px "Cormorant Garamond", Georgia, serif`;
    for (const line of chosen.englishLines) {
      cursorY += chosen.englishLineHeight * 0.5;
      ctx.fillText(line, centerX, cursorY);
      cursorY += chosen.englishLineHeight * 0.5;
    }
  }

  // 5. Editorial Footer with Brand Emblem & Quiet Invitation
  const footerDividerY = height - 154;
  const brandRowY = height - 114;
  ctx.strokeStyle = palette.divider;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(104, footerDividerY);
  ctx.lineTo(width - 104, footerDividerY);
  ctx.stroke();

  const iconImg = await loadAppIcon();
  const brandLabel = isHiUi ? 'गीता दर्शन · Geeta Darshan' : 'Geeta Darshan · गीता दर्शन';
  ctx.font = '600 24px "Plus Jakarta Sans", "Noto Serif Devanagari", sans-serif';
  const labelWidth = ctx.measureText(brandLabel).width;
  const iconSize = iconImg ? 34 : 0;
  const gap = iconImg ? 14 : 0;
  const totalFooterWidth = iconSize + gap + labelWidth;
  const startX = centerX - totalFooterWidth / 2;

  if (iconImg) {
    ctx.save();
    drawRoundedRect(ctx, startX, brandRowY - iconSize / 2, iconSize, iconSize, 8);
    ctx.clip();
    ctx.drawImage(iconImg, startX, brandRowY - iconSize / 2, iconSize, iconSize);
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(brandLabel, startX + iconSize + gap, brandRowY + 1);

  const cleanHost =
    typeof window !== 'undefined' ? window.location.host.replace(/^www\./, '') : '';
  const footerNote =
    cleanHost && cleanHost.length <= 34
      ? isHiUi
        ? `सभी 18 अध्याय शांति से पढ़ें और सुनें · ${cleanHost}`
        : `Read & listen peacefully · ${cleanHost}`
      : isHiUi
        ? 'सभी 18 अध्याय शांति से पढ़ें और सुनें'
        : 'Read all 18 chapters & listen peacefully';

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.textMuted;
  ctx.font = isHiUi
    ? '400 18px "Noto Serif Devanagari", sans-serif'
    : '400 18px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText(footerNote, centerX, height - 76);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(b => {
      if (b) resolve(b);
      else reject(new Error('Unable to encode shlok card image.'));
    }, 'image/png');
  });

  return {
    blob,
    dataUrl,
    filename: `geeta-darshan-${verse.chapter}-${verse.verse}.png`,
  };
}
