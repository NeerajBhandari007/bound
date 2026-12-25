// what-if-weakest c02 (Tom Boyle fact): the day street with the blue parked car (car-1) movable, so it can be lifted.
import { build as b } from './street.js';
export * from './street.js';
export function build(k) { return b(k, { liftCar: true }); }
