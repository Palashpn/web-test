import { useEffect, useRef } from 'react';
import { IdCardData } from '../types/idCard';
import { renderIdCardBackCanvas, renderIdCardFrontCanvas } from '../utils/cardRenderer';

interface CardPreviewCanvasProps {
  data: IdCardData;
  side: 'front' | 'back';
}

export function CardPreviewCanvas({ data, side }: CardPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const draw = async () => {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }
      if (cancelled || !canvasRef.current) return;
      if (side === 'front') {
        await renderIdCardFrontCanvas(canvasRef.current, data);
      } else {
        await renderIdCardBackCanvas(canvasRef.current, data);
      }
    };

    draw();

    return () => {
      cancelled = true;
    };
  }, [data, side]);

  const isLandscape = data.orientation === 'landscape';

  return (
    <div
      className={`mx-auto w-full transition-transform duration-200 ${
        isLandscape ? 'max-w-[600px]' : 'max-w-[360px]'
      }`}
    >
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_18px_45px_-18px_rgba(15,23,42,0.22)] ${
          isLandscape ? 'aspect-[1276/804]' : 'aspect-[804/1276]'
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label={`Student ID card ${side} preview`}
          className="block h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
