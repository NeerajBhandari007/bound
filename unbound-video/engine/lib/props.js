// Props (objects in the world or held in hands) and FX (effects).
// Every prop is drawn centred at (0,0) at a natural size of roughly 100px, ink-outlined.
(function () {
  const INK = '#1d1612';
  const ol = (w = 4.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const f1 = (n) => Math.round(n * 10) / 10;
  const D = {
    // o.face: a person's face on the screen (what-if-weakest c09 "your face is on every phone"), o.faceLabel the red strip text
    // o.darkAt: the screen dies at that shot time (bunker c08 "every phone goes black")
    phone: (o) => `<rect x="-26" y="-48" width="52" height="96" rx="9" fill="${o.body || '#26262e'}" ${ol()}/><rect x="-20" y="-38" width="40" height="72" rx="3" fill="${o.darkAt != null && (o._t || 0) >= o.darkAt ? '#15151a' : (o.screen || '#7fd0ff')}"/>${o.face ? `<path d="M-17 34 Q-17 10 0 8 Q17 10 17 34 Z" fill="${o.faceTop || '#22222a'}"/><circle cx="0" cy="-8" r="13" fill="${o.faceSkin || '#f2eef0'}" stroke="${INK}" stroke-width="1.5"/><path d="M-13 -12 L-11 -24 L-6 -19 L-2 -27 L2 -20 L7 -26 L9 -18 L14 -21 L13 -11 Q0 -17 -13 -12 Z" fill="${o.faceHair || '#1d1d22'}"/><circle cx="-4.5" cy="-6" r="1.6" fill="${INK}"/><circle cx="4.5" cy="-6" r="1.6" fill="${INK}"/><path d="M-4 1 Q0 3.5 4 1" stroke="${INK}" stroke-width="1.4" fill="none"/>${o.faceLabel ? `<rect x="-20" y="22" width="40" height="12" fill="#e5484d"/><text x="0" y="31" font-size="8" text-anchor="middle" font-family="var(--ub-display)" fill="#fff">${U.esc(o.faceLabel)}</text>` : ''}` : ''}${o.text ? `<text x="0" y="6" font-size="16" text-anchor="middle" font-family="var(--ub-display)" fill="#fff">${U.esc(o.text)}</text>` : ''}${(o.anim === 'break' && (o._t || 0) >= (o.breakAt || 0)) || (o.crackAt != null && (o._t || 0) >= o.crackAt) || o.cracked ? `<path d="M-20 -14 L-6 -6 L2 4 L20 -2 M-6 -6 L-10 -38 M2 4 L-4 18 L-12 34 M2 4 L12 22 L20 30 M-6 -6 L8 -20 L14 -38 M-4 18 L-20 14" fill="none" stroke="#f6f8ff" stroke-width="2.6" stroke-linejoin="round"/><path d="M-5 -7 L2 4 L-4 8 Z M4 4 L11 9 L7 14 Z" fill="#f6f8ff"/>` : ''}`,
    // ---- what-if-trained-secret 2026-12-16. breaks: anim 'break' (o.breakAt s): a phone cracks, a ready-made 3D thing becomes its broken_ twin (kit3d/things.js)
    egg: (o) => `<path d="M0 -44 C22 -44 34 -8 34 10 C34 31 19 44 0 44 C-19 44 -34 31 -34 10 C-34 -8 -22 -44 0 -44 Z" fill="${o.color || '#f6ead9'}" ${ol(4)}/><path d="M-17 -14 Q-12 -29 -3 -33" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>`,
    gloves: (o) => { const c = o.color || '#4a342c', l = o.light || '#6b4e42', F = 'M-10 4 L-12 -26 M-3 4 L-3 -33 M5 4 L6 -31 M12 4 L14 -23 M-12 14 L-27 -5', g = `<path d="${F}" stroke="${INK}" stroke-width="17" stroke-linecap="round"/><path d="M-17 2 Q-18 34 -14 40 L15 40 Q19 30 18 0 Z" fill="${c}" ${ol(4)}/><path d="${F}" stroke="${c}" stroke-width="11" stroke-linecap="round"/><rect x="-19" y="32" width="38" height="15" rx="5" fill="${l}" ${ol(4)}/>`; return `<g transform="translate(-30 2) rotate(-12)">${g}</g><g transform="translate(30 0) rotate(12) scale(-1 1)">${g}</g>`; },
    // a wooden picture frame round anything; o.plate = the words on the brass plate
    _frame: (o, w, h, inside) => `<rect x="${-w / 2 - 14}" y="${-h / 2 - 14}" width="${w + 28}" height="${h + 28}" rx="5" fill="${o.frame || '#7a4a2e'}" ${ol(5)}/><rect x="${-w / 2 - 5}" y="${-h / 2 - 5}" width="${w + 10}" height="${h + 10}" fill="#c79a52"/><svg x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" viewBox="${-w / 2} ${-h / 2} ${w} ${h}">${inside}</svg>${o.plate ? `<rect x="${-Math.max(92, String(o.plate).length * 10 + 16) / 2}" y="${h / 2 - 2}" width="${Math.max(92, String(o.plate).length * 10 + 16)}" height="18" rx="3" fill="#e0b862" stroke="${INK}" stroke-width="2"/><text x="0" y="${h / 2 + 12}" font-size="13" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">${U.esc(o.plate)}</text>` : ''}`,
    // Grandpa in front of his first round gravity room
    portrait: (o) => D._frame({ plate: 'ARDENT', ...o }, 150, 180, `<rect x="-75" y="-90" width="150" height="180" fill="#5c5673"/><circle cx="0" cy="-22" r="66" fill="#777090"/><circle cx="0" cy="-22" r="66" fill="none" stroke="#a39bbd" stroke-width="7"/><circle cx="0" cy="-22" r="50" fill="none" stroke="#e8a45c" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<circle cx="${(66 * Math.cos(i * 0.785)).toFixed(1)}" cy="${(-22 + 66 * Math.sin(i * 0.785)).toFixed(1)}" r="4" fill="#3d3752"/>`).join('')}` +
      `<path d="M-58 92 Q-56 44 -20 36 L20 36 Q56 44 58 92 Z" fill="#2e3550" ${ol(4)}/><path d="M-16 35 L0 62 L16 35 Z" fill="#f4f0ea"/><path d="M-5 44 L5 44 L7 74 L0 82 L-7 74 Z" fill="#b5483a" stroke="${INK}" stroke-width="2"/><ellipse cx="0" cy="-2" rx="35" ry="38" fill="#f2eef0" ${ol(4)}/><path d="M-37 2 Q-46 -34 -22 -42 Q0 -54 22 -42 Q46 -34 37 2 Q34 -18 22 -26 Q0 -34 -22 -26 Q-34 -18 -37 2 Z" fill="#c9c6d2" ${ol(3.5)}/><ellipse cx="-13" cy="-2" rx="4.5" ry="6" fill="${INK}"/><ellipse cx="13" cy="-2" rx="4.5" ry="6" fill="${INK}"/><path d="M-21 -13 Q-13 -18 -6 -14 M21 -13 Q13 -18 6 -14" fill="none" stroke="#a5a1b2" stroke-width="5" stroke-linecap="round"/><path d="M-18 15 Q-9 8 0 12 Q9 8 18 15 Q9 20 0 17 Q-9 20 -18 15 Z" fill="#c9c6d2" stroke="${INK}" stroke-width="2"/><path d="M-6 23 Q0 27 6 23" fill="none" stroke="${INK}" stroke-width="2.5"/>`),
    // astronauts training inside a round gravity room
    cardAstronauts: (o) => { const a = (x, y, r, k) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><rect x="-19" y="-8" width="38" height="40" rx="12" fill="#b9bfce" ${ol(3)}/><path d="M-12 22 L-20 50 M12 22 L18 52 M-18 2 L-38 -12 M18 2 L38 14" stroke="${INK}" stroke-width="19" stroke-linecap="round"/><path d="M-12 22 L-20 50 M12 22 L18 52 M-18 2 L-38 -12 M18 2 L38 14" stroke="#eef0f5" stroke-width="13" stroke-linecap="round"/><rect x="-15" y="-6" width="30" height="36" rx="9" fill="#eef0f5" ${ol(3)}/><rect x="-8" y="8" width="16" height="9" rx="2" fill="#e8843c"/><circle cx="0" cy="-22" r="19" fill="#eef0f5" ${ol(3)}/><rect x="-13" y="-32" width="26" height="20" rx="10" fill="#3d5f8f" stroke="${INK}" stroke-width="2.5"/><path d="M-8 -27 L0 -29" stroke="#bfe0ff" stroke-width="3" stroke-linecap="round"/></g>`;
      return D._frame({ plate: 'ARDENT', ...o }, 210, 150, `<rect x="-105" y="-75" width="210" height="150" fill="#413a58"/><circle cx="0" cy="0" r="98" fill="#565070"/><circle cx="0" cy="0" r="72" fill="#6b6488"/><circle cx="0" cy="0" r="98" fill="none" stroke="#938bb0" stroke-width="6"/><circle cx="0" cy="0" r="72" fill="none" stroke="#e8a45c" stroke-width="3"/><path d="M-105 60 L105 60 L105 75 L-105 75 Z" fill="#2f2943"/>${a(-44, -4, -22, 0.95)}${a(46, 2, 28, 0.85)}`); },
    // a fighter pilot pressed into the seat at nine g: helmet, mask, eyes going shut
    /* an old brown photo: a test pilot (helmet, goggles up, flight suit) beside the round door of an early gravity room (what-if-trained-secret c02) */
    oldPilot: (o) => `<g><rect x="-118" y="-88" width="236" height="176" rx="3" fill="#f3e6c8" ${ol(4)}/><rect x="-104" y="-74" width="208" height="140" fill="#b99a6b"/><path d="M-104 34 L104 34 L104 66 L-104 66 Z" fill="#94754c"/><circle cx="42" cy="-8" r="52" fill="#8a6c45" ${ol(4)}/><circle cx="42" cy="-8" r="39" fill="#5f4830"/><path d="M42 -30 L42 14 M20 -8 L64 -8" stroke="#c9ad7c" stroke-width="5" stroke-linecap="round"/><path d="M-74 66 Q-74 16 -44 14 L-34 14 Q-4 16 -4 66 Z" fill="#7a5c38" ${ol(4)}/><path d="M-39 16 L-39 66" stroke="${INK}" stroke-width="3"/><ellipse cx="-39" cy="-18" rx="28" ry="31" fill="#ecd6ab" ${ol(4)}/><path d="M-68 -14 Q-72 -56 -39 -57 Q-6 -56 -10 -14 L-16 -20 Q-18 -34 -39 -34 Q-60 -34 -62 -20 Z" fill="#6b4f30" ${ol(4)}/><circle cx="-51" cy="-41" r="9" fill="#d8c08f" ${ol(3)}/><circle cx="-27" cy="-41" r="9" fill="#d8c08f" ${ol(3)}/><circle cx="-49" cy="-16" r="3.4" fill="${INK}"/><circle cx="-29" cy="-16" r="3.4" fill="${INK}"/><path d="M-49 -2 Q-39 7 -29 -2" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M-50 -7 Q-39 -12 -28 -7" stroke="#6b4f30" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-118 -60 L-92 -88 M96 88 L118 64" stroke="#d9c79c" stroke-width="5"/></g>`,
    cardPilot: (o) => D._frame({ plate: 'FIGHTER PILOT', ...o }, 210, 150, `<rect x="-105" y="-75" width="210" height="150" fill="#86b4da"/><path d="M-105 30 Q-60 18 -20 30 T60 26 T105 30 L105 75 L-105 75 Z" fill="#dbe9f4"/><rect x="-52" y="-62" width="80" height="140" rx="16" fill="#3a3f35" ${ol(4)}/><path d="M-62 78 Q-58 40 -24 34 L4 34 Q40 40 44 78 Z" fill="#5d6b46" ${ol(4)}/><path d="M-34 36 L-24 76 M14 36 L4 76" stroke="#2b2e28" stroke-width="7"/><ellipse cx="-10" cy="-6" rx="32" ry="35" fill="#f2eef0" ${ol(4)}/><path d="M-45 4 Q-48 -48 -10 -49 Q28 -48 25 4 L17 -2 Q16 -22 -10 -22 Q-36 -22 -37 -2 Z" fill="#d9dde2" ${ol(4)}/><path d="M-38 -24 Q-10 -36 18 -24 L17 -16 Q-10 -27 -37 -16 Z" fill="#26303c"/><path d="M-30 -5 Q-23 0 -16 -4 M-4 -4 Q3 0 10 -5" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M-31 -12 L-17 -9 M11 -12 L-3 -9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M-27 10 Q-10 2 7 10 L3 31 Q-10 40 -23 31 Z" fill="#3b4048" ${ol(3)}/><path d="M-10 33 Q-6 56 24 60" fill="none" stroke="${INK}" stroke-width="11"/><path d="M-10 33 Q-6 56 24 60" fill="none" stroke="#6b727c" stroke-width="6"/><path d="M-70 -50 L-70 -14 M-84 -44 L-84 -20 M48 -50 L48 -14" stroke="#fff" stroke-width="4" opacity="0.7"/><circle cx="76" cy="36" r="25" fill="#fbf8ef" ${ol(4)}/><path d="M60 50 A21 21 0 1 1 92 50" fill="none" stroke="#d6304a" stroke-width="5"/><path d="M76 36 L90 24" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><text x="76" y="56" font-size="15" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">9G</text>`),
    // the clip everybody has seen: one arm up under the giant frame, the boy on the ground under it (phone wall, channel picture)
    clipThumb: (o) => `<svg x="-50" y="-50" width="100" height="100" viewBox="-50 -50 100 100"><clipPath id="ubClip${o.r != null ? o.r : 4}"><rect x="-50" y="-50" width="100" height="100" rx="${o.r != null ? o.r : 4}"/></clipPath><g clip-path="url(#ubClip${o.r != null ? o.r : 4})"><rect x="-50" y="-50" width="100" height="100" fill="#3a3157"/><circle cx="0" cy="-4" r="44" fill="#5b4a80"/><g transform="rotate(-7)"><path d="M-62 -34 L62 -34 M-62 -18 L62 -18 M-60 -34 L-44 -18 L-28 -34 L-12 -18 L4 -34 L20 -18 L36 -34 L52 -18" stroke="${INK}" stroke-width="8"/><path d="M-62 -34 L62 -34 M-62 -18 L62 -18 M-60 -34 L-44 -18 L-28 -34 L-12 -18 L4 -34 L20 -18 L36 -34 L52 -18" stroke="#b9c0d0" stroke-width="4"/></g><rect x="-50" y="36" width="100" height="14" fill="#2a2342"/><path d="M-5 24 L-9 42 M5 24 L9 42" stroke="#2c3f70" stroke-width="7" stroke-linecap="round"/><path d="M-10 4 Q0 -2 10 4 L11 28 L-11 28 Z" fill="#1b1826" stroke="${INK}" stroke-width="2"/><path d="M9 7 L16 -14" stroke="#1b1826" stroke-width="7" stroke-linecap="round"/><circle cx="16" cy="-16" r="4.5" fill="#f2eef0" stroke="${INK}" stroke-width="1.5"/><path d="M-9 8 L-15 22" stroke="#1b1826" stroke-width="6.5" stroke-linecap="round"/><circle cx="-3" cy="-7" r="11" fill="#f2eef0" stroke="${INK}" stroke-width="2"/><path d="M-15 -7 Q-17 -22 -8 -20 L-6 -24 L-2 -20 L3 -24 L4 -19 Q11 -17 9 -7 Q4 -14 -3 -13 Q-10 -14 -15 -7 Z" fill="#1d1826" stroke="${INK}" stroke-width="1.5"/><circle cx="-7.5" cy="-5" r="1.5" fill="${INK}"/><circle cx="1.5" cy="-5" r="1.5" fill="${INK}"/><path d="M-3.2 11 V15.5 Q-3.2 19 0 19 Q3.2 19 3.2 15.5 V11" fill="none" stroke="#f08a3c" stroke-width="2"/></g></svg>`,
    // many phones all playing that clip; o.cols, o.rows; they light up one after the other (o.spread s)
    phoneWall: (o) => { const C = o.cols || 6, R = o.rows || 3, n = C * R, t = o._t != null ? o._t : 9, k = o.spread != null ? o.spread : 1.2; let g = ''; for (let i = 0; i < n; i++) { const x = (i % C - (C - 1) / 2) * 58, y = (Math.floor(i / C) - (R - 1) / 2) * 104, on = t >= k * ((i * 7) % n) / n; g += `<g transform="translate(${x} ${y})"><rect x="-25" y="-47" width="50" height="94" rx="9" fill="#26262e" ${ol(4)}/>${on ? `<rect x="-19" y="-37" width="38" height="74" rx="3" fill="#191622"/><g transform="translate(0 -14) scale(0.38)">${D.clipThumb({})}</g><path d="M-14 13 H10 M-14 20 H2" stroke="#8d86a6" stroke-width="3" stroke-linecap="round"/><path d="M-12 30 q-3 -4 0 -5 q2 0 2 2 q1 -2 3 -2 q3 1 0 5 l-3 3 z" fill="#ff5d78"/>` : `<rect x="-19" y="-37" width="38" height="74" rx="3" fill="#3a3a46"/>`}</g>`; } return g; },
    money: (o) => `<rect x="-60" y="-30" width="120" height="60" rx="6" fill="#6cbf6a" ${ol()}/><circle cx="0" cy="0" r="18" fill="#9ad98f" ${ol(3)}/><text x="0" y="8" font-size="24" text-anchor="middle" font-family="var(--ub-display)" fill="#2e7a3a">$</text>`,
    cashStack: (o) => [0, 1, 2, 3].map(i => `<rect x="-70" y="${-20 - i * 18}" width="140" height="40" rx="6" fill="${i % 2 ? '#79c777' : '#6cbf6a'}" ${ol()}/>`).join('') + `<rect x="-14" y="-74" width="28" height="94" fill="#f4e7c3" ${ol(3)}/>`,
    moneyBag: (o) => `<path d="M-60 40 Q-70 -30 -20 -50 L-30 -70 L30 -70 L20 -50 Q70 -30 60 40 Q0 60 -60 40 Z" fill="#c9a46a" ${ol()}/><text x="0" y="20" font-size="54" text-anchor="middle" font-family="var(--ub-display)" fill="#2e7a3a">$</text>`,
    coin: (o) => `<circle r="34" fill="#f4c542" ${ol()}/><circle r="24" fill="none" stroke="#c99a2a" stroke-width="4"/><text x="0" y="11" font-size="30" text-anchor="middle" font-family="var(--ub-display)" fill="#a87a1a">$</text>`,
    goldBar: (o) => `<path d="M-60 20 L-40 -20 L40 -20 L60 20 Z" fill="#f4c542" ${ol()}/><path d="M-40 -20 L-30 -30 L30 -30 L40 -20" fill="#ffe28a" ${ol(3)}/>`,
    gem: (o) => `<path d="M-40 -14 L-22 -38 L22 -38 L40 -14 L0 40 Z" fill="${o.color || '#5fd3ff'}" ${ol()}/><path d="M-40 -14 L40 -14 M-22 -38 L0 40 L22 -38" fill="none" stroke="${INK}" stroke-width="2.5"/>`,
    book: (o) => `<path d="M-60 -40 L0 -30 L60 -40 L60 40 L0 50 L-60 40 Z" fill="#f3ead6" ${ol()}/><path d="M0 -30 L0 50" stroke="${INK}" stroke-width="3"/><path d="M-60 -40 L-66 -36 L-66 46 L0 56 L66 46 L66 -36 L60 -40" fill="none" stroke="${o.color || '#b3263c'}" stroke-width="7"/>`,
    closedBook: (o) => `<rect x="-44" y="-58" width="88" height="116" rx="5" fill="${o.color || '#2f6fdc'}" ${ol()}/><rect x="-44" y="-58" width="14" height="116" fill="${U.shade(o.color || '#2f6fdc', -0.25)}" ${ol(3)}/>${o.text ? `<text x="8" y="6" font-size="18" text-anchor="middle" font-family="var(--ub-display)" fill="#fff">${U.esc(o.text)}</text>` : ''}`,
    brain: (o) => `<path d="M-50 10 Q-62 -30 -30 -44 Q-10 -64 14 -48 Q48 -58 56 -22 Q72 10 44 30 Q30 50 0 40 Q-30 50 -50 10 Z" fill="${o.color || '#ff9ab8'}" ${ol()}/><path d="M-30 -20 Q-10 -10 -24 10 M10 -40 Q0 -10 20 0 M30 -10 Q46 6 30 20" fill="none" stroke="${INK}" stroke-width="3.5"/>`,
    trophy: (o) => `<path d="M-40 -50 L40 -50 L32 0 Q0 26 -32 0 Z" fill="#f4c542" ${ol()}/><path d="M-40 -40 Q-70 -40 -60 -10 Q-52 4 -34 -4 M40 -40 Q70 -40 60 -10 Q52 4 34 -4" fill="none" ${ol(6)}/><rect x="-10" y="10" width="20" height="26" fill="#f4c542" ${ol()}/><rect x="-36" y="36" width="72" height="18" fill="#7a4b2f" ${ol()}/>`,
    crown: (o) => `<path d="M-50 30 L-56 -30 L-26 0 L0 -44 L26 0 L56 -30 L50 30 Z" fill="#f4c542" ${ol()}/><circle cx="0" cy="12" r="8" fill="#d6304a" ${ol(3)}/>`,
    key: (o) => `<circle cx="-36" cy="0" r="22" fill="#f4c542" ${ol()}/><circle cx="-36" cy="0" r="8" fill="#fff8e0" ${ol(3)}/><path d="M-14 -6 L56 -6 L56 18 L44 18 L44 6 L34 6 L34 14 L22 14 L22 6 L-14 6 Z" fill="#f4c542" ${ol()}/>`,
    bulb: (o) => `${o.on !== false ? `<circle r="70" fill="#fff2a8" opacity="0.4"/>` : ''}<path d="M-30 10 Q-46 -14 -34 -36 Q-18 -60 0 -60 Q18 -60 34 -36 Q46 -14 30 10 L22 26 L-22 26 Z" fill="${o.on !== false ? '#ffe45c' : '#e8e8e0'}" ${ol()}/><rect x="-20" y="26" width="40" height="24" rx="4" fill="#9aa1a8" ${ol()}/>`,
    hourglass: (o) => { const k = U.clamp(o.fill != null ? o.fill : 0.5); return `<rect x="-40" y="-60" width="80" height="12" fill="#7a4b2f" ${ol()}/><rect x="-40" y="48" width="80" height="12" fill="#7a4b2f" ${ol()}/><path d="M-30 -48 L30 -48 L4 0 L30 48 L-30 48 L-4 0 Z" fill="#dff1f7" ${ol()}/><path d="M${f1(-22 * (1 - k))} ${f1(-40 + 34 * k)} L${f1(22 * (1 - k))} ${f1(-40 + 34 * k)} L0 -4 Z" fill="#e8c36a"/><path d="M-22 44 L22 44 L${f1(22 * (1 - k))} ${f1(44 - 34 * k)} L${f1(-22 * (1 - k))} ${f1(44 - 34 * k)} Z" fill="#e8c36a"/>`; },
    dice: (o) => `<rect x="-36" y="-36" width="72" height="72" rx="12" fill="#fff" ${ol()}/>${[[-16, -16], [16, 16], [0, 0], [16, -16], [-16, 16]].slice(0, o.n || 5).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${INK}"/>`).join('')}`,
    card: (o) => `<rect x="-36" y="-52" width="72" height="104" rx="8" fill="#fff" ${ol()}/><text x="0" y="14" font-size="40" text-anchor="middle" font-family="var(--ub-display)" fill="${o.color || '#d6304a'}">${U.esc(o.text || 'Aâ™¥')}</text>`,
    chip: (o) => `<ellipse rx="40" ry="16" fill="${o.color || '#e2574c'}" ${ol()}/><ellipse rx="22" ry="8" fill="#fff" opacity="0.8"/>`,
    heart: (o) => `<path d="M0 40 C-60 0 -46 -46 0 -20 C46 -46 60 0 0 40 Z" fill="${o.color || '#e8364f'}" ${ol()}/>`,
    brokenHeart: (o) => `<path d="M-4 40 C-60 0 -46 -46 -4 -20 L-14 0 L4 14 Z" fill="#e8364f" ${ol()}/><path d="M6 40 C60 0 46 -46 6 -20 L-2 0 L14 14 Z" fill="#e8364f" ${ol()}/>`,
    skull: (o) => `<path d="M-40 10 Q-48 -46 0 -50 Q48 -46 40 10 L30 20 L30 40 L-30 40 L-30 20 Z" fill="#f3efe4" ${ol()}/><circle cx="-16" cy="-6" r="11" fill="${INK}"/><circle cx="16" cy="-6" r="11" fill="${INK}"/><path d="M-12 40 L-12 28 M0 40 L0 28 M12 40 L12 28" stroke="${INK}" stroke-width="3"/>`,
    question: (o) => `<text x="0" y="34" font-size="110" text-anchor="middle" font-family="var(--ub-display)" fill="${o.color || '#ffd84a'}" stroke="${INK}" stroke-width="5" paint-order="stroke">?</text>`,
    exclaim: (o) => `<text x="0" y="34" font-size="110" text-anchor="middle" font-family="var(--ub-display)" fill="${o.color || '#ff5a4a'}" stroke="${INK}" stroke-width="5" paint-order="stroke">!</text>`,
    lightning: (o) => `<path d="M10 -60 L-30 6 L-4 6 L-14 60 L30 -10 L4 -10 Z" fill="${o.color || '#ffe45c'}" ${ol()}/>`,
    star: (o) => `<path d="M0 -50 L14 -16 L50 -14 L22 8 L32 44 L0 24 L-32 44 L-22 8 L-50 -14 L-14 -16 Z" fill="${o.color || '#ffd84a'}" ${ol()}/>`,
    bomb: (o) => `<circle cx="0" cy="10" r="44" fill="#2a2a30" ${ol()}/><rect x="-12" y="-44" width="24" height="16" fill="#555" ${ol(3)}/><path d="M0 -44 Q10 -70 30 -64" fill="none" stroke="#7a4b2f" stroke-width="5"/><circle cx="32" cy="-64" r="7" fill="#ffb03a"/>`,
    coffee: (o) => `<path d="M-34 -30 L34 -30 L28 40 L-28 40 Z" fill="${o.color || '#f3efe6'}" ${ol()}/><path d="M34 -16 Q60 -14 50 10 Q44 22 30 18" fill="none" ${ol(6)}/>${o.cold ? '' : `<path d="M-10 -44 q8 -12 0 -24 M10 -44 q8 -12 0 -24" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="4"/>`}`,   // o.cold: no steam (a cold mug)
    pizza: (o) => `<path d="M0 -60 L48 40 Q0 56 -48 40 Z" fill="#f4c56a" ${ol()}/><circle cx="-6" cy="10" r="8" fill="#c0392b"/><circle cx="14" cy="26" r="8" fill="#c0392b"/><circle cx="0" cy="-24" r="7" fill="#c0392b"/>`,
    // a paper cup of juice with a straw; spilt: knocked over, juice pouring out (c10, owner draft 2026-12-08)
    drink: (o) => { const j = o.juice || '#f0a030';
      if (!o.spilt) return `<path d="M-26 -40 L26 -40 L20 40 L-20 40 Z" fill="${o.color || '#e6f0f7'}" ${ol()}/><rect x="-28" y="-48" width="56" height="10" rx="4" fill="#ffffff" ${ol(4)}/><path d="M8 -48 L18 -86 L30 -86" fill="none" stroke="#e0262f" stroke-width="7" stroke-linecap="round"/><path d="M-22 -10 L22 -10" stroke="${j}" stroke-width="8" opacity="0.8"/>`;
      return `<path d="M-60 34 q30 -14 70 -6 q46 8 80 0 q10 12 -10 20 q-60 14 -136 4 q-14 -8 -4 -18 Z" fill="${j}" opacity="0.92" ${ol(3)}/>` +
        `<g transform="rotate(-100 0 30)"><path d="M-26 -40 L26 -40 L20 40 L-20 40 Z" fill="${o.color || '#e6f0f7'}" ${ol()}/><rect x="-28" y="-48" width="56" height="10" rx="4" fill="#ffffff" ${ol(4)}/></g>` +
        `<circle cx="-70" cy="20" r="6" fill="${j}"/><circle cx="-84" cy="4" r="4" fill="${j}"/><circle cx="96" cy="26" r="5" fill="${j}"/>`; },
    // a school bag dropped on the floor, strap looped out (c10: the small kid trips over his own bag; owner draft 2026-12-08)
    schoolBag: (o) => `<path d="M-50 -60 Q-56 -76 -30 -78 L30 -78 Q56 -76 50 -60 L54 30 Q54 40 42 40 L-42 40 Q-54 40 -54 30 Z" fill="${o.color || '#3a6fb0'}" ${ol()}/><rect x="-36" y="-12" width="72" height="40" rx="8" fill="${o.accent || '#2d5a92'}" ${ol(4)}/><path d="M-20 -78 Q0 -104 20 -78" fill="none" ${ol(6)}/><path d="M50 -40 Q100 -10 80 36 Q72 46 58 34" fill="none" stroke="#24467a" stroke-width="9" stroke-linecap="round"/>`,
    briefcase: (o) => `<rect x="-60" y="-34" width="120" height="80" rx="8" fill="${o.color || '#5a3b2a'}" ${ol()}/><path d="M-20 -34 L-20 -50 L20 -50 L20 -34" fill="none" ${ol(6)}/><rect x="-8" y="-6" width="16" height="12" fill="#d9b44a" ${ol(3)}/>`,
    // o.anim 'slam' (smarter c06 "He snaps the laptop shut"): the lid folds down onto the base in o.swing s (default 0.2); o.shut: drawn closed
    laptop: (o) => { const k = o.anim === 'slam' ? Math.max(0.07, 1 - U.e('in', Math.min(1, Math.max(0, o._t || 0) / (o.swing || 0.2)))) : (o.shut ? 0.07 : 1);
      return `<g transform="translate(0 26) scale(1 ${k.toFixed(3)}) translate(0 -26)"><rect x="-60" y="-50" width="120" height="76" rx="6" fill="#33363e" ${ol()}/>${k > 0.3 ? `<rect x="-52" y="-42" width="104" height="60" fill="${o.screen || '#7fd0ff'}"/>` : ''}</g><path d="M-76 26 L76 26 L66 40 L-66 40 Z" fill="#8a8f99" ${ol()}/>`; },
    // studentCard (2026-12-17): his student card with his photo; drool: a small wet spot with a drop that runs down
    studentCard: (o) => `<g transform="scale(0.62)"><rect x="-96" y="-60" width="192" height="120" rx="12" fill="#f7f4ee" ${ol()}/><path d="M-96 -24 L-96 -48 Q-96 -60 -84 -60 L84 -60 Q96 -60 96 -48 L96 -24 Z" fill="#7a3f8c" ${ol()}/><text x="0" y="-34" font-size="20" font-weight="700" text-anchor="middle" font-family="var(--ub-body)" fill="#fff">STUDENT CARD</text><rect x="-82" y="-13" width="62" height="62" rx="6" fill="#b9b3d9" ${ol(3.5)}/><path d="M-70 49 Q-68 33 -51 33 Q-34 33 -32 49 Z" fill="#1f2026"/><ellipse cx="-51" cy="18" rx="17" ry="18" fill="#f7f3ee" ${ol(3)}/><path d="M-71 14 L-75 0 L-66 3 L-64 -9 L-56 -1 L-49 -11 L-44 -1 L-35 -8 L-35 2 L-27 1 L-31 14 Q-51 2 -71 14 Z" fill="#1d1b26"/><ellipse cx="-57" cy="19" rx="2.2" ry="3.6" fill="${INK}"/><ellipse cx="-45" cy="19" rx="2.2" ry="3.6" fill="${INK}"/><path d="M-56 29 Q-51 26 -46 29" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><text x="-8" y="10" font-size="25" font-weight="700" font-family="var(--ub-body)" fill="${INK}">MIKE</text><path d="M-8 23 H78 M-8 35 H52" stroke="#a59db5" stroke-width="5" stroke-linecap="round"/><path d="${[0, 5, 9, 16, 20, 27, 33, 37, 44, 49, 56, 62, 66, 73, 80].map(x => `M${-6 + x} 43 V52`).join(' ')}" stroke="${INK}" stroke-width="3"/></g>`,
    drool: (o) => { const k = ((o._t || 0) * 0.35) % 1, y = 10 + 22 * k * k; return `<path d="M-13 -8 Q0 -15 13 -7 Q18 4 6 ${y.toFixed(1)} Q1 ${(y + 13).toFixed(1)} -5 ${y.toFixed(1)} Q-18 5 -13 -8 Z" fill="#a9dcf5" ${ol(3)}/><path d="M-6 -4 Q-2 -8 3 -6" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`; },
    letter: (o) => `<rect x="-56" y="-36" width="112" height="72" fill="#f6efdc" ${ol()}/><path d="M-56 -36 L0 6 L56 -36" fill="none" ${ol()}/>`,
    newspaper: (o) => `<rect x="-60" y="-44" width="120" height="88" fill="#efeadf" ${ol()}/><text x="0" y="-18" font-size="16" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">${U.esc(o.text || 'DAILY NEWS')}</text>${[0, 1, 2, 3].map(i => `<path d="M-50 ${-2 + i * 12} L${i % 2 ? 10 : 50} ${-2 + i * 12}" stroke="#888" stroke-width="4"/>`).join('')}`,
    scroll: (o) => `<rect x="-50" y="-40" width="100" height="80" fill="#f1e2bd" ${ol()}/><rect x="-60" y="-50" width="120" height="16" rx="8" fill="#d9c08a" ${ol()}/><rect x="-60" y="34" width="120" height="16" rx="8" fill="#d9c08a" ${ol()}/>`,
    magnifier: (o) => `<circle cx="-10" cy="-10" r="34" fill="#cfeaf5" fill-opacity="0.6" ${ol(6)}/><path d="M14 14 L50 50" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="M14 14 L50 50" stroke="#7a4b2f" stroke-width="9" stroke-linecap="round"/>`,
    flag: (o) => `<path d="M-40 60 L-40 -60" stroke="${INK}" stroke-width="7"/><path d="M-40 -60 L50 -46 L-40 -20 Z" fill="${o.color || '#d6304a'}" ${ol()}/>`,
    globe: (o) => `<circle r="50" fill="#5fb7e8" ${ol()}/><path d="M-30 -30 Q-10 -20 -20 0 Q-40 10 -30 30 M10 -44 Q30 -20 20 0 Q30 20 40 24" fill="#5fae5a" stroke="${INK}" stroke-width="3"/>`,
    rocket: (o) => `<path d="M0 -70 Q30 -40 26 30 L-26 30 Q-30 -40 0 -70 Z" fill="#eef0f4" ${ol()}/><circle cx="0" cy="-16" r="12" fill="#5fb7e8" ${ol(3)}/><path d="M-26 10 L-46 40 L-24 30 Z M26 10 L46 40 L24 30 Z" fill="#d6304a" ${ol()}/><path d="M-14 30 Q0 70 14 30 Z" fill="#ffb03a"/>`,
    calendar: (o) => `<rect x="-50" y="-50" width="100" height="100" rx="8" fill="#fff" ${ol()}/><rect x="-50" y="-50" width="100" height="28" rx="8" fill="#d6304a" ${ol()}/><text x="0" y="34" font-size="44" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">${U.esc(o.text || '1')}</text>` +
      (o.circle ? `<path d="M-30 18 Q-34 -6 0 -6 Q36 -4 34 20 Q32 46 0 46 Q-32 46 -34 22" fill="none" stroke="#d6304a" stroke-width="5" stroke-linecap="round"/>` : '') +   // o.circle: a red pen ring round the day
      (o.cross ? `<path d="M-34 -14 L34 46 M34 -14 L-34 46" stroke="#d6304a" stroke-width="7" stroke-linecap="round"/>` : ''),   // o.cross: the day crossed off (smarter c07)
    sign: (o) => `<rect x="-90" y="-50" width="180" height="70" rx="6" fill="${o.color || '#f3e2c0'}" ${ol()}/><text x="0" y="-4" font-size="${o.size || 30}" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">${U.esc(o.text || 'SIGN')}</text><path d="M0 20 L0 90" stroke="${INK}" stroke-width="10"/>`,
    cage: (o) => `<path d="M-60 60 L-60 -30 Q0 -80 60 -30 L60 60 Z" fill="none" ${ol(5)}/>${[-40, -20, 0, 20, 40].map(x => `<path d="M${x} 60 L${x} ${-40 - (20 - Math.abs(x) / 2)}" stroke="${INK}" stroke-width="4"/>`).join('')}<rect x="-66" y="56" width="132" height="12" fill="#555" ${ol(3)}/>`,
    chain: (o) => Array.from({ length: o.n || 5 }, (_, i) => `<ellipse cx="${-60 + i * 30}" cy="0" rx="18" ry="11" fill="none" stroke="${INK}" stroke-width="11"/><ellipse cx="${-60 + i * 30}" cy="0" rx="18" ry="11" fill="none" stroke="#9aa1a8" stroke-width="6"/>`).join(''),
    tombstone: (o) => `<path d="M-50 60 L-50 -20 Q-50 -64 0 -64 Q50 -64 50 -20 L50 60 Z" fill="#9a9aa4" ${ol()}/><text x="0" y="-4" font-size="26" text-anchor="middle" font-family="var(--ub-display)" fill="#555">${U.esc(o.text || 'RIP')}</text>`,
    gift: (o) => `<rect x="-44" y="-20" width="88" height="64" fill="${o.color || '#d6304a'}" ${ol()}/><rect x="-50" y="-36" width="100" height="20" fill="${U.shade(o.color || '#d6304a', 0.1)}" ${ol()}/><rect x="-8" y="-36" width="16" height="80" fill="#f4c542"/><path d="M0 -36 Q-30 -66 -24 -36 M0 -36 Q30 -66 24 -36" fill="none" ${ol()}/>`,
    pill: (o) => `<g transform="rotate(-30)"><rect x="-40" y="-16" width="80" height="32" rx="16" fill="#fff" ${ol()}/><path d="M0 -16 L0 16" stroke="${INK}" stroke-width="3"/><path d="M-40 -16 L0 -16 L0 16 L-24 16 Q-40 16 -40 0 Z" fill="${o.color || '#e2574c'}"/></g><rect x="-40" y="-16" width="80" height="32" rx="16" fill="none" ${ol()} transform="rotate(-30)"/>`,
    potion: (o) => `<path d="M-12 -56 L12 -56 L12 -26 Q46 -6 40 26 Q34 56 0 56 Q-34 56 -40 26 Q-46 -6 -12 -26 Z" fill="${o.color || '#9b5cff'}" fill-opacity="0.85" ${ol()}/><rect x="-16" y="-66" width="32" height="14" fill="#7a4b2f" ${ol(3)}/>`,
    sword: (o) => `<path d="M0 -90 L10 -70 L10 30 L-10 30 L-10 -70 Z" fill="#d8dde3" ${ol()}/><rect x="-34" y="30" width="68" height="12" fill="#c9a24a" ${ol()}/><rect x="-7" y="42" width="14" height="34" fill="#5a3b2a" ${ol()}/>`,
    shield: (o) => `<path d="M-50 -50 L50 -50 L50 0 Q50 50 0 66 Q-50 50 -50 0 Z" fill="${o.color || '#3f6fb5'}" ${ol()}/><path d="M0 -40 L0 54 M-40 -6 L40 -6" stroke="#f4c542" stroke-width="10"/>`,
    ball: (o) => `<circle r="40" fill="${o.color || '#e2742e'}" ${ol()}/><path d="M-40 0 L40 0 M0 -40 L0 40" stroke="${INK}" stroke-width="3"/>`,
    apple: (o) => `<path d="M0 -26 Q-50 -50 -46 4 Q-40 50 0 44 Q40 50 46 4 Q50 -50 0 -26 Z" fill="#d6304a" ${ol()}/><path d="M0 -26 Q4 -46 14 -54" fill="none" ${ol()}/>`,
    paper: (o) => `<rect x="-44" y="-58" width="88" height="116" fill="#fff" ${ol()}/>${[0, 1, 2, 3, 4].map(i => `<path d="M-30 ${-36 + i * 18} L${i === 4 ? 0 : 30} ${-36 + i * 18}" stroke="#999" stroke-width="4"/>`).join('')}${o.text ? `<text x="0" y="40" font-size="26" text-anchor="middle" font-family="var(--ub-display)" fill="${o.color || '#d6304a'}">${U.esc(o.text)}</text>` : ''}`,
    camera: (o) => `<rect x="-56" y="-34" width="112" height="72" rx="10" fill="#2a2a30" ${ol()}/><circle cx="0" cy="2" r="24" fill="#5fb7e8" ${ol()}/><rect x="-40" y="-46" width="30" height="14" fill="#2a2a30" ${ol(3)}/>`,
    microphone: (o) => `<rect x="-18" y="-60" width="36" height="56" rx="18" fill="#9aa1a8" ${ol()}/><path d="M-30 -20 Q-30 20 0 20 Q30 20 30 -20 M0 20 L0 50 M-20 50 L20 50" fill="none" ${ol()}/>`,

    // ---- gate 3 builds (owner 2026-12-08: every narrated object must be on screen) ----
    // family dog, sitting, side-on, tail wags (o._t = seconds since it appeared)
    dog: (o) => { const w = Math.sin((o._t || 0) * 9) * 16, c = o.color || '#c98d4e', d = U.shade(c, -0.25);
      return `<path d="M44 34 Q${f1(70 + w * 0.4)} ${f1(10 - Math.abs(w) * 0.3)} ${f1(74 + w)} -14" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/><path d="M44 34 Q${f1(70 + w * 0.4)} ${f1(10 - Math.abs(w) * 0.3)} ${f1(74 + w)} -14" fill="none" stroke="${c}" stroke-width="6.5" stroke-linecap="round"/>` +
        `<path d="M-30 60 L-26 4 Q-20 -24 10 -20 Q50 -16 52 20 L54 60 Z" fill="${c}" ${ol()}/>` +
        `<path d="M-22 60 L-22 30 M0 60 L0 34 M40 60 L42 36" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
        `<ellipse cx="-34" cy="-42" rx="34" ry="30" fill="${c}" ${ol()}/><path d="M-62 -40 Q-84 -36 -82 -22 Q-78 -10 -60 -20" fill="${U.shade(c, 0.12)}" ${ol(4)}/>` +
        `<circle cx="-82" cy="-30" r="7" fill="${INK}"/><circle cx="-40" cy="-50" r="5.5" fill="${INK}"/><circle cx="-38.5" cy="-52" r="1.8" fill="#fff"/>` +
        `<path d="M-20 -66 Q-4 -84 4 -58 Q-4 -34 -14 -40 Z" fill="${d}" ${ol(4)}/><path d="M-66 -16 Q-56 -8 -48 -16" fill="none" stroke="${INK}" stroke-width="3"/>` +
        `<path d="M-62 -18 Q-60 -4 -54 -8" fill="#ef7f8f" stroke="${INK}" stroke-width="2.5"/>`; },
    // school lunchbox, lid shut (o.open: lid up, a folded note on top)
    lunchbox: (o) => { const c = o.color || '#3f9fd8', h = `<path d="M-22 -24 Q-22 -46 0 -46 Q22 -46 22 -24" fill="none" ${ol(7)}/><path d="M-22 -24 Q-22 -46 0 -46 Q22 -46 22 -24" fill="none" stroke="${U.shade(c, -0.3)}" stroke-width="3"/>`;
      if (!o.open) return `<rect x="-60" y="-24" width="120" height="70" rx="10" fill="${c}" ${ol()}/><path d="M-60 -6 L60 -6" stroke="${INK}" stroke-width="3.5"/><rect x="-10" y="-14" width="20" height="14" rx="3" fill="#f4c542" ${ol(3)}/>` + h;
      // open: the lid hinged back (handle on the lid), the box seen from above with a sandwich and the folded note on top
      return `<g transform="translate(0 -40) scale(1 0.55)">${h.replace(/-24/g, '-8')}<rect x="-60" y="-8" width="120" height="70" rx="10" fill="${U.shade(c, 0.12)}" ${ol()}/></g>` +
        `<rect x="-60" y="-4" width="120" height="52" rx="10" fill="${c}" ${ol()}/><rect x="-52" y="2" width="104" height="22" rx="5" fill="${U.shade(c, -0.35)}"/>` +
        `<path d="M-46 22 L-10 4 L20 22 Z" fill="#f0d49a" ${ol(3)}/><g transform="rotate(-8 20 6)"><rect x="-6" y="-8" width="56" height="30" fill="#fbf6e6" ${ol(3)}/><path d="M0 2 L40 0 M0 12 L32 10" stroke="#2a3d8f" stroke-width="2.4"/><path d="M38 12 c-4 -4 -1 -7 2 -4 c3 -3 6 0 2 4 l-2 2 Z" fill="#e8364f"/></g>`; },
    // a case file (what-if-crush-secret-villain 2026-12-20): brown folder, one red word on the front (o.word); o.open = lying open, papers and a blurry photo
    breakerFile: (o) => { const c = o.color || '#d9b57c', w = U.esc(String(o.word || 'BREAKER')); if (o.open) return `<rect x="-142" y="-92" width="140" height="184" rx="5" fill="${U.shade(c, -0.1)}" ${ol(4)}/><rect x="2" y="-92" width="140" height="184" rx="5" fill="${c}" ${ol(4)}/><rect x="-130" y="-80" width="116" height="160" fill="#fbf6ea" ${ol(2.5)}/><rect x="14" y="-80" width="116" height="160" fill="#fbf6ea" ${ol(2.5)}/><rect x="-118" y="-68" width="64" height="72" fill="#3a3550" ${ol(2.5)}/><path d="M-104 4 Q-106 -46 -86 -50 Q-66 -46 -68 4 Z" fill="#1f1b30"/><circle cx="-104" cy="-6" r="6" fill="#ffd166"/><circle cx="-68" cy="-6" r="6" fill="#ffd166"/>` + [0, 1, 2, 3, 4, 5].map(i => `<path d="M24 ${-64 + i * 24} L${118 - (i % 3) * 18} ${-64 + i * 24}" stroke="#8a83a0" stroke-width="5"/>`).join('') + [0, 1, 2].map(i => `<path d="M-118 ${22 + i * 18} L${-30 - i * 12} ${22 + i * 18}" stroke="#8a83a0" stroke-width="5"/>`).join('');
      return `<path d="M-72 -104 L-18 -104 L-8 -92 L-72 -92 Z" fill="${U.shade(c, -0.12)}" ${ol(3)}/><rect x="-72" y="-94" width="144" height="188" rx="5" fill="${c}" ${ol(4)}/><g transform="rotate(-7)"><rect x="-64" y="-26" width="128" height="46" rx="4" fill="none" stroke="#b3202c" stroke-width="5"/><text x="0" y="9" text-anchor="middle" font-size="${Math.min(34, 190 / w.length)}" font-family="Bangers, Impact, sans-serif" letter-spacing="1" fill="#b3202c">${w}</text></g><path d="M-50 56 L50 56 M-50 70 L22 70" stroke="${U.shade(c, -0.3)}" stroke-width="4"/>`; },
    // a parking stub: a small torn card with the garage and the level (what-if-crush-secret-villain 2026-12-20)
    parkingStub: (o) => `<path d="M-96 -54 L90 -54 l8 9 l-8 9 l8 9 l-8 9 l8 9 l-8 9 l8 9 l-8 9 l8 9 l-8 9 l8 9 l-8 9 L-96 54 Z" fill="#f7e6b5" ${ol(4)}/><rect x="-96" y="-54" width="186" height="26" fill="#2f5d9e"/><text x="-3" y="-35" text-anchor="middle" font-size="19" font-weight="700" font-family="Arial, sans-serif" fill="#fff">${U.esc(o.top || 'PARKING')}</text><text x="-3" y="-5" text-anchor="middle" font-size="22" font-weight="800" font-family="Arial, sans-serif" fill="#2b2140">${U.esc(o.l1 || 'FIFTH STREET')}</text><text x="-3" y="17" text-anchor="middle" font-size="22" font-weight="800" font-family="Arial, sans-serif" fill="#2b2140">${U.esc(o.l2 || 'GARAGE')}</text><text x="-3" y="43" text-anchor="middle" font-size="22" font-weight="800" font-family="Arial, sans-serif" fill="#b3202c">${U.esc(o.l3 || 'LEVEL 1')}</text>`,
    // a handwritten note from Mum: lined card, folded crease, handwriting (o.text) and a heart
    note: (o) => { const lines = String(o.text || '').split('|'); const fs = o.size || 13;
      return `<g transform="rotate(${o.tilt != null ? o.tilt : -4})"><rect x="-70" y="-50" width="140" height="100" rx="3" fill="#fbf6e6" ${ol(4)}/><path d="M-70 -4 L70 -4" stroke="#d8cfb4" stroke-width="2"/>` +
        [0, 1, 2, 3].map(i => `<path d="M-60 ${-30 + i * 20} L60 ${-30 + i * 20}" stroke="#b9d1ea" stroke-width="1.6"/>`).join('') +
        (o.text ? lines.map((l, i) => `<text x="-58" y="${-34 + i * 20}" font-size="${fs}" font-family="'Segoe Print','Comic Sans MS',cursive" fill="#2a3d8f">${U.esc(l)}</text>`).join('')
          : [0, 1, 2].map(i => `<path d="M-56 ${-34 + i * 20} q10 -6 20 0 t20 0 t20 0 t${i === 2 ? 0 : 20} 0" fill="none" stroke="#2a3d8f" stroke-width="2.4"/>`).join('')) +
        `<path d="M56 44 c-8 -8 -2 -14 4 -8 c6 -6 12 0 4 8 l-4 4 Z" fill="#e8364f" stroke="${INK}" stroke-width="1.6"/></g>`; },
    // canteen tray with a plate of spaghetti, a carton and a fork (o.empty: just the tray)
    // what-if-weakest (owner 2026-12-12 "build everything"): small held things the script names
    // PE whistle on a lanyard (Mr Doyle); o.blow: little sound lines out of the mouthpiece
    whistle: (o) => `<path d="M-30 -10 Q-70 -60 -20 -90" fill="none" stroke="${o.cord || '#2f6fb5'}" stroke-width="5"/><path d="M-34 -16 L20 -16 Q48 -16 48 8 Q48 34 20 34 Q-6 34 -8 10 L-34 10 Z" fill="${o.color || '#d9dde2'}" ${ol()}/><rect x="-6" y="-24" width="16" height="10" fill="#8f97a0" ${ol(3)}/><circle cx="20" cy="9" r="9" fill="#5a6068"/>${o.blow ? `<path d="M-46 -20 l-26 -14 M-48 0 l-30 0 M-46 18 l-26 14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : ''}`,
    // starting pistol (a chunky orange-and-black sports starter, never a real gun look); o.fire: flash + smoke at the muzzle
    startingPistol: (o) => `<path d="M-50 -22 L44 -22 L44 2 L-6 2 L-12 46 L-38 46 L-34 2 L-50 2 Z" fill="${o.color || '#f08a3c'}" ${ol()}/><rect x="-46" y="-34" width="30" height="12" fill="#2a2a30" ${ol(3)}/><path d="M-10 2 Q-4 20 -22 22" fill="none" ${ol(4)}/>${o.fire ? `<path d="M48 -10 l22 -16 l-4 14 l20 2 l-20 8 l8 16 l-24 -12 Z" fill="#ffe45c" ${ol(3)}/><circle cx="96" cy="-28" r="12" fill="#e8e4dc" opacity="0.8"/><circle cx="110" cy="-44" r="9" fill="#e8e4dc" opacity="0.6"/>` : ''}`,
    // sandwich cut in two triangles; o.crusts === false: crusts cut off (Jace's sister); o.crustsOnly: just the crust strips
    sandwich: (o) => o.crustsOnly ? [0, 1, 2].map(i => `<path d="M${-50 + i * 6} ${-30 + i * 22} q50 -10 100 0" fill="none" stroke="#c48a4a" stroke-width="10" stroke-linecap="round"/><path d="M${-50 + i * 6} ${-30 + i * 22} q50 -10 100 0" fill="none" stroke="${INK}" stroke-width="2"/>`).join('') :
      (() => { const cr = o.crusts === false ? '#f3e2bd' : '#c48a4a';   // a square sandwich cut corner to corner, the two halves pulled a little apart
        const half = (pts, dx, dy) => `<g transform="translate(${dx} ${dy})"><path d="${pts}" fill="#f3e2bd" stroke="${cr}" stroke-width="9" stroke-linejoin="round"/><path d="${pts}" fill="none" ${ol(3.5)}/></g>`;
        return half('M-46 -46 L46 -46 L-46 46 Z', -8, -6) + half('M46 -46 L46 46 L-46 46 Z', 8, 6) +
          `<path d="M-50 40 L40 -50" stroke="#7fb05a" stroke-width="6" stroke-linecap="round"/><path d="M-44 46 L46 -44" stroke="#e8a0a0" stroke-width="5" stroke-linecap="round"/>`; })(),
    // sketch (crush c04 2026-12-14): a sheet of drawing paper with a pencil sketch of a bowl of fruit on it (lay it on a table with flat: true)
    sketch: (o) => `<rect x="-70" y="-50" width="140" height="100" rx="2" fill="#fbf8f0" ${ol(3)}/>` +
      `<g fill="none" stroke="#6a6a72" stroke-width="3.5" stroke-linecap="round"><path d="M-44 8 Q0 44 44 8 Z"/><circle cx="-20" cy="-4" r="14"/><circle cx="8" cy="-10" r="15"/><circle cx="26" cy="0" r="11"/><path d="M-10 -26 q14 -16 32 -6"/><path d="M-50 30 l12 6 M38 32 l14 4" stroke-width="2"/></g>`,
    // electric kettle (kitchen); o.steam: steam curls
    kettle: (o) => `<path d="M-40 44 L-34 -30 Q0 -44 34 -30 L40 44 Z" fill="${o.color || '#e9e1d6'}" ${ol()}/><path d="M34 -24 Q66 -18 60 14 Q56 30 38 30" fill="none" ${ol(8)}/><path d="M-36 -10 L-62 -34 L-54 -40 L-32 -22" fill="${o.color || '#e9e1d6'}" ${ol(3.5)}/><rect x="-46" y="44" width="92" height="12" rx="4" fill="#3a3a40" ${ol(3)}/><rect x="-6" y="-48" width="12" height="8" rx="3" fill="#3a3a40" ${ol(2.5)}/>${o.steam ? `<path d="M-58 -50 q-10 -14 0 -28 q10 -14 0 -28 M-44 -56 q-8 -12 0 -24" fill="none" stroke="#f4f1ec" stroke-width="5" stroke-linecap="round" opacity="0.8"/>` : ''}`,
    // tablet (Ms Rook); o.screen colour, o.text a short headline, o.photo: a blurry hooded figure (the Ghost)
    tablet: (o) => `<rect x="-62" y="-44" width="124" height="88" rx="9" fill="${o.body || '#2a2c33'}" ${ol()}/><rect x="-54" y="-36" width="108" height="72" rx="3" fill="${o.screen || '#cfe0ec'}"/>${o.photo ? `<rect x="-54" y="-36" width="108" height="72" fill="#3b3550"/><path d="M-16 36 Q-18 -6 0 -14 Q18 -6 16 36 Z" fill="#1d1a26"/><circle cx="0" cy="-18" r="13" fill="#1d1a26"/><rect x="-54" y="-36" width="108" height="72" fill="#c9c2dc" opacity="0.25"/>` : ''}${o.text ? `<text x="0" y="${o.photo ? 30 : 6}" font-size="${o.size || 15}" text-anchor="middle" font-family="var(--ub-display)" fill="${o.photo ? '#ffffff' : INK}">${U.esc(o.text)}</text>` : ''}`,
    // the Hero Office badge (made up for this story): a shield with a star and the letters HO
    heroBadge: (o) => `<path d="M0 -56 L46 -38 Q46 20 0 56 Q-46 20 -46 -38 Z" fill="${o.color || '#2f4f8f'}" ${ol()}/><path d="M0 -44 L34 -30 Q34 14 0 42 Q-34 14 -34 -30 Z" fill="none" stroke="#f4c542" stroke-width="4"/><path d="M0 -26 L7 -10 L24 -9 L11 2 L15 19 L0 10 L-15 19 L-11 2 L-24 -9 L-7 -10 Z" fill="#f4c542" ${ol(2.5)}/>${o.label !== false ? `<text x="0" y="80" font-size="16" text-anchor="middle" font-family="var(--ub-display)" fill="#2f4f8f" stroke="#f4efe4" stroke-width="4" paint-order="stroke">HERO OFFICE</text>` : ''}`,
    // the number one badge off the chest, between two fingers (the same badge as the worn heroBadge1)
    badgeOne: (o) => `<circle r="46" fill="#f0b83a" ${ol()}/><circle r="33" fill="#27407a" ${ol(3)}/><path d="M-11 -12 L3 -22 L3 21" fill="none" stroke="#fdf6df" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
    tray: (o) => `<path d="M-90 -6 L90 -6 L80 22 L-80 22 Z" fill="${o.color || '#e07a3c'}" ${ol()}/><path d="M-84 -6 L84 -6" stroke="${U.shade(o.color || '#e07a3c', 0.2)}" stroke-width="3"/>` +
      (o.empty ? '' : `<ellipse cx="-18" cy="-14" rx="44" ry="13" fill="#fff" ${ol(4)}/><path d="M-50 -16 Q-40 -34 -18 -32 Q6 -36 14 -16 Z" fill="#f2cf72" ${ol(3)}/>` +
        `<path d="M-42 -20 q8 -8 16 0 t16 0 t16 0" fill="none" stroke="#d9a845" stroke-width="2.4"/><ellipse cx="-20" cy="-30" rx="16" ry="7" fill="#c8452c" ${ol(2.5)}/>` +
        `<rect x="36" y="-44" width="26" height="36" fill="#f3efe6" ${ol(3.5)}/><path d="M36 -44 L49 -56 L62 -44" fill="#5fb7e8" ${ol(3)}/><path d="M66 -10 L86 -30" stroke="#9aa1a8" stroke-width="5" stroke-linecap="round"/>`),
    // a bowl/plate of spaghetti on its own
    spaghetti: (o) => `<ellipse cx="0" cy="10" rx="62" ry="18" fill="#fff" ${ol()}/><path d="M-46 8 Q-36 -30 0 -30 Q36 -30 46 8 Z" fill="#f2cf72" ${ol(4)}/>` +
      [-28, -10, 8, 26].map(x => `<path d="M${x} 6 q6 -14 0 -24 q-6 -8 2 -10" fill="none" stroke="#d9a845" stroke-width="2.6"/>`).join('') + `<ellipse cx="0" cy="-22" rx="22" ry="9" fill="#c8452c" ${ol(3)}/><circle cx="-8" cy="-24" r="4" fill="#8a2a1a"/><circle cx="8" cy="-20" r="4" fill="#8a2a1a"/>`,
    // a little stack of paper napkins
    napkins: (o) => [3, 2, 1, 0].map(i => `<path d="M${-44 + i * 2} ${-8 - i * 9} L${46 + i * 2} ${-12 - i * 9} L${50 + i * 2} ${10 - i * 9} L${-40 + i * 2} ${14 - i * 9} Z" fill="${i % 2 ? '#ffffff' : '#f3f1ea'}" ${ol(3.5)}/>`).join('') + `<path d="M-30 -30 L30 -33" stroke="#cfd6de" stroke-width="2"/>`,
    // school vending machine, drawn ~110 x 200, base at y=100 (tip it with anim 'tip')
    // sprite: a real 3D piece cut from its room (tools/room3d.mjs, furniture {movable:true}); scripts/unbound.py fills
    // src + rect from the room's sprites[of]. Drawn so the prop's x, y is the pivot point on the floor (_px, _py world).
    /* a night sky gone green (c03 memory bubbles): aurora bands over dark rooftops; o.scene 'street' (houses) | 'hospital' */
    auroraSky: (o) => { const t = o._t || 0, W = 300, H = 170, id = 'ak' + (o.scene || 'street');
      // o.drift (s): the bands slide south (down) over that time, from high in the sky (c03 board: "push the lights a long way south" read as static)
      const dy = o.drift ? -46 + 46 * Math.min(1, t / o.drift) : 0;
      const band = (y0, a, c, op) => { const y = y0 + dy; return `<path d="M-150 ${y} ${[...Array(7)].map((_, i) => `Q${-125 + i * 50} ${f1(y - a + Math.sin(t * 0.8 + i) * 6)} ${-100 + i * 50} ${y}`).join(' ')} L150 ${y + 44} L-150 ${y + 44} Z" fill="${c}" opacity="${op}"/>`; };
      const stars = [[-120, -70], [-60, -62], [20, -74], [90, -66], [130, -40], [-140, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('');
      const win = (x, y) => `<rect x="${x}" y="${y}" width="8" height="9" fill="#ffd56a"/>`;
      const ground = o.scene === 'hospital'
        ? `<rect x="-70" y="-6" width="140" height="92" fill="#141a2a"/>` + [...Array(4)].map((_, r) => [...Array(7)].map((_, c) => win(-60 + c * 18, 6 + r * 18)).join('')).join('') + `<rect x="-14" y="-34" width="28" height="28" fill="#fff"/><path d="M-4 -30 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 v-8 h8 z" fill="#d6304a"/>` + `<rect x="-150" y="50" width="300" height="40" fill="#10141f"/>`
        : [[-150, 20, 70], [-78, 34, 62], [-14, 14, 76], [64, 30, 86]].map(([x, y, w]) => `<path d="M${x} ${y} L${x + w / 2} ${y - 28} L${x + w} ${y} L${x + w} 90 L${x} 90 Z" fill="#141a2a"/>` + win(x + 14, y + 14) + win(x + w - 24, y + 14)).join('') + `<rect x="-150" y="70" width="300" height="20" fill="#10141f"/>`;
      return `<defs><clipPath id="${id}"><rect x="-150" y="-85" width="300" height="170" rx="18"/></clipPath></defs><g clip-path="url(#${id})"><rect x="-150" y="-85" width="300" height="170" fill="#0c1a36"/>${stars}` +
        band(-40, 26, '#5dff9a', 0.55) + band(-10, 20, '#2fd98a', 0.45) + band(-58, 14, '#a6ffcf', 0.35) + ground + `</g><rect x="-150" y="-85" width="300" height="170" rx="18" fill="none" ${ol(4)}/>`; },
    /* sound coming out of something (the radio): three arcs pulse outward to the right (flip for left) */
    waves: (o) => { const t = o._t || 0; return [0, 1, 2].map(i => { const p = (t * 1.2 + i / 3) % 1, r = 18 + p * 60;
      return `<path d="M${f1(r * 0.5)} ${f1(-r * 0.87)} A${f1(r)} ${f1(r)} 0 0 1 ${f1(r * 0.5)} ${f1(r * 0.87)}" fill="none" stroke="#fff3c8" stroke-width="${f1(7 * (1 - p) + 2)}" stroke-linecap="round" opacity="${f1((1 - p) * 100) / 100}"/>`; }).join(''); },
    sprite: (o) => { const im = window.Sets && Sets.IMAGES[o.src]; if (!im || !o.rect) return '';
      const [rx, ry, rw, rh] = o.rect; return `<use href="#${im.id}" transform="translate(${f1(rx - o._px)} ${f1(ry - o._py)}) scale(${f1(rw / im.w * 10000) / 10000} ${f1(rh / im.h * 10000) / 10000})"/>`; },
    vending: (o) => `<rect x="-58" y="-100" width="116" height="200" rx="6" fill="${o.color || '#c8323c'}" ${ol()}/><rect x="-48" y="-88" width="70" height="132" rx="3" fill="#cfe6f2" ${ol(4)}/>` +
      [0, 1, 2, 3].map(r => [0, 1, 2].map(cI => `<rect x="${-44 + cI * 22}" y="${-80 + r * 32}" width="16" height="22" rx="3" fill="${['#f4c542', '#4ee08a', '#2f6fdc', '#ff7a3c'][(r + cI) % 4]}" stroke="${INK}" stroke-width="2"/>`).join('') + `<path d="M-48 ${-54 + r * 32} L22 ${-54 + r * 32}" stroke="#8aa6b8" stroke-width="2.5"/>`).join('') +
      `<rect x="28" y="-80" width="22" height="60" rx="3" fill="#2a2a30" ${ol(3)}/>${[0, 1, 2, 3].map(i => `<circle cx="39" cy="${-70 + i * 13}" r="3.5" fill="#cfd6de"/>`).join('')}<rect x="30" y="-10" width="18" height="6" fill="${INK}"/>` +
      `<rect x="-48" y="56" width="70" height="26" rx="3" fill="#2a2a30" ${ol(3)}/><text x="-13" y="-92" font-size="11" text-anchor="middle" font-family="var(--ub-display)" fill="#fff">SNACKS</text>`,
    // a round classroom door handle (knob + backplate), torn off
    doorHandle: (o) => `<rect x="-14" y="-44" width="28" height="88" rx="8" fill="#b9bec5" ${ol()}/><circle cx="0" cy="-10" r="6" fill="${INK}"/><path d="M0 4 L0 18" stroke="${INK}" stroke-width="5"/>` +
      `<path d="M10 -18 L52 -18 Q62 -18 62 -8 L62 2 Q62 8 54 8 L10 8 Z" fill="#d7dbe0" ${ol()}/><path d="M18 -12 L52 -12" stroke="#fff" stroke-width="3" opacity="0.7"/>` + (o.torn !== false ? `<path d="M-6 44 l4 10 l4 -8 l4 9" fill="none" stroke="${INK}" stroke-width="3"/>` : ''),
    // a bucket of paint, with a handle (o.color = the paint)
    paintBucket: (o) => `<path d="M-46 -40 L46 -40 L38 50 L-38 50 Z" fill="#cfd6de" ${ol()}/><ellipse cx="0" cy="-40" rx="46" ry="12" fill="${o.color || '#4ee08a'}" ${ol(4)}/><path d="M-44 -36 Q0 -100 44 -36" fill="none" stroke="${INK}" stroke-width="5"/>` +
      `<path d="M-40 -30 Q-44 -6 -36 8 Q-30 -6 -32 -28 Z" fill="${o.color || '#4ee08a'}" stroke="${INK}" stroke-width="2.5"/><rect x="-30" y="-6" width="60" height="28" fill="#fff" stroke="${INK}" stroke-width="2.5"/><text x="0" y="13" font-size="13" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">PAINT</text>`,
    // a jar of pickles with a tight lid
    pickleJar: (o) => `<rect x="-38" y="-48" width="76" height="16" rx="4" fill="#d9b44a" ${ol(4)}/><path d="M-40 -32 Q-48 -26 -46 -10 L-46 40 Q-46 56 -30 56 L30 56 Q46 56 46 40 L46 -10 Q48 -26 40 -32 Z" fill="#cfe9c6" fill-opacity="0.85" ${ol()}/>` +
      [[-20, 10, 12], [4, 22, 14], [20, -4, 10], [-8, 36, 10], [24, 34, 9]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.8}" fill="#6a9a3a" stroke="#3d6a1f" stroke-width="2.5" transform="rotate(${x} ${x} ${y})"/>`).join('') +
      `<rect x="-34" y="-6" width="68" height="26" fill="#f6efdc" stroke="${INK}" stroke-width="2.5"/><text x="0" y="12" font-size="13" text-anchor="middle" font-family="var(--ub-display)" fill="#3d6a1f">PICKLES</text>`,
    // the shoebox of notes under the bed (o.open: lid off, folded notes inside)
    shoebox: (o) => `<path d="M-80 -20 L80 -20 L74 44 L-74 44 Z" fill="#d7b48a" ${ol()}/>` + (o.open
      ? [-56, -32, -8, 16, 40].map((x, i) => `<rect x="${x}" y="${-44 + (i % 2) * 8}" width="30" height="34" fill="${i % 2 ? '#fbf6e6' : '#fffdf4'}" stroke="${INK}" stroke-width="2.5" transform="rotate(${(i - 2) * 6} ${x + 15} -20)"/>`).join('') + `<path d="M-80 -20 L80 -20" ${ol()}/>`
      : `<rect x="-86" y="-38" width="172" height="22" rx="3" fill="#c49a6c" ${ol()}/>`) + `<text x="0" y="22" font-size="14" text-anchor="middle" font-family="var(--ub-display)" fill="${U.shade('#d7b48a', -0.5)}">SHOES</text>`,
    rope: (o) => '',
    dent: (o) => '',   // drawn by player.js behind the person thrown into the furniture (c05 lockers), listed for the vocabulary   // drawn by player.js between two people's hands (needs the actors), listed here for the vocabulary
    // the snapped end of the tug-of-war rope, held in a hand (2026-12-08 c04, design pending owner yes): frayed at the free end
    ropeEnd: (o) => `<path d="M0 0 Q30 30 20 90" fill="none" stroke="#1d1a24" stroke-width="17" stroke-linecap="round"/><path d="M0 0 Q30 30 20 90" fill="none" stroke="#c9a46a" stroke-width="11" stroke-linecap="round"/><path d="M0 0 Q30 30 20 90" fill="none" stroke="#8d7148" stroke-width="2.5" stroke-dasharray="7 9"/>` +
      [-1, 0, 1].map(q => `<path d="M20 90 l${q * 9} 16" stroke="#c9a46a" stroke-width="4" stroke-linecap="round"/>`).join(''),
    // the PE grip meter: a dial on a handle; o.val 0..1 moves the needle, o.snapped = needle broken off
    gripMeter: (o) => { const a = -120 + 240 * U.clamp(o.val || 0);
      return `<rect x="-14" y="30" width="28" height="64" rx="10" fill="#3a3a44" ${ol()}/><circle r="50" fill="#f3efe6" ${ol()}/>` +
        [...Array(9)].map((_, i) => { const r = (-120 + i * 30) * Math.PI / 180; return `<path d="M${f1(Math.sin(r) * 38)} ${f1(-Math.cos(r) * 38)} L${f1(Math.sin(r) * 46)} ${f1(-Math.cos(r) * 46)}" stroke="${i > 6 ? '#d6304a' : INK}" stroke-width="3"/>`; }).join('') +
        (o.snapped ? `<path d="M0 0 L-6 -24" stroke="#d6304a" stroke-width="5" stroke-linecap="round"/><path d="M58 -40 L76 -66" stroke="#d6304a" stroke-width="5" stroke-linecap="round"/>`
          : `<path d="M0 0 L${f1(Math.sin(a * Math.PI / 180) * 40)} ${f1(-Math.cos(a * Math.PI / 180) * 40)}" stroke="#d6304a" stroke-width="5" stroke-linecap="round"/>`) + `<circle r="7" fill="${INK}"/>`; },
    // ---- what-if-bunker (2026-12-09) ----
    // Dad's small black notebook (o.open: the last page, o.lines = handwritten lines, last one underlined)
    // o.ajar (c05 owner: 'a black cover with a sliver of page'): held a little open, black cover in front, the page edges showing
    notebook: (o) => o.ajar
      ? `<path d="M-34 -56 L44 -62 L50 56 L-30 58 Z" fill="#fbf7ec" ${ol(3)}/>` + [-34, -20, -6, 8].map(y => `<path d="M30 ${y} L46 ${y - 1}" stroke="#4a5a8a" stroke-width="2"/>`).join('') +
        `<rect x="-40" y="-58" width="72" height="116" rx="6" fill="#1f1d24" ${ol(4)}/><path d="M-26 -58 L-26 58" stroke="#3a3842" stroke-width="5"/>`
      : o.open
      ? `<path d="M0 -62 L-92 -58 L-92 62 L0 58 Z" fill="#fbf7ec" ${ol(4)}/><path d="M0 -62 L92 -58 L92 62 L0 58 Z" fill="#fffdf4" ${ol(4)}/><path d="M0 -62 L0 58" stroke="${INK}" stroke-width="3"/>` +
        // o.textLeft: the written page is the left one (a holder facing left has the hand over the right page)
        [-40, -26, -12, 2, 16].map((y, i) => `<path d="M${o.textLeft ? 8 : -80} ${y} q20 -4 40 0 t36 0" fill="none" stroke="#4a5a8a" stroke-width="2.4" opacity="${0.55 + i * 0.05}"/>`).join('') +
        (o.lines || []).map((l, i) => `<text x="${o.textLeft ? -84 : 8}" y="${-30 + i * 22}" font-size="11.5" font-family="'Comic Sans MS', cursive" fill="#26305a">${U.esc(l)}</text>`).join('') +
        `<path d="M${o.textLeft ? -84 : 8} ${-30 + (o.lines || ['']).length * 22 - 16} L${o.textLeft ? -8 : 84} ${-30 + (o.lines || ['']).length * 22 - 16}" stroke="#26305a" stroke-width="1.6"/>`
      : `<rect x="-40" y="-58" width="80" height="116" rx="6" fill="#1f1d24" ${ol(4)}/><path d="M26 -58 L26 58" stroke="#3a3842" stroke-width="5"/><rect x="-40" y="-6" width="80" height="8" fill="#2e2b34"/>`,
    marker: (o) => `<rect x="-9" y="-62" width="18" height="92" rx="7" fill="#1f1d24" ${ol(4)}/><rect x="-10" y="-70" width="20" height="30" rx="6" fill="#2a2830" ${ol(3)}/><path d="M-6 30 L-4 50 L4 50 L6 30 Z" fill="#111" ${ol(3)}/><rect x="-8" y="-20" width="16" height="22" fill="#e9e4d8"/>`,
    tin: (o) => `<rect x="-30" y="-40" width="60" height="80" rx="6" fill="#b9bec4" ${ol(4)}/><rect x="-30" y="-24" width="60" height="44" fill="${o.color || '#d6503a'}" ${ol(3)}/><ellipse cx="0" cy="-40" rx="30" ry="7" fill="#d6dade" ${ol(3)}/><text x="0" y="4" font-size="13" text-anchor="middle" font-family="var(--ub-display)" fill="#fff">${U.esc(o.text || 'BEANS')}</text>`,
    tins: (o) => [[-62, 0, '#d6503a', 'BEANS'], [0, 0, '#3f7d43', 'PEAS'], [62, 0, '#e0a83a', 'CORN'], [-31, -82, '#3f6fb5', 'SOUP'], [31, -82, '#d6503a', 'BEANS']].map(([x, y, c, t]) => `<g transform="translate(${x} ${y})">${D.tin({ color: c, text: t })}</g>`).join(''),
    // the supply box: brown cardboard, a stencil + tape, a few tins on top when o.open
    supplyBox: (o) => `<path d="M-90 -50 L90 -50 L84 56 L-84 56 Z" fill="#c49a6c" ${ol()}/><rect x="-96" y="-66" width="192" height="22" rx="3" fill="#b38858" ${ol()}/><rect x="-14" y="-66" width="28" height="122" fill="#d9c49a" opacity="0.8"/>` +
      `<text x="0" y="22" font-size="20" text-anchor="middle" font-family="var(--ub-display)" fill="#5a3c22">SUPPLY</text>` + (o.open ? `<g transform="translate(0 -96) scale(0.6)">${D.tins({})}</g>` : ''),
    // the bag of dog food Mum carries (c09)
    dogFood: (o) => `<path d="M-56 -70 L56 -70 L64 70 L-64 70 Z" fill="#d6503a" ${ol()}/><path d="M-56 -70 L-50 -84 L50 -84 L56 -70" fill="#b83e2c" ${ol(3)}/>` +
      `<circle cx="0" cy="-10" r="30" fill="#f3e2c0" ${ol(3)}/><path d="M-14 -16 q-8 -14 2 -18 q6 0 4 10 M14 -16 q8 -14 -2 -18 q-6 0 -4 10" fill="#c98d4e" stroke="${INK}" stroke-width="2"/><circle cx="0" cy="-4" r="7" fill="#c98d4e" stroke="${INK}" stroke-width="2"/>` +
      `<text x="0" y="46" font-size="18" text-anchor="middle" font-family="var(--ub-display)" fill="#fff" stroke="${INK}" stroke-width="1">DOG FOOD</text>`,
    // a copper sheet (c09 memory: Dad building the bunker): shiny orange, riveted edge, a highlight streak; o.roll: half rolled
    copperSheet: (o) => (o.roll
      ? `<rect x="-70" y="-90" width="120" height="180" rx="4" fill="#c8743a" ${ol()}/><ellipse cx="56" cy="0" rx="22" ry="92" fill="#e08a48" ${ol()}/><ellipse cx="56" cy="0" rx="10" ry="80" fill="#8a4a22"/>`
      : `<rect x="-80" y="-100" width="160" height="200" rx="4" fill="#d07c3e" ${ol()}/><path d="M-56 -100 L-20 100 M10 -100 L40 100" stroke="#f2b27a" stroke-width="10" opacity="0.55"/>` +
        [-66, 0, 66].map(x => [-86, 86].map(y => `<circle cx="${x}" cy="${y}" r="5" fill="#8a4a22" stroke="${INK}" stroke-width="2"/>`).join('')).join('')),
    // Dad's birthday cake: stacked crackers glued with peanut butter, one candle (o.lit)
    crackerCake: (o) => [0, 1, 2, 3].map(i => `<rect x="-64" y="${20 - i * 24}" width="128" height="14" rx="3" fill="#e8c27a" ${ol(3)}/>` + (i < 3 ? `<rect x="-60" y="${8 - i * 24}" width="120" height="12" fill="#a9682e"/>` : '') +
      [-44, -16, 12, 40].map(x => `<circle cx="${x}" cy="${27 - i * 24}" r="2" fill="#b58a46"/>`).join('')).join('') + `<rect x="-80" y="34" width="160" height="10" rx="5" fill="#e9e4d8" ${ol(3)}/>` +
      `<rect x="-4" y="-104" width="8" height="40" fill="#5fb7e8" ${ol(2)}/>` + (o.lit !== false ? `<path d="M0 -126 Q10 -112 0 -104 Q-10 -112 0 -126 Z" fill="#ffb84d" ${ol(2)}/>` : ''),
    // the radio (close-up): grille, dial, and a cassette window where the tape's reels turn (o._t); o.click flashes at the loop
    // car hazard / alarm lights (c01 "Car alarms die mid-scream"): amber lamps at o.pts [[dx, dy], ...] blinking 1.6 Hz
    hazard: (o) => { const on = !o.off && ((o._t || 0) * 1.6) % 1 < 0.55, r = o.r || 13; /* o.off: a dead lamp lens (a traffic light after the blackout) */ return (o.pts || [[0, 0]]).map(([x, y]) => on
      ? `<circle cx="${x}" cy="${y}" r="${r * 3.2}" fill="${o.color || '#ffb02e'}" opacity="0.55"/><circle cx="${x}" cy="${y}" r="${r}" fill="${o.core || '#fff0b0'}" stroke="#7a4a00" stroke-width="2"/>`
      : `<circle cx="${x}" cy="${y}" r="${r}" fill="${o.off ? '#1c1a1e' : '#7a5a2a'}" opacity="${o.off ? 0.92 : 0.7}"/>`).join(''); },
    radio: (o) => { const a = ((o._t || 0) * 140) % 360, reel = (cx) => `<g transform="translate(${cx} 18) rotate(${f1(a)})"><circle r="16" fill="#f3efe6" ${ol(2.5)}/>${[0, 120, 240].map(r => `<rect x="-3" y="-14" width="6" height="8" fill="#3a3842" transform="rotate(${r})"/>`).join('')}<circle r="4" fill="#3a3842"/></g>`;
      return `<rect x="-120" y="-70" width="240" height="130" rx="14" fill="#6e5440" ${ol()}/><path d="M-80 -70 Q-80 -110 0 -110 Q80 -110 80 -70" fill="none" ${ol(7)}/><path d="M-80 -70 Q-80 -110 0 -110 Q80 -110 80 -70" fill="none" stroke="#3a3842" stroke-width="3"/>` +
        `<rect x="-106" y="-56" width="90" height="100" rx="8" fill="#3a2f28" ${ol(3)}/>` + [...Array(7)].map((_, i) => `<path d="M-98 ${-46 + i * 13} L-24 ${-46 + i * 13}" stroke="#5a4a3e" stroke-width="4"/>`).join('') +
        `<rect x="-2" y="-56" width="108" height="26" rx="4" fill="#f0dca0" ${ol(3)}/>` + [...Array(8)].map((_, i) => `<path d="M${8 + i * 12} -50 L${8 + i * 12} -38" stroke="#6e5440" stroke-width="2"/>`).join('') + `<path d="M60 -54 L60 -32" stroke="#d6304a" stroke-width="3"/>` +
        `<rect x="-2" y="-18" width="108" height="66" rx="6" fill="#26242c" ${ol(3)}/><rect x="8" y="-6" width="88" height="46" rx="4" fill="#4a4652"/>` + reel(30) + reel(74) + `<rect x="34" y="12" width="36" height="12" fill="#8a6a4a" opacity="0.8"/>` +
        (o.click ? `<circle cx="52" cy="18" r="34" fill="#fff6c0" opacity="0.35"/>` : '') + `<circle cx="-60" cy="52" r="0" />`; },
    // the radiation counter: a yellow box with a dial; o.level 0..1 swings the needle (red zone past 0.7), o.click flashes the lamp
    counter: (o) => { const lv = U.clamp(o.level || 0), jit = (o._t != null && lv > 0.2) ? Math.sin(o._t * 40) * 4 * lv : 0, a = (-60 + 120 * lv + jit) * Math.PI / 180;
      return `<rect x="-90" y="-92" width="180" height="162" rx="14" fill="#e3b341" ${ol()}/><rect x="-74" y="-56" width="148" height="78" rx="8" fill="#f6f1e2" ${ol(3)}/>` +
        `<path d="M${f1(Math.sin(24 * Math.PI / 180) * 56)} ${f1(14 - Math.cos(24 * Math.PI / 180) * 56)} A56 56 0 0 1 ${f1(Math.sin(60 * Math.PI / 180) * 56)} ${f1(14 - Math.cos(60 * Math.PI / 180) * 56)}" fill="none" stroke="#d6304a" stroke-width="10"/>` +
        [...Array(7)].map((_, i) => { const r = (-60 + i * 20) * Math.PI / 180; return `<path d="M${f1(Math.sin(r) * 48)} ${f1(14 - Math.cos(r) * 48)} L${f1(Math.sin(r) * 58)} ${f1(14 - Math.cos(r) * 58)}" stroke="${INK}" stroke-width="2.5"/>`; }).join('') +
        `<path d="M0 14 L${f1(Math.sin(a) * 52)} ${f1(14 - Math.cos(a) * 52)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="14" r="6" fill="${INK}"/>` +
        `<circle cx="-50" cy="46" r="10" fill="${o.click ? '#ff5a4a' : '#7a2a26'}" ${ol(3)}/><rect x="-24" y="36" width="70" height="20" rx="4" fill="#3a3842" ${ol(3)}/>` + [...Array(5)].map((_, i) => `<path d="M${-16 + i * 13} 40 L${-16 + i * 13} 52" stroke="#6a6874" stroke-width="3"/>`).join('') +
        `<text x="0" y="-66" font-size="15" text-anchor="middle" font-family="var(--ub-display)" fill="#5a4a2a">RADIATION</text>` + (o.click ? `<path d="M96 -40 l22 -10 M98 -20 l26 0 M96 0 l22 10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : ''); },
    // the kid's bike with a speaker on the handlebars (c08); a v2 kid sits on it (pose 'ride'); o.playing: notes float up
    bike: (o) => { const sp = ((o._t || 0) * 500) % 360, wheel = (cx) => `<g transform="translate(${cx} 0) rotate(${f1(sp)})"><circle r="44" fill="none" stroke="${INK}" stroke-width="10"/><circle r="44" fill="none" stroke="#3a3842" stroke-width="5"/>${[0, 45, 90, 135].map(r => `<path d="M-40 0 L40 0" stroke="#9a9aa2" stroke-width="2" transform="rotate(${r})"/>`).join('')}<circle r="6" fill="#3a3842"/></g>`;
      const c = o.color || '#d6304a', np = ((o._t || 0) * 0.8) % 1;
      return wheel(-80) + wheel(80) + `<path d="M-80 0 L-20 -2 L40 -70 L-36 -70 Z M-20 -2 L-36 -70 M40 -70 L80 0" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/><path d="M-80 0 L-20 -2 L40 -70 L-36 -70 Z M-20 -2 L-36 -70 M40 -70 L80 0" fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="round"/>` +
        `<rect x="-52" y="-86" width="38" height="10" rx="5" fill="#2a2830" ${ol(3)}/><path d="M40 -70 L46 -100 L66 -104" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>` +
        `<rect x="44" y="-126" width="34" height="22" rx="6" fill="#2f6fb5" ${ol(3)}/><circle cx="61" cy="-115" r="6" fill="#1f1d24"/>` +
        (o.playing !== false && !(o.silentAt != null && (o._t || 0) >= o.silentAt) ? `<text x="${f1(70 + np * 20)}" y="${f1(-130 - np * 60)}" font-size="26" fill="${INK}" opacity="${f1(1 - np)}">&#9834;</text>` : ''); },
    // ---- what-if-smarter (2026-12-10) ----
    // the newspaper crossword: a page with clue lines + a 7x7 grid. o.fill 0..1 = share of white squares written in;
    // o.hard: the clue lines run long (the clues are full of long strange words); o.folded: folded in half (c11);
    // o.book: the old crossword book from the attic (closed, a grid on its brown cover, dusty)
    crossword: (o) => {
      if (o.book) return `<rect x="-46" y="-60" width="92" height="120" rx="5" fill="#8a5a3a" ${ol()}/><rect x="-46" y="-60" width="12" height="120" fill="#6a4228" ${ol(3)}/>` +
        `<rect x="-22" y="-44" width="56" height="56" fill="#f1e4c4" stroke="${INK}" stroke-width="2.5"/>` + [0, 1, 2, 3].map(i => `<path d="M${-22 + i * 14} -44 L${-22 + i * 14} 12 M-22 ${-44 + i * 14} L34 ${-44 + i * 14}" stroke="${INK}" stroke-width="1.5"/>`).join('') +
        [[0, 0], [2, 1], [1, 3], [3, 2]].map(([c, r]) => `<rect x="${-22 + c * 14}" y="${-44 + r * 14}" width="14" height="14" fill="${INK}"/>`).join('') +
        `<rect x="-22" y="24" width="56" height="8" rx="2" fill="#d8c08a"/><rect x="-14" y="38" width="40" height="5" rx="2" fill="#d8c08a"/>` +
        [[-30, -52], [20, 40], [36, -20], [-10, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#c9b8a0" opacity="0.8"/>`).join('');
      const fold = !!o.folded, W = fold ? 96 : 140, H = 104, x0 = -W / 2, y0 = -H / 2, fill = U.clamp(o.fill || 0);
      const B = [2, 8, 10, 13, 17, 22, 26, 31, 35, 38, 40, 46];   // black squares of the 7x7 grid
      const gx = fold ? x0 + 12 : 6, gy = -40, cs = fold ? 10.5 : 11.5;
      let g = `<rect x="${x0}" y="${y0}" width="${W}" height="${H}" fill="#efeadf" ${ol()}/>` + `<rect x="${x0 + 6}" y="${y0 + 5}" width="${W - 12}" height="8" fill="#b9b2a2"/>`;
      if (!fold) g += [...Array(8)].map((_, i) => { const y = -36 + i * 9.5, l = o.hard ? 50 : 22 + ((i * 13) % 4) * 7;
        return `<path d="M${x0 + 8} ${y} L${x0 + 8 + Math.min(l, 52)} ${y}" stroke="#6a655a" stroke-width="3" stroke-linecap="round"/>` + (o.hard && i % 2 ? `<path d="M${x0 + 8} ${y + 4} L${x0 + 40} ${y + 4}" stroke="#8a857a" stroke-width="2"/>` : ''); }).join('');
      for (let i = 0; i < 49; i++) { const c = i % 7, r = Math.floor(i / 7), x = gx + c * cs, y = gy + r * cs;
        if (B.includes(i)) { g += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(cs)}" height="${f1(cs)}" fill="${INK}"/>`; continue; }
        g += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(cs)}" height="${f1(cs)}" fill="#fffdf6" stroke="${INK}" stroke-width="1.2"/>`;
        if (((i * 37) % 100) / 100 < fill) g += `<path d="M${f1(x + 2.5)} ${f1(y + cs - 2.5)} L${f1(x + cs / 2)} ${f1(y + 2.5)} L${f1(x + cs - 2.5)} ${f1(y + cs - 2.5)}" fill="none" stroke="#26305a" stroke-width="1.6"/>`; }
      if (fold) g += `<path d="M${x0} ${y0 + H * 0.82} L${x0 + W} ${y0 + H * 0.82}" stroke="#b9b2a2" stroke-width="2.5"/>`;
      return g; },
    // the results envelope: o.open (flap up, the result card sticking out), o.text: a stamp on the front (PRIVATE)
    envelope: (o) => (o.open ? `<path d="M-60 -36 L0 -80 L60 -36 Z" fill="#e6dcc2" ${ol(4)}/><rect x="-44" y="-66" width="88" height="56" fill="#fffdf6" ${ol(3)}/>` +
        [-54, -44, -34].map(y => `<path d="M-32 ${y} L${y === -54 ? 30 : 14} ${y}" stroke="#7a7466" stroke-width="3"/>`).join('') : '') +
      `<rect x="-60" y="-36" width="120" height="76" fill="#f2e8cf" ${ol()}/><path d="M-60 40 L0 0 L60 40" fill="none" stroke="${INK}" stroke-width="2.5"/>` +
      (o.open ? '' : `<path d="M-60 -36 L0 8 L60 -36" fill="#e6dcc2" ${ol(4)}/>`) +
      (o.text ? `<g transform="rotate(-8 0 16)"><rect x="-44" y="4" width="88" height="24" rx="3" fill="none" stroke="#c8322e" stroke-width="3"/><text x="0" y="22" font-size="16" text-anchor="middle" font-family="var(--ub-display)" fill="#c8322e">${U.esc(o.text)}</text></g>` : ''),
    // last year's test sheet on the fridge: o.score (100), o.newScore: the old score crossed out and the new one beside it
    fridgeSheet: (o) => `<rect x="-40" y="-54" width="80" height="108" fill="#fffdf6" ${ol(4)}/><rect x="-32" y="-46" width="64" height="8" fill="#b9c4d2"/>` +
      [-28, -20, -12].map(y => `<path d="M-30 ${y} L${y === -12 ? 6 : 28} ${y}" stroke="#a9a49a" stroke-width="3"/>`).join('') +
      (o.newScore == null ? `<circle cx="0" cy="20" r="24" fill="none" stroke="#c8322e" stroke-width="3.5"/><text x="0" y="29" font-size="26" text-anchor="middle" font-family="var(--ub-display)" fill="#c8322e">${U.esc(String(o.score != null ? o.score : 100))}</text>`
        : `<text x="-16" y="12" font-size="20" text-anchor="middle" font-family="var(--ub-display)" fill="#c8322e">${U.esc(String(o.score != null ? o.score : 100))}</text><path d="M-34 14 L2 -4" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<circle cx="10" cy="34" r="20" fill="none" stroke="#c8322e" stroke-width="3.5"/><text x="10" y="43" font-size="26" text-anchor="middle" font-family="var(--ub-display)" fill="#c8322e">${U.esc(String(o.newScore))}</text>`),
    // a banana fridge magnet
    bananaMagnet: (o) => `<path d="M-40 -10 Q-30 30 20 26 Q44 22 46 4 Q30 14 4 10 Q-22 6 -32 -18 Z" fill="#f4d23a" ${ol(4)}/><path d="M-32 -18 L-38 -26 L-44 -20 L-40 -10" fill="#7a5a2a" ${ol(3)}/><path d="M-20 6 Q4 18 34 12" fill="none" stroke="#d9b52a" stroke-width="3"/>`,
    // Dad's work trousers out of the wash, white cards stuffed in the pockets (o.spill: cards falling out)
    trousers: (o) => `<path d="M-40 -56 L40 -56 L46 58 L10 58 L2 -10 L-6 58 L-42 58 Z" fill="#4a5466" ${ol()}/><rect x="-42" y="-62" width="84" height="12" fill="#3a4252" ${ol(3)}/>` +
      `<path d="M-38 -44 Q-28 -26 -16 -44 M38 -44 Q28 -26 16 -44" fill="none" stroke="${INK}" stroke-width="2.5"/>` +
      [[-30, -46, -12], [-22, -50, 8], [24, -48, 10], [30, -44, -6]].map(([x, y, r]) => `<rect x="${x - 9}" y="${y - 13}" width="18" height="24" fill="#fffdf6" stroke="${INK}" stroke-width="2.5" transform="rotate(${r} ${x} ${y})"/>`).join('') +
      (o.spill ? [[-52, 10, 20], [-60, 40, -30], [56, 20, 40], [62, 52, -10], [-30, 74, 60]].map(([x, y, r]) => `<rect x="${x - 9}" y="${y - 13}" width="18" height="24" fill="#fffdf6" stroke="${INK}" stroke-width="2.5" transform="rotate(${r} ${x} ${y})"/>`).join('') : ''),
    // a laundry basket full of clothes
    laundryBasket: (o) => `<path d="M-70 -20 L70 -20 L58 50 L-58 50 Z" fill="#e2c89a" ${ol()}/>` + [-50, -25, 0, 25, 50].map(x => `<path d="M${x} -16 L${x * 0.84} 46" stroke="#b99a66" stroke-width="3"/>`).join('') +
      [-4, 14, 32].map(y => `<path d="M-64 ${y} L64 ${y}" stroke="#b99a66" stroke-width="3"/>`).join('') +
      `<path d="M-60 -20 Q-50 -46 -20 -36 Q0 -54 24 -38 Q52 -50 62 -20 Z" fill="#7fa6c8" ${ol(4)}/><path d="M-30 -30 Q-10 -48 14 -30" fill="#e6c34a" stroke="${INK}" stroke-width="2.5"/><path d="M20 -34 Q40 -44 52 -24" fill="#d06a5a" stroke="${INK}" stroke-width="2.5"/>` +
      `<rect x="-78" y="-26" width="156" height="12" rx="5" fill="#d2b27e" ${ol(4)}/>`,
    // a dinner plate (o.food: a meal on it; o.empty: just the plate)
    plate: (o) => `<ellipse cx="0" cy="0" rx="62" ry="24" fill="#f6f3ea" ${ol()}/><ellipse cx="0" cy="-2" rx="40" ry="14" fill="none" stroke="#d9d4c6" stroke-width="3"/>` +
      (o.empty ? '' : `<ellipse cx="-14" cy="-6" rx="18" ry="8" fill="#e8c46a" stroke="${INK}" stroke-width="2.5"/><ellipse cx="16" cy="-4" rx="16" ry="7" fill="#9a5a3a" stroke="${INK}" stroke-width="2.5"/>` + [[-4, 6], [4, 8], [12, 6], [-10, 7]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#5aa04a" stroke="${INK}" stroke-width="1.5"/>`).join('')),
    // an open kitchen drawer pulled out of a cabinet (smarter c07 final list: "shoves his phone in a drawer"); o.color = the cabinet colour
    drawer: (o) => `<path d="M-70 -30 L70 -30 L64 0 L-64 0 Z" fill="#2a1f18" ${ol(4)}/>` +
      `<rect x="-74" y="0" width="148" height="44" rx="4" fill="${o.color || '#3f5f4e'}" ${ol()}/><rect x="-22" y="16" width="44" height="9" rx="4" fill="#c9c2b4" ${ol(3)}/>`,
    // a kerb stone with the road below it, its top edge at y 0 (smarter c10 final list: Dad in a memory bubble sat on nothing)
    kerb: (o) => `<rect x="-110" y="0" width="220" height="26" fill="#a9a49c" ${ol(4)}/><rect x="-110" y="26" width="220" height="30" fill="#3d3d44" ${ol(4)}/><path d="M-80 42 L-40 42 M0 42 L40 42" stroke="#e6c84a" stroke-width="5"/>`,
    // a bowl of cereal with a spoon
    cerealBowl: (o) => `<path d="M-56 -8 Q-50 44 0 46 Q50 44 56 -8 Z" fill="${o.color || '#e0574c'}" ${ol()}/><ellipse cx="0" cy="-8" rx="56" ry="14" fill="#f6f3ea" ${ol(4)}/>` +
      [[-30, -10], [-14, -6], [2, -12], [18, -8], [32, -10], [-22, -14], [10, -4]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#e2b04a" stroke="${INK}" stroke-width="1.5"/>`).join('') +
      `<path d="M24 -14 L60 -52" stroke="#b9bec4" stroke-width="6" stroke-linecap="round"/><ellipse cx="64" cy="-56" rx="8" ry="5" fill="#b9bec4" stroke="${INK}" stroke-width="2"/>`,
    // hundreds of little white cards in piles on the table (c06)
    cardPiles: (o) => { let g = ''; [[-56, 14, 7], [-6, 18, 9], [44, 12, 6]].forEach(([x, y, n]) => { for (let i = 0; i < n; i++) g += `<rect x="${x - 20 + ((i * 3) % 5) - 2}" y="${y - i * 5}" width="40" height="26" fill="${i % 2 ? '#fbf8ef' : '#fffdf6'}" stroke="${INK}" stroke-width="2"/>`;
        g += `<path d="M${x - 14} ${y - n * 5 + 18} L${x + 10} ${y - n * 5 + 18}" stroke="#4a5a8a" stroke-width="2"/>`; });
      [[-80, 34, -20], [74, 36, 25], [20, 40, -8], [-30, 44, 14]].forEach(([x, y, r]) => { g += `<rect x="${x - 20}" y="${y - 13}" width="40" height="26" fill="#fffdf6" stroke="${INK}" stroke-width="2" transform="rotate(${r} ${x} ${y})"/>`; }); return g; },
    // one of Dad's cards, Mike's name at the top in tiny handwriting, lines under it (c10: o.text, default MIKE)
    cardName: (o) => `<rect x="-62" y="-40" width="124" height="80" rx="4" fill="#fffdf6" ${ol(4)}/><text x="-50" y="-20" font-size="16" font-family="'Comic Sans MS', cursive" fill="#26305a">${U.esc(o.text || 'MIKE')}</text>` +
      [-4, 10, 24].map((y, i) => `<path d="M-50 ${y} q14 -4 28 0 t28 0 t28 0${i === 2 ? '' : ' t16 0'}" fill="none" stroke="#4a5a8a" stroke-width="2"/>`).join(''),
    // a loaf of bread
    bread: (o) => `<path d="M-62 20 Q-66 -30 -20 -36 Q20 -42 52 -24 Q72 -8 62 20 Q0 34 -62 20 Z" fill="#d49a54" ${ol()}/>` + [-34, -10, 14, 38].map(x => `<path d="M${x - 8} -18 Q${x} -8 ${x + 8} 0" fill="none" stroke="#9a6430" stroke-width="4" stroke-linecap="round"/>`).join('') +
      `<path d="M-56 12 Q0 22 56 12" fill="none" stroke="#b97f40" stroke-width="3"/>`,
    // the neighbour's small dog-walking robot: a box body on two wheels, an antenna, a lead arm (anim slide)
    robot: (o) => `<path d="M18 -20 Q60 -40 86 -6" fill="none" stroke="#c8322e" stroke-width="4"/><rect x="-34" y="-46" width="68" height="62" rx="12" fill="#b9c4d2" ${ol()}/>` +
      `<rect x="-24" y="-36" width="48" height="24" rx="6" fill="#26303a" ${ol(3)}/><circle cx="-10" cy="-24" r="5" fill="#6fe3ff"/><circle cx="10" cy="-24" r="5" fill="#6fe3ff"/>` +
      `<path d="M0 -46 L0 -64" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="-66" r="5" fill="#e2574c" ${ol(2.5)}/><path d="M30 -10 L18 -20" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="-20" cy="24" r="14" fill="#2a2c32" ${ol(3)}/><circle cx="20" cy="24" r="14" fill="#2a2c32" ${ol(3)}/><circle cx="-20" cy="24" r="5" fill="#8a9096"/><circle cx="20" cy="24" r="5" fill="#8a9096"/>`,
    // the shop bell over the door, on a curled bracket (anim swing: it rings)
    // ---- crush 2026-12-13 (gate 3, sheet 2) ----
    // toothbrush: handle along x, bristles at the right end (o.color handle)
    toothbrush: (o) => `<rect x="-70" y="-7" width="118" height="14" rx="7" fill="${o.color || '#7fc4d6'}" ${ol(3.5)}/><rect x="44" y="-9" width="28" height="12" rx="3" fill="${o.color || '#7fc4d6'}" ${ol(3)}/>` +
      `<rect x="46" y="-26" width="24" height="17" rx="2" fill="#f7f7f2" ${ol(3)}/>` + [50, 56, 62, 68].map(x => `<path d="M${x} -24 L${x} -11" stroke="#bcd8e6" stroke-width="2"/>`).join('') + `<path d="M-60 -2 L30 -2" stroke="#ffffff" stroke-opacity="0.5" stroke-width="3"/>`,
    // a small toy brick, 2 x 2 studs, seen from the front and a little above (o.color)
    // snowball (2026-12-13, crush c03 "You pick up a handful of snow"): a lumpy white handful with blue-grey shading
    snowball: (o) => `<path d="M-30 4 C-34 -20 -14 -34 4 -30 C22 -34 36 -16 32 4 C36 24 16 34 0 32 C-18 36 -34 22 -30 4 Z" fill="#f6f8fc" ${ol(4)}/>` +
      `<path d="M-18 18 C-6 26 12 26 22 14" fill="none" stroke="#c4cde0" stroke-width="7" stroke-linecap="round"/><circle cx="-10" cy="-12" r="5" fill="#ffffff"/><circle cx="12" cy="-4" r="3" fill="#dfe6f2"/>`,
    // chair (2026-12-13, crush c06 "set out chairs in the hall"): a grey plastic stacking chair seen from the side, carried or set down
    chair: (o) => { const c = o.color || '#5f6b8a', d = U.shade(c, -0.2), L = '#3a3d44';
      return `<rect x="-40" y="-96" width="16" height="100" rx="4" fill="${d}" ${ol(3.5)}/><rect x="-46" y="-104" width="28" height="44" rx="6" fill="${c}" ${ol(3.5)}/>` +
        `<rect x="-44" y="-6" width="90" height="14" rx="5" fill="${c}" ${ol(3.5)}/>` +
        [-38, -26, 28, 40].map(x => `<rect x="${x - 4}" y="6" width="8" height="64" rx="3" fill="${L}" ${ol(2.5)}/>`).join('') +
        `<rect x="-38" y="46" width="78" height="6" rx="3" fill="${L}"/>`; },
    // programme (2026-12-13, crush c07 "Nia's name is on the programme"): a folded concert programme, a list of acts, the last
    // line SOLO - NIA picked out in gold (o.name, default 'NIA')
    programme: (o) => `<rect x="-62" y="-84" width="124" height="168" rx="3" fill="#f6efdf" ${ol(4)}/><rect x="-62" y="-84" width="124" height="40" fill="#2f3466" ${ol(4)}/>` +
      `<path d="M-6 -72 L-6 -52 M-6 -72 L10 -76 L10 -56" fill="none" stroke="#f3d27a" stroke-width="4"/><ellipse cx="-11" cy="-52" rx="6" ry="4.5" fill="#f3d27a"/><ellipse cx="5" cy="-56" rx="6" ry="4.5" fill="#f3d27a"/>` +
      [0, 1, 2, 3, 4].map(i => `<rect x="-48" y="${-30 + i * 18}" width="${70 + (i * 23) % 26}" height="6" rx="3" fill="#b9b0a0"/>`).join('') +
      `<rect x="-54" y="56" width="108" height="22" rx="4" fill="#f3d27a" ${ol(2.5)}/><text x="0" y="73" font-size="17" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">SOLO - ${U.esc(o.name || 'NIA')}</text>`,
    lego: (o) => { const c = o.color || '#e0392f'; return `<path d="M-40 -6 L40 -6 L40 30 L-40 30 Z" fill="${c}" ${ol()}/><path d="M-40 -6 L-24 -22 L56 -22 L40 -6 Z" fill="${U.shade(c, 0.18)}" ${ol()}/><path d="M40 -6 L56 -22 L56 14 L40 30 Z" fill="${U.shade(c, -0.22)}" ${ol()}/>` +
      [[-18, -14], [14, -14], [-6, -20], [26, -20]].map(([x, y]) => `<ellipse cx="${x + 6}" cy="${y - 4}" rx="10" ry="4" fill="${U.shade(c, 0.1)}" ${ol(3)}/><path d="M${x - 4} ${y - 4} L${x - 4} ${y + 1} Q${x + 6} ${y + 6} ${x + 16} ${y + 1} L${x + 16} ${y - 4}" fill="${U.shade(c, 0.1)}" ${ol(3)}/><ellipse cx="${x + 6}" cy="${y - 9}" rx="10" ry="4" fill="${U.shade(c, 0.3)}" ${ol(3)}/>`).join(''); },
    // Nia's pencil from year seven: purple with little gold stars, a pink rubber, sharpened (along x, point on the right)
    pencil: (o) => `<rect x="-66" y="-8" width="100" height="16" fill="${o.color || '#8a5fc4'}" ${ol(3.5)}/><rect x="-78" y="-8" width="14" height="16" rx="3" fill="#f2a0b4" ${ol(3)}/><rect x="-66" y="-9" width="8" height="18" fill="#c9ccd2" ${ol(2.5)}/>` +
      `<path d="M34 -8 L62 0 L34 8 Z" fill="#f0d2a6" ${ol(3)}/><path d="M54 -2.3 L62 0 L54 2.3 Z" fill="#2a2630"/>` + [-40, -14, 12].map(x => `<path d="M${x} -3 l2 4 l4 0 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 0 Z" fill="#f3d27a"/>`).join(''),
    // pencil case: a soft zip case; o.open: unzipped, Nia's pencil lying in it with two others
    pencilCase: (o) => { const c = o.color || '#3f6f8a';
      if (!o.open) return `<path d="M-80 -24 Q-84 0 -80 24 L80 24 Q84 0 80 -24 Z" fill="${c}" ${ol()}/><path d="M-76 -16 L76 -16" stroke="#c9ccd2" stroke-width="4" stroke-dasharray="4 3"/><rect x="62" y="-24" width="10" height="18" rx="3" fill="#c9ccd2" ${ol(2.5)}/>`;
      return `<path d="M-84 -10 Q-88 18 -82 34 L82 34 Q88 18 84 -10 Z" fill="${c}" ${ol()}/><path d="M-80 -10 Q0 -2 80 -10 L76 -34 Q0 -42 -76 -34 Z" fill="${U.shade(c, -0.3)}" ${ol(3.5)}/>` +
        `<g transform="translate(-10 4) rotate(-6) scale(0.95)">${D.pencil({})}</g><rect x="-60" y="10" width="100" height="10" rx="4" fill="#e9b44c" ${ol(2.5)}/><rect x="-50" y="20" width="84" height="9" rx="4" fill="#6fb07a" ${ol(2.5)}/>` +
        `<path d="M-82 -10 Q0 -2 82 -10" fill="none" stroke="#c9ccd2" stroke-width="4" stroke-dasharray="4 3"/>`; },
    // a bag of chilli crisps: red foil, flames and a chilli on the front (no words); o.open: torn open at the top
    crisps: (o) => `<path d="M-40 -56 L40 -56 Q46 0 40 56 L-40 56 Q-46 0 -40 -56 Z" fill="#d6302a" ${ol()}/>` + (o.open ? `<path d="M-40 -56 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8 l8 -8 l8 8" fill="none" ${ol(3.5)}/>` : `<path d="M-42 -50 L42 -50" stroke="${INK}" stroke-width="3"/>`) +
      `<path d="M-30 40 Q-34 10 -18 -4 Q-20 16 -8 22 Q-12 0 4 -16 Q6 8 18 14 Q22 0 30 -6 Q36 22 26 40 Z" fill="#f59a2a" ${ol(3)}/><path d="M-16 40 Q-16 22 -6 12 Q-4 26 6 28 Q14 18 16 10 Q22 30 14 40 Z" fill="#ffd84a"/>` +
      `<path d="M-14 -30 Q10 -40 26 -22 Q30 -14 22 -16 Q8 -30 -12 -22 Z" fill="#b8121a" ${ol(3)}/><path d="M-14 -30 q-8 -6 -4 -12" fill="none" stroke="#3f8a3a" stroke-width="5" stroke-linecap="round"/>`,
    // a crisp (held at the mouth)
    crisp: (o) => `<path d="M-26 -10 Q-10 -28 14 -20 Q30 -8 24 10 Q4 26 -18 16 Q-32 4 -26 -10 Z" fill="#f2b84a" ${ol(3.5)}/><circle cx="-6" cy="-4" r="3" fill="#d6302a"/><circle cx="8" cy="6" r="3" fill="#d6302a"/>`,
    // fitness watch face (the close-up insert): dark band, round-cornered screen, a heart and the BPM number (o.bpm)
    watch: (o) => `<rect x="-24" y="-96" width="48" height="60" rx="10" fill="#2e3440" ${ol()}/><rect x="-24" y="36" width="48" height="60" rx="10" fill="#2e3440" ${ol()}/>` +
      `<rect x="-46" y="-44" width="92" height="88" rx="22" fill="#1b1d24" ${ol()}/><rect x="-36" y="-34" width="72" height="68" rx="14" fill="#11131a"/>` +
      `<path d="M-18 -24 c-6 -6 -14 0 -8 7 l8 8 l8 -8 c6 -7 -2 -13 -8 -7 Z" transform="translate(0 2)" fill="#ef4a5a"/>` +
      `<text x="0" y="22" font-size="30" text-anchor="middle" font-family="var(--ub-display)" fill="#f3efe4">${U.esc(String(o.bpm != null ? o.bpm : 72))}</text>`,
    // paintbrush: wooden handle along x, a metal ferrule, a paint-loaded tip on the right (o.color)
    paintbrush: (o) => `<path d="M-80 -4 Q-80 -7 -70 -7 L20 -5 L20 5 L-70 7 Q-80 7 -80 4 Z" fill="#c98a5a" ${ol(3)}/><rect x="18" y="-7" width="20" height="14" rx="2" fill="#c9ccd2" ${ol(3)}/>` +
      `<path d="M38 -7 Q58 -6 70 0 Q58 6 38 7 Z" fill="${o.color || '#5f9bd6'}" ${ol(3)}/>`,
    doorBell: (o) => `<path d="M-40 -50 L0 -50 Q14 -50 14 -36 L14 -24" fill="none" stroke="#3a3d44" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M-14 16 Q-14 -22 14 -24 Q42 -22 42 16 L48 24 L-20 24 Z" fill="#e3b341" ${ol()}/><circle cx="14" cy="30" r="7" fill="#c99a2a" ${ol(3)}/>` +
      `<path d="M-2 -12 Q4 -18 10 -16" fill="none" stroke="#fff3c8" stroke-width="3" stroke-linecap="round"/>`,
  };

  function draw(type, o = {}) { const fn = D[type]; return fn ? fn(o) : `<circle r="30" fill="#f0f" ${ol()}/>`; }

  // a prop held at a hand position
  function held(spec, hand, facing, t, actor) {
    const o = typeof spec === 'string' ? { type: spec } : spec;
    const s = o.scale || 0.6;
    const dx = (o.dx || 0) * facing, dy = o.dy || -10;
    // writing on a held prop (o.lines / o.text: a page, a phone, a sign) is never mirrored when the holder faces left (c05: "Day 2190." read backwards)
    const mx = (o.lines || o.text) ? 1 : (o.flip ? -facing : facing);
    const o2 = Object.assign({}, o, (o.lines && facing < 0) ? { textLeft: true } : {}, { _t: t });   // _t: shot time, for props that change while held (a phone going dark)
    return `<g transform="translate(${f1(hand[0] + dx)} ${f1(hand[1] + dy)}) scale(${f1(s * mx)} ${s}) rotate(${o.rot || 0})">${draw(o.type, o2)}</g>`;
  }

  // free prop in the world with simple animation
  function world(o, t) {
    // a room's sprite is part of the room: it stands there still until its move starts
    const tl = o.type === 'sprite' ? Math.max(0, t - (o.t || 0)) : t - (o.t || 0);
    if (tl < 0) return '';
    if (o.until != null && t > o.until) return '';
    let x = U.anim(o.x, U.prog(tl, 0, o.dur || 1), o.ease), y = U.anim(o.y, U.prog(tl, 0, o.dur || 1), o.ease), s = U.anim(o.scale, U.prog(tl, 0, o.dur || 1), o.ease) || 1, r = o.rot || 0, op = 1, tip = null;   // scale [a, b]: grows as it comes toward the camera (a coach rolling down a hill)
    switch (o.anim) {
      case 'float': y += Math.sin(tl * 2.2) * 12; r += Math.sin(tl * 1.6) * 4; break;
      // a room sprite (a hatch wheel seen from below): turns in its own plane about its picture's centre (squash to a
      // circle, rotate, unsquash) o.turns times over o.dur s, then stops (what-if-bunker 2026-12-09)
      /* o.from: turns already done at the start (a needle held in the red, or swinging back from it); o.jitter: rattle with a 'shake' sprite (same o.t) */
      case 'spin': if (o.type === 'sprite' && o.rect) { const k = o.rect[3] / Math.max(1, o.rect[2]), f0 = o.from || 0, f1t = o.turns != null ? o.turns : 1.5;
          if (o.jitter && (tl % 1.0) < 0.8) x += Math.sin(tl * 47) * (o.amp != null ? o.amp : 10);
          tip = { spin: (f0 + (f1t - f0) * U.e('inOut', U.prog(tl, 0, o.dur || 1.2))) * 360, k,
          px: o.rect[0] + o.rect[2] / 2 - (o._px || 0), py: o.rect[1] + o.rect[3] / 2 - (o._py || 0), R: o.rect[2] / 2,
          moving: o.arcs !== false && f1t !== f0 && tl > 0.05 && tl < (o.dur || 1.2) * 0.92, dir: Math.sign(f1t - f0) || 1 }; } else r += tl * 180; break;
      case 'pop': s *= U.e('back', U.prog(tl, 0, 0.35)); break;
      case 'drop': { const D = o.fallTime || 0.6, p = U.prog(tl, 0, D); y -= (1 - U.e(o.fallTime ? 'in' : 'out', p)) * (o.dist != null ? o.dist : 700); /* o.dist: a lid falling shut from a little open; o.fallTime: a slow-motion fall (2026-12-22, owner: the soup fell fast under a slow punch), it gathers speed like a real fall */ if (p >= 1) { const b = U.prog(tl, D, 0.3); s *= 1 + Math.sin(b * Math.PI) * 0.08; } break; }
      case 'break': break;      // the thing itself changes: see phone, and the broken_ twins in kit3d/things.js
      case 'bounce': y -= Math.abs(Math.sin(tl * 5)) * 40; break;
      case 'fadeIn': op = U.prog(tl, 0, 0.4); break;
      /* a room sprite rattles in bursts (0.8 s on, 0.2 s off) with a little tilt and shake strokes, so a still reads it (2026-12-09) */
      /* the tilt turns about the picture's own centre (not the floor point: a counter on a high shelf swung wide); o.tilt deg, o.amp px */
      case 'shake': if (o.type === 'sprite' && o.rect) { const on = (tl % 1.0) < 0.8;
          tip = { rattle: on, cx: o.rect[0] + o.rect[2] / 2 - (o._px || 0), cy: o.rect[1] + o.rect[3] / 2 - (o._py || 0), w: o.rect[2], h: o.rect[3],
            dx: on ? Math.sin(tl * 47) * (o.amp != null ? o.amp : 10) : 0, deg: on ? Math.sin(tl * 31) * (o.tilt != null ? o.tilt : 2.5) : 0, strokes: o.strokes !== false }; } else x += Math.sin(tl * 60) * (o.amp != null ? o.amp : 6); break;
      /* slam: a door leaf swings shut on its hinge side (o.hinge 'left'|'right' of its picture) in o.swing s (default 0.25), with a jolt; o.dur = how long the slam counts as happening */
      case 'slam': if (o.type === 'sprite' && o.rect) { const d = o.swing || 0.25, k = tl < d ? U.e('in', tl / d) : 1 + 0.05 * Math.sin((tl - d) * 40) * Math.max(0, 1 - (tl - d) * 4);
          tip = { slam: Math.max(0.03, Math.min(1.05, k)), px: (o.hinge === 'right' ? o.rect[0] + o.rect[2] : o.rect[0]) - (o._px || 0) }; } break;
      /* bang: a door leaf flung open on its hinge (the slam played backwards), with a bounce off the stop (bunker c08 "the inner door bangs open") */
      case 'bang': if (o.type === 'sprite' && o.rect) { const d = o.swing || 0.22, k = tl < d ? 1 - U.e('in', tl / d) : 0.03 + 0.08 * Math.abs(Math.sin((tl - d) * 14)) * Math.max(0, 1 - (tl - d) * 3);
          tip = { slam: Math.max(0.03, Math.min(1.0, k)), px: (o.hinge === 'right' ? o.rect[0] + o.rect[2] : o.rect[0]) - (o._px || 0) }; } break;
      case 'pulse': s *= 1 + Math.sin(tl * 6) * 0.06; break;
      // tip: rocks over on its base corner to o.tipTo degrees (default 24) over 0.5 s, holds while caught
      // (o.hold s), then is pushed back upright over 0.6 s. Pivot = the bottom corner on the tipping side.
      case 'tip': { const deg = o.tipTo || 24, hold = o.hold != null ? o.hold : 0.8;
        const k = tl < 0.5 ? U.e('in', tl / 0.5) : tl < 0.5 + hold ? 1 - 0.06 * Math.sin((tl - 0.5) * 18) * Math.max(0, 1 - (tl - 0.5) * 3) : 1 - U.e('inout', U.prog(tl, 0.5 + hold, 0.6));
        tip = { deg: deg * k, px: o.type === 'sprite' ? 0 : (o.pivotX != null ? o.pivotX : 58) * Math.sign(deg), py: o.type === 'sprite' ? 0 : o.pivotY != null ? o.pivotY : 100 }; break; }
      // slide: moves o.dist px along x over o.dur (eased), e.g. a machine shoved across the floor
      case 'slide': x += (o.dist != null ? o.dist : 80) * U.e('out', U.prog(tl, 0, o.dur || 0.5)); break;
      // lift: raised o.dist px over o.dur s and held there (c08: the truss lifted off Mike with one hand)
      // lift with tipTo (a room sprite): one end raised about the far floor corner and held, like a car lifted by one end
      // (owner 2026-12-13 board: a whole car rising level read as floating, with nobody touching it)
      // (draft 1 2026-12-13: it turned about its middle, so the whole car rose off the road: the pivot is the far bottom corner)
      case 'lift': if (o.tipTo && o.type === 'sprite') { const R = o.rect;
          tip = { deg: o.tipTo * U.e('out', U.prog(tl, 0, o.dur || 0.8)), px: R ? ((o.pivot ? o.pivot === 'left' : o.tipTo < 0) ? R[0] : R[0] + R[2]) - (o._px || 0) : 0,   /* pivot: 'left' | 'right' corner it turns on (2026-12-13: the crash car on its side lowered the held end) */ py: R ? R[1] + R[3] - (o._py || 0) : 0 }; break; }
        y -= (o.dist || 120) * U.e('out', U.prog(tl, 0, o.dur || 0.8)); break;
      // swing: hangs from its top and swings out (a bucket on a snapped rig)
      case 'swing': { const sw = Math.sin(tl * 4) * (o.amp || 30) * Math.max(0.3, 1 - tl * 0.3);
        // a room sprite swings from the top centre of its picture (a bucket on a snapped rig), not from its floor point
        if (o.type === 'sprite' && o.rect) tip = { deg: sw, px: o.rect[0] + o.rect[2] / 2 - (o._px || 0), py: o.rect[1] - (o._py || 0) }; else r += sw; break; }
      // fall: drops from where it is by o.dist px with gravity (a bucket, a rig)
      case 'fall': { // a room sprite with no dist falls until the bottom of its picture meets its floor point (+ o.land px)
        const dd = o.dist != null ? o.dist : (o.type === 'sprite' && o.rect ? Math.max(0, (o._py || 0) - (o.rect[1] + o.rect[3]) + (o.land || 0)) : 600);
        y += Math.min(dd, 0.5 * 2600 * tl * tl); r += Math.min(1, tl * 2) * (o.spinTo || 0); break; }
    }
    if (o.fadeOut != null) op *= 1 - U.prog(t, o.fadeOut, 0.3);
    const inner = draw(o.type, Object.assign({}, o, { _t: tl }));
    const body = tip && tip.spin != null ? `<g transform="translate(${f1(tip.px)} ${f1(tip.py)}) scale(1 ${Math.round(tip.k * 1000) / 1000}) rotate(${f1(tip.spin)}) scale(1 ${Math.round(1000 / tip.k) / 1000}) translate(${f1(-tip.px)} ${f1(-tip.py)})">${inner}</g>${tip.moving ? spinArcs(tip) : ''}`
      : tip && tip.slam != null ? `<g transform="translate(${f1(tip.px)} 0) scale(${Math.round(tip.slam * 1000) / 1000} 1) translate(${f1(-tip.px)} 0)">${inner}</g>`
      : tip && tip.rattle != null ? `<g transform="translate(${f1(tip.dx)} 0) rotate(${f1(tip.deg)} ${f1(tip.cx)} ${f1(tip.cy)})">${inner}</g>` + (tip.rattle && tip.strokes ? [-1, 1].map(sd => [-0.25, 0, 0.25].map(k => `<path d="M${f1(tip.cx + sd * (tip.w / 2 + 14))} ${f1(tip.cy + k * tip.h)} l${sd * 22} ${f1(k * 14)}" stroke="#fff3c8" stroke-width="5" stroke-linecap="round"/>`).join('')).join('') : '')
      : tip ? `<g transform="rotate(${f1(tip.deg)} ${f1(tip.px)} ${f1(tip.py)})">${inner}</g>` : inner;
    return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(r)}) scale(${f1(s * (o.flip ? -1 : 1) * 1000) / 1000} ${f1(s * (o.flat ? 0.38 : 1) * 1000) / 1000})" opacity="${f1(op * 100) / 100}">${body}</g>`;
  }

  // motion arcs round a spinning wheel (c01 board 2026-12-09: a 6-spoke wheel looks the same every 60 deg, so a still or a
  // 0.7 s strip cannot show it turning): two cartoon arcs with arrowheads just outside the rim, in the wheel's own plane
  function spinArcs(T) { const R = T.R * 1.22, d = T.dir; let g = '';
    [[-30, 40], [150, 220]].forEach(([a0, a1]) => { const A0 = (d > 0 ? a0 : a1) * Math.PI / 180, A1 = (d > 0 ? a1 : a0) * Math.PI / 180;
      const P = (a, rr = R) => [Math.cos(a) * rr, Math.sin(a) * rr], p0 = P(A0), p1 = P(A1), sw = d > 0 ? 1 : 0;
      const t = [-Math.sin(A1) * d, Math.cos(A1) * d], n = [Math.cos(A1), Math.sin(A1)], h = R * 0.16;
      const arc = `M${f1(p0[0])} ${f1(p0[1])} A${f1(R)} ${f1(R)} 0 0 ${sw} ${f1(p1[0])} ${f1(p1[1])}`;
      const head = `M${f1(p1[0] - t[0] * h + n[0] * h * 0.6)} ${f1(p1[1] - t[1] * h + n[1] * h * 0.6)} L${f1(p1[0])} ${f1(p1[1])} L${f1(p1[0] - t[0] * h - n[0] * h * 0.6)} ${f1(p1[1] - t[1] * h - n[1] * h * 0.6)}`;
      [[INK, 9], ['#fff', 4.5]].forEach(([c, w]) => { g += `<path d="${arc} ${head}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`; }); });
    return `<g transform="translate(${f1(T.px)} ${f1(T.py)}) scale(1 ${Math.round(T.k * 1000) / 1000})">${g}</g>`; }

  // ---------- FX ----------
  // fx draw in WORLD space (inside the camera) unless o.screen === true
  const FX = {
    speedlines: (o, t, ctx) => { const r = U.rng('sl' + Math.floor(t * 20)); let g = ''; const cx = o.x || 960, cy = o.y || 540; for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2; const r0 = 380 + r() * 200, r1 = r0 + 300 + r() * 500; g += `<path d="M${f1(cx + Math.cos(a) * r0)} ${f1(cy + Math.sin(a) * r0 * 0.6)} L${f1(cx + Math.cos(a) * r1)} ${f1(cy + Math.sin(a) * r1 * 0.6)}" stroke="${o.color || '#fff'}" stroke-width="${f1(3 + r() * 8)}" opacity="0.75"/>`; } return g; },
    impact: (o, t) => { const p = U.prog(t, o.t || 0, 0.4); if (p <= 0 || p >= 1) return ''; const s = 0.5 + U.e('out', p) * 0.9; let d = ''; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? 60 : 140; d += (i ? 'L' : 'M') + f1(Math.cos(a) * rr) + ' ' + f1(Math.sin(a) * rr); } return `<g transform="translate(${o.x} ${o.y}) scale(${f1(s)})" opacity="${f1(1 - p)}"><path d="${d}Z" fill="${o.color || '#ffe45c'}" ${ol(6)}/>${o.text ? `<text x="0" y="16" font-size="54" text-anchor="middle" font-family="var(--ub-display)" fill="${INK}">${U.esc(o.text)}</text>` : ''}</g>`; },
    sparkles: (o, t) => { const r = U.rng('sp' + (o.seed || 1)); let g = ''; for (let i = 0; i < (o.n || 14); i++) { const x = (o.x || 960) + (r() - 0.5) * (o.w || 400), y = (o.y || 540) + (r() - 0.5) * (o.h || 400); const ph = (t * (0.8 + r()) + r()) % 1; const s = Math.sin(ph * Math.PI) * (0.6 + r() * 0.8); g += `<path transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})" d="M0 -22 L5 -5 L22 0 L5 5 L0 22 L-5 5 L-22 0 L-5 -5 Z" fill="${o.color || '#fff6b0'}"/>`; } return g; },
    ripple: (o, t) => { let g = ''; for (let k = 0; k < 3; k++) { const p = U.prog(t, (o.t || 0) + k * 0.18, 0.9); if (p <= 0 || p >= 1) continue; g += `<ellipse cx="${o.x}" cy="${o.y}" rx="${f1(40 + p * 900)}" ry="${f1((40 + p * 900) * (o.flat || 0.5))}" fill="none" stroke="${o.color || '#5ff3ff'}" stroke-width="${f1(26 * (1 - p))}" opacity="${f1(1 - p)}"/>`; } return g; },
    confetti: (o, t) => { const r = U.rng('cf' + (o.seed || 1)); let g = ''; const cols = ['#e2574c', '#f4c542', '#2f6fdc', '#4ee08a', '#ff6fa8']; for (let i = 0; i < (o.n || 80); i++) { const x0 = -200 + r() * 2320, sp = 200 + r() * 300; const y = -100 + ((t - (o.t || 0)) * sp + r() * 1200) % 1300; const x = x0 + Math.sin(t * 2 + i) * 30; g += `<rect x="${f1(x)}" y="${f1(y)}" width="16" height="10" fill="${cols[i % 5]}" transform="rotate(${f1(t * 200 + i * 40)} ${f1(x)} ${f1(y)})"/>`; } return g; },
    moneyRain: (o, t) => { const r = U.rng('mr'); let g = ''; for (let i = 0; i < (o.n || 30); i++) { const x = -200 + r() * 2320, sp = 160 + r() * 200; const y = -150 + ((t - (o.t || 0)) * sp + r() * 1300) % 1400; g += `<g transform="translate(${f1(x + Math.sin(t * 2 + i) * 40)} ${f1(y)}) rotate(${f1(Math.sin(t * 3 + i) * 50)}) scale(0.7)">${D.money({})}</g>`; } return g; },
    rain: (o, t) => { const r = U.rng('rn'); let g = ''; for (let i = 0; i < (o.n || 160); i++) { const x = -1100 + r() * 4100, y = -700 + ((t * 1600 + r() * 2400) % 2400); g += `<path d="M${f1(x)} ${f1(y)} l-10 46" stroke="#cfe3ff" stroke-opacity="0.55" stroke-width="3"/>`; } return g; },
    snow: (o, t) => { const r = U.rng('sn'); let g = '';
      // o.box [x0, y0, x1, y1]: snow seen through a window only (crush c01 2026-12-13: indoors, "Snow outside"), smaller flakes
      if (o.box) { const [x0, y0, x1, y1] = o.box, w = x1 - x0, h = y1 - y0, id = 'snb' + Math.round(x0) + '_' + Math.round(y0);
        for (let i = 0; i < (o.n || 40); i++) { const x = x0 + r() * w + Math.sin(t * 1.3 + i) * 8, y = y0 - 10 + ((t * 45 + r() * (h + 20)) % (h + 20)); g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(1.6 + r() * 2.4)}" fill="#fff" opacity="0.9"/>`; }
        return `<clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">${g}</g>`; }
      for (let i = 0; i < (o.n || 120); i++) { const x = -1100 + r() * 4100 + Math.sin(t + i) * 30, y = -700 + ((t * 90 + r() * 2400) % 2400); g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(3 + r() * 5)}" fill="#fff" opacity="0.85"/>`; } return g; },
    smoke: (o, t) => { const p = U.prog(t, o.t || 0, o.dur || 0.8); if (p <= 0 || p >= 1) return ''; let g = ''; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g += `<circle cx="${f1(o.x + Math.cos(a) * p * 120)}" cy="${f1(o.y + Math.sin(a) * p * 60 - p * 40)}" r="${f1(40 + p * 50)}" fill="${o.color || '#e8e4dc'}" opacity="${f1(0.9 * (1 - p))}" ${ol(3)}/>`; } return g; },
    zzz: (o, t) => { let g = ''; for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1; g += `<text x="${f1(o.x + ph * 60 + i * 10)}" y="${f1(o.y - ph * 120)}" font-size="${f1(30 + ph * 30)}" font-family="var(--ub-display)" fill="#fff" stroke="${INK}" stroke-width="3" paint-order="stroke" opacity="${f1(Math.sin(ph * Math.PI))}">Z</text>`; } return g; },
    sweat: (o, t) => { const ph = (t * 1.5) % 1; return `<path transform="translate(${f1(o.x)} ${f1(o.y + ph * 30)})" d="M0 -16 Q14 6 0 14 Q-14 6 0 -16 Z" fill="#8fd6ff" ${ol(3)} opacity="${f1(1 - ph * 0.6)}"/>`; },
    anger: (o, t) => { const s = 1 + Math.sin(t * 12) * 0.12; return `<g transform="translate(${o.x} ${o.y}) scale(${f1(s)})"><path d="M-20 -6 Q-6 -6 -6 -20 M6 -20 Q6 -6 20 -6 M20 6 Q6 6 6 20 M-6 20 Q-6 6 -20 6" fill="none" stroke="#e8364f" stroke-width="7" stroke-linecap="round"/></g>`; },
    dizzy: (o, t) => { let g = ''; for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; g += `<g transform="translate(${f1(o.x + Math.cos(a) * 70)} ${f1(o.y + Math.sin(a) * 18)}) scale(0.45)">${D.star({})}</g>`; } return g; },
    // spray (2026-12-13, crush c02 "Nia spits out her water"): water drops fanning out of a mouth at (x, y) toward o.dir (+1 right,
    // -1 left) from o.t, over o.dur (0.7 s); a few drops arc and fall. o.color.
    spray: (o, t) => { const p = U.prog(t, o.t || 0, o.dur || 0.7); if (p <= 0 || p >= 1) return ''; const r = U.rng('spr' + (o.seed || 1)), d = o.dir || 1; let g = '';
      for (let i = 0; i < (o.n || 16); i++) { const sp = (260 + r() * 260) * (o.speed || 1), a = (r() - 0.5) * 0.9,   /* o.speed: a short spit (0.3) vs a big splash (1), crush draft 1 */ x = o.x + d * Math.cos(a) * sp * p, y = o.y + Math.sin(a) * sp * p + 420 * p * p, rr = (10 + r() * 10) * (1 - p * 0.4);
        g += `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(d > 0 ? -90 + a * 57 : 90 + a * 57)}) scale(${f1(rr / 10)})" d="M0 -12 Q9 4 0 10 Q-9 4 0 -12 Z" fill="${o.color || '#9fd8f6'}" ${ol(2)} opacity="${f1(1 - p * 0.7)}"/>`; }
      return g; },
    // notes (2026-12-13, crush c07 "you hear the first note"): music notes drifting up and along from (x, y) toward o.dir; o.n, o.color.
    notes: (o, t) => { let g = ''; const d = o.dir || 1, n = o.n || 5;
      for (let i = 0; i < n; i++) { const ph = (t * 0.35 + i / n) % 1, x = o.x + d * ph * (o.w || 380) + Math.sin(ph * 7 + i) * 22, y = o.y - ph * (o.h || 160) - (i % 2) * 30, s = 0.8 + (i % 3) * 0.2;
        const note = i % 2 ? `<ellipse cx="0" cy="0" rx="11" ry="8" transform="rotate(-25)"/><path d="M9 -2 L9 -42 Q22 -34 24 -22" fill="none" stroke-width="5"/>` : `<ellipse cx="-14" cy="4" rx="10" ry="7" transform="rotate(-25 -14 4)"/><ellipse cx="14" cy="0" rx="10" ry="7" transform="rotate(-25 14 0)"/><path d="M-6 2 L-6 -38 L22 -44 L22 -4" fill="none" stroke-width="5"/>`;
        g += `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})" fill="${o.color || '#f3d27a'}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" opacity="${f1(Math.sin(ph * Math.PI))}">${note}</g>`; }
      return g; },
    hearts: (o, t) => { let g = ''; for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i / 4) % 1; g += `<g transform="translate(${f1(o.x + Math.sin(ph * 6 + i) * 40)} ${f1(o.y - ph * 160)}) scale(${f1(0.3 + ph * 0.3)})" opacity="${f1(Math.sin(ph * Math.PI))}">${D.heart({})}</g>`; } return g; },
    questionMarks: (o, t) => { let g = ''; for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i / 3) % 1; g += `<g transform="translate(${f1(o.x - 50 + i * 50)} ${f1(o.y - ph * 80)}) scale(${f1(0.35 + Math.sin(ph * Math.PI) * 0.15)})" opacity="${f1(Math.sin(ph * Math.PI))}">${D.question({})}</g>`; } return g; },
    aura: (o, t) => `<ellipse cx="${o.x}" cy="${o.y}" rx="${f1(170 + Math.sin(t * 5) * 10)}" ry="${f1(260 + Math.sin(t * 5) * 14)}" fill="${o.color || '#5ff3ff'}" opacity="0.28" filter="url(#glowBig)"/>`,
    // handGlow (2026-12-13, what-if-weakest c07 "your hands start to burn"): a glow on BOTH hands only, following them (fx with on: <actor>).
    // o.color (default hot orange), o.k 0..1 strength (default 1); a soft pulse. Cold hands: color '#8fd6ff'.
    handGlow: (o, t) => { const s = o.s || 1, k = (o.k != null ? o.k : 1) * (o.dim != null ? o.dim : 1), r = (46 + Math.sin(t * 9) * 6) * s, col = o.color || '#ff8a3a'; let g = '';
      for (const [x, y] of [[o.x, o.y], [o.x2 != null ? o.x2 : o.x, o.y2 != null ? o.y2 : o.y]]) g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.9)}" fill="${col}" opacity="${f1(0.35 * k)}" filter="url(#glowBig)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.7)}" fill="#fff3c4" opacity="${f1(0.55 * k)}" filter="url(#glowSmall)"/>`;
      return g; },
    beam: (o, t) => `<path d="M${o.x} ${o.y} L${o.x2} ${o.y2}" stroke="${o.color || '#5ff3ff'}" stroke-width="${f1(26 + Math.sin(t * 30) * 6)}" stroke-linecap="round" filter="url(#glowSmall)"/><path d="M${o.x} ${o.y} L${o.x2} ${o.y2}" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`,
    // REAL-TONE effects (owner 2026-12-13 draft 1: "sparkles", cartoon stars and white smoke balls in a real story are wrong).
    // smokeReal: a soft grey plume rising and spreading from (x, y), no outlines; o.w width, o.h height, o.color, o.k strength.
    //   Lasts o.dur from o.t (default: the whole shot). fireReal: flickering flame tongues along a base (x, y, o.w wide, o.h
    //   tall) with a warm glow. embers: orange sparks that pop up and fall from (x, y).
    smokeReal: (o, t) => { const t0 = o.t || 0, lt = t - t0; if (lt < 0 || (o.dur && lt > o.dur + 1)) return ''; const fade = o.dur ? 1 - U.clamp((lt - o.dur) / 1) : 1, grow = U.clamp(lt / 0.8);
      const r = U.rng('smr' + (o.seed || 1)), w = o.w || 260, h = o.h || 420, k = (o.k != null ? o.k : 1) * fade * grow; let g = '';
      for (let i = 0; i < 14; i++) { const sp = 0.18 + r() * 0.12, ph = (lt * sp + r()) % 1, x = o.x + (r() - 0.5) * w * 0.5 + Math.sin(lt * 0.7 + i) * 18 + ph * (r() - 0.3) * w * 0.6, y = o.y - ph * h, rr = (w * 0.16) * (0.6 + ph * 1.6);
        g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${o.color || (i % 3 ? '#6a6670' : '#8a8690')}" opacity="${f1(0.5 * k * Math.sin(ph * Math.PI))}"/>`; }
      return `<g filter="url(#fgBlur)">${g}</g>`; },
    fireReal: (o, t) => { const t0 = o.t || 0, lt = t - t0; if (lt < 0 || (o.dur && lt > o.dur)) return ''; const r = U.rng('fr' + (o.seed || 1)), w = o.w || 220, h = o.h || 160, n = o.n || Math.max(4, Math.round(w / 45)), k = o.k != null ? o.k : 1; let glow = '', fl = '', core = '';
      glow = `<ellipse cx="${f1(o.x)}" cy="${f1(o.y - h * 0.3)}" rx="${f1(w * 0.9)}" ry="${f1(h * 1.1)}" fill="#ff7a2a" opacity="${f1((0.32 + Math.sin(lt * 13) * 0.05) * k)}" filter="url(#glowBig)"/>`;
      for (let i = 0; i < n; i++) { const x = o.x - w / 2 + (i + 0.5) * w / n + (r() - 0.5) * 12, hh = h * (0.55 + r() * 0.5) * (0.85 + 0.15 * Math.sin(lt * (9 + r() * 6) + i * 2)), ww = w / n * 0.9, sw = Math.sin(lt * 7 + i) * ww * 0.25;
        fl += `<path d="M${f1(x - ww / 2)} ${f1(o.y)} Q${f1(x - ww / 2)} ${f1(o.y - hh * 0.5)} ${f1(x + sw)} ${f1(o.y - hh)} Q${f1(x + ww / 2)} ${f1(o.y - hh * 0.5)} ${f1(x + ww / 2)} ${f1(o.y)} Z" fill="#ff6a1e" opacity="${f1(0.9 * k)}"/>`;
        core += `<path d="M${f1(x - ww / 4)} ${f1(o.y)} Q${f1(x - ww / 4)} ${f1(o.y - hh * 0.3)} ${f1(x + sw * 0.6)} ${f1(o.y - hh * 0.6)} Q${f1(x + ww / 4)} ${f1(o.y - hh * 0.3)} ${f1(x + ww / 4)} ${f1(o.y)} Z" fill="#ffd25a" opacity="${f1(0.95 * k)}"/>`; }
      return glow + `<g filter="url(#glowSmall)">${fl}${core}</g>`; },
    embers: (o, t) => { const t0 = o.t || 0, lt = t - t0; if (lt < 0 || lt > (o.dur || 1.6)) return ''; const r = U.rng('em' + (o.seed || 1)); let g = '';
      for (let i = 0; i < (o.n || 22); i++) { const d = r() * 0.4, tt = lt - d; if (tt < 0) continue; const vx = (r() - 0.5) * 520, vy = -260 - r() * 320, x = o.x + vx * tt, y = o.y + vy * tt + 700 * tt * tt, a = U.clamp(1 - tt / (0.8 + r() * 0.8));
        if (a <= 0) continue; const x2 = x - vx * 0.03, y2 = y - (vy + 1400 * tt) * 0.03;
        g += `<path d="M${f1(x)} ${f1(y)} L${f1(x2)} ${f1(y2)}" stroke="${r() < 0.5 ? '#ffb347' : '#ff7a2a'}" stroke-width="3.2" stroke-linecap="round" opacity="${f1(a)}"/>`; }
      return `<g filter="url(#glowSmall)">${g}</g>`; },
    // blackout / flicker (what-if-bunker 2026-12-09: lamps, windows, phones and the suit display go dark and come back).
    // o.mode: 'flicker' (stutters on/off for o.dur s, then o.end: 'dark' | 'on'), 'out' (snaps dark at o.t), 'in' (comes
    // back on at o.t); o.depth: how dark (0..1, default 0.82); o.color: the dark's tint. Drawn over the whole frame.
    blackout: (o, t) => { const t0 = o.t || 0, lt = t - t0, depth = o.depth != null ? o.depth : 0.82, mode = o.mode || 'flicker';
      let k = 0;
      if (mode === 'out') k = t0 <= 0 ? 1 : U.prog(lt, 0, 0.08);   // dark from the shot's first frame (owner 2026-12-09 draft: a bright frame flashed at every cut)
      else if (mode === 'in') k = 1 - U.prog(lt, 0, 0.25);
      else { const dur = o.dur || 1.2; if (lt >= dur) k = (o.end || 'dark') === 'dark' ? 1 : 0; else { const r = U.rng('bo' + Math.floor(lt * 14) + (o.seed || 0)); k = r() < 0.5 + 0.4 * lt / dur ? 1 : 0.15; } }
      if (k <= 0) return '';
      return `<rect x="-3000" y="-3000" width="8000" height="7000" fill="${o.color || '#05060c'}" opacity="${f1(k * depth * 100) / 100}"/>`; },
  };
  function fx(o, t, ctx) { const fn = FX[o.type]; if (!fn) return ''; if (o.t != null && t < o.t && !['impact', 'ripple', 'smoke', 'smokeReal', 'fireReal', 'embers'].includes(o.type)) return ''; if (o.until != null && t > o.until) return ''; return fn(o, t, ctx); }

  window.Props = { draw, held, world, fx, D, FX };
})();
