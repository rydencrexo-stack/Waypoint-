import QRCode from 'qrcode';
import type { CertificateRecord } from '../types/waypoint';

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildPdfWithJpeg(jpegBytes: Uint8Array, imgW: number, imgH: number): Blob {
  const pageW = 792;
  const pageH = 612;
  const encoder = new TextEncoder();

  const header = `%PDF-1.4\n`;
  const obj1 = `1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n`;
  const obj2 = `2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n`;
  const obj3 = `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >> endobj\n`;
  const obj4Start = `4 0 obj << /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >> stream\n`;
  const obj4End = `\nendstream endobj\n`;
  const contentStream = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;
  const obj5 = `5 0 obj << /Length ${contentStream.length} >> stream\n${contentStream}\nendstream endobj\n`;

  const parts: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    parts.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    parts.push(b);
    cursor += b.length;
  };

  pushStr(header);
  offsets.push(cursor);
  pushStr(obj1);
  offsets.push(cursor);
  pushStr(obj2);
  offsets.push(cursor);
  pushStr(obj3);
  offsets.push(cursor);
  pushStr(obj4Start);
  pushBytes(jpegBytes);
  pushStr(obj4End);
  offsets.push(cursor);
  pushStr(obj5);

  const xrefOffset = cursor;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer << /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushStr(xref);

  const totalLen = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return new Blob([out], { type: 'application/pdf' });
}

/**
 * Generates a print-quality landscape PDF 1.4 WAYPOINT certificate containing
 * the full navy/cyan certificate artwork, geometric WAYPOINT emblem, tier seal,
 * student name, verified skills, score, unique credential ID, and a REAL
 * camera-scannable QR code linking directly to the public verification page.
 */
export async function downloadCertificatePdf(cert: CertificateRecord): Promise<void> {
  const W = 1584;
  const H = 1224;
  const verifyUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/#/verify-certificate?id=${cert.verificationId}`;
  const issuedDate = new Date(cert.issuedAt).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const tier =
    cert.badgeTier ||
    (cert.difficulty === 'Advanced'
      ? 'Expert'
      : cert.difficulty === 'Intermediate'
      ? 'Professional'
      : 'Foundation');
  const certTitle = cert.certificationTitle || `${cert.skill} Certification`;
  const isExpert = tier === 'Expert';
  const accent = isExpert ? '#f59e0b' : '#0ea5e9';
  const accentLight = isExpert ? '#fcd34d' : '#38bdf8';

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 260,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#06122a', light: '#ffffff' },
  });

  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep obsidian-navy background gradient
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#040915');
  bg.addColorStop(0.5, '#081329');
  bg.addColorStop(1, '#040812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft electric radial glows
  const glow1 = ctx.createRadialGradient(220, 180, 40, 220, 180, 560);
  glow1.addColorStop(0, isExpert ? 'rgba(245,158,11,0.16)' : 'rgba(14,165,233,0.20)');
  glow1.addColorStop(1, 'transparent');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(W - 220, H - 180, 40, W - 220, H - 180, 540);
  glow2.addColorStop(0, 'rgba(6,182,212,0.18)');
  glow2.addColorStop(1, 'transparent');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Outer & inner borders
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = 'rgba(125,211,252,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(62, 62, W - 124, H - 124);

  // Top accent bar
  const bar = ctx.createLinearGradient(62, 0, W - 62, 0);
  bar.addColorStop(0, '#0284c7');
  bar.addColorStop(0.5, accentLight);
  bar.addColorStop(1, '#2563eb');
  ctx.fillStyle = bar;
  ctx.fillRect(62, 62, W - 124, 12);

  // Corner diamonds
  ctx.fillStyle = accentLight;
  const corners = [
    [62, 62],
    [W - 78, 62],
    [62, H - 78],
    [W - 78, H - 78],
  ];
  for (const [x, y] of corners) {
    ctx.fillRect(x, y, 16, 16);
  }

  // WAYPOINT emblem at top center
  ctx.fillStyle = '#07142b';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 42, 112, 84, 84, 22);
  ctx.fill();
  ctx.strokeStyle = accentLight;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 22, 165);
  ctx.lineTo(W / 2 - 11, 138);
  ctx.lineTo(W / 2, 159);
  ctx.lineTo(W / 2 + 11, 138);
  ctx.lineTo(W / 2 + 22, 165);
  ctx.stroke();

  ctx.fillStyle = accentLight;
  ctx.beginPath();
  ctx.arc(W / 2, 130, 5, 0, Math.PI * 2);
  ctx.fill();

  // Brand heading
  ctx.textAlign = 'center';
  ctx.fillStyle = accentLight;
  ctx.font = '700 22px Inter, system-ui, sans-serif';
  ctx.fillText('WAYPOINT  ·  VERIFIED CREDENTIAL', W / 2, 240);

  // Certificate title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText('Certificate of Achievement', W / 2, 326);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 24px Inter, system-ui, sans-serif';
  ctx.fillText('This officially certifies that', W / 2, 386);

  // Student Name
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 62px Inter, system-ui, sans-serif';
  ctx.fillText(cert.studentName, W / 2, 474);

  // Divider under student name
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 360, 502);
  ctx.lineTo(W / 2 + 360, 502);
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '400 24px Inter, system-ui, sans-serif';
  ctx.fillText(`has successfully passed the ${cert.difficulty} (${tier}) proctored examination for`, W / 2, 560);

  // Certification Name
  ctx.fillStyle = accentLight;
  ctx.font = '800 46px Inter, system-ui, sans-serif';
  ctx.fillText(certTitle, W / 2, 628);

  // Skills line
  const skillsText = (cert.verifiedSkills?.length ? cert.verifiedSkills : [cert.skill]).join('  ·  ');
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 20px Inter, system-ui, sans-serif';
  ctx.fillText(`Verified Skills: ${skillsText}  |  Category: ${cert.category}`, W / 2, 676);

  // Metadata card panel at bottom
  ctx.fillStyle = 'rgba(12, 22, 44, 0.92)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(128, 760, W - 256, 270, 28);
  ctx.fill();
  ctx.stroke();

  // Left metadata columns
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.fillText('CREDENTIAL ID', 180, 824);
  ctx.fillStyle = accentLight;
  ctx.font = '700 28px monospace';
  ctx.fillText(cert.verificationId, 180, 864);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.fillText('DATE ISSUED', 180, 928);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 26px Inter, system-ui, sans-serif';
  ctx.fillText(issuedDate, 180, 966);

  // Middle metadata columns
  ctx.fillStyle = '#64748b';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.fillText('ASSESSMENT SCORE', 650, 824);
  ctx.fillStyle = '#34d399';
  ctx.font = '800 34px Inter, system-ui, sans-serif';
  const scoreDetail =
    typeof cert.correctCount === 'number' && typeof cert.totalQuestions === 'number'
      ? `${cert.score}%  (${cert.correctCount}/${cert.totalQuestions})`
      : `${cert.score}%`;
  ctx.fillText(scoreDetail, 650, 866);

  ctx.fillStyle = '#64748b';
  ctx.font = '700 16px Inter, system-ui, sans-serif';
  ctx.fillText('ISSUING ORGANIZATION', 650, 928);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px Inter, system-ui, sans-serif';
  ctx.fillText(cert.issuer || 'WAYPOINT', 650, 966);

  // Right: REAL camera-scannable QR code
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(W - 384, 796, 198, 198, 18);
  ctx.fill();
  ctx.drawImage(qrImg, W - 372, 808, 174, 174);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText('SCAN TO VERIFY', W - 285, 1014);

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 18px Inter, system-ui, sans-serif';
  ctx.fillText(`Verify online: ${verifyUrl}`, W / 2, 1094);
  ctx.fillStyle = '#475569';
  ctx.font = '500 16px Inter, system-ui, sans-serif';
  ctx.fillText(`WAYPOINT Student Talent & Paid Project Marketplace  ·  Attempt Ref: ${cert.assessmentAttemptId}`, W / 2, 1130);

  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const jpegBytes = dataUrlToUint8Array(jpegDataUrl);
  const pdfBlob = buildPdfWithJpeg(jpegBytes, W, H);

  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `WAYPOINT_Certificate_${cert.verificationId.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
