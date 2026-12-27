import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { cn } from '../../lib/utils';

interface QrCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
}

/** Real camera-scannable QR code rendered locally via the `qrcode` library */
export function QrCodeDisplay({ value, size = 112, className }: QrCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#06122a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={cn('rounded-xl bg-white/90 border border-slate-200 animate-pulse', className)}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt="Scannable verification QR code"
      width={size}
      height={size}
      className={cn('rounded-xl bg-white p-1.5 border border-slate-200 shadow-sm', className)}
    />
  );
}
