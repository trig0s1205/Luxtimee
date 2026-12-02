import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_TOGGLE,
  canCloseOnBackdrop,
  canSwipeNavigate,
  clampPan,
  clampZoom,
  stepViewerIndex,
  toggleZoomScale,
  zoomAtPoint,
  zoomCloudinaryUrl,
} from './watch-zoom';

const cloudinary = 'https://res.cloudinary.com/demo/image/upload/v1/luxtime/watch.jpg';

test('la URL grande solo añade w_2000 al abrir el visor', () => {
  const large = zoomCloudinaryUrl(cloudinary);
  assert.match(large, /\/image\/upload\/w_2000,c_limit,q_auto,f_auto\/v1\//);
  assert.equal(zoomCloudinaryUrl('https://cdn.example/watch.jpg'), 'https://cdn.example/watch.jpg');
  assert.equal(zoomCloudinaryUrl(''), '');
});

test('el zoom se queda entre 1x y 4x y el toggle usa 2.5x', () => {
  assert.equal(clampZoom(0.2), ZOOM_MIN);
  assert.equal(clampZoom(9), ZOOM_MAX);
  assert.equal(toggleZoomScale(1), ZOOM_TOGGLE);
  assert.equal(toggleZoomScale(2.5), ZOOM_MIN);
});

test('el zoom se ancla al punto y el paneo no saca la foto del marco', () => {
  const zoomed = zoomAtPoint({ scale: 1, tx: 0, ty: 0, nextScale: 2, originX: 40, originY: -20 });
  assert.equal(zoomed.scale, 2);
  assert.equal(zoomed.tx, -40);
  assert.equal(zoomed.ty, 20);
  const pan = clampPan(5000, -5000, 800, 600, 400, 400);
  assert.equal(pan.tx, 200);
  assert.equal(pan.ty, -100);
  assert.deepEqual(clampPan(30, 30, 200, 200, 400, 400), { tx: 0, ty: 0 });
});

test('abrir, cerrar y cambiar de foto', () => {
  assert.equal(canCloseOnBackdrop(1), true);
  assert.equal(canCloseOnBackdrop(2.5), false);
  assert.equal(canSwipeNavigate(1), true);
  assert.equal(canSwipeNavigate(1.4), false);
  assert.equal(stepViewerIndex(0, 2, 1), 1);
  assert.equal(stepViewerIndex(0, 2, -1), 1);
  assert.equal(stepViewerIndex(0, 0, 1), 0);
});
