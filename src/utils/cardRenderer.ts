import QRCode from 'qrcode';
import { CARD_TEMPLATES, getPresetLogoSvgDataUrl } from '../data/presets';
import { IdCardData } from '../types/idCard';

const imageCache = new Map<string, HTMLImageElement>();

async function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(currentLine);
        if (lines.length === maxLines) {
          return lines;
        }
      }
      // Handle single very long word gracefully
      if (ctx.measureText(word).width > maxWidth) {
        let truncated = word;
        while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
          truncated = truncated.slice(0, -1);
        }
        currentLine = `${truncated}…`;
      } else {
        currentLine = word;
      }
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }
  return lines;
}

function fitTextSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  fontWeight: string,
  fontFamily: string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function toBengaliDigits(str: string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatCardDate(iso: string, lang: 'en' | 'bn'): string {
  if (!iso) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return iso;

  if (lang === 'bn') {
    return `${toBengaliDigits(String(day))} ${BN_MONTHS[monthIdx]} ${toBengaliDigits(year)}`;
  }
  return `${String(day).padStart(2, '0')} ${EN_MONTHS[monthIdx]} ${year}`;
}

export function formatSlashDate(iso: string, lang: 'en' | 'bn'): string {
  if (!iso) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const formatted = `${match[3]} / ${match[2]} / ${match[1]}`;
  return lang === 'bn' ? toBengaliDigits(formatted) : formatted;
}

function drawSecurityBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  primaryColor: string,
  surfaceTint: string
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  // Very subtle tint wash
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(1, surfaceTint);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle security guilloche arcs
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.038;
  ctx.lineWidth = 1.2;

  const cx = w * 0.78;
  const cy = h * 0.56;
  for (let r = 80; r <= Math.max(w, h) * 0.9; r += 28) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Fine diagonal hairline grid
  ctx.globalAlpha = 0.022;
  ctx.lineWidth = 1;
  for (let x = -h; x < w + h; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h * 0.5, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const ratio = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const drawW = img.naturalWidth * ratio;
  const drawH = img.naturalHeight * ratio;
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawStudentPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
  lang: 'en' | 'bn'
) {
  // Outer border & clean white mat
  drawRoundedRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  const pad = 7;
  const ix = x + pad;
  const iy = y + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2;

  ctx.save();
  drawRoundedRect(ctx, ix, iy, iw, ih, 12);
  ctx.clip();

  if (img) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(ix, iy, iw, ih);

    const baseScale = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
    const scale = baseScale * Math.max(1, zoom);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;

    const shiftX = (offsetX / 100) * iw * 0.6;
    const shiftY = (offsetY / 100) * ih * 0.6;
    const dx = ix + (iw - drawW) / 2 + shiftX;
    const dy = iy + (ih - drawH) / 2 + shiftY;

    ctx.drawImage(img, dx, dy, drawW, drawH);
  } else {
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(ix, iy, iw, ih);

    // Clean minimalist silhouette
    ctx.fillStyle = '#CBD5E1';
    const cx = ix + iw / 2;
    const headY = iy + ih * 0.36;
    ctx.beginPath();
    ctx.arc(cx, headY, iw * 0.19, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, iy + ih * 0.88, iw * 0.36, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'bn' ? 'শিক্ষার্থীর ছবি' : 'STUDENT PHOTO', cx, iy + ih - 24);
    ctx.textAlign = 'left';
  }

  ctx.restore();
}

function drawCircularStudentPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string,
  zoom: number,
  offsetX: number,
  offsetY: number,
  lang: 'en' | 'bn'
) {
  // Outer colored ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = ringColor;
  ctx.stroke();

  const innerR = radius - 6;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    ctx.fillStyle = '#E2EEF8';
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

    const box = innerR * 2;
    const baseScale = Math.max(box / img.naturalWidth, box / img.naturalHeight);
    const scale = baseScale * Math.max(1, zoom);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;

    const shiftX = (offsetX / 100) * box * 0.6;
    const shiftY = (offsetY / 100) * box * 0.6;
    const dx = cx - drawW / 2 + shiftX;
    const dy = cy - drawH / 2 + shiftY;
    ctx.drawImage(img, dx, dy, drawW, drawH);
  } else {
    ctx.fillStyle = '#E2EEF8';
    ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(cx, cy - innerR * 0.16, innerR * 0.34, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy + innerR * 0.92, innerR * 0.66, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.font = '600 16px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'bn' ? 'ছবি দিন' : 'PHOTO', cx, cy + innerR * 0.62);
  }
  ctx.restore();
}

function drawHandwrittenSignature(
  ctx: CanvasRenderingContext2D,
  x: number,
  baselineY: number,
  color: string = '#111827'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Primary expressive capital loop
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 12, baselineY + 4);
  ctx.bezierCurveTo(x + 22, baselineY - 46, x + 56, baselineY - 56, x + 64, baselineY - 38);
  ctx.bezierCurveTo(x + 70, baselineY - 24, x + 28, baselineY - 10, x + 20, baselineY - 12);
  ctx.bezierCurveTo(x + 42, baselineY - 18, x + 58, baselineY - 4, x + 62, baselineY + 2);
  // Flowing cursive mid-strokes
  ctx.bezierCurveTo(x + 68, baselineY - 14, x + 78, baselineY - 16, x + 82, baselineY - 2);
  ctx.bezierCurveTo(x + 86, baselineY - 12, x + 94, baselineY - 14, x + 98, baselineY - 1);
  ctx.bezierCurveTo(x + 104, baselineY - 12, x + 112, baselineY - 8, x + 118, baselineY - 2);
  ctx.stroke();

  // Second word flourish + descender tail
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(x + 102, baselineY + 28);
  ctx.bezierCurveTo(x + 114, baselineY - 12, x + 134, baselineY - 44, x + 144, baselineY - 42);
  ctx.bezierCurveTo(x + 150, baselineY - 40, x + 128, baselineY - 4, x + 124, baselineY + 2);
  ctx.bezierCurveTo(x + 134, baselineY - 10, x + 148, baselineY - 14, x + 152, baselineY - 2);
  ctx.bezierCurveTo(x + 162, baselineY - 12, x + 178, baselineY - 18, x + 186, baselineY - 4);
  ctx.bezierCurveTo(x + 196, baselineY + 2, x + 222, baselineY - 6, x + 246, baselineY - 2);
  ctx.stroke();

  // Signature underline tail
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x + 6, baselineY + 8);
  ctx.quadraticCurveTo(x + 110, baselineY - 4, x + 216, baselineY + 4);
  ctx.stroke();

  ctx.restore();
}

function drawCode128StyleBarcode(
  ctx: CanvasRenderingContext2D,
  code: string,
  x: number,
  y: number,
  w: number,
  h: number,
  showLabel: boolean
) {
  const value = code.trim() || '2026-0000';
  const barHeight = showLabel ? h - 20 : h;

  // Deterministic pseudo-binary bars based on character codes
  const modules: number[] = [2, 1, 1, 2, 1, 4]; // start guard
  for (let i = 0; i < value.length; i++) {
    const ch = value.charCodeAt(i);
    modules.push(
      ((ch >> 0) & 1) + 1,
      ((ch >> 1) & 2) + 1,
      ((ch >> 2) & 1) + 1,
      ((ch >> 3) & 2) + 1,
      ((ch >> 4) & 1) + 1,
      ((ch >> 5) & 1) + 1
    );
  }
  modules.push(2, 3, 1, 1, 2); // stop guard

  const totalUnits = modules.reduce((acc, m) => acc + m, 0);
  const unitW = w / totalUnits;

  ctx.save();
  ctx.fillStyle = '#0F172A';
  let cursor = x;
  modules.forEach((units, idx) => {
    const bw = units * unitW;
    if (idx % 2 === 0) {
      ctx.fillRect(cursor, y, Math.max(1, bw), barHeight);
    }
    cursor += bw;
  });

  if (showLabel) {
    ctx.fillStyle = '#334155';
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(value, x + w / 2, y + barHeight + 16);
  }
  ctx.restore();
}

async function drawQrCode(
  ctx: CanvasRenderingContext2D,
  payload: string,
  x: number,
  y: number,
  size: number,
  darkColor: string
) {
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, payload, {
      width: size,
      margin: 1,
      color: {
        dark: darkColor,
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    });

    ctx.save();
    drawRoundedRect(ctx, x - 6, y - 6, size + 12, size + 12, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#E2E8F0';
    ctx.stroke();
    ctx.drawImage(qrCanvas, x, y, size, size);
    ctx.restore();
  } catch {
    // Fallback quietly if QR encoding fails
  }
}

function getCardLabels(lang: 'en' | 'bn') {
  if (lang === 'bn') {
    return {
      cardTitle: 'শিক্ষার্থী পরিচয়পত্র',
      fullName: 'শিক্ষার্থীর নাম',
      department: 'বিভাগ / শ্রেণি',
      idNo: 'আইডি নম্বর',
      academicYear: 'শিক্ষাবর্ষ / টার্ম',
      enrollmentStatus: 'এনরোলমেন্ট অবস্থা',
      enrolledValue: 'সক্রিয় শিক্ষার্থী',
      issueDate: 'ইস্যু তারিখ',
      expiryDate: 'মেয়াদ উত্তীর্ণ',
      dob: 'জন্ম তারিখ',
      bloodGroup: 'রক্তের গ্রুপ',
      scanVerify: 'যাচাই করতে স্ক্যান করুন',
      officialBackTitle: 'অফিশিয়াল শিক্ষার্থী পরিচয়পত্র',
      returnNotice:
        'এই পরিচয়পত্রটি সংশ্লিষ্ট শিক্ষা প্রতিষ্ঠানের সম্পত্তি এবং শুধুমাত্র প্রাতিষ্ঠানিক ও শিক্ষার্থী যাচাইয়ের কাজে ব্যবহারযোগ্য। কার্ডটি হারিয়ে গেলে অনুগ্রহ করে রেজিস্ট্রার অফিসে জমা দিন।',
      address: 'ক্যাম্পাস ঠিকানা',
      website: 'ওয়েবসাইট',
      emergency: 'জরুরি যোগাযোগ',
      holderSig: 'শিক্ষার্থীর স্বাক্ষর',
    };
  }

  return {
    cardTitle: 'STUDENT IDENTITY CARD',
    fullName: 'FULL NAME',
    department: 'DEPARTMENT / PROGRAM',
    idNo: 'STUDENT ID',
    academicYear: 'ACADEMIC YEAR / TERM',
    enrollmentStatus: 'ENROLLMENT STATUS',
    enrolledValue: 'Currently Enrolled',
    issueDate: 'ISSUE DATE',
    expiryDate: 'EXPIRATION DATE',
    dob: 'DATE OF BIRTH',
    bloodGroup: 'BLOOD GROUP',
    scanVerify: 'SCAN TO VERIFY',
    officialBackTitle: 'OFFICIAL STUDENT CREDENTIAL',
    returnNotice:
      'This identification card certifies current academic enrollment at the issuing institution. It remains the property of the institution and must be presented upon request. If found, please return to the Office of the Registrar.',
    address: 'CAMPUS ADDRESS',
    website: 'WEBSITE',
    emergency: 'EMERGENCY CONTACT',
    holderSig: "CARDHOLDER'S SIGNATURE",
  };
}

export async function renderIdCardFrontCanvas(
  canvas: HTMLCanvasElement,
  data: IdCardData
): Promise<void> {
  const isLandscape = data.orientation === 'landscape';
  const W = isLandscape ? 1276 : 804;
  const H = isLandscape ? 804 : 1276;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = CARD_TEMPLATES[data.template];
  const primary = data.customAccentColor || theme.primary;
  const accent = theme.accent;
  const labels = getCardLabels(data.cardLabelLang);
  const sansFont = '"Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  const monoFont = '"JetBrains Mono", monospace';

  const logoSrc =
    data.institutionLogo ||
    getPresetLogoSvgDataUrl(data.presetLogoId, primary, accent);

  const [logoImg, studentImg, sigImg] = await Promise.all([
    loadImage(logoSrc),
    loadImage(data.studentPhoto),
    loadImage(data.authoritySignatureImage),
  ]);

  if (isLandscape) {
    drawSecurityBackground(ctx, W, H, primary, theme.surfaceTint);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);
  }

  const qrPayload = JSON.stringify({
    name: data.fullName,
    id: data.studentId,
    institution: data.institutionName,
    term: data.academicYear,
    issued: data.issueDate,
    expires: data.expiryDate,
  });

  if (isLandscape) {
    // HEADER BAND
    const headerH = 188;
    const headerGrad = ctx.createLinearGradient(0, 0, W, headerH);
    headerGrad.addColorStop(0, primary);
    headerGrad.addColorStop(1, theme.secondary);
    ctx.fillStyle = data.customAccentColor ? primary : headerGrad;
    ctx.fillRect(0, 0, W, headerH);

    // Gold/Accent stripe under header
    ctx.fillStyle = accent;
    ctx.fillRect(0, headerH, W, 8);

    // Logo badge on left
    const hasLogo = Boolean(logoImg);
    if (hasLogo && logoImg) {
      drawRoundedRect(ctx, 44, 26, 134, 134, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      drawImageContain(ctx, logoImg, 56, 38, 110, 110);
    }

    // Institution Name & Subtitle
    const textStartX = hasLogo ? 202 : 48;
    const badgeWidth = 270;
    const maxInstWidth = W - textStartX - badgeWidth - 48;

    const instName = data.institutionName.trim() || 'Academic Institution Name';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 40px ${sansFont}`;
    let instLines = wrapLines(ctx, instName, maxInstWidth, 2);
    if (instLines.length > 1) {
      ctx.font = `700 32px ${sansFont}`;
      instLines = wrapLines(ctx, instName, maxInstWidth, 2);
    }

    const lineStep = instLines.length > 1 ? 40 : 46;
    const instStartY = instLines.length > 1 ? 66 : 84;
    instLines.forEach((line, idx) => {
      ctx.fillText(line, textStartX, instStartY + idx * lineStep);
    });

    if (data.institutionSubtitle.trim()) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
      ctx.font = `500 20px ${sansFont}`;
      const subY = instStartY + instLines.length * lineStep - 8;
      const subLines = wrapLines(ctx, data.institutionSubtitle, maxInstWidth, 1);
      if (subLines[0]) ctx.fillText(subLines[0], textStartX, subY);
    }

    // Right-aligned Card Type Tag
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 18px ${sansFont}`;
    ctx.fillText(labels.cardTitle, W - 46, 76);
    ctx.fillStyle = accent;
    ctx.fillRect(W - 220, 90, 174, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = `500 16px ${monoFont}`;
    ctx.fillText(data.academicYear.trim() || '2026–2027', W - 46, 122);
    ctx.restore();

    // LEFT COLUMN: STUDENT PHOTO + STUDENT ID
    const photoX = 48;
    const photoY = 230;
    const photoW = 266;
    const photoH = 336;
    drawStudentPhoto(
      ctx,
      studentImg,
      photoX,
      photoY,
      photoW,
      photoH,
      data.photoZoom,
      data.photoOffsetX,
      data.photoOffsetY,
      data.cardLabelLang
    );

    // Student ID Box below Photo
    const idBoxY = photoY + photoH + 18;
    const idBoxH = 66;
    drawRoundedRect(ctx, photoX, idBoxY, photoW, idBoxH, 12);
    ctx.fillStyle = '#F1F5F9';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#64748B';
    ctx.font = `600 13px ${sansFont}`;
    ctx.fillText(labels.idNo, photoX + photoW / 2, idBoxY + 23);
    ctx.fillStyle = primary;
    const idVal = data.studentId.trim() || '2026-00001';
    const idFontSize = fitTextSingleLine(ctx, idVal, photoW - 24, 24, 15, '700', monoFont);
    ctx.font = `700 ${idFontSize}px ${monoFont}`;
    ctx.fillText(idVal, photoX + photoW / 2, idBoxY + 52);
    ctx.textAlign = 'left';

    // RIGHT AREA: STUDENT DETAILS & ENROLLMENT PROOF
    const bodyX = 354;
    const qrSize = data.showQrCode ? 132 : 0;
    const qrX = W - 48 - qrSize;
    const detailsMaxW = data.showQrCode ? qrX - bodyX - 28 : W - bodyX - 48;

    // QR Code at Top-Right of body
    if (data.showQrCode) {
      await drawQrCode(ctx, qrPayload, qrX, 236, qrSize, primary);
      ctx.fillStyle = '#64748B';
      ctx.font = `600 11px ${sansFont}`;
      ctx.textAlign = 'center';
      ctx.fillText(labels.scanVerify, qrX + qrSize / 2, 236 + qrSize + 24);
      ctx.textAlign = 'left';
    }

    // Student Full Name
    ctx.fillStyle = '#64748B';
    ctx.font = `600 15px ${sansFont}`;
    ctx.fillText(labels.fullName, bodyX, 246);

    const fullName = data.fullName.trim() || 'Student Full Name';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 40px ${sansFont}`;
    let nameLines = wrapLines(ctx, fullName, detailsMaxW, 2);
    if (nameLines.length > 1) {
      ctx.font = `700 32px ${sansFont}`;
      nameLines = wrapLines(ctx, fullName, detailsMaxW, 2);
    }
    const nameStep = nameLines.length > 1 ? 38 : 42;
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, bodyX, 290 + idx * nameStep);
    });

    // Department
    const deptLabelY = 290 + nameLines.length * nameStep + 14;
    ctx.fillStyle = '#64748B';
    ctx.font = `600 14px ${sansFont}`;
    ctx.fillText(labels.department, bodyX, deptLabelY);

    const deptVal = data.department.trim() || 'Department / Academic Program';
    ctx.fillStyle = '#1E293B';
    const deptSize = fitTextSingleLine(
      ctx,
      deptVal,
      detailsMaxW,
      24,
      17,
      '600',
      sansFont
    );
    ctx.font = `600 ${deptSize}px ${sansFont}`;
    ctx.fillText(deptVal, bodyX, deptLabelY + 30);

    // Hairline Divider
    const divY = Math.max(438, deptLabelY + 52);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bodyX, divY);
    ctx.lineTo(W - 48, divY);
    ctx.stroke();

    // Enrollment Metadata Grid (2 columns x 2 rows)
    const gridW = W - 48 - bodyX;
    const col1X = bodyX;
    const col2X = bodyX + gridW * 0.54;
    const row1Y = divY + 34;
    const row2Y = divY + 114;

    // Academic Year / Term
    ctx.fillStyle = '#64748B';
    ctx.font = `600 14px ${sansFont}`;
    ctx.fillText(labels.academicYear, col1X, row1Y);
    ctx.fillStyle = '#0F172A';
    const termVal = data.academicYear.trim() || '2026–2027';
    const termSize = fitTextSingleLine(ctx, termVal, gridW * 0.5, 23, 16, '700', sansFont);
    ctx.font = `700 ${termSize}px ${sansFont}`;
    ctx.fillText(termVal, col1X, row1Y + 32);

    // Secondary Field: Blood Group / DOB or Enrollment Status
    if (data.bloodGroup.trim() || data.dateOfBirth.trim()) {
      const hasBoth = Boolean(data.bloodGroup.trim() && data.dateOfBirth.trim());
      ctx.fillStyle = '#64748B';
      ctx.font = `600 14px ${sansFont}`;
      ctx.fillText(
        hasBoth
          ? `${labels.dob} · ${labels.bloodGroup}`
          : data.bloodGroup.trim()
            ? labels.bloodGroup
            : labels.dob,
        col2X,
        row1Y
      );
      ctx.fillStyle = '#0F172A';
      ctx.font = `600 22px ${sansFont}`;
      const val = hasBoth
        ? `${formatCardDate(data.dateOfBirth, data.cardLabelLang)} · ${data.bloodGroup.trim()}`
        : data.bloodGroup.trim()
          ? data.bloodGroup.trim()
          : formatCardDate(data.dateOfBirth, data.cardLabelLang);
      ctx.fillText(val, col2X, row1Y + 32);
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = `600 14px ${sansFont}`;
      ctx.fillText(labels.enrollmentStatus, col2X, row1Y);
      ctx.fillStyle = '#047857';
      ctx.font = `700 22px ${sansFont}`;
      ctx.fillText(labels.enrolledValue, col2X, row1Y + 32);
    }

    // Issue Date
    ctx.fillStyle = '#64748B';
    ctx.font = `600 14px ${sansFont}`;
    ctx.fillText(labels.issueDate, col1X, row2Y);
    ctx.fillStyle = '#0F172A';
    ctx.font = `600 23px ${monoFont}`;
    ctx.fillText(formatCardDate(data.issueDate, data.cardLabelLang), col1X, row2Y + 32);

    // Expiration Date
    ctx.fillStyle = '#64748B';
    ctx.font = `600 14px ${sansFont}`;
    ctx.fillText(labels.expiryDate, col2X, row2Y);
    ctx.fillStyle = primary;
    ctx.font = `700 23px ${monoFont}`;
    ctx.fillText(formatCardDate(data.expiryDate, data.cardLabelLang), col2X, row2Y + 32);

    // FOOTER BARCODE + SIGNATURE
    const footerRuleY = 668;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(48, footerRuleY);
    ctx.lineTo(W - 48, footerRuleY);
    ctx.stroke();

    if (data.showBarcode) {
      drawCode128StyleBarcode(ctx, idVal, 48, footerRuleY + 20, 350, 74, true);
    } else if (data.campusWebsite.trim() || data.campusAddress.trim()) {
      ctx.fillStyle = '#475569';
      ctx.font = `500 17px ${sansFont}`;
      ctx.fillText(
        data.campusWebsite.trim() || data.campusAddress.trim(),
        48,
        footerRuleY + 58
      );
    }

    // Authority Signature (Right)
    const sigCenterX = W - 186;
    const sigLineY = footerRuleY + 68;

    if (sigImg) {
      drawImageContain(ctx, sigImg, sigCenterX - 110, footerRuleY + 12, 220, 50);
    } else if (data.authoritySignatureText.trim()) {
      ctx.fillStyle = '#0F172A';
      ctx.font = 'italic 600 29px Georgia, "Hind Siliguri", serif';
      ctx.textAlign = 'center';
      ctx.fillText(data.authoritySignatureText.trim(), sigCenterX, sigLineY - 12);
    }

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sigCenterX - 126, sigLineY);
    ctx.lineTo(sigCenterX + 126, sigLineY);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `600 15px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      data.authorityTitle.trim() || 'Principal / Registrar',
      sigCenterX,
      sigLineY + 24
    );
    ctx.textAlign = 'left';

    // Bottom edge trim
    ctx.fillStyle = primary;
    ctx.fillRect(0, H - 14, W, 14);
  } else {
    // PORTRAIT LAYOUT (804 x 1276) — Clean White Official Vertical Card
    const hasLogo = Boolean(logoImg);
    let cursorY = 44;

    if (hasLogo && logoImg) {
      const logoSize = 148;
      drawImageContain(ctx, logoImg, (W - logoSize) / 2, cursorY, logoSize, logoSize);
      cursorY += logoSize + 24;
    } else {
      cursorY += 40;
    }

    // Centered Bold Uppercase Institution Name
    ctx.textAlign = 'center';
    const rawInst = data.institutionName.trim() || 'Academic Institution Name';
    const instDisplay = data.cardLabelLang === 'en' ? rawInst.toUpperCase() : rawInst;

    ctx.fillStyle = primary;
    ctx.font = `700 44px ${sansFont}`;
    let instLines = wrapLines(ctx, instDisplay, W - 76, 2);
    if (instLines.length > 1) {
      ctx.font = `700 40px ${sansFont}`;
      instLines = wrapLines(ctx, instDisplay, W - 76, 2);
    }

    const instStep = instLines.length > 1 ? 48 : 50;
    const instStartY = cursorY + 34;
    instLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, instStartY + idx * instStep);
    });

    // Tapered Horizontal Divider Line
    const dividerY = instStartY + (instLines.length - 1) * instStep + 18;
    const lineW = W - 136;
    const lineX = (W - lineW) / 2;
    ctx.save();
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(lineX, dividerY);
    ctx.lineTo(W / 2, dividerY - 2);
    ctx.lineTo(lineX + lineW, dividerY);
    ctx.lineTo(W / 2, dividerY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Location / Subtitle
    const subText = data.institutionSubtitle.trim();
    let photoCenterY = dividerY + 186;
    if (subText) {
      const subDisplay = data.cardLabelLang === 'en' ? subText.toUpperCase() : subText;
      ctx.fillStyle = primary;
      const subSize = fitTextSingleLine(ctx, subDisplay, W - 110, 27, 17, '700', sansFont);
      ctx.font = `700 ${subSize}px ${sansFont}`;
      ctx.fillText(subDisplay, W / 2, dividerY + 36);
      photoCenterY = dividerY + 206;
    }

    // Circular Student Photo
    const photoRadius = 128;
    drawCircularStudentPhoto(
      ctx,
      studentImg,
      W / 2,
      photoCenterY,
      photoRadius,
      primary,
      data.photoZoom,
      data.photoOffsetX,
      data.photoOffsetY,
      data.cardLabelLang
    );

    // Overlapping STUDENT Capsule Badge
    const pillW = 242;
    const pillH = 48;
    const pillX = (W - pillW) / 2;
    const pillY = photoCenterY + photoRadius - 24;
    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 24);
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 26px ${sansFont}`;
    ctx.fillText(
      data.cardLabelLang === 'bn' ? 'শিক্ষার্থী' : 'STUDENT',
      W / 2,
      pillY + 33
    );

    // Student Full Name below pill
    const rawName = data.fullName.trim() || 'Student Full Name';
    const nameDisplay = data.cardLabelLang === 'en' ? rawName.toUpperCase() : rawName;
    const nameStartY = pillY + pillH + 44;
    ctx.fillStyle = primary;
    ctx.font = `700 32px ${sansFont}`;
    let nameLines = wrapLines(ctx, nameDisplay, W - 90, 2);
    if (nameLines.length > 1) {
      ctx.font = `700 27px ${sansFont}`;
      nameLines = wrapLines(ctx, nameDisplay, W - 90, 2);
    }
    const nameStep = nameLines.length > 1 ? 33 : 36;
    nameLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, nameStartY + idx * nameStep);
    });

    // Aligned Key-Value Colon Block
    ctx.textAlign = 'left';
    const fields: Array<[string, string]> = [];
    const isBn = data.cardLabelLang === 'bn';

    if (data.studentId.trim()) {
      fields.push([
        isBn ? 'আইডি নম্বর' : 'STUDENT ID',
        isBn ? data.studentId.trim() : data.studentId.trim().toUpperCase(),
      ]);
    }
    if (data.academicYear.trim()) {
      fields.push([
        isBn ? 'শিক্ষাবর্ষ' : 'ACADEMIC YEAR',
        isBn ? data.academicYear.trim() : data.academicYear.trim().toUpperCase(),
      ]);
    }
    if (data.dateOfBirth.trim()) {
      fields.push([
        isBn ? 'জন্ম তারিখ' : 'DATE OF BIRTH',
        formatSlashDate(data.dateOfBirth, data.cardLabelLang),
      ]);
    }
    if (data.bloodGroup.trim()) {
      fields.push([
        isBn ? 'রক্তের গ্রুপ' : 'BLOOD GROUP',
        data.bloodGroup.trim().toUpperCase(),
      ]);
    }
    if (data.department.trim()) {
      fields.push([
        isBn ? 'বিভাগ' : 'DEPARTMENT',
        isBn ? data.department.trim() : data.department.trim().toUpperCase(),
      ]);
    }
    fields.push([
      isBn ? 'ইস্যু তারিখ' : 'DATE OF ISSUE',
      formatSlashDate(data.issueDate, data.cardLabelLang),
    ]);
    fields.push([
      isBn ? 'মেয়াদ উত্তীর্ণ' : 'DATE OF EXPIRY',
      formatSlashDate(data.expiryDate, data.cardLabelLang),
    ]);

    const labelX = 68;
    const colonX = 334;
    const valueX = 356;
    const maxValW = W - valueX - 54;

    const tableTopY = nameStartY + (nameLines.length - 1) * nameStep + 52;
    const sigRowY = H - 84;
    const availableH = sigRowY - 56 - tableTopY;
    const rowStep = Math.min(48, Math.max(36, Math.floor(availableH / Math.max(1, fields.length))));
    const rowFontSize = rowStep <= 40 ? 20 : 22;

    fields.forEach(([key, val], idx) => {
      const ry = tableTopY + idx * rowStep;
      ctx.fillStyle = '#111827';
      ctx.font = `500 ${rowFontSize}px ${sansFont}`;
      ctx.fillText(key, labelX, ry);
      ctx.fillText(':', colonX, ry);

      ctx.fillStyle = primary;
      const fittedValSize = fitTextSingleLine(
        ctx,
        val,
        maxValW,
        rowFontSize,
        15,
        '600',
        sansFont
      );
      ctx.font = `600 ${fittedValSize}px ${sansFont}`;
      ctx.fillText(val, valueX, ry);
    });

    // Optional Front QR Code (only when toggled ON)
    if (data.showQrCode) {
      await drawQrCode(ctx, qrPayload, W - 64 - 94, sigRowY - 110, 94, primary);
    }

    // Bottom Signature Row: PRINCIPAL's SIGN. :
    const authTitle = data.authorityTitle.trim() || (isBn ? 'অধ্যক্ষ' : 'Principal');
    const sigLabel = isBn
      ? `${authTitle}-এর স্বাক্ষর :`
      : `${authTitle.toUpperCase()}'s SIGN. :`;

    ctx.fillStyle = '#111827';
    ctx.font = `500 22px ${sansFont}`;
    ctx.fillText(sigLabel, labelX, sigRowY);

    const labelW = ctx.measureText(sigLabel).width;
    const sigAreaX = Math.max(colonX + 12, labelX + labelW + 18);

    if (sigImg) {
      drawImageContain(ctx, sigImg, sigAreaX, sigRowY - 52, 200, 68);
    } else if (data.authoritySignatureText.trim()) {
      ctx.fillStyle = '#111827';
      ctx.font = 'italic 600 32px Georgia, "Hind Siliguri", serif';
      ctx.fillText(data.authoritySignatureText.trim(), sigAreaX + 8, sigRowY);
    } else {
      drawHandwrittenSignature(ctx, sigAreaX, sigRowY - 4, '#111827');
    }

    // Subtle barcode at very bottom only if explicitly toggled ON
    if (data.showBarcode) {
      drawCode128StyleBarcode(
        ctx,
        data.studentId.trim() || '2026-DGC-0418',
        labelX,
        H - 42,
        240,
        26,
        false
      );
    }
  }
}

export async function renderIdCardBackCanvas(
  canvas: HTMLCanvasElement,
  data: IdCardData
): Promise<void> {
  const isLandscape = data.orientation === 'landscape';
  const W = isLandscape ? 1276 : 804;
  const H = isLandscape ? 804 : 1276;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = CARD_TEMPLATES[data.template];
  const primary = data.customAccentColor || theme.primary;
  const accent = theme.accent;
  const labels = getCardLabels(data.cardLabelLang);
  const sansFont = '"Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  const monoFont = '"JetBrains Mono", monospace';

  const logoSrc =
    data.institutionLogo ||
    getPresetLogoSvgDataUrl(data.presetLogoId, primary, accent);
  const logoImg = await loadImage(logoSrc);

  drawSecurityBackground(ctx, W, H, primary, theme.surfaceTint);

  // Magnetic Stripe at top
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 44, W, 82);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 126, W, 4);

  const qrPayload = JSON.stringify({
    name: data.fullName,
    id: data.studentId,
    institution: data.institutionName,
    term: data.academicYear,
    issued: data.issueDate,
    expires: data.expiryDate,
  });

  const pad = 54;
  const contentY = 172;

  if (logoImg) {
    drawImageContain(ctx, logoImg, pad, contentY, 72, 72);
  }

  const titleX = logoImg ? pad + 92 : pad;
  ctx.fillStyle = primary;
  ctx.font = `700 24px ${sansFont}`;
  ctx.fillText(
    data.institutionName.trim() || 'Academic Institution',
    titleX,
    contentY + 30
  );
  ctx.fillStyle = '#64748B';
  ctx.font = `600 16px ${sansFont}`;
  ctx.fillText(labels.officialBackTitle, titleX, contentY + 58);

  // Notice Paragraph
  const noticeY = contentY + 114;
  ctx.fillStyle = '#334155';
  ctx.font = `400 19px ${sansFont}`;
  const noticeLines = wrapLines(ctx, labels.returnNotice, W - pad * 2, 4);
  noticeLines.forEach((line, idx) => {
    ctx.fillText(line, pad, noticeY + idx * 30);
  });

  const detailsY = noticeY + noticeLines.length * 30 + 34;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, detailsY - 18);
  ctx.lineTo(W - pad, detailsY - 18);
  ctx.stroke();

  if (isLandscape) {
    const leftW = W - pad * 2 - 220;
    const rows: Array<[string, string]> = [
      [labels.address, data.campusAddress.trim() || 'Main Academic Campus'],
      [labels.website, data.campusWebsite.trim() || '—'],
      [labels.emergency, data.emergencyContact.trim() || '—'],
      [
        labels.academicYear,
        `${data.academicYear.trim() || '2026–2027'} (${formatCardDate(data.issueDate, data.cardLabelLang)} – ${formatCardDate(data.expiryDate, data.cardLabelLang)})`,
      ],
    ];

    rows.forEach(([k, v], i) => {
      const ry = detailsY + 20 + i * 52;
      ctx.fillStyle = '#64748B';
      ctx.font = `600 14px ${sansFont}`;
      ctx.fillText(k, pad, ry);
      ctx.fillStyle = '#0F172A';
      ctx.font = `500 19px ${sansFont}`;
      const fitted = wrapLines(ctx, v, leftW, 1)[0] || v;
      ctx.fillText(fitted, pad, ry + 26);
    });

    if (data.showQrCode) {
      await drawQrCode(ctx, qrPayload, W - pad - 168, detailsY + 18, 168, primary);
    }

    // Bottom Barcode & Holder Signature
    const bottomY = H - 140;
    if (data.showBarcode) {
      drawCode128StyleBarcode(
        ctx,
        data.studentId.trim() || '2026-00001',
        pad,
        bottomY + 12,
        420,
        74,
        true
      );
    }

    // Holder Signature box
    const sigBoxW = 360;
    const sigBoxX = W - pad - sigBoxW;
    drawRoundedRect(ctx, sigBoxX, bottomY + 10, sigBoxW, 56, 8);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = `600 13px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(labels.holderSig, sigBoxX + sigBoxW / 2, bottomY + 88);
    ctx.textAlign = 'left';
  } else {
    // Portrait Back
    const rows: Array<[string, string]> = [
      [labels.address, data.campusAddress.trim() || 'Main Academic Campus'],
      [labels.website, data.campusWebsite.trim() || '—'],
      [labels.emergency, data.emergencyContact.trim() || '—'],
      [labels.issueDate, formatCardDate(data.issueDate, data.cardLabelLang)],
      [labels.expiryDate, formatCardDate(data.expiryDate, data.cardLabelLang)],
    ];

    rows.forEach(([k, v], i) => {
      const ry = detailsY + 26 + i * 74;
      ctx.fillStyle = '#64748B';
      ctx.font = `600 14px ${sansFont}`;
      ctx.fillText(k, pad, ry);
      ctx.fillStyle = '#0F172A';
      ctx.font = `500 20px ${sansFont}`;
      const line = wrapLines(ctx, v, W - pad * 2, 1)[0] || v;
      ctx.fillText(line, pad, ry + 28);
    });

    const holderBoxY = detailsY + 420;
    drawRoundedRect(ctx, pad, holderBoxY, W - pad * 2, 64, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();
    ctx.fillStyle = '#64748B';
    ctx.font = `600 14px ${sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(labels.holderSig, W / 2, holderBoxY + 90);
    ctx.textAlign = 'left';

    const bottomY = H - 250;
    await drawQrCode(ctx, qrPayload, pad, bottomY, 152, primary);
    drawCode128StyleBarcode(
      ctx,
      data.studentId.trim() || '2026-DGC-0418',
      pad + 190,
      bottomY + 38,
      W - pad * 2 - 190,
      82,
      true
    );
  }

  ctx.fillStyle = primary;
  ctx.fillRect(0, H - 14, W, 14);
}
