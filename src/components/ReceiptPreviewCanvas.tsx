import { useEffect, useRef } from 'react';
import { ReceiptData } from '../types/receipt';
import { renderReceiptCanvas } from '../utils/receiptRenderer';

interface ReceiptPreviewCanvasProps {
  data: ReceiptData;
}

export function ReceiptPreviewCanvas({ data }: ReceiptPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const draw = async () => {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        await document.fonts.ready;
      }
      if (cancelled || !canvasRef.current) return;
      await renderReceiptCanvas(canvasRef.current, data);
    };

    draw();

    return () => {
      cancelled = true;
    };
  }, [data]);

  return (
    <div className="mx-auto w-full max-w-[660px]">
      <div className="relative aspect-[1748/1240] w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_18px_45px_-18px_rgba(15,23,42,0.2)]">
        <canvas
          ref={canvasRef}
          aria-label="Tuition fee receipt preview"
          className="block h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
