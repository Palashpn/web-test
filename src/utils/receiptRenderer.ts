import QRCode from 'qrcode';
import { CARD_TEMPLATES, getPresetLogoSvgDataUrl } from '../data/presets';
import { ReceiptData } from '../types/receipt';
import { formatSlashDate } from './cardRenderer';

const receiptImageCache = new Map<string, HTMLImageElement>();

async function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  const cached = receiptImageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return cached;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      receiptImageCache.set(src, img);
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

function numberToWordsEn(num: number): string {
  const integer = Math.floor(Math.max(0, num));
  if (integer === 0) return 'Zero';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  const convertBelowThousand = (n: number): string => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    if (n < 100) {
      return `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`;
    }
    return `${ones[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${convertBelowThousand(n % 100)}` : ''}`;
  };

  const parts: string[] = [];
  const millions = Math.floor(integer / 1000000);
  const thousands = Math.floor((integer % 1000000) / 1000);
  const rest = integer % 1000;

  if (millions > 0) parts.push(`${convertBelowThousand(millions)} Million`);
  if (thousands > 0) parts.push(`${convertBelowThousand(thousands)} Thousand`);
  if (rest > 0) parts.push(convertBelowThousand(rest));

  return parts.join(' ');
}

function formatMoney(amount: number, currency: 'BDT' | 'USD'): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const formatted = safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'BDT' ? `৳ ${formatted}` : `$ ${formatted}`;
}

function drawCashierSignature(
  ctx: CanvasRenderingContext2D,
  x: number,
  baselineY: number
) {
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  ctx.moveTo(x + 8, baselineY + 2);
  ctx.bezierCurveTo(x + 22, baselineY - 40, x + 52, baselineY - 46, x + 56, baselineY - 28);
  ctx.bezierCurveTo(x + 58, baselineY - 14, x + 24, baselineY - 8, x + 22, baselineY - 10);
  ctx.bezierCurveTo(x + 40, baselineY - 14, x + 56, baselineY - 4, x + 64, baselineY);
  ctx.bezierCurveTo(x + 76, baselineY - 16, x + 94, baselineY - 18, x + 102, baselineY - 2);
  ctx.bezierCurveTo(x + 114, baselineY - 12, x + 132, baselineY - 28, x + 144, baselineY - 24);
  ctx.bezierCurveTo(x + 150, baselineY - 20, x + 138, baselineY + 2, x + 158, baselineY - 2);
  ctx.bezierCurveTo(x + 174, baselineY - 6, x + 194, baselineY - 2, x + 210, baselineY - 4);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + 6, baselineY + 7);
  ctx.quadraticCurveTo(x + 100, baselineY - 2, x + 196, baselineY + 5);
  ctx.stroke();
  ctx.restore();
}

function drawPaidStamp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dateStr: string,
  isBn: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-11 * Math.PI) / 180);
  ctx.globalAlpha = 0.85;

  const stampColor = '#047857';
  const w = 216;
  const h = 88;
  drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fillStyle = 'rgba(236, 253, 245, 0.72)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = stampColor;
  ctx.stroke();

  drawRoundedRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 6);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = stampColor;
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  ctx.fillText(isBn ? 'পরিশোধিত' : 'PAID', 0, 2);

  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(dateStr, 0, 26);
  ctx.restore();
}

export async function renderReceiptCanvas(
  canvas: HTMLCanvasElement,
  data: ReceiptData,
  copyBadge?: string
): Promise<void> {
  const W = 1748;
  const H = 1240;

  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const theme = CARD_TEMPLATES[data.template];
  const primary = theme.primary;
  const accent = theme.accent;
  const isBn = data.labelLang === 'bn';
  const sansFont = '"Plus Jakarta Sans", "Hind Siliguri", sans-serif';
  const monoFont = '"JetBrains Mono", monospace';

  const logoSrc =
    data.institutionLogo ||
    getPresetLogoSvgDataUrl(data.presetLogoId, primary, accent);

  const [logoImg, sigImg] = await Promise.all([
    loadImage(logoSrc),
    loadImage(data.cashierSignatureImage),
  ]);

  // Paper Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric corner border frame
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(38, 38, W - 76, H - 76);

  // Optional Copy Label (Student Copy / Office Copy)
  if (copyBadge) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    ctx.font = `700 18px ${sansFont}`;
    ctx.fillText(copyBadge, W - 58, 70);
    ctx.restore();
  }

  // HEADER SECTION
  const padX = 66;
  const topY = 58;
  const hasLogo = Boolean(logoImg);

  if (hasLogo && logoImg) {
    drawImageContain(ctx, logoImg, padX, topY, 136, 136);
  }

  // Receipt Meta Box on Top-Right
  const metaW = 340;
  const metaX = W - padX - metaW;
  const metaY = copyBadge ? topY + 24 : topY + 8;
  drawRoundedRect(ctx, metaX, metaY, metaW, 108, 10);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748B';
  ctx.font = `600 15px ${sansFont}`;
  ctx.fillText(isBn ? 'রশিদ নম্বর :' : 'RECEIPT NO :', metaX + 18, metaY + 38);
  ctx.fillText(isBn ? 'তারিখ :' : 'DATE :', metaX + 18, metaY + 80);

  ctx.textAlign = 'right';
  ctx.fillStyle = primary;
  ctx.font = `700 20px ${monoFont}`;
  ctx.fillText(data.receiptNo.trim() || 'REC-2026-001', metaX + metaW - 18, metaY + 38);
  ctx.fillStyle = '#0F172A';
  ctx.font = `600 19px ${monoFont}`;
  ctx.fillText(formatSlashDate(data.paymentDate, data.labelLang), metaX + metaW - 18, metaY + 80);

  // Centered Institution Name & Banner
  const headerLeft = hasLogo ? padX + 156 : padX;
  const headerRight = metaX - 24;
  const headerCenterX = (headerLeft + headerRight) / 2;
  const headerMaxW = headerRight - headerLeft;

  ctx.textAlign = 'center';
  const instName = data.institutionName.trim() || 'Debiganj Government College';
  const instDisplay = isBn ? instName : instName.toUpperCase();
  ctx.fillStyle = primary;
  const instSize = fitTextSingleLine(ctx, instDisplay, headerMaxW, 42, 24, '700', sansFont);
  ctx.font = `700 ${instSize}px ${sansFont}`;
  ctx.fillText(instDisplay, headerCenterX, topY + 46);

  const addrLine = [data.campusAddress.trim(), data.campusWebsite.trim()]
    .filter(Boolean)
    .join(' · ');
  if (addrLine) {
    ctx.fillStyle = '#475569';
    const addrSize = fitTextSingleLine(ctx, addrLine, headerMaxW, 19, 14, '500', sansFont);
    ctx.font = `500 ${addrSize}px ${sansFont}`;
    ctx.fillText(addrLine, headerCenterX, topY + 82);
  }

  // Receipt Banner Strip
  const bannerW = 390;
  const bannerH = 44;
  drawRoundedRect(ctx, headerCenterX - bannerW / 2, topY + 104, bannerW, bannerH, 8);
  ctx.fillStyle = primary;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 21px ${sansFont}`;
  ctx.fillText(
    isBn ? 'টিউশন ফি ও বেতন রশিদ' : 'TUITION FEE RECEIPT',
    headerCenterX,
    topY + 133
  );

  // Header Divider Rule
  const divY = 232;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, divY);
  ctx.lineTo(W - padX, divY);
  ctx.stroke();

  // STUDENT & ENROLLMENT METADATA BOX
  const infoY = 254;
  const infoH = 148;
  drawRoundedRect(ctx, padX, infoY, W - padX * 2, infoH, 10);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#E2E8F0';
  ctx.stroke();

  ctx.textAlign = 'left';
  const leftColX = padX + 26;
  const leftValX = padX + 240;
  const rightColX = W / 2 + 30;
  const rightValX = W / 2 + 245;

  const drawMetaRow = (
    lx: number,
    vx: number,
    ry: number,
    label: string,
    value: string,
    maxW: number,
    highlight = false
  ) => {
    ctx.fillStyle = '#475569';
    ctx.font = `600 18px ${sansFont}`;
    ctx.fillText(label, lx, ry);
    ctx.fillStyle = highlight ? primary : '#0F172A';
    const sz = fitTextSingleLine(ctx, value, maxW, 20, 15, highlight ? '700' : '600', sansFont);
    ctx.font = `${highlight ? '700' : '600'} ${sz}px ${sansFont}`;
    ctx.fillText(value, vx, ry);
  };

  const colMaxW = W / 2 - padX - 245;
  drawMetaRow(
    leftColX,
    leftValX,
    infoY + 42,
    isBn ? 'শিক্ষার্থীর নাম :' : 'STUDENT NAME :',
    data.studentName.trim() || '—',
    colMaxW,
    true
  );
  drawMetaRow(
    leftColX,
    leftValX,
    infoY + 84,
    isBn ? 'স্টুডেন্ট আইডি :' : 'STUDENT ID :',
    data.studentId.trim() || '—',
    colMaxW
  );
  drawMetaRow(
    leftColX,
    leftValX,
    infoY + 126,
    isBn ? 'বিভাগ / শ্রেণি :' : 'DEPARTMENT :',
    data.department.trim() || '—',
    colMaxW
  );

  const methodDisplay = data.transactionRef.trim()
    ? `${data.paymentMethod} (${data.transactionRef.trim()})`
    : data.paymentMethod;

  drawMetaRow(
    rightColX,
    rightValX,
    infoY + 42,
    isBn ? 'শিক্ষাবর্ষ :' : 'ACADEMIC YEAR :',
    data.academicYear.trim() || '—',
    colMaxW,
    true
  );
  drawMetaRow(
    rightColX,
    rightValX,
    infoY + 84,
    isBn ? 'সেমিস্টার / টার্ম :' : 'TERM / CLASS :',
    data.semesterOrTerm.trim() || '—',
    colMaxW
  );
  drawMetaRow(
    rightColX,
    rightValX,
    infoY + 126,
    isBn ? 'পেমেন্ট মাধ্যম :' : 'PAYMENT VIA :',
    methodDisplay,
    colMaxW
  );

  // FEE TABLE
  const tableX = padX;
  const tableW = W - padX * 2;
  const tableY = 426;
  const headerRowH = 52;

  // Table Header
  drawRoundedRect(ctx, tableX, tableY, tableW, headerRowH, 8);
  ctx.fillStyle = primary;
  ctx.fill();

  const slColW = 96;
  const amtColW = 290;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 19px ${sansFont}`;
  ctx.textAlign = 'center';
  ctx.fillText(isBn ? 'ক্রমিক' : 'SL', tableX + slColW / 2, tableY + 33);

  ctx.textAlign = 'left';
  ctx.fillText(
    isBn ? 'ফি-এর বিবরণ' : 'FEE PARTICULARS / DESCRIPTION',
    tableX + slColW + 20,
    tableY + 33
  );

  ctx.textAlign = 'right';
  ctx.fillText(
    isBn
      ? `পরিমাণ (${data.currency === 'BDT' ? '৳' : '$'})`
      : `AMOUNT (${data.currency})`,
    tableX + tableW - 24,
    tableY + 33
  );

  // Fee Rows
  const visibleItems = data.items.slice(0, 7);
  const rowH = visibleItems.length > 5 ? 52 : 60;
  let total = 0;

  visibleItems.forEach((item, idx) => {
    const ry = tableY + headerRowH + idx * rowH;
    const amt = Number.isFinite(Number(item.amount)) ? Number(item.amount) : 0;
    total += amt;

    if (idx % 2 === 1) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(tableX, ry, tableW, rowH);
    }

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, ry + rowH);
    ctx.lineTo(tableX + tableW, ry + rowH);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = `600 19px ${monoFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1).padStart(2, '0'), tableX + slColW / 2, ry + rowH * 0.62);

    ctx.fillStyle = '#0F172A';
    ctx.font = `500 21px ${sansFont}`;
    ctx.textAlign = 'left';
    const desc = item.description.trim() || 'Academic Fee';
    const descSize = fitTextSingleLine(
      ctx,
      desc,
      tableW - slColW - amtColW - 44,
      21,
      15,
      '500',
      sansFont
    );
    ctx.font = `500 ${descSize}px ${sansFont}`;
    ctx.fillText(desc, tableX + slColW + 20, ry + rowH * 0.62);

    ctx.fillStyle = '#0F172A';
    ctx.font = `600 21px ${monoFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(formatMoney(amt, data.currency), tableX + tableW - 24, ry + rowH * 0.62);
  });

  // Total Row
  const totalY = tableY + headerRowH + visibleItems.length * rowH;
  const totalH = 60;
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(tableX, totalY, tableW, totalH);

  ctx.strokeStyle = primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tableX, totalY);
  ctx.lineTo(tableX + tableW, totalY);
  ctx.moveTo(tableX, totalY + totalH);
  ctx.lineTo(tableX + tableW, totalY + totalH);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = `700 22px ${sansFont}`;
  ctx.textAlign = 'right';
  ctx.fillText(
    isBn ? 'সর্বমোট পরিশোধিত :' : 'TOTAL PAID :',
    tableX + tableW - amtColW,
    totalY + 38
  );

  ctx.fillStyle = primary;
  ctx.font = `700 26px ${monoFont}`;
  ctx.fillText(formatMoney(total, data.currency), tableX + tableW - 24, totalY + 39);

  // Amount in Words
  const wordsY = totalY + totalH + 38;
  const unitName = data.currency === 'BDT' ? 'Taka Only' : 'Dollars Only';
  const amountWords = `${numberToWordsEn(total)} ${unitName}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = `600 18px ${sansFont}`;
  ctx.fillText(isBn ? 'কথায় :' : 'IN WORDS :', tableX + 8, wordsY);

  ctx.fillStyle = '#0F172A';
  ctx.font = `600 19px ${sansFont}`;
  ctx.fillText(amountWords, tableX + (isBn ? 86 : 132), wordsY);

  // PAID Stamp
  if (data.showPaidStamp) {
    drawPaidStamp(
      ctx,
      W - 440,
      Math.max(totalY - 12, H - 230),
      formatSlashDate(data.paymentDate, data.labelLang),
      isBn
    );
  }

  // FOOTER: QR CODE + REMARKS + SIGNATURE
  const footerY = H - 196;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 18);
  ctx.lineTo(W - padX, footerY - 18);
  ctx.stroke();

  if (data.showQrCode) {
    const qrPayload = JSON.stringify({
      receiptNo: data.receiptNo,
      institution: data.institutionName,
      student: data.studentName,
      id: data.studentId,
      term: data.academicYear,
      date: data.paymentDate,
      total: formatMoney(total, data.currency),
    });

    try {
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, qrPayload, {
        width: 122,
        margin: 1,
        color: { dark: primary, light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      });
      drawRoundedRect(ctx, padX, footerY, 134, 134, 8);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();
      ctx.drawImage(qrCanvas, padX + 6, footerY + 6, 122, 122);
    } catch {
      // Ignore QR error quietly
    }
  }

  const noteX = data.showQrCode ? padX + 158 : padX;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = `600 16px ${sansFont}`;
  ctx.fillText(isBn ? 'দ্রষ্টব্য :' : 'NOTE :', noteX, footerY + 34);
  ctx.fillStyle = '#334155';
  ctx.font = `400 17px ${sansFont}`;
  ctx.fillText(
    data.remarks.trim() ||
      (isBn
        ? 'ভবিষ্যতে যাচাইয়ের জন্য এই রশিদটি সংরক্ষণ করুন।'
        : 'Keep this receipt for academic enrollment verification.'),
    noteX,
    footerY + 64
  );
  ctx.fillStyle = '#64748B';
  ctx.font = `500 15px ${sansFont}`;
  ctx.fillText(
    isBn
      ? 'কম্পিউটার জেনারেটেড / অফিশিয়াল টিউশন ফি রশিদ'
      : 'Computer-generated institutional fee receipt',
    noteX,
    footerY + 94
  );

  // Cashier / Accounts Officer Signature (Bottom-Right)
  const sigCenterX = W - padX - 156;
  const sigLineY = footerY + 94;

  if (sigImg) {
    drawImageContain(ctx, sigImg, sigCenterX - 110, footerY + 12, 220, 72);
  } else if (data.cashierSignatureText.trim()) {
    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic 600 30px Georgia, "Hind Siliguri", serif';
    ctx.textAlign = 'center';
    ctx.fillText(data.cashierSignatureText.trim(), sigCenterX, sigLineY - 14);
  } else {
    drawCashierSignature(ctx, sigCenterX - 105, sigLineY - 12);
  }

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sigCenterX - 135, sigLineY);
  ctx.lineTo(sigCenterX + 135, sigLineY);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = `600 17px ${sansFont}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    data.cashierTitle.trim() || (isBn ? 'হিসাবরক্ষক / অধ্যক্ষ' : 'Accounts Officer'),
    sigCenterX,
    sigLineY + 28
  );
  ctx.textAlign = 'left';
}
