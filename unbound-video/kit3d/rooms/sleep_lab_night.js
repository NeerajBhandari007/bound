// sleep lab at night: the same room and furniture, moon and lamps instead of sun
import { plan } from 'http://local/kit3d/roomplan.js'; import { spec } from 'http://local/kit3d/rooms/sleep_lab.js';
export default plan({ ...spec, time: 'night', lightsOut: true });
