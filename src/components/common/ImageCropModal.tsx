import * as React from 'react';
import { Crop, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export type CropPreset = 'PHOTO' | 'SIGNATURE';

const PRESET_CONFIG: Record<
  CropPreset,
  {
    title: string;
    description: string;
    frameWidth: number;
    frameHeight: number;
    outputWidth: number;
    outputHeight: number;
    fileName: string;
  }
> = {
  PHOTO: {
    title: 'Crop Passport Size Photograph (35mm × 45mm)',
    description:
      'Drag and zoom to center your face inside the passport photo frame.',
    frameWidth: 266,
    frameHeight: 342,
    outputWidth: 413,
    outputHeight: 531,
    fileName: 'student-photo.jpg',
  },
  SIGNATURE: {
    title: 'Crop Student Signature (Standard 3:1 Size)',
    description:
      'Drag and zoom so your signature fits cleanly inside the horizontal signature box.',
    frameWidth: 390,
    frameHeight: 130,
    outputWidth: 450,
    outputHeight: 150,
    fileName: 'student-signature.jpg',
  },
};

interface ImageCropModalProps {
  open: boolean;
  file: File | null;
  preset: CropPreset;
  uploading?: boolean;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

export function ImageCropModal({
  open,
  file,
  preset,
  uploading = false,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const cfg = PRESET_CONFIG[preset];
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [naturalSize, setNaturalSize] = React.useState<{
    width: number;
    height: number;
  } | null>(null);
  const [zoom, setZoom] = React.useState(1);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const dragStartRef = React.useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  React.useEffect(() => {
    if (!file || !open) {
      setImageUrl(null);
      setNaturalSize(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      return;
    }
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file, open]);

  // Base cover scale so the image fills the crop frame at zoom = 1
  const baseScale = React.useMemo(() => {
    if (!naturalSize) return 1;
    const scaleX = cfg.frameWidth / naturalSize.width;
    const scaleY = cfg.frameHeight / naturalSize.height;
    return Math.max(scaleX, scaleY);
  }, [naturalSize, cfg.frameWidth, cfg.frameHeight]);

  const effectiveScale = baseScale * zoom;
  const renderedWidth = naturalSize ? naturalSize.width * effectiveScale : 0;
  const renderedHeight = naturalSize ? naturalSize.height * effectiveScale : 0;

  const clampOffset = React.useCallback(
    (nextX: number, nextY: number, scaleForClamp = effectiveScale) => {
      if (!naturalSize) return { x: 0, y: 0 };
      const rW = naturalSize.width * scaleForClamp;
      const rH = naturalSize.height * scaleForClamp;
      const maxX = Math.max(0, (rW - cfg.frameWidth) / 2);
      const maxY = Math.max(0, (rH - cfg.frameHeight) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, nextX)),
        y: Math.min(maxY, Math.max(-maxY, nextY)),
      };
    },
    [naturalSize, effectiveScale, cfg.frameWidth, cfg.frameHeight],
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, nextZoom));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, baseScale * clampedZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    setOffset(
      clampOffset(
        dragStartRef.current.startX + dx,
        dragStartRef.current.startY + dy,
      ),
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img || !naturalSize) return;

    const canvas = document.createElement('canvas');
    canvas.width = cfg.outputWidth;
    canvas.height = cfg.outputHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White background so PNGs with transparency render cleanly
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top-left of rendered image in frame coordinates
    const imgLeft = (cfg.frameWidth - renderedWidth) / 2 + offset.x;
    const imgTop = (cfg.frameHeight - renderedHeight) / 2 + offset.y;

    const sx = Math.max(0, -imgLeft / effectiveScale);
    const sy = Math.max(0, -imgTop / effectiveScale);
    const sWidth = cfg.frameWidth / effectiveScale;
    const sHeight = cfg.frameHeight / effectiveScale;

    ctx.drawImage(
      img,
      sx,
      sy,
      sWidth,
      sHeight,
      0,
      0,
      cfg.outputWidth,
      cfg.outputHeight,
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const croppedFile = new File([blob], cfg.fileName, {
          type: 'image/jpeg',
        });
        onConfirm(croppedFile);
      },
      'image/jpeg',
      0.9,
    );
  };

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={cfg.title}
      description={cfg.description}
    >
      <div className="space-y-4">
        <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-slate-100 p-4">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: `${cfg.frameWidth}px`,
              height: `${cfg.frameHeight}px`,
            }}
            className="relative max-w-full select-none overflow-hidden rounded border-2 border-primary bg-white shadow-sm cursor-grab active:cursor-grabbing touch-none"
          >
            {imageUrl && (
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const target = e.currentTarget;
                  setNaturalSize({
                    width: target.naturalWidth,
                    height: target.naturalHeight,
                  });
                }}
                style={{
                  width: `${renderedWidth}px`,
                  height: `${renderedHeight}px`,
                  left: `${(cfg.frameWidth - renderedWidth) / 2 + offset.x}px`,
                  top: `${(cfg.frameHeight - renderedHeight) / 2 + offset.y}px`,
                }}
                className="pointer-events-none absolute max-w-none"
              />
            )}
            {/* Subtle alignment guide */}
            <div className="pointer-events-none absolute inset-0 border border-dashed border-primary/40" />
            {preset === 'PHOTO' && (
              <div className="pointer-events-none absolute inset-x-0 top-1/3 border-t border-dashed border-white/60" />
            )}
          </div>
          <p className="mt-2 text-[11px] text-foreground-muted">
            Output: {cfg.outputWidth} × {cfg.outputHeight} px · Compressed automatically on server
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-3">
          <ZoomOut className="h-4 w-4 text-foreground-muted" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-primary"
          />
          <ZoomIn className="h-4 w-4 text-foreground-muted" />
          <span className="w-10 text-right text-xs font-medium tabular-nums text-foreground">
            {zoom.toFixed(1)}×
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            title="Reset zoom and position"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={uploading}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={!naturalSize}
            loading={uploading}
          >
            <Crop className="h-4 w-4" />
            Crop &amp; Upload
          </Button>
        </div>
      </div>
    </Modal>
  );
}
