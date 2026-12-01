import { cloudinaryImageUploadWithTransform } from './media-url';

export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;
export const ZOOM_TOGGLE = 2.5;

export function zoomCloudinaryUrl(url?: string | null): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  return cloudinaryImageUploadWithTransform(url, 'w_2000,c_limit,q_auto,f_auto');
}

export function clampZoom(scale: number): number {
  if (!Number.isFinite(scale)) return ZOOM_MIN;
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, scale));
}

export function zoomAtPoint(input: {
  scale: number;
  tx: number;
  ty: number;
  nextScale: number;
  originX: number;
  originY: number;
}): { scale: number; tx: number; ty: number } {
  const current = clampZoom(input.scale) || ZOOM_MIN;
  const next = clampZoom(input.nextScale);
  const ratio = next / current;
  return {
    scale: next,
    tx: input.originX - (input.originX - input.tx) * ratio,
    ty: input.originY - (input.originY - input.ty) * ratio,
  };
}

export function clampPan(
  tx: number,
  ty: number,
  imageWidth: number,
  imageHeight: number,
  viewWidth: number,
  viewHeight: number,
): { tx: number; ty: number } {
  const maxX = Math.max(0, (imageWidth - viewWidth) / 2);
  const maxY = Math.max(0, (imageHeight - viewHeight) / 2);
  return {
    tx: Math.min(maxX, Math.max(-maxX, tx)),
    ty: Math.min(maxY, Math.max(-maxY, ty)),
  };
}

export function stepViewerIndex(current: number, length: number, delta: number): number {
  if (length <= 0) return 0;
  return (current + delta + length * 8) % length;
}

export function canCloseOnBackdrop(scale: number): boolean {
  return scale <= ZOOM_MIN + 0.01;
}

export function canSwipeNavigate(scale: number): boolean {
  return scale <= ZOOM_MIN + 0.01;
}

export function toggleZoomScale(scale: number): number {
  return scale > ZOOM_MIN + 0.01 ? ZOOM_MIN : ZOOM_TOGGLE;
}
