// Unbound character rig: retro caricature cartoon with bold ink outlines.
// A character is pure data (a "cast" entry) + a pose + an expression.
// drawActor() returns {svg, anchors}; anchors are world points (hands, head top, mouth)
// so props, speech bubbles and labels can attach to the actor.
(function () {
  const INK = '#1d1612';
  const D = Math.PI / 180;

  // ---------- default cast entry ----------
  const BASE = {
    skin: '#f2c49b', hair: '#2b211c', hairStyle: 'short', head: 'round', nose: 'button',
    eyeColor: '#1d1612', body: 'average', height: 1, outfit: 'tshirt',
    top: '#e05a3a', top2: '#ffffff', pants: '#34405a', shoes: '#2a2320',
    facialHair: null, hat: null, hatColor: '#3a2f2a', glasses: null, accessory: null,
    accent: '#ffd166', lashes: false, blush: false, age: 'adult',
  };

  // ---------- poses: joint angles in degrees ----------
  // 0 = limb hanging straight down, + = rotated toward the facing direction.
  // a1/a2 = upper/lower arm (lower is relative), l1/l2 = thigh/shin (shin bends back by l2).
  // b = back limb, f = front limb.
  const P = (o) => Object.assign({ lean: 0, tilt: 0, rot: 0, lift: 0,
    ba1: -10, ba2: 12, fa1: 10, fa2: 14, bl1: -5, bl2: 0, fl1: 5, fl2: 0 }, o);
  const POSES = {
    idle: P({}),
    stand: P({}),
    point: P({ fa1: 92, fa2: 0, ba1: -8 }),
    pointUp: P({ fa1: 125, fa2: 42, ba1: -8 }),
    shock: P({ lean: -6, ba1: -140, ba2: -25, fa1: 140, fa2: 25, bl1: -12, fl1: 12 }),
    celebrate: P({ ba1: -132, ba2: -32, fa1: 132, fa2: 32, bl1: -10, fl1: 10 }),
    think: P({ fa1: 25, fa2: 135, ba1: 40, ba2: 70, tilt: 8 }),
    sad: P({ lean: 10, tilt: 14, ba1: 2, fa1: 4, ba2: 4, fa2: 4 }),
    handMouth: P({ fa1: 120, fa2: 150, ba1: 6, ba2: 12, tilt: 4, lean: -4 }),   // (2026-12-09: was fa1 96/fa2 138, the hand stopped at the chin)   // a hand clapped over the mouth (bunker c07 "you press your hand over your mouth")
    earPress: P({ fa1: 96, fa2: 28, ba1: 10, ba2: 20, lean: 20, tilt: 30, bl1: -14, fl1: 10 }),   // leaning in, head tipped against a door, a palm flat on it (bunker c07 "you press your ear to it")
    facepalm: P({ fa1: 45, fa2: 140, tilt: 12, lean: 6 }),
    power: P({ ba1: -105, ba2: -10, fa1: 105, fa2: 10, bl1: -14, fl1: 14 }),
    shrug: P({ ba1: -35, ba2: -95, fa1: 35, fa2: 95, tilt: -6 }),
    sit: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, ba1: 30, ba2: 40, fa1: 34, fa2: 40 }),
    sitThink: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 25, fa2: 140, ba1: 30, ba2: 40, tilt: 8 }),
    sitDoze: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, ba1: 26, ba2: 30, fa1: 28, fa2: 30, tilt: 18, lean: 7 }),   // what-if-bunker c05: dozing off in a chair, head drooped
    sitTalk: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 58, fa2: 64, ba1: 30, ba2: 40 }),   // seated, explaining with the front hand (2026-12-09: talk stood people up off their seat)
    crouch: P({ bl1: 50, bl2: 95, fl1: 40, fl2: 85, lean: 18, ba1: 40, fa1: 50, ba2: 30, fa2: 30 }),
    scared: P({ bl1: 30, bl2: 50, fl1: 22, fl2: 45, lean: -10, ba1: 115, ba2: 70, fa1: 125, fa2: 65 }),
    hands_hips: P({ ba1: -40, ba2: 100, fa1: 40, fa2: -100 }),
    arms_crossed: P({ ba1: 20, ba2: 100, fa1: 25, fa2: 95 }),
    reach: P({ fa1: 80, fa2: -5, ba1: 60, ba2: 0, lean: 14 }),
    cupFace: P({ fa1: 74, fa2: 46, ba1: 62, ba2: 58, lean: 8, tilt: 6 }),   // both hands on someone's face: elbows bent, the two arms at different angles so both hands show (2026-12-13 draft 2: the straight 140/132 read as one stiff arm)
    hold: P({ fa1: 40, fa2: 60 }),
    hug: P({ fa1: 62, fa2: 78, ba1: 56, ba2: 82, lean: 10, tilt: 8 }),
    held: P({ fa1: 108, fa2: 62, ba1: 98, ba2: 72, bl1: 34, bl2: 64, fl1: 46, fl2: 72, lift: 110, lean: 8, tilt: 6 }),   // what-if-weakest 2026-12-13 draft 2 ("He picks her up"): a small kid picked up in a hug, feet off the ground, arms round their neck, knees tucked   // what-if-smarter 2026-12-10 c03: both arms forward and round someone at chest height (contact: chest)
    sitFloor: P({ bl1: 88, bl2: 4, fl1: 82, fl2: 10, lift: -150, lean: -4, ba1: 20, ba2: 30, fa1: 40, fa2: 50 }),   // what-if-bunker 2026-12-09 c06: sitting on the floor, legs out in front
    kneel: P({ bl1: 0, bl2: -90, fl1: 80, fl2: 80, lift: -80, lean: 10, ba1: 30, ba2: 40, fa1: 28, fa2: 48 }),   // c06: down on one knee beside someone, arms round them
    read: P({ fa1: 28, fa2: 112, ba1: 22, ba2: 104, tilt: 8 }),   // what-if-bunker 2026-12-09 c06: both hands up, a book held open in front of the face
    phone: P({ fa1: 30, fa2: 125, tilt: 10 }),
    punch: P({ fa1: 90, fa2: 0, ba1: 20, ba2: 110, lean: 14, bl1: -18, fl1: 22 }),
    // trip (owner 2026-12-07, the bully's trip): leaning back, arms crossed, the front leg shot out straight at shin height
    trip: P({ lean: -9, ba1: 20, ba2: 100, fa1: 25, fa2: 95, bl1: -6, bl2: 4, fl1: 62, fl2: 0 }),
    // gate 3 builds (owner 2026-12-08: the narrated actions must be shown)
    give: P({ fa1: 74, fa2: -8, ba1: -6, lean: 7 }),                                        // hands something across (napkins)
    carry: P({ fa1: 52, fa2: 42, ba1: 48, ba2: 44 }),                                       // both hands out in front (a tray)
    catch: P({ fa1: 118, fa2: 18, ba1: 108, ba2: 24, lean: -9, bl1: -18, fl1: 20 }),        // braced, both hands up and forward
    push: P({ fa1: 86, fa2: 2, ba1: 80, ba2: 6, lean: 18, bl1: -26, fl1: 14 }),             // both arms straight out, leaning in
    shove: P({ fa1: 90, fa2: 0, ba1: 10, ba2: 30, lean: 14, bl1: -20, fl1: 16 }),           // one arm straight out
    lean: P({ fa1: 64, fa2: 66, ba1: -4, ba2: 10, lean: 13, tilt: 5, bl1: -16, fl1: 10 }),  // forearm resting on something beside them
    sneeze: 'sneeze',
    lookUpHigh: P({ tilt: -34, lean: -7, ba1: -4, fa1: 8 }),   // head thrown back to something far overhead (bunker c07: Mum up above; lookUp read as level in a close-up)
    lookUp: P({ tilt: -16, ba1: -4, fa1: 6, lean: -3 }),   // head tipped back, gazing up at someone above (c01 board: Dad at the ladder foot)
    tickOff: P({ fa1: 34, fa2: 74, ba1: 46, ba2: 80, tilt: 12 }),   // standing, ticking a box on a clipboard (hold the clipboard, holdBack a marker)
    jot: 'jot',   // seated, writing in a small notebook held at the chest: front hand holds it open, back hand scribbles with a pen (bunker c05 "he writes in a notebook")
    write: 'write',   // c02: writing on a wall at head height, seen from behind (front arm up, small scribbles)
    pushup: 'pushup',   // c02 routine: face down, body straight, arms pressing up and down off the floor
    tow: 'tow', towed: 'towed',   // what-if-bunker 2026-12-09 ("He drags you home"): running, back arm stretched behind holding / front arm pulled ahead
    hang: P({ fa1: 168, fa2: 0, ba1: -168, ba2: 0, bl1: -4, bl2: 18, fl1: 8, fl2: 22, lift: 250 }),   // what-if-weakest 2026-12-13: hanging from a pull-up bar, both arms straight up (feet lifted off the floor, hands wide on the bar)
    pockets: P({ ba1: 16, ba2: 58, fa1: 20, fa2: 62, tilt: 3, armsBack: true }),   // what-if-weakest 2026-12-13 draft 2: both hands in the hoodie's front pocket (forearms bent in to the belly, drawn behind the body so the hands are hidden)
    handsBehind: P({ ba1: 24, ba2: 30, fa1: -16, fa2: -70, tilt: 4, armsBack: true }),   /* 2026-12-13: both forearms fold in to the middle of the back (the far arm folding outward stuck out sideways in 3/4 view) */   // armsBack: both arms drawn behind the body   // what-if-weakest 2026-12-13: both hands tucked behind the back (hiding them)
    climb: 'climb', ride: 'ride',   // what-if-bunker 2026-12-09: up a ladder (side-on, hands on the rungs above); a kid pedalling a bike
    holdUp: 'holdUp',   // owner 2026-12-13 yes ("make the pose and show me"): holding something heavy overhead - a roof, a beam - arms up, elbows bent, knees bent, straining
    strain: 'strain',   // heaving at something too heavy (owner 2026-12-07: 'reach' read as pointing at air)
    lie: P({ rot: -90, ba1: 5, fa1: 10 }),
    fall: P({ rot: -40, ba1: -150, fa1: 160, bl1: -30, fl1: 40, fl2: 40 }),
    // forward fall (a trip): pitches over the way they face, hands out to break it, then lies face down
    fallFwd: P({ rot: 52, fa1: 112, fa2: 8, ba1: 96, ba2: 14, bl1: -48, bl2: 70, fl1: 8, fl2: 22 }),
    lieFwd: P({ rot: 88, fa1: 160, fa2: 6, ba1: 146, ba2: 10, bl1: -6, bl2: 24, fl1: 4, fl2: 0 }),
    fly: P({ rot: 72, fa1: 175, fa2: 0, ba1: 20, bl1: -5, fl1: 10, fl2: 30, lift: 120 }),
    // crush 2026-12-13 (gate 3, sheet 2): the narrated actions of what-if-crush-feels-everything
    ouchFoot: P({ bl1: -30, bl2: 78, fl1: 2, lean: -5, tilt: 12, ba1: -58, ba2: 26, fa1: 64, fa2: 30 }),   // just trodden on something sharp: the back foot snatched up behind, arms flung out for balance
    eat: P({ fa1: 108, fa2: 148, ba1: 30, ba2: 72, tilt: 4 }),   // front hand up at the mouth (a crisp), back hand holding the bag at the waist
    pinch: P({ fa1: 12, fa2: -88, ba1: 8, ba2: 74, backFront: 1, tilt: 16, lean: 4 }),   // looking down, the front hand pinching the back of the other hand in front of the belly
    handEar: P({ fa1: 150, fa2: 160, ba1: 6, ba2: 12, tilt: -6, lean: -3 }),   // a hand slapped over the ear
    flick: P({ fa1: 104, fa2: -12, ba1: -6, ba2: 14, lean: 8 }),   // the front arm out at head height: a flick at someone's ear (contact: head)
    blowHand: P({ fa1: 96, fa2: 128, ba1: -6, ba2: 12, tilt: 6, lean: 3 }),   // the front hand up just in front of the mouth, blowing on the fingers
    handChest: P({ fa1: 12, fa2: -162, ba1: -6, ba2: 12, tilt: 6 }),   // a palm flat on the chest
    plunge: P({ lean: 62, tilt: 26, fa1: 62, fa2: 8, ba1: 56, ba2: 10, bl1: -6, fl1: 12, fl2: 8 }),   // bent over a sink, both hands on the rim, face down in the water
    gasp: P({ lean: -6, tilt: -16, fa1: 34, fa2: 18, ba1: 30, ba2: 20, bl1: -8, fl1: 8 }),   // jerked upright, head back, hands still low at the rim
    sitLookDown: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 40, fa2: 62, ba1: 30, ba2: 60, lean: 5, tilt: 22 }),   // seated: looks at the thing in the hand before him (2026-12-19)
    sitPinch: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 12, fa2: -88, ba1: 8, ba2: 74, backFront: 1, tilt: 16, lean: 4 }),   // seated: pinching the back of his own hand under the desk
    sitChest: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 12, fa2: -162, ba1: 30, ba2: 40, tilt: 6 }),   // seated: a palm flat on the chest
    // crush 2026-12-13 (sheet 3): seated knee grab (bent over, both hands on the front knee: "bang your knee", "grabs her knee"),
    // seated desk grip (both hands forward on the desk edge, leaning back, dizzy), floor-sit holding a hand out to the side
    sitKnee: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 36, fa2: -22, ba1: 32, ba2: -18, backFront: 1, lean: 24, tilt: 16 }),
    sitGrip: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 22, ba1: 46, ba2: 26, lean: -8, tilt: -10 }),
    sitReach: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 84, fa2: -4, ba1: 24, ba2: 12, lean: 10, tilt: -4 }),   // crush 2026-12-14: seated, one arm straight out at shoulder height (grabbing a standing person's sleeve)
    sitFloorLookDown: P({ bl1: 88, bl2: 4, fl1: 82, fl2: 10, lift: -150, lean: 6, tilt: 22, ba1: 26, ba2: 64, fa1: 30, fa2: 60 }),   // crush 2026-12-14: sat on the floor, head tipped down at the hands in her lap
    sitFloorHold: P({ bl1: 88, bl2: 4, fl1: 82, fl2: 10, lift: -150, lean: -4, ba1: 20, ba2: 30, fa1: 58, fa2: -6, tilt: 4 }),
    sitBlow: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 96, fa2: 128, ba1: 30, ba2: 40, tilt: 6, lean: 3 }),   // seated: blowing on the fingers
    // crush 2026-12-14 (c04 art room; built once, generic): seated versions of lean / shrug / drawing at a table / head down on the table
    sitLean: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 54, fa2: 44, ba1: 30, ba2: 40, lean: 16, tilt: 9 }),   // seated: leaning over to the person beside them (to whisper)
    sitShrug: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, ba1: -35, ba2: -95, fa1: 35, fa2: 95, tilt: -6 }),   // seated: a shrug, palms up
    sitWrite: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 56, fa2: 26, ba1: 44, ba2: 30, lean: 7, tilt: 14 }),   // seated: drawing / writing on the table in front (hold a pencil)
    sitHeadDown: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 80, fa2: 70, ba1: 70, ba2: 70, lean: 52, tilt: 44 }),   // seated: arms folded forward on the table, head down on them
    // what-if-trained-secret 2026-12-16 (generic): strength, care and hands
    handshake: P({ fa1: 62, fa2: 14, ba1: -4, ba2: 10, lean: 6 }),   // a hand held out low to be shaken (contact: hand)
    patShoulder: P({ fa1: 84, fa2: 6, ba1: -4, ba2: 8, lean: 5 }),   // two careful pats on a shoulder, arm's length kept (contact: shoulder)
    holdEgg: P({ fa1: 50, fa2: 58, ba1: 4, ba2: 12, tilt: 12, lean: 3 }),   // one small thing held up before the chest in the fingertips, looking at it
    holdSide: P({ fa1: 24, fa2: 84, ba1: -2, ba2: 10, lean: 7, tilt: 5 }),   // a hand pressed on the ribs: it hurts there
    shush: P({ fa1: 100, fa2: 136, ba1: -4, ba2: 10, tilt: 3, lean: 2 }),   // a finger on the lips: tell no one
    elbowDoor: 'elbowDoor',   // pushes a door shut with the elbow, the hands kept up and away from it
    twistCap: 'twistCap',   // turns the cap of the bottle in the other hand, shaking with effort
    glovesOff: 'glovesOff',   // pulls the glove off one hand with the other
    pushupFingers: 'pushupFingers',   // quick push-ups on the fingertips
    // what-if-scariest-girl 2026-12-17 (generic; the hands are placed in kit3d/poses.js): somebody by the collar, waking up in another body, small comedy
    collarGrab: P({ fa1: 88, fa2: 12, ba1: -6, ba2: 14, lean: 7, tilt: -8 }),   // a fist in somebody's collar (contact: collar)
    collarHeld: P({ fa1: 20, fa2: 120, ba1: 18, ba2: 118, lean: -7, tilt: -8 }),   // held by the collar: up on the toes, both palms up, trembling
    collarLook: P({ fa1: 88, fa2: 12, ba1: 42, ba2: 68, tilt: 12, lean: 4 }),   // one fist in his collar, the other hand held up and looked at
    collarPinch: P({ fa1: 88, fa2: 12, ba1: 70, ba2: 120, tilt: 4, lean: 4 }),   // one fist in his collar, the other hand pinches the own cheek
    collarChest: P({ fa1: 88, fa2: 12, ba1: 12, ba2: -162, tilt: 4, lean: 4 }),   // one fist in his collar, the other palm over the own heart
    collarThroat: P({ fa1: 88, fa2: 12, ba1: 12, ba2: -162, tilt: 2, lean: 2 }),   // one fist in his collar, the other hand at the own throat
    thankBow: P({ fa1: 60, fa2: 70, ba1: 60, ba2: 70, tilt: 18, lean: 30 }),   // folded hands, a deep grateful bow
    phoneTalk: P({ fa1: 60, fa2: 140, ba1: 6, ba2: 14, tilt: 3 }),   // standing with the phone at the ear (the recorded move held it at the chest, 2026-12-17)
    phoneHem: P({ fa1: 60, fa2: 140, ba1: 24, ba2: 60, tilt: 14, lean: 3 }),   // the phone at the ear, the other hand lifts the hem of the top, looking down
    pinchCheek: P({ fa1: 70, fa2: 120, ba1: -4, ba2: 10, tilt: 4 }),   // pinching the own cheek, a little tug twice a second
    patDown: P({ fa1: 30, fa2: 70, ba1: 24, ba2: 60, tilt: 17, lean: 4 }),   // both hands check the own arms, then the waist
    ceilingFreeze: P({ fa1: 40, fa2: 60, ba1: 38, ba2: 58, tilt: -24, lean: -3 }),   // hands stopped in mid-air, eyes on the ceiling
    pointDown: P({ fa1: 34, fa2: 46, ba1: 6, ba2: 10, tilt: 24, lean: 4 }),   // points at something low before him (2026-12-21)
    lookDown: P({ fa1: 8, fa2: 12, ba1: 6, ba2: 10, tilt: 46, lean: 4 }),   // standing: head bowed, looks at the ground (2026-12-19)
    lookHands: P({ fa1: 44, fa2: 70, ba1: 42, ba2: 68, tilt: 15, lean: 2 }),   // both hands held up before the own face, turned a little
    hemLift: P({ fa1: 14, fa2: 50, ba1: -4, ba2: 10, tilt: 22, lean: 5 }),   // two fingers at the shirt's hem, looking down
    flinch: P({ fa1: 60, fa2: 100, ba1: 54, ba2: 96, lean: -11, tilt: 8, bl1: -8, fl1: 10 }),   // jerks back, arms up before the chest, stays small
    slump: P({ fa1: 12, fa2: 6, ba1: 10, ba2: 6, lean: 17, tilt: 13 }),   // a terrible posture: shoulders forward, arms hanging
    writeArm: P({ fa1: 40, fa2: 74, ba1: 36, ba2: 78, tilt: 18, lean: 4 }),   // writing on the own forearm
    saladShield: P({ fa1: 66, fa2: 70, ba1: 64, ba2: 70, tilt: 8, lean: 6 }),   // hiding behind something held up before the face
    panting: P({ fa1: 30, fa2: 8, ba1: 28, ba2: 8, lean: 40, tilt: -14, fl1: 14, fl2: 24, bl1: 6, bl2: 22 }),   // bent over, hands on the knees, out of breath
    sleepShoulder: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 30, fa2: 40, ba1: 28, ba2: 40, lean: 4, tilt: 10 }),   // asleep sitting up, the head fallen sideways on the neighbour's shoulder
    // what-if-crush-secret-villain 2026-12-20 (generic; the hands are placed in kit3d/poses.js)
    holdHead: P({ fa1: 150, fa2: 146, ba1: 146, ba2: 146, tilt: 10 }),   // both hands on the sides of the own head: it is too much (2026-12-21)
    knockHead: P({ fa1: 150, fa2: 150, ba1: 6, ba2: 12, tilt: -4 }),   // knocks on the own head: 'still empty' (2026-12-20)
    tieApron: P({ ba1: -24, ba2: -60, fa1: -24, fa2: -60, tilt: 7, lean: 4 }),   // both hands tie a bow behind the own back
    pinBadge: P({ fa1: 70, fa2: 30, ba1: 2, ba2: 12, lean: 5, tilt: 12 }),   // takes something off the own chest and pins it on somebody's (contact: chest)
    shakeHands: P({ fa1: 46, fa2: 66, ba1: 44, ba2: 64, tilt: 16, lean: 3 }),   // shakes the own two hands hard, like a remote that does not work
    wristsOut: P({ fa1: 62, fa2: 22, ba1: 62, ba2: 22, tilt: 9, lean: 4 }),   // both wrists held out together: take me
    skidBack: P({ lean: 20, tilt: -10, fa1: 70, fa2: 26, ba1: 62, ba2: 30, fl1: 34, fl2: 20, bl1: -30, bl2: 12 }),   // pushed backwards on both feet, braced low against it
    radioTalk: P({ fa1: 70, fa2: 120, ba1: -4, ba2: 10, tilt: 4 }),   // speaks into a hand radio held before the mouth
    limp: P({ ba1: 6, ba2: 10, fa1: -14, fa2: 6, bl1: 52, bl2: 62, fl1: 44, fl2: 58, tilt: -16 }),   // carried in somebody's arms (carryPerson): knees over one arm, one hand hangs
    heldBadge: P({ fa1: 110, fa2: 40, ba1: 104, ba2: 44, bl1: -10, bl2: 34, fl1: 20, fl2: 30, tilt: -8 }),   // held up in the air by the chest (liftByBadge): legs dangle, both hands at the fist that holds him
    leanBack: P({ lean: -25, tilt: 18, fl1: 50, fl2: 14, bl1: 30, bl2: 4, fa1: 14, fa2: 24, ba1: 10, ba2: 22 }),   // the back pressed against somebody behind, heels dug in
    surrender: P({ fa1: 110, fa2: 60, ba1: 110, ba2: 60, tilt: 3 }),   // both hands up beside the head
    lookBack: P({}),   // looks over the own shoulder
    pullHood: P({ fa1: 150, fa2: 146, ba1: 146, ba2: 146 }),
    holdOut: P({ fa1: 92, fa2: 88, ba1: 90, ba2: 90 }),   // both hands held straight out in front (3D: kit3d/poses.js holdOut)   // both hands pull the hood up over the head (3D: kit3d/poses.js)
    gavelHit: P({ fa1: 58, fa2: 34, ba1: -4, ba2: 10, tilt: 6, lean: 4 }),   // brings a judge's hammer down on its block
    closeFile: P({ fa1: 46, fa2: 40, ba1: 10, ba2: 30, tilt: 16, lean: 9 }),   // one hand shuts a folder on the table
    holdHands: P({ fa1: 56, fa2: 20, ba1: -2, ba2: 8, tilt: 6, lean: 3 }),   // takes somebody's hand and keeps it (contact: hand)
    thumbsUp: P({ fa1: 58, fa2: 40, ba1: -4, ba2: 10, lean: 3, tilt: -3 }),   // an arm out with the thumb up
    almostHug: P({ fa1: 70, fa2: 10, ba1: 66, ba2: 10, lean: 7 }),   // both arms come up for a hug, stop, and come down again
    punchShoulder: P({ fa1: 84, fa2: 6, ba1: 10, ba2: 60, lean: 6 }),   // a friendly punch on the shoulder (contact: shoulder)
    chairGive: P({ fa1: 40, fa2: 20, ba1: 38, ba2: 20, lean: 12, tilt: -6 }),   // both hands on the back of a chair held out for somebody
    trombone: P({ fa1: 70, fa2: 40, ba1: 60, ba2: 110, tilt: -6, lean: -4 }),   // playing the trombone, the slide goes out and in
    sitBite: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 60, fa2: 100, ba1: 54, ba2: 96, lean: -13, tilt: 6 }),   // food stopped half way to the mouth
    sitWaveHigh: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 140, fa2: 176, ba1: 28, ba2: 40 }),
    sitWave: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 128, fa2: 168, ba1: 28, ba2: 40 }),   // sitting, one hand up and waving
    sitFlinch: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 60, fa2: 100, ba1: 54, ba2: 96, lean: -13, tilt: 6 }),   // sitting, jerks back against the chair, arms up before the chest
    sitTremble: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 24, fa2: 50, ba1: 22, ba2: 50, tilt: 14, lean: 6 }),   // sitting, the hands in the lap are shaking
    sitPhone: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 60, fa2: 140, ba1: 24, ba2: 44, tilt: 3 }),   // sitting with a phone at the ear
    pinned: P({ rot: -90, fa1: 92, fa2: 10, ba1: 150, ba2: 10, fl1: 34, fl2: 62, bl1: 2, bl2: 6, tilt: 10 }),   // on his back, one arm caught out to the side under something, the other up (holding a phone)
    slideOut: P({ rot: -90, fa1: 120, fa2: 10, ba1: 150, ba2: 10, fl1: 10, fl2: 16, bl1: 4, bl2: 8, tilt: 6 }),   // on his back, pulled along by one arm (give him a path)
    reachWrist: P({ bl1: 0, bl2: -90, fl1: 80, fl2: 80, lift: -80, lean: 22, tilt: 14, fa1: 46, fa2: 6, ba1: 16, ba2: 50 }),   // down on one knee, one hand going carefully round the wrist of someone on the ground (contact: wrist)
    // what-if-drunk-crush-taxi 2026-12-19: people in a car. The 3D body is in kit3d/poses.js (BODY); these are the drawing's angles
    leanSeats: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 62, fa2: 20, ba1: 58, ba2: 22, lean: 24, tilt: -10 }), tapShoulder: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 20, fa2: 150, ba1: 58, ba2: 22, lean: 36, tilt: -8 }), patHead: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 96, fa2: 10, ba1: 40, ba2: 30, lean: 20, tilt: -6 }), holdSeat: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 70, fa2: 10, ba1: 30, ba2: 60, lean: 26, tilt: 12 }),
    swerve: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 70, fa2: 10, ba1: 66, ba2: 12, lean: -4 }), brakeHard: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 78, fa2: 2, ba1: 76, ba2: 4, lean: 12, tilt: 12 }), carBump: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 60, fa2: 40, ba1: 56, ba2: 40 }), turnBack: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 40, ba1: 40, ba2: 40 }), scootOver: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 20, fa2: 20, ba1: 20, ba2: 20 }),
    leanOut: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 40, fa2: 60, ba1: 30, ba2: 50, lean: 8 }), tenFingers: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 110, ba1: 46, ba2: 110 }), oneFinger: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 110, ba1: 24, ba2: 50 }), pullBelt: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 40, fa2: 50, ba1: 24, ba2: 50 }), missBuckle: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 30, fa2: 40, ba1: 24, ba2: 50, tilt: 14 }),
    leanAcross: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 20, ba1: 30, ba2: 40, lean: 16 }), almostKiss: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 24, fa2: 50, ba1: 24, ba2: 50, lean: 14 }), kiss: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 60, ba1: 24, ba2: 50, lean: 16 }), armAcross: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 80, fa2: 6, ba1: 24, ba2: 50 }), handSleeve: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 50, fa2: 20, ba1: 24, ba2: 50 }),
    sitNod: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 30, fa2: 45, ba1: 28, ba2: 45, tilt: 10 }), sitPoint: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 86, fa2: 4, ba1: 24, ba2: 50, lean: 4 }), fixHair: P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 120, fa2: 60, ba1: 24, ba2: 50 }), coverFace: P({ fa1: 60, fa2: 100, ba1: 56, ba2: 100, tilt: 14 }), bendLook: P({ fa1: 30, fa2: 16, ba1: 26, ba2: 20, lean: 36, tilt: -26, fl1: 6, fl2: 12, bl1: -2, bl2: 14 }), leanWindow: P({ fa1: 60, fa2: 40, ba1: 56, ba2: 44, lean: 38, tilt: -24, fl1: 4, fl2: 10, bl1: -4, bl2: 10 }), yawn: P({ fa1: 64, fa2: 110, ba1: 150, ba2: 20, lean: -6, tilt: -12 }),
    windowHang: P({ fa1: 110, fa2: 20, ba1: 100, ba2: 20, lean: 78, tilt: -50 }), windowFall: P({ fa1: 130, fa2: 10, ba1: 120, ba2: 10, lean: 80, tilt: -30 }),
    brushTeeth: 'brushTeeth', hop: 'hop', fanMouth: 'fanMouth', rubHand: 'rubHand', paint: 'paint', sitPaint: 'sitPaint', wipeFace: 'wipeFace', breathe: 'breathe', sitBreathe: 'sitBreathe', clap: 'clap', sitPlay: 'sitPlay', sing: 'sing', sitFloorBreathe: 'sitFloorBreathe', sitFloorNod: 'sitFloorNod', sitClap: 'sitClap',
    // animated poses are computed from t below
    walk: 'walk', run: 'run', wave: 'wave', talk: 'talkhands', jump: 'jump', type: 'type',
    float: 'float', laugh: 'laugh', nod: 'nod', headShake: 'headShake', dressOn: 'dressOn', shiver: 'shiver', tremble: 'tremble', dance: 'dance', cry: 'cry', sneak: 'sneak',
  };

  // gestures cycled by auto acting (talk = explaining hands; idle = a rest between gestures)
  // Owner (test-voices): no unmotivated hands. A listener stays calm (breathing + weight shifts; arms crossed if angry);
  // only someone who is talking gets explaining hands. No pointing or hand-to-head here: those must be directed.
  const AUTO_ACT = ['talk', 'talk', 'shrug', 'idle', 'talk', 'hands_hips', 'talk', 'idle'];
  const AUTO_LISTEN = ['idle'], AUTO_LISTEN_CROSS = ['idle', 'arms_crossed', 'arms_crossed', 'idle'];

  function animatedPose(name, t, speed = 1) {
    const s = Math.sin, c = Math.cos; const w = t * speed;
    switch (name) {
      case 'walk': { const p = w * 2 * Math.PI * 1.0; return P({ bl1: -24 * s(p), fl1: 24 * s(p), bl2: Math.max(0, -30 * c(p)), fl2: Math.max(0, 30 * c(p)) + 2, ba1: 22 * s(p), fa1: -22 * s(p), ba2: 15, fa2: 15, lean: 4, bob: Math.abs(c(p)) * 6 }); }
      case 'run': { const p = w * 2 * Math.PI * 1.8; return P({ bl1: -45 * s(p) + 10, fl1: 45 * s(p) + 10, bl2: 30 + 45 * Math.max(0, s(p + 1.4)), fl2: 30 + 45 * Math.max(0, -s(p + 1.4)), ba1: 55 * s(p), fa1: -55 * s(p), ba2: 85, fa2: 85, lean: 16, bob: Math.abs(c(p)) * 14 }); }
      case 'tow': { const p = w * 2 * Math.PI * 1.8; return P({ bl1: -45 * s(p) + 10, fl1: 45 * s(p) + 10, bl2: 30 + 45 * Math.max(0, s(p + 1.4)), fl2: 30 + 45 * Math.max(0, -s(p + 1.4)), ba1: -72 + 4 * s(p), ba2: -6, fa1: -55 * s(p), fa2: 85, lean: 18, bob: Math.abs(c(p)) * 14 }); }
      case 'towed': { const p = w * 2 * Math.PI * 1.8; return P({ bl1: -40 * s(p) + 6, fl1: 40 * s(p) + 6, bl2: 30 + 40 * Math.max(0, s(p + 1.4)), fl2: 30 + 40 * Math.max(0, -s(p + 1.4)), fa1: 78 + 4 * s(p), fa2: -4, ba1: 50 * s(p), ba2: 85, lean: 4, bob: Math.abs(c(p)) * 12 }); }
      case 'pushup': { const k = (s(w * 2 * Math.PI * 0.6) + 1) / 2, r = 66 + 8 * (1 - k); return P({ rot: r, fa1: r, fa2: 60 * (1 - k), ba1: r, ba2: 60 * (1 - k), bl1: 0, bl2: 0, fl1: 0, fl2: 0, tilt: -14 }); }
      case 'elbowDoor': { const k = U.e('inout', Math.min(1, w / 0.7)); return P({ fa1: 58 + 34 * k, fa2: 118, ba1: 20, ba2: 112, lean: -3 + 13 * k, tilt: 4, bl1: -14 * k, fl1: 12 * k, fl2: 8 * k }); }
      case 'twistCap': return P({ fa1: 40, fa2: 76, ba1: 48, ba2: 84, tilt: 14, lean: 5 + 2 * Math.max(0, Math.sin(t * 3.1)) });
      case 'glovesOff': return P({ fa1: 38, fa2: 70, ba1: 34, ba2: 66, tilt: 15, lean: 3 });
      case 'pushupFingers': { const k = (s(w * 2 * Math.PI * 1.25) + 1) / 2, r = 66 + 8 * (1 - k); return P({ rot: r, fa1: r, fa2: 60 * (1 - k), ba1: r, ba2: 60 * (1 - k), bl1: 0, bl2: 0, fl1: 0, fl2: 0, tilt: -14 }); }
      case 'jot': { const q = w * 2 * Math.PI * 2.4; return P({ fa1: 34, fa2: 74, ba1: 46 + 5 * s(q), ba2: 80 + 9 * s(q * 1.6), tilt: 12, lean: 4, bl1: 88, bl2: 88, fl1: 84, fl2: 84 }); }
      case 'write': { const q = w * 2 * Math.PI * 2.2; return P({ fa1: 166 + 6 * s(q), fa2: 6 + 8 * s(q * 1.7), ba1: 8, ba2: 10, backFront: 1, tilt: -6, lean: 2 }); }
      case 'sneak': { const p = w * 2 * Math.PI * 0.7; return P({ bl1: 20 - 25 * s(p), fl1: 20 + 25 * s(p), bl2: 60, fl2: 60, ba1: 60, ba2: 70, fa1: 70, fa2: 60, lean: 20, bob: Math.abs(c(p)) * 5 }); }
      case 'wave': return P({ fa1: 120, fa2: 45 + 25 * s(w * 12), ba1: -8 });
      case 'talkhands': return P({ fa1: 45 + 18 * s(w * 3.1), fa2: 60 + 20 * s(w * 4.3), ba1: 20 + 10 * s(w * 2.6 + 1), ba2: 50 + 15 * s(w * 3.7) });
      case 'jump': { const ph = (w * 1.3) % 1; const h = Math.max(0, s(ph * Math.PI)); return P({ ba1: -125 * h - 10, ba2: -30 * h, fa1: 125 * h + 10, fa2: 30 * h, bl1: 20 - 20 * h, bl2: 40 * (1 - h), fl1: 20 - 20 * h, fl2: 40 * (1 - h), lift: h * 70 }); }
      case 'type': return P({ fa1: 55, fa2: 55 + 8 * s(w * 22), ba1: 50, ba2: 60 + 8 * s(w * 19 + 1), lean: 8, tilt: 6, bl1: 88, bl2: 88, fl1: 84, fl2: 84 });
      case 'float': return P({ ba1: -60, fa1: 60, bl1: -8 + 6 * s(w * 2), fl1: 10 + 6 * s(w * 2 + 1), bl2: 20, fl2: 25, lift: 40 + 14 * s(w * 1.6), tilt: 4 * s(w) });
      // owner 2026-12-07 laugh: the 2.2 Hz, +-6 deg rock read as pops on the QA scan; a slower, smaller rock + shoulder bob
      case 'laugh': return P({ lean: -7 + 3.5 * s(w * 8.5), ba1: 40, ba2: 90, fa1: 45, fa2: 90, tilt: -9, bob: Math.abs(s(w * 8.5)) * 2.5 });
      // knees bent, leaning in, both hands down on the load, a small fast tremble (kept small: QA pop scan)
      // holdUp: both hands just above the head (elbows bent out), knees bent in a wide brace, a small fast tremble under the weight
      case 'holdUp': return P({ fa1: 132 + 1.5 * s(w * 26), fa2: 44, ba1: -132 - 1.5 * s(w * 26), ba2: -44, bl1: -24, bl2: 44, fl1: 26, fl2: 46, lean: 2, tilt: -6, bob: Math.abs(s(w * 26)) * 1.4 });
      case 'strain': return P({ lean: 24 + 1.2 * s(w * 26), ba1: 38, ba2: 22, fa1: 46, fa2: 18, bl1: 34, bl2: 58, fl1: 30, fl2: 52, tilt: -4, bob: Math.abs(s(w * 26)) * 1.2 });
      // fake sneeze: a 1.2 s cycle - head back on the in-breath (hand rising), then a sharp snap forward, hand at the nose
      case 'sneeze': { const ph = (w / 1.2) % 1; const up = ph < 0.6 ? U.e('inout', ph / 0.6) : 0; const snap = ph >= 0.6 ? Math.max(0, 1 - (ph - 0.6) / 0.4) : 0;
        return P({ tilt: -10 * up + 16 * snap, lean: -5 * up + 12 * snap, fa1: 30 + 22 * (up + snap), fa2: 100 + 30 * (up + snap), ba1: -8, bob: 3 * snap }); }
      // owner 2026-12-11 ("his hand shakes so why shake the whole frame"): only the hand trembles, held out over the desk; body still
      case 'tremble': return P({ fa1: 48, fa2: 38 + 9 * s(w * 47), ba1: 18, ba2: 30 });
      // nod / headShake (2026-12-13, what-if-weakest c08/c10 "you just nod", "you shake your head"): only the head moves, body calm.
      // nod: two dips a second, chin down then back. headShake: the head turns side to side (narrows + slides), ~2.2 a second.
      case 'nod': return P({ tilt: 4 + 13 * Math.max(0, s(w * 2 * Math.PI * 1.6)), ba1: -8, fa1: 8 });
      case 'headShake': { const q = s(w * 2 * Math.PI * 2.2); return P({ tilt: 5, hdx: 4 * q, hsx: (q >= 0 ? 1 : -1) * (0.72 + 0.28 * Math.abs(q)), ba1: -8, fa1: 8 }); }   // the face turns to one side, then the other
      // dressOn (2026-12-13, what-if-weakest c05 "Mum puts her nurse's uniform on"): hands overhead holding the hem, pulling it down
      // over the body to the hips in 0.9 s, a tug at the hem, then a short rest; 1.6 s cycle (use for one pull, outfit swaps mid-pull).
      case 'dressOn': { const ph = (w / 1.6) % 1, k = U.e('inout', Math.min(1, ph / 0.56)), tug = ph > 0.56 && ph < 0.75 ? Math.sin((ph - 0.56) / 0.19 * Math.PI) : 0;
        const bend = 150 * Math.sin(Math.PI * k);   // elbows fold at the middle so the hands slide down close to the body
        return P({ fa1: 172 - 166 * k, fa2: -6 + bend + 14 * k, ba1: 170 - 166 * k, ba2: -6 + bend + 14 * k, backFront: 1 - k, tilt: 4 + 6 * k, lean: 2 + 4 * tug, bob: 2 * tug }); }
      case 'shiver': return P({ ba1: 30, ba2: 120 + 12 * s(w * 53), fa1: 30, fa2: 120 + 12 * s(w * 47), lean: 3 * s(w * 40), bl1: -3, fl1: 3 });   // hands tremble visibly (crush 2026-12-14 owner sheet: the shake was too slight)
      case 'dance': { const p = w * 2 * Math.PI * 1.2; return P({ ba1: -120 + 40 * s(p), fa1: 120 + 40 * s(p + 2), bl1: 15 * s(p), fl1: -15 * s(p), lean: 8 * s(p), bob: Math.abs(s(p)) * 10 }); }
      // ladder climb (what-if-bunker): hands reach up to the rungs in turn, the opposite knee lifts to the next rung; 0.8 climbs/s
      case 'climb': { const p = w * 2 * Math.PI * 0.8, u = s(p); return P({ fa1: 172 + 12 * u, fa2: -4 - 6 * u, ba1: 172 - 12 * u, ba2: -4 + 6 * u, backFront: 1,
        fl1: 34 + 34 * Math.max(0, -u), fl2: 34 + 50 * Math.max(0, -u), bl1: 34 + 34 * Math.max(0, u), bl2: 34 + 50 * Math.max(0, u), lean: 6, tilt: -10, bob: Math.abs(u) * 4 }); }
      // riding a bike: seated, hands forward on the handlebars, legs pedalling round
      case 'ride': { const p = w * 2 * Math.PI * 1.1; return P({ fa1: 62, fa2: 6, ba1: 58, ba2: 8, lean: 14, fl1: 70 + 22 * s(p), fl2: 70 + 30 * c(p), bl1: 70 - 22 * s(p), bl2: 70 - 30 * c(p), tilt: -4 }); }
      case 'cry': return P({ lean: 10, tilt: 16, fa1: 30, fa2: 135, ba1: 30, ba2: 135, bob: Math.abs(s(w * 9)) * 3 });
      // crush 2026-12-13 (sheet 2). brushTeeth: the front hand at the mouth scrubbing side to side (hold a toothbrush)
      case 'brushTeeth': return P({ fa1: 104 + 5 * s(w * 2 * Math.PI * 3), fa2: 146, ba1: -6, ba2: 12, tilt: 4 });
      // hop: on one foot, the hurt foot held up behind, arms out, a small bounce ~2.2 a second (forward hops: give it a walk)
      case 'hop': { const h = Math.abs(s(w * Math.PI * 2.2)); return P({ bl1: -30, bl2: 78, fl1: 4 - 6 * h, fl2: 12 * (1 - h), ba1: -58, ba2: 26, fa1: 62, fa2: 30, lean: 4 - 3 * h, tilt: 10, lift: 26 * h }); }
      // fanMouth: tongue on fire: the front hand flaps in front of the open mouth
      case 'fanMouth': return P({ fa1: 96 + 12 * s(w * 2 * Math.PI * 3.4), fa2: 112, ba1: -8, ba2: 12, lean: -5, tilt: -6 });
      // rubHand: rubbing the back of one hand with the other up in front of the chest (crush 2026-12-14: belly height hid it behind tables)
      case 'rubHand': return P({ fa1: 30 + 7 * s(w * 2 * Math.PI * 2.6), fa2: -112, ba1: 26, ba2: 98, backFront: 1, tilt: 16, lean: 4 });
      // paint: the front arm out at an easel / paper, small brush strokes; the back hand low (a palette)
      case 'paint': return P({ fa1: 76 + 8 * s(w * 2 * Math.PI * 1.4), fa2: 34 + 10 * s(w * 2 * Math.PI * 2.1), ba1: 30, ba2: 64, lean: 6, tilt: 6 });
      case 'sitPaint': return P({ fa1: 60 + 6 * s(w * 2 * Math.PI * 1.4), fa2: 40 + 8 * s(w * 2 * Math.PI * 2.1), ba1: 30, ba2: 40, lean: 8, tilt: 14, bl1: 88, bl2: 88, fl1: 84, fl2: 84 });   // seated at a table, painting on the paper
      // wipeFace: both hands drawn down over the face, then off (a 1.6 s cycle) - after the face comes out of the water
      case 'wipeFace': { const k = U.e('inout', ((w / 1.6) % 1)); return P({ fa1: 118 - 50 * k, fa2: 150 - 30 * k, ba1: 112 - 50 * k, ba2: 152 - 30 * k, backFront: 1, lean: 6, tilt: 10 }); }
      // breathe: six slow breaths a minute: the chest and shoulders rise and fall (in for five, out for five)
      case 'breathe': { const q = s(w * 2 * Math.PI * 0.1); return P({ lift: 3 * q, lean: -1.5 * q, tilt: -2 * q, ba1: -8 - 3 * q, fa1: 8 + 3 * q }); }
      case 'sitBreathe': { const q = s(w * 2 * Math.PI * 0.1); return P({ lean: -1.5 * q, tilt: -3 * q, ba1: 30, ba2: 40, fa1: 34, fa2: 40, bl1: 88, bl2: 88, fl1: 84, fl2: 84, bob: -2 * q }); }
      // clap: both hands meet in front of the chest ~2.2 a second
      // sitClap (crush c07 2026-12-14): seated legs, hands clapping in front of the chest (an audience in its seats)
      case 'sitClap': { const k = Math.abs(s(w * Math.PI * 2.2)); return P({ bl1: 88, bl2: 88, fl1: 84, fl2: 84, fa1: 40, fa2: -40 - 30 * k, ba1: 40, ba2: 40 + 30 * k, backFront: 1, tilt: -2 }); }
      case 'clap': { const k = Math.abs(s(w * Math.PI * 2.2)); return P({ fa1: 40, fa2: -40 - 30 * k, ba1: 40, ba2: 40 + 30 * k, backFront: 1, tilt: -2 }); }
      // crush 2026-12-13: playing the piano (seated, both hands on the keys, fingers moving), singing (standing, a hand at the
      // chest, a gentle sway), floor-sit breathing slowly (6 breaths a minute: in for five, out for five)
      case 'sitPlay': return P({ fa1: 48, fa2: 58 + 7 * s(w * 17), ba1: 44, ba2: 62 + 7 * s(w * 15 + 1), lean: 8, tilt: 4, bl1: 88, bl2: 88, fl1: 84, fl2: 84 });
      case 'sing': { const q = s(w * 2 * Math.PI * 0.35); return P({ fa1: 14, fa2: -158, ba1: -6 + 3 * q, ba2: 14, tilt: -7 + 2 * q, lean: -2 }); }   // a palm on the chest, chin up
      case 'sitFloorNod': return P({ bl1: 88, bl2: 4, fl1: 82, fl2: 10, lift: -150, lean: 2, tilt: 4 + 15 * Math.max(0, s(w * 2 * Math.PI * 1.6)), ba1: 26, ba2: 64, fa1: 30, fa2: 60 });   // a nod while sitting on the floor (2026-12-16)
      case 'sitFloorBreathe': { const q = s(w * 2 * Math.PI * 0.1); return P({ bl1: 88, bl2: 4, fl1: 82, fl2: 10, lift: -150, lean: -4 - 1.5 * q, tilt: -3 * q, ba1: 20, ba2: 30, fa1: 40, fa2: 50, bob: -2 * q }); }
    }
    return P({});
  }

  function resolvePoseBase(spec, t) {
    if (!spec) return POSES.idle;
    if (typeof spec === 'object') return P(spec);
    const p = POSES[spec];
    if (!p) return POSES.idle;
    if (typeof p === 'string') return animatedPose(p, t);
    return p;
  }
  function blendPose(a, b, k) {
    const o = {};
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    keys.forEach(key => { o[key] = U.lerp(a[key] || 0, b[key] || 0, k); });
    return o;
  }

  // ---------- expressions ----------
  const X = (o) => Object.assign({ eyeY: 1, eyeX: 1, pupil: 1, lid: 0, lowLid: 0, brow: 0, browUp: 0, mouth: 'flat', mouthW: 1 }, o);
  const EXPR = {
    neutral: X({ mouth: 'flat' }),
    happy: X({ mouth: 'smile', lowLid: 0.25, browUp: 4 }),
    grin: X({ mouth: 'grin', lowLid: 0.2, browUp: 2 }),
    smug: X({ mouth: 'smirk', lid: 0.42, brow: 8 }),
    shock: X({ mouth: 'o', eyeY: 1.25, eyeX: 1.12, pupil: 0.55, browUp: 16 }),
    sing: X({ mouth: 'o', lid: 0.45, browUp: 8 }),   // crush 2026-12-13: singing, mouth open in a round O, eyes soft
    scared: X({ mouth: 'wavy', eyeY: 1.2, pupil: 0.55, browUp: 12, brow: -16 }),
    worried: X({ mouth: 'frown', mouthW: 0.72, eyeY: 1.08, pupil: 0.84, brow: -19, browUp: 10 }),   // eyes open, brows pulled up in the middle, a small uneasy mouth (owner 2026-12-20: "if no worried face is there, build it"); sad has heavy lids, scared tiny pupils and a shaking mouth
    sad: X({ mouth: 'frown', lid: 0.35, brow: -18, browUp: 4 }),
    angry: X({ mouth: 'teeth', lid: 0.25, brow: 24, browUp: -4 }),
    think: X({ mouth: 'side', lid: 0.15, brow: -6, browUp: 8, look: [0.6, -0.7] }),
    sleepy: X({ mouth: 'flat', lid: 0.8, browUp: -2 }),
    determined: X({ mouth: 'flat', lid: 0.08, brow: 18 }),   // eyes open, brows down, mouth set (owner 2026-12-09: the half-lids read smug)
    laugh: X({ mouth: 'laugh', eyesClosed: 'happy', browUp: 6 }),
    love: X({ mouth: 'smile', hearts: true, browUp: 8 }),
    savour: X({ mouth: 'smile', lid: 0.92, browUp: 6 }),   // eyes shut, smiling: breathing in fresh air, a smell (bunker c08 2026-12-09)
    cry: X({ mouth: 'cry', lid: 0.3, brow: -20, tears: true }),
    laughCry: X({ mouth: 'laugh', eyesClosed: 'happy', browUp: 4, brow: -18, tears: true }),   // laughing and crying at once (villain c06 2026-12-21)
    suspicious: X({ mouth: 'side', lid: 0.5, brow: 12, look: [0.9, 0] }),
    oneEye: X({ mouth: 'wavy', lid: 0, eyeY: 1.12, pupil: 0.84, oneShut: true, brow: -15, browUp: 9 }),   // one eye shut, the other wide open and afraid (half open it read smug, villain c01 2026-12-21) (what-if-scariest-girl c08: "She opens one eye")
    lipBite: X({ mouth: 'bite', lowLid: 0.55, browUp: 2, brow: -8 }),   // biting the lip so as not to laugh, the eyes laugh already (2026-12-19)
    confused: X({ mouth: 'wavy', brow: -10, browUp: 6, asym: true }),
    greedy: X({ mouth: 'grin', lid: 0.3, brow: 14, dollar: true }),
    dead: X({ mouth: 'flat', xEyes: true }),
    glow: X({ mouth: 'flat', glowEyes: true, lid: 0.2, brow: 10 }),
    counting: X({ mouth: 'count', lid: 0.92, brow: -2, browUp: 2 }),   // crush c05: eyes shut, calm, lips shaped round a number (counting breaths)
    burn: X({ mouth: 'tongue', eyeY: 1.15, pupil: 0.6, browUp: 14, brow: -10, flush: true }),   // crush c02: chilli - eyes wide, tongue out
    ouch: X({ mouth: 'teeth', lid: 0.95, brow: -22, browUp: 6 }),   // crush c01: sudden sharp pain - eyes squeezed shut, teeth gritted
  };

  // ---------- geometry helpers ----------
  const dir = (deg, facing) => [Math.sin(deg * D) * facing, Math.cos(deg * D)];
  const add = (p, v, L) => [p[0] + v[0] * L, p[1] + v[1] * L];
  const f1 = (n) => (Math.round(n * 10) / 10);
  const f2 = (n) => (Math.round(n * 1000) / 1000);
  const pt = (p) => f1(p[0]) + ' ' + f1(p[1]);
  // smooth "rubber hose" limb through a joint
  function limbPath(a, j, b) {
    const cx = 2 * j[0] - (a[0] + b[0]) / 2, cy = 2 * j[1] - (a[1] + b[1]) / 2;
    const m = [(a[0] + cx) / 2 * 0.5 + j[0] * 0.5, (a[1] + cy) / 2 * 0.5 + j[1] * 0.5];
    return `M${pt(a)} Q${pt([U.lerp(cx, j[0], 0.45), U.lerp(cy, j[1], 0.45)])} ${pt(b)}`;
  }
  function tube(d, color, w, ink = INK, ow = 4.5) {
    return `<path class="tb" data-w="${f1(w)}" d="${d}" fill="none" stroke="${ink}" stroke-width="${f1(w + ow * 2)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  // body type -> dims (scale 1 units)
  const BODY = {
    slim: { tw: 66, th: 116, limb: 15, belly: 0 },
    average: { tw: 82, th: 118, limb: 17, belly: 0 },
    broad: { tw: 104, th: 122, limb: 21, belly: 4 },
    round: { tw: 108, th: 112, limb: 19, belly: 26 },
    kid: { tw: 64, th: 84, limb: 14, belly: 0 },
    tall: { tw: 76, th: 138, limb: 16, belly: 0 },
  };
  const HEAD = { iconic: [80, 80], round: [60, 64], oval: [54, 72], square: [62, 66], pear: [60, 66], egg: [52, 70], big: [72, 74], long: [48, 80] };

  // ---------- head drawing (local coords, head centre at 0,0, facing right = +1) ----------
  function headShapePath(shape, rx, ry) {
    if (shape === 'square') return `M${-rx} ${-ry + 26} Q${-rx} ${-ry} ${-rx + 26} ${-ry} L${rx - 26} ${-ry} Q${rx} ${-ry} ${rx} ${-ry + 26} L${rx} ${ry - 30} Q${rx} ${ry} ${rx - 34} ${ry} L${-rx + 34} ${ry} Q${-rx} ${ry} ${-rx} ${ry - 30} Z`;
    if (shape === 'pear') return `M0 ${-ry} C${rx * 0.75} ${-ry} ${rx * 0.95} ${-ry * 0.2} ${rx * 1.05} ${ry * 0.35} C${rx * 1.1} ${ry * 0.9} ${rx * 0.5} ${ry} 0 ${ry} C${-rx * 0.5} ${ry} ${-rx * 1.1} ${ry * 0.9} ${-rx * 1.05} ${ry * 0.35} C${-rx * 0.95} ${-ry * 0.2} ${-rx * 0.75} ${-ry} 0 ${-ry} Z`;
    if (shape === 'egg') return `M0 ${-ry} C${rx * 1.05} ${-ry} ${rx * 1.05} ${ry * 0.3} ${rx * 0.75} ${ry * 0.7} C${rx * 0.5} ${ry} ${-rx * 0.5} ${ry} ${-rx * 0.75} ${ry * 0.7} C${-rx * 1.05} ${ry * 0.3} ${-rx * 1.05} ${-ry} 0 ${-ry} Z`;
    return `M${-rx} 0 A${rx} ${ry} 0 1 0 ${rx} 0 A${rx} ${ry} 0 1 0 ${-rx} 0 Z`;
  }

  function hairBack(c, rx, ry) {
    const h = c.hair, s = c.hairStyle;
    const o = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`;
    switch (s) {
      case 'long': case 'wavy': return `<path d="M${-rx - 8} -10 Q${-rx - 14} ${ry + 70} ${-rx + 6} ${ry + 86} L${rx - 4} ${ry + 70} Q${rx + 8} ${ry + 30} ${rx + 4} -6 Z" fill="${h}" ${o}/>`;
      case 'ponytail': return `<path d="M${-rx + 4} ${-ry * 0.3} Q${-rx - 50} ${-ry * 0.1} ${-rx - 42} ${ry * 0.9} Q${-rx - 20} ${ry * 0.6} ${-rx + 10} ${ry * 0.1} Z" fill="${h}" ${o}/>`;
      case 'bun': return `<circle cx="${-rx * 0.35}" cy="${-ry - 14}" r="26" fill="${h}" ${o}/>`;
      case 'afro': return `<circle cx="0" cy="${-12}" r="${rx + 30}" fill="${h}" ${o}/>`;
      case 'bob': return `<path d="M${-rx - 10} -20 Q${-rx - 12} ${ry * 0.75} ${-rx + 10} ${ry * 0.8} L${rx - 6} ${ry * 0.55} Q${rx + 10} 0 ${rx + 4} -20 Z" fill="${h}" ${o}/>`;
    }
    return '';
  }
  function hairFront(c, rx, ry, f) {
    const h = c.hair, s = c.hairStyle;
    const o = `fill="${h}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`;
    const top = -ry;
    switch (s) {
      case 'bald': return `<path d="M${-rx * 0.6} ${top + 12} Q0 ${top - 2} ${rx * 0.6} ${top + 12}" fill="none" stroke="#ffffff" stroke-opacity="0.35" stroke-width="7" stroke-linecap="round"/>`;
      case 'balding': return `<path d="M${-rx - 3} ${-6} Q${-rx - 2} ${-ry * 0.55} ${-rx * 0.55} ${-ry * 0.6} L${-rx * 0.5} ${-ry * 0.3} Q${-rx * 0.85} ${-ry * 0.2} ${-rx * 0.85} 6 Z M${rx + 3} -6 Q${rx + 2} ${-ry * 0.55} ${rx * 0.55} ${-ry * 0.6} L${rx * 0.5} ${-ry * 0.3} Q${rx * 0.85} ${-ry * 0.2} ${rx * 0.85} 6 Z" ${o}/>`;
      case 'buzz': return `<path d="M${-rx} ${-ry * 0.15} Q${-rx} ${top - 4} 0 ${top - 4} Q${rx} ${top - 4} ${rx} ${-ry * 0.15} Q${rx * 0.6} ${-ry * 0.55} 0 ${-ry * 0.58} Q${-rx * 0.6} ${-ry * 0.55} ${-rx} ${-ry * 0.15} Z" ${o} fill-opacity="0.9"/>`;
      case 'spiky': { let d = `M${-rx - 4} ${-ry * 0.1}`; const n = 6; for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI; const r1 = rx + 4, r2 = rx + 34; d += ` L${f1(Math.cos(a - 0.12) * r1)} ${f1(Math.sin(a - 0.12) * (ry + 4))} L${f1(Math.cos(a) * r2 + f * 8)} ${f1(Math.sin(a) * (ry + 26))}`; } d += ` L${rx + 4} ${-ry * 0.1} Q0 ${-ry * 0.5} ${-rx - 4} ${-ry * 0.1} Z`; return `<path d="${d}" ${o}/>`; }
      case 'messy': return `<path d="M${-rx - 6} ${-ry * 0.05} Q${-rx - 10} ${top - 10} ${-rx * 0.3} ${top - 14} Q${-rx * 0.1} ${top - 30} ${rx * 0.3} ${top - 18} Q${rx * 0.7} ${top - 26} ${rx * 0.8} ${top - 6} Q${rx + 16} ${top + 10} ${rx + 6} ${-ry * 0.1} Q${rx * 0.5} ${-ry * 0.62} ${f * 22} ${-ry * 0.45} Q${-rx * 0.2} ${-ry * 0.7} ${-rx * 0.6} ${-ry * 0.42} Q${-rx * 0.8} ${-ry * 0.3} ${-rx - 6} ${-ry * 0.05} Z" ${o}/>`;
      case 'curly': { let g = ''; const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI * 1.02 + i / (n - 1) * Math.PI * 0.96; g += `<circle cx="${f1(Math.cos(a) * (rx + 2))}" cy="${f1(Math.sin(a) * (ry + 2) + 4)}" r="17" ${o}/>`; } return g; }
      case 'afro': return '';
      case 'mohawk': return `<path d="M${-12} ${top + 6} L${-16} ${top - 46} L${0} ${top - 30} L${8} ${top - 56} L${18} ${top - 30} L${30} ${top - 40} L${26} ${top + 10} Z" ${o}/>`;
      case 'slick': return `<path d="M${-rx - 2} ${-ry * 0.05} Q${-rx - 4} ${top - 8} ${0} ${top - 8} Q${rx + 4} ${top - 8} ${rx + 2} ${-ry * 0.1} Q${rx * 0.3} ${-ry * 0.75} ${-rx - 2} ${-ry * 0.05} Z" ${o}/><path d="M${-rx * 0.5} ${top + 4} Q${rx * 0.1} ${top - 4} ${rx * 0.7} ${top + 10}" fill="none" stroke="${INK}" stroke-width="3" opacity="0.5"/>`;
      case 'sidepart': return `<path d="M${-rx - 4} ${-ry * 0.05} Q${-rx - 6} ${top - 6} ${-rx * 0.2} ${top - 8} Q${rx + 8} ${top - 6} ${rx + 4} ${-ry * 0.15} Q${rx * 0.4} ${-ry * 0.5} ${-rx * 0.25} ${-ry * 0.62} Q${-rx * 0.6} ${-ry * 0.35} ${-rx - 4} ${-ry * 0.05} Z" ${o}/>`;
      case 'long': case 'wavy': case 'bob': return `<path d="M${-rx - 8} ${ry * 0.1} Q${-rx - 10} ${top - 10} 0 ${top - 10} Q${rx + 10} ${top - 10} ${rx + 6} ${ry * 0.05} Q${rx * 0.4} ${-ry * 0.55} ${-rx * 0.1} ${-ry * 0.5} Q${-rx * 0.7} ${-ry * 0.45} ${-rx - 8} ${ry * 0.1} Z" ${o}/>`;
      case 'bun': case 'ponytail': return `<path d="M${-rx - 3} ${-ry * 0.05} Q${-rx - 4} ${top - 6} 0 ${top - 6} Q${rx + 4} ${top - 6} ${rx + 3} ${-ry * 0.1} Q${rx * 0.2} ${-ry * 0.6} ${-rx - 3} ${-ry * 0.05} Z" ${o}/>`;
      case 'victorian': return `<path d="M${-rx - 4} ${ry * 0.2} Q${-rx - 8} ${top} ${-rx * 0.1} ${top - 6} Q${rx + 6} ${top - 2} ${rx + 4} ${-ry * 0.2} Q${rx * 0.2} ${-ry * 0.55} ${-rx * 0.72} ${-ry * 0.42} L${-rx * 0.88} ${ry * 0.25} Z" ${o}/>`;
      case 'short': default:
        return `<path d="M${-rx - 3} ${-ry * 0.05} Q${-rx - 6} ${top - 8} ${-rx * 0.1} ${top - 10} Q${rx + 6} ${top - 8} ${rx + 3} ${-ry * 0.12} Q${rx * 0.75} ${-ry * 0.42} ${rx * 0.3} ${-ry * 0.5} Q${0} ${-ry * 0.38} ${-rx * 0.35} ${-ry * 0.55} Q${-rx * 0.8} ${-ry * 0.4} ${-rx - 3} ${-ry * 0.05} Z" ${o}/>`;
    }
  }
  function facialHair(c, rx, ry, f) {
    const h = c.facialHairColor || c.hair; const o = `fill="${h}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
    const mx = f * 12, my = ry * 0.42;
    switch (c.facialHair) {
      case 'mustache': return `<path d="M${mx - 30} ${my + 4} Q${mx - 16} ${my - 10} ${mx} ${my - 2} Q${mx + 16} ${my - 10} ${mx + 30} ${my + 4} Q${mx + 14} ${my + 6} ${mx} ${my + 4} Q${mx - 14} ${my + 6} ${mx - 30} ${my + 4} Z" ${o}/>`;
      case 'handlebar': return `<path d="M${mx - 40} ${my - 8} Q${mx - 30} ${my + 8} ${mx} ${my - 2} Q${mx + 30} ${my + 8} ${mx + 40} ${my - 8} Q${mx + 32} ${my + 12} ${mx} ${my + 6} Q${mx - 32} ${my + 12} ${mx - 40} ${my - 8} Z" ${o}/>`;
      case 'beard': return `<path d="M${-rx + 2} ${-4} Q${-rx} ${ry + 30} ${f * 6} ${ry + 34} Q${rx} ${ry + 30} ${rx - 2} ${-4} Q${rx * 0.6} ${ry * 0.5} ${f * 8} ${ry * 0.55} Q${-rx * 0.6} ${ry * 0.5} ${-rx + 2} ${-4} Z" ${o}/>`;
      case 'chinstrap': return `<path d="M${-rx + 2} ${-6} Q${-rx + 2} ${ry + 26} ${f * 6} ${ry + 30} Q${rx - 2} ${ry + 26} ${rx - 2} ${-6} L${rx - 10} ${-6} Q${rx - 12} ${ry + 4} ${f * 6} ${ry + 6} Q${-rx + 12} ${ry + 4} ${-rx + 10} ${-6} Z" ${o}/>`;
      case 'goatee': return `<path d="M${mx - 12} ${ry - 8} Q${mx} ${ry + 24} ${mx + 12} ${ry - 8} Z" ${o}/>`;
      case 'stubble': return `<path d="M${-rx * 0.8} ${ry * 0.2} Q${0} ${ry * 1.3} ${rx * 0.8} ${ry * 0.2}" fill="none" stroke="${h}" stroke-opacity="0.35" stroke-width="22" stroke-linecap="round"/>`;
      case 'muttonchops': return `<path d="M${-rx + 1} ${-12} L${-rx + 2} ${ry * 0.6} Q${-rx * 0.5} ${ry * 0.75} ${-rx * 0.4} ${ry * 0.3} L${-rx * 0.65} -12 Z M${rx - 1} -12 L${rx - 2} ${ry * 0.6} Q${rx * 0.5} ${ry * 0.75} ${rx * 0.4} ${ry * 0.3} L${rx * 0.65} -12 Z" ${o}/>`;
    }
    return '';
  }
  function hat(c, rx, ry, f) {
    const col = c.hatColor || '#3a2f2a'; const o = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`;
    const top = -ry;
    switch (c.hat) {
      case 'cap': return `<path d="M${-rx - 4} ${top + 30} Q${-rx} ${top - 18} 0 ${top - 18} Q${rx} ${top - 18} ${rx + 4} ${top + 30} Z" fill="${col}" ${o}/><path d="M${f * (rx - 6)} ${top + 26} Q${f * (rx + 44)} ${top + 26} ${f * (rx + 52)} ${top + 40} L${f * (rx - 6)} ${top + 40} Z" fill="${U.shade(col, -0.2)}" ${o}/>`;
      case 'tophat': return `<rect x="${-rx * 0.72}" y="${top - 104}" width="${rx * 1.44}" height="112" rx="6" fill="${col}" ${o}/><rect x="${-rx * 0.72}" y="${top - 20}" width="${rx * 1.44}" height="14" fill="${c.hatBand || '#7a1f1f'}" ${o}/><ellipse cx="0" cy="${top + 8}" rx="${rx + 22}" ry="12" fill="${col}" ${o}/>`;
      case 'bowler': return `<path d="M${-rx * 0.78} ${top + 12} Q${-rx * 0.8} ${top - 52} 0 ${top - 52} Q${rx * 0.8} ${top - 52} ${rx * 0.78} ${top + 12} Z" fill="${col}" ${o}/><ellipse cx="0" cy="${top + 12}" rx="${rx + 16}" ry="11" fill="${col}" ${o}/>`;
      case 'cowboy': return `<path d="M${-rx * 0.7} ${top + 10} Q${-rx * 0.75} ${top - 60} ${-rx * 0.2} ${top - 46} Q0 ${top - 36} ${rx * 0.2} ${top - 46} Q${rx * 0.75} ${top - 60} ${rx * 0.7} ${top + 10} Z" fill="${col}" ${o}/><path d="M${-rx - 46} ${top - 2} Q${-rx} ${top + 26} 0 ${top + 20} Q${rx} ${top + 26} ${rx + 46} ${top - 2} Q${rx} ${top + 8} 0 ${top + 4} Q${-rx} ${top + 8} ${-rx - 46} ${top - 2} Z" fill="${col}" ${o}/>`;
      case 'crown': return `<path d="M${-rx * 0.75} ${top + 6} L${-rx * 0.8} ${top - 50} L${-rx * 0.4} ${top - 22} L0 ${top - 62} L${rx * 0.4} ${top - 22} L${rx * 0.8} ${top - 50} L${rx * 0.75} ${top + 6} Z" fill="#f4c542" ${o}/><circle cx="0" cy="${top - 14}" r="7" fill="#d6304a" ${o}/>`;
      case 'helmet': return `<path d="M${-rx - 10} ${top + 36} Q${-rx - 8} ${top - 28} 0 ${top - 28} Q${rx + 8} ${top - 28} ${rx + 10} ${top + 36} Z" fill="${col}" ${o}/><path d="M${-rx - 16} ${top + 36} L${rx + 16} ${top + 36}" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`;
      case 'hardhat': return `<path d="M${-rx - 2} ${top + 28} Q${-rx} ${top - 26} 0 ${top - 26} Q${rx} ${top - 26} ${rx + 2} ${top + 28} Z" fill="#f5b700" ${o}/><rect x="${-rx - 16}" y="${top + 22}" width="${2 * rx + 32}" height="12" rx="6" fill="#f5b700" ${o}/>`;
      case 'police': return `<path d="M${-rx * 0.9} ${top + 20} L${-rx} ${top - 22} Q0 ${top - 40} ${rx} ${top - 22} L${rx * 0.9} ${top + 20} Z" fill="#1f2b4a" ${o}/><path d="M${f * -rx * 0.2} ${top + 18} Q${f * (rx + 30)} ${top + 18} ${f * (rx + 34)} ${top + 30} L${f * -rx * 0.2} ${top + 30} Z" fill="#111" ${o}/><circle cx="0" cy="${top - 6}" r="9" fill="#f4c542" ${o}/>`;
      case 'chef': return `<path d="M${-rx * 0.7} ${top + 10} L${-rx * 0.7} ${top - 30} Q${-rx * 1.1} ${top - 70} ${-rx * 0.3} ${top - 72} Q0 ${top - 100} ${rx * 0.3} ${top - 72} Q${rx * 1.1} ${top - 70} ${rx * 0.7} ${top - 30} L${rx * 0.7} ${top + 10} Z" fill="#ffffff" ${o}/>`;
      case 'grad': return `<path d="M${-rx - 30} ${top - 14} L0 ${top - 40} L${rx + 30} ${top - 14} L0 ${top + 10} Z" fill="#1b1b1b" ${o}/><path d="M${rx * 0.6} ${top - 6} L${rx * 0.7} ${top + 40}" stroke="#f4c542" stroke-width="4"/>`;
      case 'beanie': return `<path d="M${-rx - 4} ${top + 30} Q${-rx} ${top - 22} 0 ${top - 24} Q${rx} ${top - 22} ${rx + 4} ${top + 30} Z" fill="${col}" ${o}/><rect x="${-rx - 6}" y="${top + 16}" width="${2 * rx + 12}" height="20" rx="8" fill="${U.shade(col, -0.15)}" ${o}/>`;
      case 'headband': return `<path d="M${-rx} ${top + 30} Q0 ${top + 10} ${rx} ${top + 30}" fill="none" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M${-rx} ${top + 30} Q0 ${top + 10} ${rx} ${top + 30}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round"/>`;
      case 'tricorn': return `<path d="M${-rx - 30} ${top + 6} Q0 ${top - 70} ${rx + 30} ${top + 6} Q0 ${top - 14} ${-rx - 30} ${top + 6} Z" fill="${col}" ${o}/>`;
      case 'wig': return `<path d="M${-rx - 14} ${ry * 0.5} Q${-rx - 24} ${top - 20} 0 ${top - 18} Q${rx + 24} ${top - 20} ${rx + 14} ${ry * 0.5} Q${rx + 4} ${-ry * 0.3} 0 ${-ry * 0.5} Q${-rx - 4} ${-ry * 0.3} ${-rx - 14} ${ry * 0.5} Z" fill="#eeeae0" ${o}/>`;
    }
    return '';
  }

  function face(c, rx, ry, f, ex, t, opt) {
    const g = [];
    const ex0 = f * 13; // features shifted toward facing (3/4 view)
    const eyeDx = rx * 0.36, eyeY = -ry * 0.08;
    const erx = 14 * ex.eyeX, ery = 17 * ex.eyeY;
    // blink
    let blink = 0;
    if (!opt.noBlink && !(typeof window !== 'undefined' && window.__NOBLINK)) { const per = 3.2 + (U.hash(opt.id || 'a') % 100) / 60; const ph = ((opt.ta != null ? opt.ta : t) + (U.hash(opt.id || 'a') % 37) / 10) % per; if (ph < 0.12) blink = 1 - Math.abs(ph - 0.06) / 0.06; } if (opt.swapT != null && Math.abs(t - opt.swapT) < 0.07) blink = Math.max(blink, 1 - Math.abs(t - opt.swapT) / 0.07);
    const look = opt.look || ex.look || [0.35, 0.1];
    const lid = U.clamp(Math.max(ex.lid || 0, blink));
    // ears (front ear only visible on back side in 3/4 view)
    g.push(`<ellipse cx="${-f * (rx - 2)}" cy="${eyeY + 8}" rx="12" ry="17" fill="${c.skin}" stroke="${INK}" stroke-width="4.5"/>`);
    const eyes = [ex0 - eyeDx, ex0 + eyeDx];
    eyes.forEach((ex_, i) => {
      const near = (f > 0 ? i === 1 : i === 0);
      const sx = near ? 1 : 0.86; // far eye slightly narrower
      if (ex.xEyes) { g.push(`<path d="M${ex_ - 10} ${eyeY - 10} L${ex_ + 10} ${eyeY + 10} M${ex_ + 10} ${eyeY - 10} L${ex_ - 10} ${eyeY + 10}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`); return; }
      if (ex.eyesClosed === 'happy' || (ex.eyesClosed && blink < 0.5)) { g.push(`<path d="M${ex_ - erx} ${eyeY + 4} Q${ex_} ${eyeY - 14} ${ex_ + erx} ${eyeY + 4}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`); return; }
      if (ex.hearts) { g.push(`<path d="M${ex_} ${eyeY + 12} C${ex_ - 26} ${eyeY - 4} ${ex_ - 10} ${eyeY - 22} ${ex_} ${eyeY - 8} C${ex_ + 10} ${eyeY - 22} ${ex_ + 26} ${eyeY - 4} ${ex_} ${eyeY + 12} Z" fill="#e8364f" stroke="${INK}" stroke-width="3.5"/>`); return; }
      const clipId = `ec${opt.uid}${i}`;
      g.push(`<clipPath id="${clipId}"><ellipse cx="${ex_}" cy="${eyeY}" rx="${erx * sx}" ry="${ery}"/></clipPath>`);
      g.push(`<ellipse cx="${ex_}" cy="${eyeY}" rx="${erx * sx}" ry="${ery}" fill="#fffdf6"/>`);
      const pr = 7 * ex.pupil;
      const px = ex_ + look[0] * (erx * sx - pr - 2), py = eyeY + look[1] * (ery - pr - 2);
      if (ex.glowEyes) {
        g.push(`<g clip-path="url(#${clipId})"><ellipse cx="${ex_}" cy="${eyeY}" rx="${erx}" ry="${ery}" fill="${opt.glowColor || '#5ff3ff'}"/></g>`);
      } else if (ex.dollar) {
        g.push(`<text transform="translate(${f1(px)} ${f1(py + 8)}) scale(${opt.mirror || 1} 1)" font-size="24" font-weight="900" text-anchor="middle" fill="#2e9e4f" font-family="var(--ub-display)">$</text>`);
      } else {
        g.push(`<g clip-path="url(#${clipId})"><circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pr)}" fill="${c.eyeColor}"/><circle cx="${f1(px + pr * 0.35)}" cy="${f1(py - pr * 0.4)}" r="${f1(pr * 0.32)}" fill="#fff"/></g>`);
      }
      // upper lid (skin) & lower lid
      if (lid > 0.01) g.push(`<g clip-path="url(#${clipId})"><rect x="${ex_ - erx - 2}" y="${eyeY - ery - 2}" width="${erx * 2 + 4}" height="${f1((ery * 2 + 4) * lid)}" fill="${c.skin}"/><path d="M${ex_ - erx} ${f1(eyeY - ery + ery * 2 * lid)} L${ex_ + erx} ${f1(eyeY - ery + ery * 2 * lid)}" stroke="${INK}" stroke-width="4"/></g>`);
      if (ex.lowLid) g.push(`<g clip-path="url(#${clipId})"><path d="M${ex_ - erx - 2} ${eyeY + ery + 2} L${ex_ - erx - 2} ${f1(eyeY + ery - ery * 2 * ex.lowLid)} Q${ex_} ${f1(eyeY + ery - ery * 2.6 * ex.lowLid)} ${ex_ + erx + 2} ${f1(eyeY + ery - ery * 2 * ex.lowLid)} L${ex_ + erx + 2} ${eyeY + ery + 2} Z" fill="${c.skin}" stroke="${INK}" stroke-width="3"/></g>`);
      g.push(`<ellipse cx="${ex_}" cy="${eyeY}" rx="${erx * sx}" ry="${ery}" fill="none" stroke="${INK}" stroke-width="4"/>`);
      if (c.lashes) g.push(`<path d="M${ex_ + f * erx * 0.8} ${eyeY - ery * 0.7} l${f * 9} -7 M${ex_ + f * erx * 0.3} ${eyeY - ery * 0.95} l${f * 6} -9" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`);
      // brows
      const side = (i === 0 ? -1 : 1);
      const bAng = (ex.brow || 0) * side * (ex.asym && i === 0 ? -1 : 1);
      const by = eyeY - ery - 12 - (ex.browUp || 0) * (ex.asym && i === 1 ? 1.6 : 1);
      const bw = 16;
      const ib = Math.tan(bAng * D) * bw;
      g.push(`<path d="M${ex_ - bw} ${f1(by - ib * -side * 0.5)} L${ex_ + bw} ${f1(by + ib * -side * 0.5)}" stroke="${c.browColor || c.hair}" stroke-width="7" stroke-linecap="round"/>`);
    });
    if (ex.tears) { const ty = eyeY + 18 + ((t * 60) % 40); g.push(`<path d="M${ex0 - eyeDx} ${f1(ty)} q-6 12 0 16 q6 -4 0 -16 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/><path d="M${ex0 + eyeDx} ${f1(eyeY + 18 + ((t * 60 + 20) % 40))} q-6 12 0 16 q6 -4 0 -16 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/>`); }
    if (c.blush || ex.mouth === 'laugh') g.push(`<ellipse cx="${ex0 - eyeDx - 4}" cy="${eyeY + 30}" rx="12" ry="7" fill="#ff7b7b" opacity="0.45"/><ellipse cx="${ex0 + eyeDx + 4}" cy="${eyeY + 30}" rx="12" ry="7" fill="#ff7b7b" opacity="0.45"/>`);
    if (ex.flush) g.push(`<ellipse cx="${ex0 - eyeDx - 2}" cy="${eyeY + 30}" rx="20" ry="12" fill="#ff3b3b" opacity="0.6"/><ellipse cx="${ex0 + eyeDx + 2}" cy="${eyeY + 30}" rx="20" ry="12" fill="#ff3b3b" opacity="0.6"/><path d="M${ex0 + eyeDx + 22} ${eyeY - 22} q-7 13 0 17 q7 -4 0 -17 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/>`);   // flush: hot red face + sweat (burn)
    // nose
    const nx = ex0 + f * 10, ny = eyeY + 26;
    switch (c.nose) {
      case 'big': g.push(`<path d="M${nx - f * 8} ${ny - 22} Q${nx + f * 30} ${ny + 2} ${nx + f * 8} ${ny + 12} Q${nx - f * 6} ${ny + 14} ${nx - f * 10} ${ny + 6}" fill="${U.shade(c.skin, -0.08)}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`); break;
      case 'long': g.push(`<path d="M${nx - f * 4} ${ny - 24} L${nx + f * 26} ${ny + 8} L${nx - f * 4} ${ny + 10}" fill="${U.shade(c.skin, -0.06)}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`); break;
      case 'hook': g.push(`<path d="M${nx - f * 6} ${ny - 26} Q${nx + f * 26} ${ny - 18} ${nx + f * 18} ${ny + 10} Q${nx + f * 8} ${ny + 4} ${nx - f * 6} ${ny + 8}" fill="${U.shade(c.skin, -0.06)}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`); break;
      case 'none': break;
      case 'button': default: g.push(`<ellipse cx="${nx}" cy="${ny}" rx="9" ry="7.5" fill="${U.shade(c.skin, -0.12)}" stroke="${INK}" stroke-width="3.5"/>`);
    }
    // mouth
    const mx = ex0 + f * 4, my = ry * 0.5;
    let mouth = ex.mouth;
    let open = 0;
    const vis = opt.vis != null ? opt.vis : (opt.talk ? 1 : -1); if (vis > 0 || (vis === 0 && !TALK_REST.includes(mouth))) mouth = 'talk';
    const mw = 22 * (ex.mouthW || 1);
    const M = {
      flat: `<path d="M${mx - mw * 0.7} ${my} L${mx + mw * 0.7} ${my}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      smile: `<path d="M${mx - mw} ${my - 6} Q${mx} ${my + 16} ${mx + mw} ${my - 6}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      grin: `<path d="M${mx - mw - 4} ${my - 8} Q${mx} ${my + 30} ${mx + mw + 4} ${my - 8} Z" fill="#7a1f2b" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M${mx - mw} ${my - 6} L${mx + mw} ${my - 6} L${mx + mw - 6} ${my + 2} L${mx - mw + 6} ${my + 2} Z" fill="#fff"/>`,
      smirk: `<path d="M${mx - mw * 0.8} ${my + 2} Q${mx + mw * 0.3} ${my + 6} ${mx + mw} ${my - 8}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      side: `<path d="M${mx + f * 2} ${my + 2} L${mx + f * 18} ${my - 2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      frown: `<path d="M${mx - mw * 0.8} ${my + 8} Q${mx} ${my - 8} ${mx + mw * 0.8} ${my + 8}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      o: `<ellipse cx="${mx}" cy="${my + 6}" rx="11" ry="15" fill="#5a1520" stroke="${INK}" stroke-width="4.5"/>`,
      wavy: `<path d="M${mx - mw} ${my + 2} q${mw / 4} -8 ${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
      teeth: `<rect x="${mx - mw}" y="${my - 6}" width="${mw * 2}" height="16" rx="5" fill="#fff" stroke="${INK}" stroke-width="4.5"/><path d="M${mx - mw} ${my + 2} L${mx + mw} ${my + 2}" stroke="${INK}" stroke-width="2.5"/>`,
      laugh: `<path d="M${mx - mw - 2} ${my - 6} Q${mx} ${my + 36} ${mx + mw + 2} ${my - 6} Z" fill="#7a1f2b" stroke="${INK}" stroke-width="4.5"/><path d="M${mx - 10} ${my + 14} Q${mx} ${my + 6} ${mx + 10} ${my + 14}" fill="#e8667a"/>`,
      cry: `<path d="M${mx - mw} ${my + 12} Q${mx} ${my - 12} ${mx + mw} ${my + 12} Z" fill="#7a1f2b" stroke="${INK}" stroke-width="4.5"/>`,
      talk: talkMouth(Math.max(0, vis), mx, my, mw, '#6e1a26', `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"`, '#e8667a', ex.mouth === 'teeth'),
    };
    g.push(M[mouth] || M.flat);
    return g.join('');
  }

  // ---------- ICONIC round head (the Unbound hero style): minimal face, big readable expressions ----------
  function iconicHead(c, ex, f, t, opt) {
    const R = 80, g = [];
    const clip = `ic${opt.uid}`;
    const skin = c.skin;
    // hair tuft (signature), sways a little
    const sw = Math.sin(t * 2.3) * 4;
    if (c.tuft !== false) g.push(`<path d="M${-6} ${-R + 4} Q${-14 + sw} ${-R - 30} ${10 + sw} ${-R - 38} Q${32 + sw} ${-R - 40} ${28 + sw} ${-R - 20} Q${24 + sw} ${-R - 8} ${12 + sw} ${-R - 16}" fill="none" stroke="${c.hair}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`);
    g.push(`<clipPath id="${clip}"><circle r="${R}"/></clipPath>`);
    g.push(`<circle r="${R}" fill="${skin}"/>`);
    const ls = opt.lightSide || 1;
    g.push(`<g clip-path="url(#${clip})"><circle cx="${-ls * R * 0.55}" cy="${R * 0.35}" r="${R * 0.95}" fill="${U.shade(skin, -0.13)}" opacity="0.55"/>` +
      (opt.rim ? `<circle cx="${ls * R * 1.25}" cy="${-R * 0.1}" r="${R * 0.55}" fill="${opt.rim}" opacity="0.4"/>` : '') + `</g>`);
    g.push(`<circle r="${R}" fill="none" stroke="${INK}" stroke-width="5.5"/>`);
    // blink
    let blink = 0;
    if (!opt.noBlink && !(typeof window !== 'undefined' && window.__NOBLINK)) { const per = 3.4 + (U.hash(opt.id || 'a') % 100) / 70; const ph = ((opt.ta != null ? opt.ta : t) + (U.hash(opt.id || 'a') % 37) / 10) % per; if (ph < 0.12) blink = 1 - Math.abs(ph - 0.06) / 0.06; } if (opt.swapT != null && Math.abs(t - opt.swapT) < 0.07) blink = Math.max(blink, 1 - Math.abs(t - opt.swapT) / 0.07);
    const lid = U.clamp(Math.max(ex.lid || 0, blink));
    const fx0 = 16, ey = -6, dx = 25;
    const look = opt.look || ex.look || [0.3, 0];
    const lx = look[0] * 4, ly = look[1] * 4;
    const eyes = [fx0 - dx, fx0 + dx];
    eyes.forEach((x, i) => {
      const side = i === 0 ? -1 : 1;
      const rx = 9.5 * ex.eyeX * (i === 0 ? 0.92 : 1), ry = 14.5 * ex.eyeY;
      // brows
      const bAng = (ex.brow || 0) * side * (ex.asym && i === 0 ? -1 : 1);
      const by = ey - ry - 13 - (ex.browUp || 0) * (ex.asym && i === 1 ? 1.6 : 1);
      const tilt = Math.tan(bAng * D) * 13;
      g.push(`<path d="M${f1(x - 13)} ${f1(by + tilt * side * 0.5)} L${f1(x + 13)} ${f1(by - tilt * side * 0.5)}" stroke="${c.browColor || INK}" stroke-width="7.5" stroke-linecap="round"/>`);
      if (ex.xEyes) { g.push(`<path d="M${x - 9} ${ey - 9} L${x + 9} ${ey + 9} M${x + 9} ${ey - 9} L${x - 9} ${ey + 9}" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`); return; }
      if (ex.eyesClosed === 'happy') { g.push(`<path d="M${x - 11} ${ey + 4} Q${x} ${ey - 12} ${x + 11} ${ey + 4}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`); return; }
      if (ex.hearts) { g.push(`<path d="M${x} ${ey + 13} C${x - 22} ${ey - 2} ${x - 9} ${ey - 19} ${x} ${ey - 7} C${x + 9} ${ey - 19} ${x + 22} ${ey - 2} ${x} ${ey + 13} Z" fill="#e8364f" stroke="${INK}" stroke-width="3"/>`); return; }
      const ec = `${clip}e${i}`;
      if (ex.pupil < 0.8 || ex.whites) {
        // wide "white" eyes with tiny pupils (shock / fear)
        const wr = rx * 1.5, wry = ry * 1.2;
        g.push(`<clipPath id="${ec}"><ellipse cx="${x}" cy="${ey}" rx="${wr}" ry="${wry}"/></clipPath><ellipse cx="${x}" cy="${ey}" rx="${wr}" ry="${wry}" fill="#fffdf6" stroke="${INK}" stroke-width="4"/>`);
        g.push(`<circle cx="${f1(x + lx)}" cy="${f1(ey + ly)}" r="${f1(5.5 * ex.pupil + 1.5)}" fill="${INK}"/>`);
      } else if (ex.glowEyes) {
        g.push(`<ellipse cx="${x}" cy="${ey}" rx="${rx + 5}" ry="${ry + 5}" fill="${opt.glowColor || '#5ff3ff'}" opacity="0.45"/><ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}" fill="${opt.glowColor || '#5ff3ff'}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${ey}" rx="${rx * 0.45}" ry="${ry * 0.6}" fill="#ffffff"/>`);
        g.push(`<clipPath id="${ec}"><ellipse cx="${x}" cy="${ey}" rx="${rx}" ry="${ry}"/></clipPath>`);
      } else if (ex.dollar) {
        g.push(`<ellipse cx="${x}" cy="${ey}" rx="${rx + 2}" ry="${ry + 1}" fill="#2e9e4f" stroke="${INK}" stroke-width="3"/><text transform="translate(${x} ${ey + 8}) scale(${opt.mirror || 1} 1)" font-size="22" font-weight="900" text-anchor="middle" fill="#fff" font-family="var(--ub-display)">$</text>`);
        g.push(`<clipPath id="${ec}"><ellipse cx="${x}" cy="${ey}" rx="${rx + 2}" ry="${ry + 1}"/></clipPath>`);
      } else {
        g.push(`<clipPath id="${ec}"><ellipse cx="${f1(x + lx * 0.5)}" cy="${f1(ey + ly * 0.5)}" rx="${rx}" ry="${ry}"/></clipPath>`);
        g.push(`<ellipse cx="${f1(x + lx * 0.5)}" cy="${f1(ey + ly * 0.5)}" rx="${rx}" ry="${ry}" fill="${c.eyeColor || INK}"/>`);
        g.push(`<ellipse cx="${f1(x + lx * 0.5 + rx * 0.3)}" cy="${f1(ey + ly * 0.5 - ry * 0.4)}" rx="${f1(rx * 0.3)}" ry="${f1(ry * 0.22)}" fill="#ffffff"/>`);
      }
      if (lid > 0.01) g.push(`<g clip-path="url(#${ec})"><rect x="${x - 30}" y="${ey - 30}" width="60" height="${f1(4 + (ry * 2 + 8) * lid * (ex.pupil < 0.8 ? 1.2 : 1))}" fill="${skin}"/></g><path d="M${x - rx - 3} ${f1(ey - ry - 2 + (ry * 2 + 4) * lid)} L${x + rx + 3} ${f1(ey - ry - 2 + (ry * 2 + 4) * lid)}" stroke="${INK}" stroke-width="${lid > 0.9 ? 5 : 4}" stroke-linecap="round"/>`);
      if (ex.lowLid) g.push(`<g clip-path="url(#${ec})"><ellipse cx="${x}" cy="${f1(ey + ry * (2.15 - 1.2 * ex.lowLid))}" rx="${rx * 2}" ry="${ry}" fill="${skin}"/></g>`);
    });
    if (ex.tears) { const ty = ey + 18 + ((t * 60) % 40); g.push(`<path d="M${fx0 - dx} ${f1(ty)} q-6 12 0 16 q6 -4 0 -16 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/><path d="M${fx0 + dx} ${f1(ey + 18 + ((t * 60 + 20) % 40))} q-6 12 0 16 q6 -4 0 -16 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/>`); }
    if (c.blush || ex.mouth === 'laugh' || ex.hearts) g.push(`<ellipse cx="${fx0 - dx - 8}" cy="${ey + 26}" rx="11" ry="6" fill="#ff7b7b" opacity="0.4"/><ellipse cx="${fx0 + dx + 8}" cy="${ey + 26}" rx="11" ry="6" fill="#ff7b7b" opacity="0.4"/>`);
    if (ex.flush) g.push(`<ellipse cx="${fx0 - dx - 6}" cy="${ey + 26}" rx="19" ry="11" fill="#ff3b3b" opacity="0.6"/><ellipse cx="${fx0 + dx + 6}" cy="${ey + 26}" rx="19" ry="11" fill="#ff3b3b" opacity="0.6"/><path d="M${fx0 + dx + 24} ${ey - 24} q-7 13 0 17 q7 -4 0 -17 Z" fill="#7fd3ff" stroke="${INK}" stroke-width="2"/>`);   // flush: hot red face + sweat (burn)
    // mouth
    const mx = fx0 + 2, my = 36;
    let mouth = ex.mouth, open = 0;
    const vis = opt.vis != null ? opt.vis : (opt.talk ? 1 : -1); if (vis > 0 || (vis === 0 && !TALK_REST.includes(mouth))) mouth = 'talk';
    const mw = 16 * (ex.mouthW || 1);
    const M = {
      flat: `<path d="M${mx - mw * 0.6} ${my} L${mx + mw * 0.6} ${my}" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
      smile: `<path d="M${mx - mw} ${my - 5} Q${mx} ${my + 12} ${mx + mw} ${my - 5}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
      grin: `<path d="M${mx - mw - 3} ${my - 7} Q${mx} ${my + 24} ${mx + mw + 3} ${my - 7} Z" fill="#6e1a26" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M${mx - mw} ${my - 5} L${mx + mw} ${my - 5} L${mx + mw - 5} ${my + 2} L${mx - mw + 5} ${my + 2} Z" fill="#fff"/>`,
      smirk: `<path d="M${mx - mw * 0.7} ${my + 3} Q${mx + mw * 0.3} ${my + 5} ${mx + mw} ${my - 7}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
      side: `<path d="M${mx} ${my + 2} L${mx + 14} ${my - 1}" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
      frown: `<path d="M${mx - mw * 0.75} ${my + 7} Q${mx} ${my - 7} ${mx + mw * 0.75} ${my + 7}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`,
      o: `<ellipse cx="${mx}" cy="${my + 4}" rx="9" ry="12" fill="#5a1520" stroke="${INK}" stroke-width="5"/>`,
      wavy: `<path d="M${mx - mw} ${my + 2} q${mw / 4} -7 ${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0 t${mw / 2} 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
      teeth: `<rect x="${mx - mw}" y="${my - 6}" width="${mw * 2}" height="14" rx="5" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M${mx - mw} ${my + 1} L${mx + mw} ${my + 1}" stroke="${INK}" stroke-width="2.5"/>`,
      laugh: `<path d="M${mx - mw - 2} ${my - 6} Q${mx} ${my + 30} ${mx + mw + 2} ${my - 6} Z" fill="#6e1a26" stroke="${INK}" stroke-width="5"/><path d="M${mx - 8} ${my + 12} Q${mx} ${my + 5} ${mx + 8} ${my + 12}" fill="#e8667a"/>`,
      cry: `<path d="M${mx - mw} ${my + 10} Q${mx} ${my - 10} ${mx + mw} ${my + 10} Z" fill="#6e1a26" stroke="${INK}" stroke-width="5"/>`,
      talk: talkMouth(Math.max(0, vis), mx, my, mw, '#6e1a26', `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`, '#e8667a', ex.mouth === 'teeth'),
    };
    g.push(M[mouth] || M.flat);
    if (c.glasses) { const gl = c.glasses === 'sun' ? `fill="#1a1a1a"` : `fill="#bfe6ff" fill-opacity="0.25"`; g.push(eyes.map(x => `<rect x="${x - 19}" y="${ey - 16}" width="38" height="32" rx="9" ${gl} stroke="${INK}" stroke-width="5"/>`).join('') + `<path d="M${eyes[0] + 19} ${ey - 2} L${eyes[1] - 19} ${ey - 2}" stroke="${INK}" stroke-width="5"/>`); }
    g.push(hat(c, R * 0.95, R * 0.92, f));
    return { svg: g.join(''), rx: R, ry: R };
  }

  function drawHead(c, ex, f, t, opt) {
    if (c.head === 'iconic') return iconicHead(c, ex, f, t, opt);
    const [rx0, ry0] = HEAD[c.head] || HEAD.round;
    const k = c.age === 'kid' ? 0.95 : 1;
    const rx = rx0 * k, ry = ry0 * k;
    const g = [];
    const clip = `hc${opt.uid}`;
    g.push(hairBack(c, rx, ry));
    const shape = headShapePath(c.head, rx, ry);
    g.push(`<clipPath id="${clip}"><path d="${shape}"/></clipPath>`);
    g.push(`<path d="${shape}" fill="${c.skin}"/>`);
    // cel shadow on the side away from the key light
    const lightSide = opt.lightSide || 1; // +1 light from right
    g.push(`<g clip-path="url(#${clip})"><ellipse cx="${-lightSide * rx * 0.95}" cy="${ry * 0.25}" rx="${rx * 0.55}" ry="${ry * 1.2}" fill="${U.shade(c.skin, -0.16)}" opacity="0.8"/></g>`);
    g.push(`<path d="${shape}" fill="none" stroke="${INK}" stroke-width="5"/>`);
    // rim light from practical (lamp/window)
    if (opt.rim) g.push(`<g clip-path="url(#${clip})"><path d="${shape}" fill="none" stroke="${opt.rim}" stroke-width="10" transform="translate(${-lightSide * 6} 2)" opacity="0.0"/><ellipse cx="${lightSide * rx * 1.05}" cy="${-ry * 0.1}" rx="${rx * 0.22}" ry="${ry * 0.9}" fill="${opt.rim}" opacity="0.45"/></g>`);
    g.push(face(c, rx, ry, f, ex, t, opt));
    g.push(facialHair(c, rx, ry, f));
    g.push(hairFront(c, rx, ry, f));
    if (c.glasses) {
      const ex0 = f * 13, eyeDx = rx * 0.36, eyeY = -ry * 0.08;
      const gl = c.glasses === 'sun' ? `fill="#1a1a1a"` : `fill="#bfe6ff" fill-opacity="0.25"`;
      const shapeG = c.glasses === 'round' ? (x) => `<circle cx="${x}" cy="${eyeY}" r="20" ${gl} stroke="${INK}" stroke-width="4.5"/>` : (x) => `<rect x="${x - 22}" y="${eyeY - 16}" width="44" height="32" rx="9" ${gl} stroke="${INK}" stroke-width="4.5"/>`;
      g.push(shapeG(ex0 - eyeDx) + shapeG(ex0 + eyeDx) + `<path d="M${ex0 - eyeDx + 20} ${eyeY - 2} L${ex0 + eyeDx - 20} ${eyeY - 2}" stroke="${INK}" stroke-width="4.5"/>`);
    }
    g.push(hat(c, rx, ry, f));
    return { svg: g.join(''), rx, ry };
  }

  // ---------- torso / clothing ----------
  function torsoPath(b, tw, th) {
    const sh = tw / 2, hip = tw / 2 - 6 + b.belly * 0.3;
    const belly = b.belly;
    return `M${-sh} ${-th + 12} Q${-sh} ${-th} ${-sh + 14} ${-th} L${sh - 14} ${-th} Q${sh} ${-th} ${sh} ${-th + 12} Q${sh + belly} ${-th * 0.45} ${hip} 0 L${-hip} 0 Q${-sh - belly * 0.4} ${-th * 0.45} ${-sh} ${-th + 12} Z`;
  }
  function clothing(c, b, tw, th, f, uid) {
    const g = [];
    const shape = torsoPath(b, tw, th);
    const clip = `tc${uid}`;
    const top = c.top, top2 = c.top2;
    g.push(`<clipPath id="${clip}"><path d="${shape}"/></clipPath>`);
    g.push(`<path d="${shape}" fill="${top}"/>`);
    const inner = [];
    switch (c.outfit) {
      case 'hoodie':
        inner.push(`<path d="M${-tw * 0.3} ${-th * 0.32} L${tw * 0.3} ${-th * 0.32} L${tw * 0.26} ${-th * 0.08} L${-tw * 0.26} ${-th * 0.08} Z" fill="${U.shade(top, -0.12)}" stroke="${INK}" stroke-width="3.5"/>`);
        inner.push(`<path d="M${f * 6} ${-th + 2} l-4 34 M${f * 18} ${-th + 2} l2 30" stroke="${top2}" stroke-width="3.5" stroke-linecap="round"/>`);
        break;
      case 'suit':
        inner.push(`<path d="M${-14} ${-th} L0 ${-th * 0.45} L14 ${-th} Z" fill="${top2}"/>`);
        inner.push(`<path d="M0 ${-th + 6} l-7 10 l7 ${th * 0.42} l7 -${th * 0.42} Z" fill="${c.tie || '#b3263c'}" stroke="${INK}" stroke-width="3"/>`);
        inner.push(`<path d="M${-tw / 2} ${-th} L${-6} ${-th * 0.4} M${tw / 2} ${-th} L6 ${-th * 0.4}" stroke="${INK}" stroke-width="3.5"/>`);
        inner.push(`<circle cx="${f * 4}" cy="${-th * 0.28}" r="3.5" fill="${INK}"/><circle cx="${f * 4}" cy="${-th * 0.14}" r="3.5" fill="${INK}"/>`);
        break;
      case 'prison':
        for (let y = -th; y < 0; y += 20) inner.push(`<rect x="${-tw}" y="${y}" width="${tw * 2}" height="10" fill="${top2 || '#222'}" opacity="0.85"/>`);
        break;
      case 'uniform':
        inner.push(`<path d="M0 ${-th} L0 0" stroke="${INK}" stroke-width="3"/>`);
        [0.75, 0.55, 0.35].forEach(k => inner.push(`<circle cx="${f * 7}" cy="${-th * k}" r="4" fill="#d9b44a" stroke="${INK}" stroke-width="2"/>`));
        inner.push(`<rect x="${-tw}" y="-16" width="${tw * 2}" height="13" fill="${U.shade(top, -0.3)}" stroke="${INK}" stroke-width="3"/>`);
        inner.push(`<rect x="${-tw * 0.32}" y="${-th * 0.72}" width="${tw * 0.22}" height="12" fill="${U.shade(top, -0.18)}" stroke="${INK}" stroke-width="2.5"/>`);
        break;
      case 'labcoat':
        g[g.length - 1] = `<path d="${shape}" fill="#f6f4ef"/>`;
        inner.push(`<path d="M${-12} ${-th} L0 ${-th * 0.5} L12 ${-th} Z" fill="${top}"/><path d="M0 ${-th * 0.5} L0 0" stroke="${INK}" stroke-width="3"/>`);
        inner.push(`<rect x="${f * tw * 0.12}" y="${-th * 0.65}" width="20" height="16" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
        break;
      case 'dress':
        inner.push(`<path d="M${-tw * 0.5} ${-th * 0.4} L${tw * 0.5} ${-th * 0.4}" stroke="${U.shade(top, -0.25)}" stroke-width="8"/>`);
        break;
      case 'coat': // 1800s long coat
        inner.push(`<path d="M${-10} ${-th} L0 ${-th * 0.55} L10 ${-th} Z" fill="${top2}"/><path d="M${-tw / 2 + 4} ${-th} L${-4} ${-th * 0.5} M${tw / 2 - 4} ${-th} L4 ${-th * 0.5}" stroke="${INK}" stroke-width="3.5"/>`);
        [0.45, 0.3, 0.15].forEach(k => inner.push(`<circle cx="${-f * 10}" cy="${-th * k}" r="4" fill="#c9a24a" stroke="${INK}" stroke-width="2"/>`));
        inner.push(`<path d="M${f * 8} ${-th * 0.62} q${f * 12} 4 ${f * 18} 14" fill="none" stroke="#c9a24a" stroke-width="3"/>`);
        break;
      case 'tank':
        inner.push(`<path d="M${-tw / 2} ${-th + 4} Q${-tw * 0.25} ${-th * 0.7} ${-tw * 0.18} ${-th}" fill="${c.skin}" stroke="${INK}" stroke-width="3"/><path d="M${tw / 2} ${-th + 4} Q${tw * 0.25} ${-th * 0.7} ${tw * 0.18} ${-th}" fill="${c.skin}" stroke="${INK}" stroke-width="3"/>`);
        break;
      case 'robe':
        inner.push(`<path d="M${-tw * 0.4} ${-th} L${tw * 0.1} 0" stroke="${U.shade(top, -0.25)}" stroke-width="10"/><rect x="${-tw}" y="${-th * 0.45}" width="${tw * 2}" height="10" fill="${c.accent}"/>`);
        break;
      case 'jersey':
        inner.push(`<text x="${f * 2}" y="${-th * 0.35}" font-family="var(--ub-display)" font-size="40" text-anchor="middle" fill="${top2}" stroke="${INK}" stroke-width="2">${U.esc(c.number || '7')}</text>`);
        break;
      case 'apron':
        inner.push(`<path d="M${-tw * 0.32} ${-th * 0.75} L${tw * 0.32} ${-th * 0.75} L${tw * 0.38} 0 L${-tw * 0.38} 0 Z" fill="${top2}" stroke="${INK}" stroke-width="3.5"/>`);
        break;
      case 'tshirt': default:
        inner.push(`<path d="M${-16} ${-th + 1} Q0 ${-th + 18} 16 ${-th + 1}" fill="${c.skin}" stroke="${INK}" stroke-width="3.5"/>`);
        if (c.logo) inner.push(`<text x="${f * 6}" y="${-th * 0.45}" font-family="var(--ub-display)" font-size="22" text-anchor="middle" fill="${top2}">${U.esc(c.logo)}</text>`);
    }
    g.push(`<g clip-path="url(#${clip})">${inner.join('')}<path d="${shape}" fill="#000" opacity="0.13" transform="translate(${f * tw * 0.55} 0)"/></g>`);
    g.push(`<path d="${shape}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
    if (c.outfit === 'dress') g.push(`<path d="M${-tw / 2 + 4} -4 L${-tw / 2 - 22} ${th * 0.55} Q0 ${th * 0.66} ${tw / 2 + 22} ${th * 0.55} L${tw / 2 - 4} -4 Z" fill="${top}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
    if (c.outfit === 'coat' || c.outfit === 'labcoat' || c.outfit === 'robe') g.push(`<path d="M${-tw / 2 + 2} -6 L${-tw / 2 - 6} ${th * 0.42} L${-4} ${th * 0.42} L0 -6 M0 -6 L4 ${th * 0.42} L${tw / 2 + 6} ${th * 0.42} L${tw / 2 - 2} -6" fill="${c.outfit === 'labcoat' ? '#f6f4ef' : top}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`);
    if (c.accessory === 'scarf') g.push(`<path d="M${-tw * 0.42} ${-th + 2} Q0 ${-th + 22} ${tw * 0.42} ${-th + 2} L${tw * 0.4} ${-th + 16} Q0 ${-th + 36} ${-tw * 0.4} ${-th + 16} Z" fill="${c.accent}" stroke="${INK}" stroke-width="4"/><path d="M${-f * tw * 0.2} ${-th + 20} l${-f * 10} 46 l${-f * 18} -4 l${f * 8} -40 Z" fill="${c.accent}" stroke="${INK}" stroke-width="4"/>`);
    if (c.accessory === 'cape') g.unshift(`<path d="M${-tw * 0.45} ${-th + 4} L${tw * 0.45} ${-th + 4} L${tw * 0.7 - f * 30} ${th * 0.75} L${-tw * 0.7 - f * 30} ${th * 0.75} Z" fill="${c.accent}" stroke="${INK}" stroke-width="5"/>`);
    if (c.accessory === 'medal') g.push(`<path d="M${-f * 10} ${-th + 4} L${-f * 4} ${-th * 0.6} L${f * 4} ${-th + 4}" fill="none" stroke="#3a6fd8" stroke-width="5"/><circle cx="${-f * 4}" cy="${-th * 0.55}" r="10" fill="#f4c542" stroke="${INK}" stroke-width="3"/>`);
    if (c.accessory === 'badge') g.push(`<path d="M${-f * tw * 0.22} ${-th * 0.7} l8 -6 l8 6 l-2 10 h-12 Z" fill="#f4c542" stroke="${INK}" stroke-width="3"/>`);
    if (c.accessory === 'backpack') g.unshift(`<rect x="${-f * tw * 0.5 - (f > 0 ? 30 : -4)}" y="${-th * 0.9}" width="30" height="${th * 0.75}" rx="10" fill="${c.accent}" stroke="${INK}" stroke-width="4.5"/>`);
    return g.join('');
  }

  // ---------- talking mouth (all rigs) ----------
  // Matches the reference channels: 4 separate mouth shapes swapped every step (~12 a second on twos), no smooth
  // in-between sizes, closed at the start and end of every talk window. 0 = closed sliver, 1 = D, 2 = small o, 3 = tall O.
  // Returns -1 when the actor is not talking at tt. Brows/eyes keep the expression; only the mouth is replaced.
  function visemeAt(actor, tt, seed) {
    let r = null;
    if (actor.talk === true) r = [-1e9, 1e9];
    else if (Array.isArray(actor.talk)) {
      // words closer than 0.3 s are one run of speech (the mouth keeps moving between them, like the reference)
      const W = actor.talk; let i = W.findIndex(w => tt >= w[0] - 0.15 && tt <= w[1] + 0.15);
      if (i >= 0) { let a = i, b = i; while (a > 0 && W[a][0] - W[a - 1][1] < 0.3) a--; while (b < W.length - 1 && W[b + 1][0] - W[b][1] < 0.3) b++; r = [W[a][0], W[b][1]]; if (tt < r[0] || tt > r[1]) r = null; }
    }
    if (!r) return -1;
    // a board still of a talking line shows the mouth open (pipeline 3, 2026-12-09: c04 "mouth looks shut" on talk lines
    // came from a still landing on the closed shape); only stills (__NOBLINK), never the video
    if (typeof window !== 'undefined' && window.__NOBLINK && window.__P3) return 3;
    if (actor.lips && actor.lips.length) { const c = actor.lips.find(c => tt >= c[0] && tt < c[1]); return c ? Math.max(0, c[2]) : 0; }   // the real shapes of this voice (kit3d/lips.py)
    if (tt - r[0] < 0.04 || r[1] - tt < 0.05) return 0;
    const k = Math.floor(tt * 12 + 1e-6);
    // fixed non-repeating order (every shape shows, no shape twice in a row), offset per actor so two talkers differ
    const SEQ = [1, 3, 0, 2, 1, 0, 3, 1, 2, 0, 1, 3, 2, 0];
    return SEQ[((k + (seed || 0)) % SEQ.length + SEQ.length) % SEQ.length];
  }
  // rest mouths that stay as the "closed" shape while talking (keeps a smile/frown/grit readable between syllables)
  const TALK_REST = ['flat', 'smile', 'smirk', 'side', 'frown', 'wavy', 'teeth'];
  // the talking shape; S = stroke attributes ('' for glowing screen faces), grit = draw top teeth (angry talk)
  function talkMouth(v, mx, my, mw, fill, S, tongue, grit) {
    mw = Math.max(mw, 16); const a = mw * 0.62, d = mw * 0.62, q = (n) => Math.round(n * 10) / 10;
    if (v === 0) return `<path d="M${q(mx - a * 0.8)} ${q(my - 1)} Q${mx} ${q(my + mw * 0.22)} ${q(mx + a * 0.8)} ${q(my - 1)} Q${mx} ${q(my + 1.5)} ${q(mx - a * 0.8)} ${q(my - 1)} Z" fill="${fill}" ${S}/>`;
    if (v === 1) return `<path d="M${q(mx - a)} ${q(my - 3)} L${q(mx + a)} ${q(my - 3)} C${q(mx + a)} ${q(my - 3 + d * 1.25)} ${q(mx - a)} ${q(my - 3 + d * 1.25)} ${q(mx - a)} ${q(my - 3)} Z" fill="${fill}" ${S}/>` +
      '';
    if (v === 2) return `<ellipse cx="${mx}" cy="${q(my + mw * 0.14)}" rx="${q(mw * 0.3)}" ry="${q(mw * 0.36)}" fill="${fill}" ${S}/>`;
    return `<ellipse cx="${mx}" cy="${q(my + mw * 0.3)}" rx="${q(mw * 0.38)}" ry="${q(mw * 0.6)}" fill="${fill}" ${S}/>` +
      (tongue ? `<ellipse cx="${mx}" cy="${q(my + mw * 0.68)}" rx="${q(mw * 0.22)}" ry="${q(mw * 0.13)}" fill="${tongue}"/>` : '');
  }

  // ---------- main draw ----------
  const RIGS = {}; // extra drawing rigs keyed by cast.rig (see character_extra.js)
  let uidCounter = 0;
  // pose-change timing: 0-22% anticipation (moves ~10% the other way), then a fast strike that overshoots and settles
  function actingCurve(k, ov) {
    if (k >= 1) return 1; if (k <= 0) return 0;
    const A = 0.22, amt = 0.1;
    if (k < A) return -amt * Math.sin(Math.PI * 0.5 * k / A);           // anticipation
    const q = (k - A) / (1 - A); const c1 = ov != null ? ov : 1.4, c3 = c1 + 1; // strike with overshoot (~12%), settle
    return -amt + (1 + amt) * (1 + c3 * Math.pow(q - 1, 3) + c1 * Math.pow(q - 1, 2));
  }
  // Miko look (owner 2026-12-12 "check their movement ... do it in builder"): a move starts and stops softly, no wind-up,
  // no overshoot snap; the body dips and tilts with it; then the pose HOLDS (alive: breath, blinks, eye glances)
  function softCurve(k) { if (k >= 1) return 1; if (k <= 0) return 0; return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
  function drawActor(actor, t, ctx) {
    const c = Object.assign({}, BASE, ctx.cast[actor.who] || {}, actor.look || {});
    const f = actor.facing === 'left' || actor.facing === -1 ? -1 : 1;
    const S = (actor.scale || 1) * (c.height || 1);
    const b = BODY[c.body] || BODY.average;
    const uid = `a${(uidCounter++ % 100000)}`;
    // pose with keyed changes
    let pose;
    // a rig may adjust named poses for its own body shape (RIGS[x].adapt(name, pose, t)) before blending
    const adapt = c.rig && RIGS[c.rig] && RIGS[c.rig].adapt;
    const resolvePose = (spec, t) => { const p = resolvePoseBase(spec, t); return adapt && typeof spec === 'string' ? adapt(spec, p, t, c) : p; };
    const tt = ctx.onTwos ? Math.floor(t * 12) / 12 : t;
    // ambient cycles (breathing, head drift, blinks, idle gestures) run on the EPISODE clock, so they carry straight
    // across a shot change inside a scene (owner 2026-12-07 qa: a blink cut off and a head wobble at a 19.9 s shot change)
    const ta = ctx.tg != null ? (ctx.onTwos ? Math.floor(ctx.tg * 12) / 12 : ctx.tg) : tt, dT = ta - tt;
    const seed = U.hash(actor.id || actor.who) % 1000; // every actor moves on its own phase (crowds never move in unison)
    const live = actor.still ? 0 : (actor.life != null ? actor.life : 1);
    let poseName = actor.pose || 'idle', moveK = 0;
    if (actor.poses && actor.poses.length) {
      // pose change = anticipation (a small move the other way) -> strike -> overshoot -> settle
      const kk = U.keyed(actor.poses, tt, 1);
      const tr = actor.poseTime || (ctx.miko ? 0.5 : 0.36);
      const kr = kk.prev === kk.next ? 1 : U.clamp((tt - (kk.next.t || 0)) / tr);
      pose = blendPose(resolvePose(kk.prev.pose, tt), resolvePose(kk.next.pose, tt), ctx.miko ? softCurve(kr) : actingCurve(kr, actor.overshoot));
      if (ctx.miko && kr > 0 && kr < 1) moveK = Math.sin(Math.PI * kr);
      poseName = kr > 0.5 ? kk.next.pose : kk.prev.pose;
    } else if (live && !actor.extra && actor.act !== false && ctx.autoAct !== false && (poseName === 'idle' || poseName === 'stand')) {
      // auto acting: an undirected "idle" never stands still: a new gesture every 2.5-3.5 s (anticipation -> overshoot -> settle)
      const per = (ctx.miko ? 5.5 : 2.5) + (seed % 11) / 10, tl = ta + (seed % 5) * 0.6, n = Math.floor(tl / per), lt0 = tl - n * per;
      // which list a gesture slot uses is decided at the slot's start, so a pose never jumps mid-blend
      const off = (seed % 5) * 0.6;
      const talkIn = (t0, t1) => actor.talk === true || (Array.isArray(actor.talk) && actor.talk.some(w => w[1] > t0 && w[0] < t1));
      const faceAt = t0 => { if (actor.faces && actor.faces.length) { let f0 = actor.faces[0].face; actor.faces.forEach(k => { if ((k.t || 0) <= t0) f0 = k.face; }); return f0; } return actor.face; };
      const listFor = k => { const t0 = k * per - off - dT; if (talkIn(t0 - 0.3, t0 + per)) return AUTO_ACT;
        return ['angry', 'smug', 'annoyed'].includes(faceAt(t0)) ? AUTO_LISTEN_CROSS : AUTO_LISTEN; };
      const raw = k => { const L = listFor(k); return L[U.hash('act' + seed + ':' + k) % L.length]; };
      const pick = k => { const a = raw(k), L = listFor(k); return k > 0 && a === raw(k - 1) && L.length > 1 ? L[(L.indexOf(a) + 1) % L.length] : a; };
      const A = pick(n - 1), B = pick(n), kr = U.clamp(lt0 / (ctx.miko ? 0.6 : 0.42));
      pose = blendPose(resolvePose(A, tt), resolvePose(B, tt), ctx.miko ? softCurve(kr) : actingCurve(kr, actor.overshoot));
      if (ctx.miko && kr > 0 && kr < 1 && A !== B) moveK = Math.sin(Math.PI * kr);
      poseName = kr > 0.5 ? B : A;
    } else pose = resolvePose(poseName, tt);
    // idle breathing
    const breath = Math.sin(ta * 2.2 + (seed % 10)) * (ctx.miko ? 2.2 : 1.6);
    // Miko look: the whole body goes with a move (a small dip forward and a head tilt while the arms travel)
    if (ctx.miko && moveK && live) { pose = Object.assign({}, pose); pose.lean = (pose.lean || 0) + 5 * moveK; pose.tilt = (pose.tilt || 0) + 6 * moveK; }
    // "alive" layer: weight shift every ~3 s, slow head drift (never fully frozen)
    if (live) {
      pose = Object.assign({}, pose);
      pose.lean = (pose.lean || 0) + U.noise(ta / 3.1 + seed, 7) * (actor.extra ? 2.2 : 4) * live;
      pose.tilt = (pose.tilt || 0) + U.noise(ta / 2.3 + seed, 8) * (actor.extra ? 4 : 7) * live;
    }
    let ex, swapT = null;
    if (actor.faces && actor.faces.length) { const kk = U.keyed(actor.faces, tt, 0.12); ex = EXPR[(kk.k > 0.5 ? kk.next : kk.prev).face] || EXPR.neutral; if (kk.prev !== kk.next) swapT = (kk.next.t || 0) + 0.06; }
    else ex = EXPR[actor.face || 'neutral'] || EXPR.neutral;
    if (actor.turnT != null && Math.abs(tt - actor.turnT - 0.04) < 0.08) swapT = actor.turnT + 0.04; // blink on a turn (animeStudio life.ts)
    const vis = visemeAt(actor, tt, seed), talking = vis >= 0;
    // talking hands: small beats on the front arm when standing and talking
    if (talking && live && actor.gestures !== false && ['idle', 'stand', 'hands_hips', 'sad', 'shrug', 'think'].includes(poseName)) {
      pose = Object.assign({}, pose);
      const bf = ctx.miko ? 3.0 : 4.7, ba = ctx.miko ? 0.6 : 1;   // Miko look: calmer talking hands, more head
      const beat = Math.max(0, Math.sin(tt * bf + seed)) * Math.max(0, U.noise(tt * 0.9 + seed, 9) + 0.3);
      pose.fa1 = (pose.fa1 || 0) + 32 * beat * ba; pose.fa2 = (pose.fa2 || 0) + 40 * beat * ba;
      pose.tilt = (pose.tilt || 0) + (ctx.miko ? 5 : 3) * Math.sin(tt * 3.3 + seed);
    }
    // eye darts: the gaze jumps to a new spot every 1.3-2.4 s
    let look = actor.look_at;
    if (live && !look && !actor.lookFixed) {
      const per = 1.3 + (seed % 11) / 10; const n = Math.floor((tt + seed % 7) / per); const r = U.rng(seed * 31 + n);
      look = [(ex.look ? ex.look[0] : 0.3) + (r() - 0.5) * 0.5, (ex.look ? ex.look[1] : 0.05) + (r() - 0.5) * 0.3];
    }
    // lookUp (c03 board 2026-12-09: the head tipped back but the eyes looked at the camera): the gaze goes up too, every rig
    // lookUpHigh too (bunker c07 2026-12-09: head thrown back, eyes still on the camera read as 'not looking up')
    if ((poseName === 'lookUp' || poseName === 'lookUpHigh') && !actor.look_at) look = [0.15, -0.95];
    if (poseName === 'sitFloorLookDown' && !actor.look_at) look = [0.25, 0.95];   // looking down at the hands: the eyes go down too
    // optional external rig (cast entry "rig": "v2", registered by character_extra.js): it receives the same
    // pose / acting / expression / gaze data computed above and only replaces the drawing.
    if (c.rig && RIGS[c.rig]) return RIGS[c.rig](actor, t, ctx, { c, f, S, uid, pose, poseName, ex, swapT, talking, vis, look, live, seed, breath, tt, ta });

    const L = { a1: 60, a2: 58, l1: 64 * (c.age === 'kid' ? 0.75 : 1), l2: 62 * (c.age === 'kid' ? 0.75 : 1) };
    if (c.body === 'tall') { L.l1 = 74; L.l2 = 72; L.a1 = 66; L.a2 = 62; }
    const tw = b.tw, th = b.th;
    const lean = pose.lean || 0;
    // skeleton in local units, hip at (0,0), y down
    const hip = [0, 0];
    const footB = add(add(hip, dir(pose.bl1, f), L.l1), dir(pose.bl1 - pose.bl2, f), L.l2);
    const footF = add(add(hip, dir(pose.fl1, f), L.l1), dir(pose.fl1 - pose.fl2, f), L.l2);
    const groundOff = Math.max(footB[1], footF[1]); // hip height above feet
    const neck = [Math.sin(lean * D) * f * th, -Math.cos(lean * D) * th];
    const shoulderY = 14;
    const shB = [neck[0] - f * (tw / 2 - 10) * 0.8 + Math.sin(lean * D) * f * shoulderY, neck[1] + shoulderY];
    const shF = [neck[0] + f * (tw / 2 - 10) * 0.8 + Math.sin(lean * D) * f * shoulderY, neck[1] + shoulderY];
    let elB = add(shB, dir(pose.ba1, f), L.a1), handB = add(elB, dir(pose.ba1 + pose.ba2, f), L.a2);
    // ARM RULE, same as the v2 rig (staging plan step 1): an active far hand over the torso is drawn in front of it;
    // a resting one swings back until it clears the body edge. Measured on the pose actually drawn.
    const overTorso = p => Math.abs(p[0] * f) < tw / 2 - 4 && p[1] > -th - 12 && p[1] < 14;
    let farFront = false;
    if (overTorso(handB)) {
      if (handB[1] < -th * 0.38) farFront = true;
      else for (let k = 4; k <= 48 && overTorso(handB); k += 4) { elB = add(shB, dir(pose.ba1 - k, f), L.a1); handB = add(elB, dir(pose.ba1 - k + pose.ba2, f), L.a2); }
    }
    const elF = add(shF, dir(pose.fa1, f), L.a1), handF = add(elF, dir(pose.fa1 + pose.fa2, f), L.a2);
    const kneeB = add(hip, dir(pose.bl1, f), L.l1), kneeF = add(hip, dir(pose.fl1, f), L.l1);
    const [hrx, hry] = HEAD[c.head] || HEAD.round;
    const headC = [neck[0] + Math.sin((lean + pose.tilt * 0.3) * D) * f * (hry - 6), neck[1] - Math.cos(lean * D) * (hry - 6) - breath * 0.5];

    const limbW = b.limb;
    const sleeve = ['tank'].includes(c.outfit) ? c.skin : (c.outfit === 'labcoat' ? '#f6f4ef' : c.sleeve || c.top);
    const shortSleeve = c.outfit === 'tshirt' || c.outfit === 'jersey';
    const pantsCol = c.outfit === 'prison' ? c.top : c.pants;
    const g = [];
    // shadow
    if (!actor.noShadow && !pose.lift) g.push(`<ellipse cx="0" cy="${groundOff + 4}" rx="${tw * 0.75}" ry="10" fill="#000" opacity="0.22"/>`);
    const armSvg = (sh, el, hand, back) => {
      const col = back ? U.shade(sleeve, -0.12) : sleeve;
      let s = '';
      if (shortSleeve) {
        s += tube(limbPath(sh, el, hand), back ? U.shade(c.skin, -0.1) : c.skin, limbW - 2);
        s += tube(`M${pt(sh)} L${pt([U.lerp(sh[0], el[0], 0.55), U.lerp(sh[1], el[1], 0.55)])}`, col, limbW + 4);
      } else s += tube(limbPath(sh, el, hand), col, limbW);
      const hc = back ? U.shade(c.skin, -0.1) : c.skin;
      s += `<circle cx="${f1(hand[0])}" cy="${f1(hand[1])}" r="${f1(limbW * 0.72)}" fill="${hc}" stroke="${INK}" stroke-width="4.5"/>`;
      return s;
    };
    const legSvg = (knee, foot, back) => {
      const col = back ? U.shade(pantsCol, -0.12) : pantsCol;
      let s = tube(limbPath(hip, knee, foot), col, limbW + 3);
      const shoeL = 30, sc = back ? U.shade(c.shoes, -0.1) : c.shoes;
      s += `<path d="M${f1(foot[0] - f * 10)} ${f1(foot[1] + 6)} Q${f1(foot[0] - f * 12)} ${f1(foot[1] - 12)} ${f1(foot[0] + f * 8)} ${f1(foot[1] - 10)} Q${f1(foot[0] + f * shoeL)} ${f1(foot[1] - 6)} ${f1(foot[0] + f * shoeL)} ${f1(foot[1] + 6)} Z" fill="${sc}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
      return s;
    };
    g.push(`<g>`);
    if (!farFront) g.push(armSvg(shB, elB, handB, true));
    if (pose.armsBack) g.push(armSvg(shF, elF, handF, false));
    g.push(legSvg(kneeB, footB, true));
    g.push(legSvg(kneeF, footF, false));
    // torso
    g.push(`<g transform="rotate(${f1(lean * f)}) scale(${f} 1)">${clothing(c, b, tw, th, 1, uid)}</g>`);
    if (farFront) g.push(armSvg(shB, elB, handB, true));
    // neck
    g.push(tube(`M${pt([neck[0], neck[1] + 6])} L${pt([U.lerp(neck[0], headC[0], 0.5), U.lerp(neck[1], headC[1], 0.5)])}`, c.skin, c.head === 'iconic' ? 11 : 16));
    const head = drawHead(c, ex, 1, tt, { uid, id: actor.id || actor.who, talk: talking, vis, look, swapT, ta, rim: ctx.rim, lightSide: (ctx.lightSide || 1) * f, glowColor: ctx.glowColor, mirror: f });
    g.push(`<g transform="translate(${f1(headC[0])} ${f1(headC[1])}) translate(${f1((pose.hdx || 0) * f)} 0) rotate(${f1((pose.tilt || 0) * f)}) scale(${f1(f * (pose.hsx || 1))} 1)">${head.svg}</g>`);
    // held prop (behind front arm)
    let held = '';
    if (actor.hold && window.Props) held = window.Props.held(actor.hold, handF, f, tt, actor);
    g.push(held);
    if (!pose.armsBack) g.push(armSvg(shF, elF, handF, false));
    if (actor.holdBack && window.Props) g.push(window.Props.held(actor.holdBack, handB, f, tt, actor));
    g.push(`</g>`);

    // place in world: feet on ground at (x,y)
    const bob = pose.bob || 0;
    const lift = (pose.lift || 0) + (actor.lift || 0);
    const rot = (pose.rot || 0) * f;
    const tx = actor._x, ty = actor._y;
    const tr = `translate(${f1(tx)} ${f1(ty)}) scale(${f1(S * 1000) / 1000}) translate(0 ${f1(-groundOff - bob - lift)}) rotate(${f1(rot)} 0 ${f1(groundOff)})`;
    let inner = g.join('');
    let glow = '';
    if (actor.glow) glow = `<g filter="url(#glowBig)" opacity="${actor.glowOpacity != null ? actor.glowOpacity : 0.9}"><g transform="${tr}"><path d="${torsoPath(b, tw, th)}" fill="${actor.glow}" stroke="${actor.glow}" stroke-width="40" transform="rotate(${f1(lean * f)})"/><circle cx="${f1(headC[0])}" cy="${f1(headC[1])}" r="${hrx + 18}" fill="${actor.glow}"/></g></g>`;
    let svg = glow + `<g transform="${tr}"${actor.opacity != null ? ` opacity="${actor.opacity}"` : ''}>${inner}</g>`;
    if (actor.silhouette) svg = `<g filter="url(#silhouette)">${svg}</g>`;
    // anchors to world coords
    const toW = (p) => {
      const r = rot * D, cy0 = groundOff;
      let x = p[0], y = p[1] - cy0; const xr = x * Math.cos(r) - y * Math.sin(r), yr = x * Math.sin(r) + y * Math.cos(r);
      return [tx + xr * S, ty + (yr + cy0 - groundOff - bob - lift) * S];
    };
    const anchors = { armsBack: !!pose.armsBack, handF: toW(handF), handB: toW(handB), head: toW(headC), headTop: toW([headC[0], headC[1] - hry - 10]), mouth: toW([headC[0] + f * 20, headC[1] + hry * 0.5]), chest: toW([neck[0], neck[1] + th * 0.35]), footF: toW(footF), footB: toW(footB), kneeF: toW(kneeF), kneeB: toW(kneeB), feet: [tx, ty], scale: S, facing: f };
    return { svg, anchors };
  }

  // Miko look (owner 2026-12-12 "keep my designs, crispier, colours like Miko"): the same drawing, with thinner plum-navy
  // outlines, the room's light tint, soft shade on the far side, a light edge on the lit side and a soft pale glow around.
  // tone = set.charTone {tint, light, side, night} (scripts/unbound.py char_tone, read from the room picture).
  const MIKO_INK = '#2b2238', MIKO_LINE = 0.7;
  const hexRGB = (h) => { h = String(h || '#ffffff').replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); };
  function mikoLines(svg) {
    return svg.replace(/<[^>]*stroke="#1d1612"[^>]*>/g, (tag) => {
      const tb = / class="tb" data-w="([\d.]+)"/.exec(tag);
      tag = tag.replace(/stroke-width="([\d.]+)"/, (m, w) => { w = +w; const nw = tb ? +tb[1] + (w - +tb[1]) * MIKO_LINE : w * MIKO_LINE; return `stroke-width="${f1(nw)}"`; });
      return tag.replace('stroke="#1d1612"', `stroke="${MIKO_INK}"`);
    });
  }
  function mikoLook(svg, tone, scale, id) {
    // checked against Miko 2026-12-12: pastel clothes, skin keeps its own colour (room only touches it), thin grey-white
    // no glow round the body (owner 2026-12-12: "glow covering the whole body"; Miko has none), night = dark warm violet (never cold blue)
    const T0 = hexRGB(tone.night ? '#8a6a9a' : tone.tint), V = hexRGB('#9a92c8'), T = T0.map((v, i) => v * 0.4 + V[i] * 0.6),   // cool violet like Miko, the room only a little (owner 2026-12-12)
      mx = Math.max(...T, 0.01), t = T.map(v => v / mx);
    const k = tone.night ? 0.3 : 0.15, br = tone.night ? 0.88 : 0.9, sat = 0.95, wl = tone.night ? 0.02 : 0.02;
    const m = t.map(v => ((1 - k) + k * v) * br * (1 - wl));
    const L = [0.2126, 0.7152, 0.0722], S = [0, 1, 2].map(r => [0, 1, 2].map(c => L[c] * (1 - sat) + (r === c ? sat : 0)));
    const cm = [0, 1, 2].map(r => S[r].map(v => f2(v * m[r])).join(' ') + ' 0 ' + f2(wl * br)).join(' ') + ' 0 0 0 1 0';
    const sd = tone.side || 1, o = 18 * scale, ri = 5 * scale, gl = Math.min(3.5 * scale, 4.5);
    const Lc = hexRGB(tone.light), pale = '#' + Lc.map(v => Math.round((v * 0.15 + 0.92 * 0.85) * 255).toString(16).padStart(2, '0')).join('');
    const shadeC = '#' + t.map(v => Math.round(v * 0.22 * 255).toString(16).padStart(2, '0')).join('');
    const F = 'mk' + id;
    return `<defs><filter id="${F}" x="-30%" y="-15%" width="160%" height="130%" color-interpolation-filters="sRGB">` +
      `<feColorMatrix in="SourceGraphic" type="matrix" values="${cm}" result="tn"/>` +
      `<feOffset in="SourceAlpha" dx="${f1(sd * o)}" dy="${f1(-o * 0.35)}" result="a1"/><feComposite in="SourceAlpha" in2="a1" operator="out" result="a2"/>` +
      `<feGaussianBlur in="a2" stdDeviation="${f1(o * 0.55)}" result="a3"/><feComposite in="a3" in2="SourceAlpha" operator="in" result="a4"/>` +
      `<feFlood flood-color="${shadeC}" flood-opacity="0.5"/><feComposite in2="a4" operator="in" result="shade"/>` +
      `<feMorphology in="SourceAlpha" operator="erode" radius="${f1(2.2 * scale)}" result="e0"/><feOffset in="e0" dx="${f1(-sd * ri)}" dy="${f1(ri * 0.3)}" result="e1"/>` +
      `<feComposite in="e0" in2="e1" operator="out" result="e2"/><feGaussianBlur in="e2" stdDeviation="${f1(ri * 0.35)}" result="e3"/><feComposite in="e3" in2="e0" operator="in" result="e4"/>` +
      `<feFlood flood-color="${pale}" flood-opacity="0.35"/><feComposite in2="e4" operator="in" result="rim"/>` +
      `<feOffset in="SourceAlpha" dx="${f1(-sd * gl * 0.9)}" dy="${f1(-gl * 0.5)}" result="g0"/><feGaussianBlur in="g0" stdDeviation="${f1(gl * 0.45)}" result="g1"/>` +
      `<feFlood flood-color="${pale}" flood-opacity="0.22"/><feComposite in2="g1" operator="in" result="g2"/><feComposite in="g2" in2="SourceAlpha" operator="out" result="glow"/>` +
      `<feMerge><feMergeNode in="tn"/><feMergeNode in="shade"/><feMergeNode in="rim"/></feMerge></filter></defs>` +
      `<g filter="url(#${F})">${mikoLines(svg)}</g>`;
  }

  window.Character = { mikoLook, mikoLines, drawActor, POSES, EXPR, BASE, BODY, HEAD, INK, RIGS, resolvePose: resolvePoseBase, animatedPose, visemeAt, talkMouth, TALK_REST };
})();
