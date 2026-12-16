import React, { useEffect, useRef, useState } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

interface ImageZoomDialogProps {
  imageUrl: string | null;
  title: string;
  alt?: string;
  onClose: () => void;
}

type Point = { x: number; y: number };
type Gesture =
  | { mode: 'pan'; startX: number; startY: number; offsetX: number; offsetY: number }
  | { mode: 'pinch'; startDistance: number; startScale: number }
  | null;

export const ImageZoomDialog: React.FC<ImageZoomDialogProps> = ({ imageUrl, title, alt, onClose }) => {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const pointersRef = useRef(new Map<number, Point>());
  const gestureRef = useRef<Gesture>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const updateOffset = (next: Point) => {
    offsetRef.current = next;
    setOffset(next);
  };

  const applyScale = (nextScale: number) => {
    const next = Math.min(5, Math.max(1, nextScale));
    scaleRef.current = next;
    setScale(next);
    if (next === 1) updateOffset({ x: 0, y: 0 });
  };

  const reset = () => {
    pointersRef.current.clear();
    gestureRef.current = null;
    scaleRef.current = 1;
    offsetRef.current = { x: 0, y: 0 };
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!imageUrl) return;
    reset();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [imageUrl]);

  if (!imageUrl) return null;

  const pointerDistance = () => {
    const points = Array.from(pointersRef.current.values());
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  };

  const startGesture = () => {
    const points = Array.from(pointersRef.current.values());
    if (points.length >= 2) {
      gestureRef.current = { mode: 'pinch', startDistance: pointerDistance(), startScale: scaleRef.current };
    } else if (points.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: points[0].x,
        startY: points[0].y,
        offsetX: offsetRef.current.x,
        offsetY: offsetRef.current.y,
      };
    } else gestureRef.current = null;
  };

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    startGesture();
  };

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = gestureRef.current;
    if (!gesture) return;
    if (gesture.mode === 'pinch' && pointersRef.current.size >= 2) {
      const distance = pointerDistance();
      if (gesture.startDistance > 0) applyScale(gesture.startScale * (distance / gesture.startDistance));
    } else if (gesture.mode === 'pan' && pointersRef.current.size === 1 && scaleRef.current > 1) {
      updateOffset({
        x: gesture.offsetX + event.clientX - gesture.startX,
        y: gesture.offsetY + event.clientY - gesture.startY,
      });
    }
  };

  const pointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    startGesture();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/95" role="dialog" aria-modal="true" aria-label={`${title} image preview`}>
      <div className="relative z-10 flex items-center justify-between border-b border-white/10 bg-stone-950/70 px-4 py-3 text-white sm:px-6">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="mt-0.5 hidden text-xs text-stone-400 sm:block">Scroll, double-click or pinch to zoom. Drag to move.</p>
        </div>
        <div className="ml-3 flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => applyScale(scaleRef.current - 0.5)} disabled={scale <= 1} aria-label="Zoom out" title="Zoom out" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-35"><ZoomOut className="h-5 w-5" /></button>
          <span className="min-w-12 text-center text-xs font-semibold tabular-nums text-stone-200">{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => applyScale(scaleRef.current + 0.5)} disabled={scale >= 5} aria-label="Zoom in" title="Zoom in" className="rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-35"><ZoomIn className="h-5 w-5" /></button>
          <button type="button" onClick={reset} disabled={scale === 1} className="hidden rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-35 sm:block">Reset</button>
          <button type="button" onClick={onClose} aria-label="Close preview" title="Close" className="ml-1 rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"><X className="h-5 w-5" /></button>
        </div>
      </div>
      <div
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4 select-none ${scale > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
        style={{ touchAction: 'none' }}
        onWheel={(event) => { event.preventDefault(); applyScale(scaleRef.current + (event.deltaY < 0 ? 0.25 : -0.25)); }}
        onDoubleClick={() => applyScale(scaleRef.current === 1 ? 2.5 : 1)}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerEnd}
        onPointerCancel={pointerEnd}
      >
        <img
          src={imageUrl}
          alt={alt || title}
          draggable={false}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl will-change-transform"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: pointersRef.current.size > 0 ? 'none' : 'transform 160ms ease-out',
          }}
        />
      </div>
    </div>
  );
};
