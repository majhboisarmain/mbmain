'use client';

import React, { useState } from 'react';
import { QrCode, X, Download, Printer, Share2, Check } from 'lucide-react';

interface BusinessQrModalProps {
  businessName: string;
  businessSlugOrId: string | number;
  category?: string;
}

const POSTER_SRC = '/8%20images/Scan%20to%20leave%20a%20review%20poster.png';

export default function BusinessQrButton({
  businessName,
  businessSlugOrId,
}: BusinessQrModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const targetUrl = `https://www.majhboisar.in/business/${businessSlugOrId}?review=1#reviews`;
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=6&data=${encodeURIComponent(targetUrl)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  // Merge poster template + live QR code into a single downloadable PNG
  const handleDownload = async () => {
    setDownloading(true);
    try {
      const loadImg = (src: string, crossOrigin?: string) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          if (crossOrigin) img.crossOrigin = crossOrigin;
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = src;
        });

      const [posterImg, qrImg] = await Promise.all([
        loadImg(POSTER_SRC),
        loadImg(qrImgUrl, 'anonymous'),
      ]);

      const canvas = document.createElement('canvas');
      canvas.width = posterImg.naturalWidth;
      canvas.height = posterImg.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      // 1. Draw poster template
      ctx.drawImage(posterImg, 0, 0, canvas.width, canvas.height);

      // 2. Draw crisp QR centered inside the 4 teal brackets
      const qrSize = Math.round(canvas.width * 0.42);
      const qrX = Math.round((canvas.width - qrSize) / 2);
      const qrY = Math.round(canvas.height * 0.552 - qrSize / 2);
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

      // 3. Draw subtle business name label inside the bottom space? No — keep poster ultra clean!
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-review-poster.png`;
      a.click();
    } catch {
      window.open(qrImgUrl, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    const win = window.open('', '', 'width=520,height=720');
    if (!win) return;
    const esc = (str: string) =>
      String(str).replace(/[&<>"']/g, (c) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c)
      );
    const safeName = esc(businessName);
    const absPoster = `${window.location.origin}${POSTER_SRC}`;
    win.document.write(`
      <html>
        <head>
          <title>${safeName} — Review QR Poster</title>
          <style>
            @page { margin: 0; }
            body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
            .wrap { position: relative; width: 100%; max-width: 560px; }
            .poster { width: 100%; display: block; }
            .qr { position: absolute; left: 50%; top: 55.2%; width: 42%; aspect-ratio: 1 / 1; transform: translate(-50%, -50%); }
          </style>
        </head>
        <body>
          <div class="wrap">
            <img class="poster" src="${absPoster}" alt="Poster" />
            <img class="qr" src="${qrImgUrl}" alt="QR Code" onload="setTimeout(() => window.print(), 250)" />
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-[11px] font-bold transition-colors cursor-pointer shrink-0 active:scale-95"
        title="Review QR Code"
      >
        <QrCode className="w-3.5 h-3.5" />
        <span>Review QR</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4">
          <div className="fixed inset-0" onClick={() => setOpen(false)} />
          <div className="relative z-10 w-full max-w-[360px] bg-white rounded-3xl border border-slate-200 shadow-2xl p-4 sm:p-5 text-center space-y-3.5 max-h-[92vh] overflow-y-auto">
            {/* Close */}
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer shadow-xs"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Business Name Header */}
            <div className="pt-0.5 px-7">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {businessName}
              </h3>
              <p className="text-[11px] text-slate-500">
                Direct Review QR Poster
              </p>
            </div>

            {/* Live Poster Preview with QR Overlay Inside Teal Brackets */}
            <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-white select-none">
              <img
                src={POSTER_SRC}
                alt="Scan to leave a review poster"
                className="w-full h-auto block"
              />
              <img
                src={qrImgUrl}
                alt={`${businessName} Review QR`}
                className="absolute left-1/2 top-[55.2%] w-[42%] aspect-square -translate-x-1/2 -translate-y-1/2 rounded-sm"
              />
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={downloading}
                onClick={handleDownload}
                className="inline-flex items-center justify-center gap-1.5 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{downloading ? 'Saving...' : 'Download'}</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2 rounded-xl cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-teal-700" /> : null}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Rate & review ${businessName} on Majh Boisar: ${targetUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold py-2 rounded-xl transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
