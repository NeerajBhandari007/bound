// ivy room at night: the same room and furniture, moon and lamps instead of sun
import { plan } from 'http://local/kit3d/roomplan.js'; import { spec } from 'http://local/kit3d/rooms/ivy_room.js';
export default plan({ ...spec, time: 'night', nightHemi: 1.9 });
