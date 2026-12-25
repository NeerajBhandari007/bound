// TEST (owner 2026-12-11 "test a new room"): a living room made ONLY from the Miko room kit defaults: kind of place,
// size, one window, furniture, camera. No hand-set sun, light strength or brightness: the kit picks them.
// Sofa against the back wall, coffee table, TV on the right wall, armchair, floor lamp, bookshelf, plants, a small dining
// table at the front right (kitchen.js ids + spots: chair1.05, chair2.75, tableLeft, tableRight).
import * as miko from '../miko.js';

export const camera = { pos: [1.7, 1.65, 5.0], at: [-0.1, 1.0, -2.8], fov: 56 };   // the kitchen_mikoT view
export const time = 'day';
export const look = 'soft';
export const softOpts = miko.soft(false);
export const background = '#2a2026';
export const recipe = 'miko';
export const post = miko.post;

export function build(k, o = {}) {
  const { THREE, M, box, cyl, ball, plane, tex } = k;
  const night = !!o.night;
  const xL = -3.6, xR = 3.6, zB = -3.0, zF = 5.6, h = 2.6;
  const win = { wall: 'left', a0: -1.6, a1: 0.2, y0: 0.9, y1: 2.2 };
  miko.shell(k, { place: 'home', night, camera, size: { xL, xR, zB, zF, h }, floor: 'wood', windows: [win] });
  miko.dressWindow(k, win);
  // sofa against the back wall, cushions + a throw
  k.furniture('sofa', { pad: 0.05, seat: 0.45 }, () => {
    box(2.4, 0.42, 0.9, '#8a9ab0', -0.4, 0.21, zB + 0.55); box(2.4, 0.5, 0.22, '#7f8fa6', -0.4, 0.67, zB + 0.13); box(0.22, 0.6, 0.9, '#7f8fa6', -1.49, 0.3, zB + 0.55); box(0.22, 0.6, 0.9, '#7f8fa6', 0.69, 0.3, zB + 0.55);
    box(0.4, 0.34, 0.12, '#d9a06a', -1.1, 0.6, zB + 0.32, false); box(0.4, 0.34, 0.12, '#c97a7a', 0.25, 0.6, zB + 0.32, false); box(0.7, 0.04, 0.8, '#d8c8b0', 0.2, 0.44, zB + 0.6, false);
  });
  // coffee table on a rug, mugs + a book + a bowl
  k.furniture('rug', { block: false, occlude: false }, () => plane(2.6, 1.7, M('#b8909a'), -0.3, 0.005, -0.6, 0, -Math.PI / 2));
  k.furniture('coffeeTable', { pad: 0.04 }, () => {
    box(1.2, 0.05, 0.6, '#b58a62', -0.4, 0.42, -0.8); for (const [dx, dz] of [[-0.55, -0.25], [0.55, -0.25], [-0.55, 0.25], [0.55, 0.25]]) box(0.05, 0.4, 0.05, '#8a6646', -0.4 + dx, 0.2, -0.8 + dz);
    cyl(0.045, 0.04, 0.1, '#e9e1d6', -0.7, 0.495, -0.75); cyl(0.045, 0.04, 0.1, '#c97a62', -0.55, 0.495, -0.9); box(0.3, 0.04, 0.22, '#6f86a6', -0.1, 0.465, -0.8, false); cyl(0.14, 0.09, 0.07, '#d8c3a0', 0.05, 0.48, -0.7);
  });
  // TV on a low unit against the right wall, facing the sofa
  k.furniture('tvUnit', { pad: 0.04 }, () => {
    box(0.45, 0.5, 1.6, '#a98a6a', xR - 0.25, 0.25, -0.9); box(0.08, 0.7, 1.2, '#2e2a30', xR - 0.2, 0.95, -0.9);
    plane(1.1, 0.6, M('#3e4a5e'), xR - 0.245, 0.95, -0.9, -Math.PI / 2); box(0.2, 0.12, 0.3, '#d8cfc4', xR - 0.25, 0.56, -0.2); cyl(0.08, 0.06, 0.16, '#c9785a', xR - 0.25, 0.58, -1.55);
  });
  // armchair by the window, turned to the TV (it stood half out of the frame at the front: a cut-off lump)
  k.furniture('armchair', { pad: 0.04, seat: 0.45 }, () => {
    box(0.85, 0.42, 0.85, '#c98a6a', -2.75, 0.21, -0.2); box(0.2, 0.5, 0.85, '#b87a5c', -3.17, 0.67, -0.2); box(0.85, 0.3, 0.18, '#b87a5c', -2.75, 0.57, -0.54); box(0.85, 0.3, 0.18, '#b87a5c', -2.75, 0.57, 0.14);
    box(0.36, 0.3, 0.12, '#9fb49a', -3.0, 0.56, -0.2, false); });
  // a small dining table + two chairs at the front right: same ids + spots as kitchen.js, so kitchen scenes can play here
  k.furniture('table', { pad: 0.05 }, () => {
    cyl(0.55, 0.55, 0.05, '#c79a70', 1.9, 0.74, 1.4); cyl(0.06, 0.1, 0.72, '#7a5a48', 1.9, 0.36, 1.4);
    miko.mug(k, 2.15, 0.765, 1.55, '#d98a72'); miko.mug(k, 1.7, 0.765, 1.3); box(0.3, 0.02, 0.22, '#efe8dc', 1.95, 0.775, 1.15, false); });
  for (const [x, z] of [[1.05, 1.5], [2.75, 1.3]]) k.furniture('chair' + x, { pad: 0.03, seat: 0.485 }, () => { box(0.42, 0.05, 0.42, '#a9795c', x, 0.46, z); box(0.42, 0.5, 0.05, '#a9795c', x, 0.73, z - 0.19); for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) box(0.04, 0.45, 0.04, '#7a5a48', x + dx, 0.22, z + dz); });
  miko.pendant(k, 1.9, 1.4);   // warm lamp over the table (kit)
  // floor lamp in the back right corner, bookshelf on the back wall right of the sofa
  cyl(0.18, 0.18, 0.03, '#3a2e30', 1.4, 0.015, zB + 0.35); cyl(0.015, 0.015, 1.5, '#3a2e30', 1.4, 0.77, zB + 0.35, false); cyl(0.16, 0.24, 0.26, '#e9d2b0', 1.4, 1.6, zB + 0.35);
  miko.lamp(k, [1.4, 1.5, zB + 0.45], { i: 0.8, dist: 3, decay: 1.6, bulb: false });
  k.furniture('bookshelf', { pad: 0.03 }, () => { const x = 2.5, z = zB + 0.2, c = '#9a7a5a';   // open front: back, two sides, top, shelves
    box(1.1, 1.9, 0.03, '#7a5c42', x, 0.95, zB + 0.035); box(0.04, 1.9, 0.36, c, x - 0.53, 0.95, z); box(0.04, 1.9, 0.36, c, x + 0.53, 0.95, z); box(1.1, 0.04, 0.36, c, x, 1.9, z);
    for (const [y, n0] of [[0.06, 0], [0.5, 2], [0.94, 4], [1.38, 1]]) { box(1.02, 0.03, 0.34, c, x, y, z, false); miko.books(k, x - 0.4, y + 0.015, z + 0.02, 7, { seed: n0 }); } });
  // lived-in (kit helpers): pictures, clock, plants, a basket, slippers, a throw on the armchair, books on the TV unit, a shelf
  miko.picture(k, 'back', -0.9, 1.65, { w: 0.6, h: 0.4 }); miko.picture(k, 'back', 0.1, 1.7, { w: 0.32, h: 0.42, sky: '#c9a4b4', hill: '#8fa6c4', frame: '#8a7a72' });
  miko.picture(k, 'right', 0.4, 1.7, { w: 0.5, h: 0.4, sky: '#d9c6d6' });
  cyl(0.18, 0.18, 0.04, '#efe6da', 0.95, 2.1, zB + 0.02, false).rotation.set(Math.PI / 2, 0, 0);
  k.furniture('plant', { pad: 0.02 }, () => miko.plant(k, xL + 0.35, zB + 0.4));
  miko.plant(k, xR - 0.25, -1.45, { y: 0.5, size: 0.45, pot: '#d8c3a0' });
  box(1.0, 0.04, 0.22, '#b08c70', -0.4, 2.05, zB + 0.11, false); miko.books(k, -0.85, 2.07, zB + 0.11, 5, { seed: 3 }); miko.plant(k, -0.1, zB + 0.11, { y: 2.07, size: 0.35 });
  cyl(0.2, 0.16, 0.3, '#c9b08a', -1.75, 0.15, zB + 0.35); box(0.3, 0.05, 0.12, '#c97a7a', -0.9, 0.025, -0.05); box(0.3, 0.05, 0.12, '#c97a7a', -0.6, 0.025, 0.0);
  miko.books(k, xR - 0.32, 0.5, -0.65, 3, { seed: 2 });
  k.door({ id: 'doorRight', wall: 'right', a0: -2.7, a1: -1.8, h: 2.1, frame: '#efe4d6', dark: '#3b2e32' });
  // marks
  k.mark('sofa', -0.4, zB + 0.55); k.mark('centre', -0.2, 0.4); k.mark('left', -1.6, 0.2); k.mark('right', 1.4, 0.2); k.mark('front', 0, 1.8);
  k.mark('window', xL + 1.0, -0.7); k.mark('tv', xR - 1.0, -0.9); k.mark('tableLeft', 1.05, 1.5); k.mark('tableRight', 2.75, 1.3);
  // ONE main light: all from the kit's defaults (sun low from outside the window)
  miko.light(k);
}
