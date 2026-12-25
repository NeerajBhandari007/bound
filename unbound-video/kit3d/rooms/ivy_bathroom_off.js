// Ivy's bathroom with the lamp switched off, seven in the morning: dim, the first daylight in the small window
import { plan } from 'http://local/kit3d/roomplan.js';
import { spec } from 'http://local/kit3d/rooms/ivy_bathroom.js';
export default plan({ ...spec, time: 'day', hemi: 0.2, sunI: 0.25 });
