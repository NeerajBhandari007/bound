// what-if-drunk-crush-taxi (2026-12-19): the bus station at night. Mike's car with people in it, Walt can stand at the driver's window.
import { outdoor } from 'http://local/kit3d/outdoor.js';
import { premiumCar, carOutside } from 'http://local/kit3d/premiumcar.js';
import { trafficLight, houseFront, smallWindow } from 'http://local/kit3d/streetbits.js';
export const { camera, time, load, build } = outdoor({ time: 'night', camera: { pos: [4.6, 1.8, 6.2], at: [-0.2, 1.45, -2.4], fov: 50 }, size: [64, 60], zB: -34, ground: 'pave',
  strips: [{ kind: 'road', x: [-32, 32], z: [-10.2, 5] }],
  buildings: [{ id: 'busStation', at: [1, -13.6], w: 24, h: 6, d: 8, style: 'glass', wall: '#8fa0b4', floors: 1, cols: 9, door: true, glassDoor: true, doorW: 3, sign: 'BUS STATION', signBg: '#2d4f86' }, { at: [-21, -14], w: 15, h: 10, d: 7, cols: 5 }, { at: [22, -14], w: 14, h: 11, d: 7, wall: '#8d86a6', style: 'plain', cols: 5 }, { at: [0, 15], w: 34, h: 9, d: 6, ry: 180, cols: 12 }],
  put: [{ id: 'bus', p: 'city_bus', h: 3.6, at: [-9.2, -7.2], ry: 72 }, { p: 'bus_shelter', at: [7.6, -11.6] }, { p: 'street_light', h: 5.4, many: [[4.6, -10.9], [-0.9, -11.6]] }, { p: 'street_bin', at: [10.4, -11.4] }, { p: 'waiting_chair', many: [[-2.6, -12.6], [-3.4, -12.6]] }],
  use: ['premium_car_shell'], marks: { driver: [0.56, 0], passenger: [-0.56, 0], backLeft: [0.27, -1.2], backRight: [-0.27, -1.2], window: [1.85, 0.25], backDoor: [1.9, -1.4], passengerDoor: [-1.9, 0.2], away: [2.4, -7], front: [0, 4] },
  extra: (k, { glow, glb }) => premiumCar(k, { glow, glb, night: true, bodyId: 'mikeCar', doors: ['FR'] }) });
