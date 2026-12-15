"use client";
import { useEffect, useRef, useState } from "react";

const DEFAULT_OUTPUT = 800;

/**
 * Interactive image cropper supporting square (1:1) and custom aspect ratios (e.g. wide cover banners).
 */
export default function ImageCropModal({
  file,
  aspect = 1,
  outputWidth = DEFAULT_OUTPUT,
  outputHeight = DEFAULT_OUTPUT,
  title = "Crop photo",
  onCancel,
  onConfirm,
}: {
  file: File;
  aspect?: number;
  outputWidth?: number;
  outputHeight?: number;
  title?: string;
  onCancel: () => void;
  onConfirm: (cropped: File) => void;
}) {
  const viewW = aspect > 1 ? 320 : 280;
  const viewH = Math.round(viewW / aspect);
  const [src, setSrc] = useState("");
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const baseScale = nat ? Math.max(viewW / nat.w, viewH / nat.h) : 1;
  const scale = baseScale * zoom;

  function clampOffset(nx: number, ny: number, z = zoom) {
    if (!nat) return { x: 0, y: 0 };
    const s = baseScale * z;
    const maxX = Math.max(0, (nat.w * s - viewW) / 2);
    const maxY = Math.max(0, (nat.h * s - viewH) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nx)),
      y: Math.min(maxY, Math.max(-maxY, ny)),
    };
  }

  function onZoomChange(next: number) {
    setZoom(next);
    setOffset((o) => clampOffset(o.x, o.y, next));
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = dragRef.current;
    if (!d) return;
    setOffset(clampOffset(d.ox + (e.clientX - d.x), d.oy + (e.clientY - d.y)));
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  async function applyCrop() {
    if (!imgRef.current || !nat || busy) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setBusy(false);
      onConfirm(file);
      return;
    }

    const ratio = outputWidth / viewW;
    const drawW = nat.w * scale * ratio;
    const drawH = nat.h * scale * ratio;
    const dx = (outputWidth - drawW) / 2 + offset.x * ratio;
    const dy = (outputHeight - drawH) / 2 + offset.y * ratio;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputWidth, outputHeight);
    ctx.drawImage(imgRef.current, dx, dy, drawW, drawH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.9)
    );
    const outBlob =
      blob ||
      (await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9)
      ));

    if (!outBlob) {
      setBusy(false);
      onConfirm(file);
      return;
    }

    const ext = outBlob.type === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    onConfirm(new File([outBlob], `${baseName}.${ext}`, { type: outBlob.type }));
  }

  return (
    <div className="modal-back crop-back" onClick={() => !busy && onCancel()}>
      <div className="modal stack crop-modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p className="muted">
          Drag to reposition and zoom to fit. Saves at {outputWidth} × {outputHeight} px.
        </p>

        <div
          className="crop-stage"
          style={{ width: viewW, height: viewH }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {src && (
            <img
              ref={imgRef}
              src={src}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                setNat({ w: img.naturalWidth, h: img.naturalHeight });
              }}
              style={
                nat
                  ? {
                      width: nat.w * scale,
                      height: nat.h * scale,
                      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                    }
                  : { opacity: 0 }
              }
            />
          )}
          <div className="crop-grid" aria-hidden />
        </div>

        <label className="crop-zoom">
          <span>Zoom</span>
          <input
            type="range"
            min="1"
            max="3"
            step="0.02"
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
          />
          <b>{zoom.toFixed(1)}×</b>
        </label>

        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn ghost" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn ghost"
            disabled={busy}
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            Reset
          </button>
          <button type="button" className="btn" disabled={busy || !nat} onClick={applyCrop}>
            {busy ? "Cropping..." : "Crop & Upload"}
          </button>
        </div>
      </div>
    </div>
  );
}
