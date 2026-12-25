"""Automatic sound plan: every beat gets up to three layers, each with a cause on screen.

  1. bed      - a room/place tone, ONLY when the scene asks ("bed": true | name; storms): none by default (owner 2026-12-07)
  2. foley    - what the picture does: entrances, steps, falls, props appearing, cards, crowd reactions, transitions
  3. emotion  - one cue from the shot's "beat": riser into a reveal, a sting on a payoff, an AUDIO CUT before a twist

Rules (studied from stickman-video-director, HyperFrames, OpenMontage, video-shotcraft):
  - a cue sits on the contact moment, not the start of the shot
  - repeated sounds rotate between takes and step down in volume when they come close together
  - camera moves get no whoosh; only scene transitions and things that move do
  - a shot can turn it off with "sound": false; hand-written "sfx" cues always win (auto cues near them are dropped)

plan(shots, lib, set_of, style) adds cues to each shot's "sfx" (marked "auto": true), an "ambience" bed where none
was given, and "musicDip" windows for audio cuts. lib = {name: path}.
"""
import hashlib, re

FAM = {
    'handburn': r'^power_up_static$',   # owner pick 2026-12-13: hands start to burn
    'steps_wood': r'^footstep_wood_\d+$', 'steps_concrete': r'^footstep_concrete_\d+$', 'steps_carpet': r'^footstep_carpet_\d+$', 'steps_snow': r'^footstep_snow_\d+$', 'steps_steel': r'^footstep_steel_\d+$',
    'steps_grass': r'^(footstep_grass_\d+|.*footstepgrass\d+)$', 'steps': r'^footstep0\d$',
    'thud': r'^(thud|thud_alt|impact_soft_heavy_\d+)$', 'punch': r'^impact_punch_(medium|heavy)_\d+$',
    'tap': r'^impact_generic_light_\d+$', 'button': r'^switch_tap$', 'pop': r'^pop(_alt\d?)?$',
    'boing': r'^(boing|aeva_boing_boing|ez_boings_.*|bf_cartoon_bounce_.*)$',
    'whoosh': r'^(whoosh|whoosh_alt|whoosh_short|artisticdude_swishes_swish_\d+|swoosh_quick|whoosh_fast|sweep_short|sweep_fast_small|wind_swoosh_short)$',
    'whoosh_big': r'^(whoosh_big|whoosh_cinematic|swoosh_slow|air_whoosh_powerful|air_woosh_deep|whoosh_swirl)$', 'fall': r'^(fall_whoosh)$',   # no slide whistle: it reads as a falling bomb (owner 2026-12-09 bunker draft)
    'riser': r'^(riser|riser_cine)$', 'hit_big': r'^(impact_cine_big|impact_bass_\d|bass_hit_short|impact_movie_epic|impact_epic_trailer|impact_deep_whoosh)$',
    'laugh_crowd': r'^(supergeek_laughter_.*)$', 'laugh_one': r'^laugh$', 'applause': r'applause', 'gasp': r'^gasp$',
    'shout': r'^starninjas_crowd_.*$', 'murmur': r'^class_murmur$',
    'paper': r'^(paper|paper_slide|paper_land|paper_page_turn|paper_move_quick|paper_slice_quick|owlish_home_202_paper_stationery_stationery_\d+)$',
    'ui': r'^(click_soft|click_00\d|ui_select_click|switch_tap|ui_popup_dry)$', 'type': r'^(typing|key_press|keyboard|typewriter_hit_soft)$', 'glitch': r'^glitch(_\d|_00\d|_alt)?$',
    'stamp': r'^(impact_plank_medium_\d+|impact_wood_heavy_\d+)$', 'marker': r'^(marker_pen_line|scribble|pen_write_paper|chalk_line)$', 'chalk': r'^(write_blackboard|chalk_line)$',
    'sparkle': r'^(sparkle(_alt\d?)?|magic|chime(_alt)?|shimmer_sparkle_sweep|sparkle_wand|light_spell)$', 'sting': r'^sting_jingles_(pizzi|hit)\d+$',
    'rimshot': r'^kevin_rimshot_(bah_dum|kdum_keesh)$', 'scratch': r'^record_scratch$', 'tick': r'^(tick|tick_00\d|clock_tick_single)$',
    'ding': r'^(ding|notification)$', 'camera': r'^(owlish_home_202_camera_camera_\d+|camera_shutter_hard|camera_lens_shutter|click_camera)$', 'rewind': r'^(tape_rewind_cine|reel_rewind|tape_rewind_fast)$', 'phone': r'^owlish_home_202_phone_phone[12]$',
    'money': r'^owlish_home_202_money_money_\d+$', 'cards': r'^casino_card_(place|slide)_\d+$', 'chips': r'^casino_chips_(stack|lay)_\d+$',
    'coin': r'^(coin|casino_chip_lay_\d)$', 'dice': r'^casino_dice_throw_\d$', 'door_open': r'^room_door_open_\d$', 'door_close': r'^room_door_close_\d$',
    'keys': r'^owlish_home_202_keys_locks_door_key_lock_door_\d+$', 'cloth': r'^owlish_home_202_cloth_cloth_\d+$',
    'latch': r'^(metal_latch|locker_\w+)$',
    'splash': r'^rubberduck_water_40_splash_\d+$', 'bubbles': r'^rubberduck_water_40_loop_bubbles_\d+$', 'icecrack': r'^crack$',   # 3D effects (2026-12-15); the owner hears each choice first
    'zap': r'^(zap|zap1|zap2|zap_two_tone)$',
    'plate': r'^impact_plate_light_\d+$', 'shopbell': r'^shop_bell(_\d+)?$', 'mug': r'^mug_knock(_\d+)?$', 'laptop': r'^laptop_close(_\d+)?$',
    'tear': r'^envelope_tear(_\d+)?$',
    # real action + place sounds (owner 2026-12-13 draft 2: "where are the action voices, environment voice"): big room
    # pieces crash, creak, scrape and tear; words like whistle / cough / crash / cracking / dragging are heard
    'clang': r'^impact_metal_heavy_\d+$', 'crash_heavy': r'^(roof_collapse_crash|crash)$', 'creak': r'^creak\d$', 'beams': r'^beams_cracking$',
    'scrape': r'^scrape_\w+$', 'tear_metal': r'^metal_door_tear$', 'whistle': r'^whistle_referee$', 'cough': r'^cough_boy$', 'cough_f': r'^cough_woman$',
    'cheer': r'^crowd_cheer_\d+$', 'scream': r'^crowd_scream_panic_\d+$', 'tv': r'^tv_murmur_muffled$', 'engine': r'^engine_lorry_idle$', 'robot': r'^mech_robotic_futuristic$', 'bus': r'^bus_arrive(_\d+)?$', 'thunder': r'^thunder$', 'drink': r'^owlish_home_202_drink_drink_\d+$',
}
VOL = {'chalk': 0.4, 'rewind': 0.45, 'steps': 0.32, 'thud': 0.6, 'punch': 0.6, 'tap': 0.45, 'pop': 0.4, 'boing': 0.45, 'whoosh': 0.38, 'whoosh_big': 0.42,
       'fall': 0.45, 'riser': 0.42, 'hit_big': 0.55, 'laugh_crowd': 0.3, 'applause': 0.45, 'gasp': 0.5, 'shout': 0.4,
       'murmur': 0.3, 'paper': 0.42, 'ui': 0.32, 'type': 0.35, 'glitch': 0.4, 'stamp': 0.55, 'marker': 0.4, 'sparkle': 0.38,
       'sting': 0.42, 'rimshot': 0.45, 'scratch': 0.45, 'tick': 0.32, 'ding': 0.38, 'camera': 0.45, 'phone': 0.42, 'money': 0.42,
       'cards': 0.42, 'chips': 0.42, 'coin': 0.42, 'dice': 0.45, 'door_open': 0.45, 'door_close': 0.5, 'keys': 0.42, 'cloth': 0.3,
       'zap': 0.4, 'plate': 0.4, 'shopbell': 0.5, 'mug': 0.5, 'laptop': 0.5, 'tear': 0.45, 'robot': 0.35, 'bus': 0.45, 'thunder': 0.5, 'drink': 0.4, 'voc': 0.55, 'crowd': 0.5, 'latch': 0.3}
VOL.update({'beams': 0.6, 'clang': 0.6, 'crash_heavy': 0.7, 'creak': 0.55, 'scrape': 0.6, 'tear_metal': 0.65, 'whistle': 0.6, 'cough': 0.6, 'cough_f': 0.6,
            'cheer': 0.5, 'button': 0.5, 'scream': 0.5, 'icecrack': 0.75, 'tv': 0.35, 'engine': 0.4})
VOL['steps'] = 0.22   # owner 2026-12-07 ("some sound which doesn't match like tun tun tun"): steps were too loud and even

# beds: place -> ambience name (first that exists)
BEDS = {
    'street': ['bed_street', 'amb_city'], 'city_night': ['bed_street', 'amb_night'], 'rooftop': ['amb_wind', 'bed_street'],
    'park': ['kresiek_amb_outside_amb_outdoor1_loop', 'birds'], 'forest': ['antoine_nature_nature_sounds_pack_ambient_ambientnatureoutside', 'birds'],
    'island': ['antoine_nature_nature_sounds_pack_stream_streamandbirds02', 'birds'], 'suburb': ['birds', 'kresiek_amb_outside_amb_outdoor1_loop'],
    'desert': ['amb_wind'], 'oldwest': ['amb_wind'], 'army': ['amb_wind'], 'space': [], 'void': [], 'blueprint': [],
    'classroom': ['bed_classroom', 'class_murmur_bed', 'class_murmur', 'room_tone'], 'hall': ['bed_auditorium', 'class_murmur_bed'],
    'hall_up': ['bed_auditorium', 'class_murmur_bed'], 'hall_day': ['bed_auditorium', 'class_murmur_bed'], 'street_night': ['bed_street'], 'theatre': ['bed_auditorium'], 'auditorium': ['bed_auditorium'],
    'corridor': ['bed_school_corridor', 'class_murmur_bed'], 'canteen': ['bed_canteen', 'class_murmur_bed'], 'cafeteria': ['bed_canteen', 'class_murmur_bed'],
    'playground': ['bed_playground'], 'gym': ['bed_gym_murmur'], 'office': ['bed_office', 'room_tone'], 'cafe': ['bed_cafe', 'amb_room'],
    'casino': ['amb_room', 'room_tone'], 'restaurant': ['bed_restaurant', 'amb_room'], 'party': ['bed_party_indoor'], 'hospital': ['bed_hospital'],
    'mall': ['bed_mall'], 'stadium': ['bed_stadium'], 'kitchen': ['bed_kitchen_home'],
    'street_stop': ['bed_street', 'amb_city'], 'bakery_front': ['bed_street', 'amb_city'], 'bakery': ['bed_bakery', 'bed_cafe'], 'clinic': ['bed_hospital'],
    'library': ['bed_library', 'room_tone'], 'car': ['bed_car'], 'car_light': ['bed_car_street', 'bed_car'], 'car_light_green': ['bed_car_street', 'bed_car'], 'hall_exam': ['bed_auditorium'], 'car': ['bed_car'],
}
# places that always carry their own sound (owner 2026-12-10: "don't miss action voice or environment, in the previous
# video you missed it in many places"): outdoors on a street, inside a shop, a clinic, a library. Music is off under them.
ALWAYS_BED = {'street_stop', 'bakery_front', 'bakery', 'clinic', 'library', 'car'}   # only new place names: other episodes' rules stay frozen
# owner 2026-12-07 ("a real school corridor ... the auditorium has no buzzing murmur"): a crowded place gets its OWN
# crowd recording (a hall audience, a corridor between classes), never one generic classroom murmur for everything
CROWD_BED = ['bed_crowd_room', 'class_murmur_bed', 'class_murmur']
# vocal reactions (owner 2026-12-07: "falling doesn't have an action voice; all types of action voice in the skill"):
# library files voc_<kind>_<group>_<n>; a person's group (boy/girl/man/woman/kid) picks the take, nearest group first
# a teen is nearer an adult take than a small child's (preview3: the hero's fall had a little kid's "whoa")
VGROUP = {'boy': ['boy', 'man', 'any', 'kid'], 'girl': ['girl', 'woman', 'any', 'kid'], 'man': ['man', 'boy'], 'woman': ['woman', 'girl'],
          'kid': ['kid', 'boy', 'girl'], 'old_man': ['old_man', 'man'], 'old_woman': ['old_woman', 'woman']}
# pose -> (vocal kind, when): 'start' = as the pose begins, 'land' = when the body lands (the next lying pose)
VOCAL = {'fall': ('whoa', 'start'), 'fallFwd': ('whoa', 'start'), 'power': ('effort', 'start'),
         'punch': ('effort', 'start'), 'push': ('effort', 'start'), 'throw': ('effort', 'start'), 'lift': ('effort', 'start'),
         'jump': ('effort', 'start'), 'run': (None, None)}


def fam_of(name):
    for k_, r_ in FAM.items():
        if re.match(r_, name or ''):
            return k_
    return None


def voice_groups(cast, hero='boy'):
    """who -> voice group. A cast entry's "group" wins; else its voice role tells (teen_m -> boy, female -> woman...)."""
    g = {'you': hero}
    for who, c in (cast or {}).items():
        if not isinstance(c, dict):
            continue
        v = str(c.get('group') or '')
        if not v:
            vo = str(c.get('voice') or '')
            v = 'girl' if 'teen_f' in vo else 'boy' if 'teen_m' in vo else 'kid' if 'kid' in vo else 'woman' if 'female' in vo else 'man' if vo else                 'kid' if who.startswith('kid') else ''
        if v:
            g[who] = v
    return g
INDOOR = ['room_tone', 'amb_room']
COMIC = {'boing', 'pop', 'sparkle', 'rimshot', 'ding', 'sting', 'dizzy', 'chime'}   # cartoon families (a real-tone episode skips them)
CROWD_PLACES = {'classroom', 'casino', 'restaurant', 'cafeteria', 'canteen', 'party', 'office'}
NIGHT_OUT = ['crickets', 'amb_night']
RAIN = ['amb_rain', 'rain']

POSE = {'fall': ('thud', 0.32), 'fallFwd': ('thud', 0.32), 'lieFwd': ('cloth', 0.2), 'jump': ('boing', 0.05), 'punch': ('punch', 0.14), 'facepalm': ('tap', 0.2), 'type': ('type', 0.1),
        'phone': ('phone', 0.15), 'sit': ('cloth', 0.15), 'lie': ('cloth', 0.2), 'power': ('sparkle', 0.1), 'crouch': ('cloth', 0.1)}
def use_actions(table):
    """a 3D episode: the action moves and 3D effects bring their own sounds, timed to their own movement (actions.json)"""
    for k, v in table.get('actions', {}).items():
        if v.get('sound'):
            POSE[k] = (v['sound'][0], v['sound'][1])
        if v.get('strike') and k not in VOCAL:
            VOCAL[k] = ('effort', 'start')
        if k in ('knockback', 'dropDown'):
            VOCAL[k] = ('whoa', 'start')
    for k, v in table.get('effects', {}).items():
        FX[k] = v.get('sound')
    POSE['pressButton'] = ('button', 0.6)   # owner pick 2026-12-16: a button clicks, it does not knock
    FX['electric'] = None   # sparks: the old kit's zap is a science-fiction beam, never approved (owner 2026-12-16 "who approved it"); a real spark sound is placed by hand once the owner picked one
PROP = {'money': 'money', 'cashStack': 'money', 'moneyBag': 'money', 'coin': 'coin', 'goldBar': 'hit_big', 'card': 'cards', 'chip': 'chips',
        'dice': 'dice', 'phone': 'phone', 'book': 'paper', 'closedBook': 'paper', 'paper': 'paper', 'letter': 'paper', 'newspaper': 'paper',
        'scroll': 'paper', 'calendar': 'paper', 'key': 'keys', 'camera': 'camera', 'coffee': 'drink', 'potion': 'drink', 'lightning': 'zap',
        'crossword': 'paper', 'envelope': 'tear', 'fridgeSheet': 'paper', 'cardPiles': 'paper', 'cardName': 'paper', 'shoebox': 'paper',
        'trousers': 'cloth', 'laundryBasket': 'cloth', 'plate': 'plate', 'cerealBowl': 'plate', 'marker': 'marker', 'laptop': 'ui', 'robot': 'robot',
        'gem': 'sparkle', 'star': 'sparkle', 'crown': 'sparkle', 'trophy': 'sparkle', 'bulb': 'ding', 'exclaim': 'pop', 'question': 'pop'}
FX = {'shake': 'hit_big', 'impact': 'punch', 'flash': 'camera', 'sparkles': 'sparkle', 'aura': None, 'beam': None,   # light makes no sound (owner 2026-12-09 bunker draft 3: a zap on the daylight beam)
      
      'confetti': 'pop', 'moneyRain': 'money', 'dizzy': 'boing', 'smoke': 'whoosh'}
# a prop's animation makes its own sound: (type, anim) first, then the anim alone (2026-12-10)
PROP_ANIM = {('laptop', 'slam'): 'laptop', ('doorBell', 'swing'): 'shopbell', ('coffee', 'tip'): 'mug', ('card', 'fall'): 'paper', ('card', 'drop'): 'paper',
             ('robot', 'slide'): 'robot', ('envelope', 'tip'): 'tear'}
_PK = {}
def _PEAKS():
    """assets/sfx/peaks.json: each sound's loudest moment (s into the file)"""
    if not _PK:
        import json as _json, os as _os
        pth = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), '..', 'assets', 'sfx', 'peaks.json')
        _PK.update(_json.load(open(pth)) if _os.path.exists(pth) else {'_': 0})
    return _PK


def sprite_fam(of, anim):
    """the sound of a room piece moving (a sprite prop): by what it is made of and what it does (owner 2026-12-13 draft 2:
    the roof crash played a paper sound, the torn-off garage door and the dragged lorry were silent)"""
    of = str(of or '').lower()
    metal = re.search(r'bar|rail|pole|beam_?steel|weight', of); door = 'door' in of
    vehicle = re.search(r'car|coach|lorry|truck|bus|van', of)
    if anim in ('fall', 'drop', 'tip'):   # a coach / car landing is metal, not a roof collapse (owner 2026-12-13 review)
        return 'clang' if (metal or vehicle) else 'crash_heavy'
    if anim in ('shake', 'lift'):   # owner 2026-12-13 review: a barbell / car lift played "beams cracking"
        if re.search(r'roof|beam|ceiling|rafter', of):
            return 'beams'
        return None if metal else 'creak'
    if anim == 'slide':
        return 'tear_metal' if door else ('scrape' if re.search(r'lorry|truck', of) else None)
    return None
# narration words that are sounds: placed at the word unless one like it is already there (owner 2026-12-13 draft 2)
SAID_ADD = [(r'whistles?', 'whistle'), (r'cough(s|ed|ing)?', 'cough'), (r'crash(es|ed|ing)?', 'crash_heavy'),
            (r'(crack|creak)(s|ed|ing)?', 'creak'), (r'drag(s|ged|ging)?|scrap(e|es|ed|ing)', 'scrape'),
            (r'cheer(s|ed|ing)?', 'cheer'), (r'scream(s|ed|ing)?', 'scream'), (r'news', 'tv')]
SAID_NOT = {'no', 'not', 'never', 'without', 'nobody', "don't", "didn't", "doesn't", "isn't", "wasn't"}
# a 3D room's own name says what place it is (gym_pe, hill_road_bottom, motorway_bridge): its sound bed
# owner 2026-12-14: gym = bed_gym_murmur (a 3 s classroom-chatter loop the owner picked), never the echoing basketball bed_gym
ROOM_BEDS = [(r'gym', ['bed_gym_murmur']), (r'kitchen', ['bed_kitchen_home']), (r'corridor|stairs', ['bed_school_corridor']),
             (r'class', ['bed_classroom']), (r'library', ['bed_library']), (r'snow', ['bed_snow_field']), (r'field|playground', ['bed_playground']), (r'mall', ['bed_mall']),
             (r'street|road|bridge|motorway|crash|carlift', ['bed_street', 'amb_city']), (r'tent|fair', ['bed_playground', 'bed_park_day']),
             (r'concert', ['bed_stadium', 'bed_street']), (r'festival|square|plaza', ['bed_festival_murmur', 'bed_street'])]   # the stadium bed chants (owner 2026-12-16)   # a crowd out of doors, never a classroom's murmur (2026-12-16)
OUTDOOR_ROOM = r'street|road|bridge|motorway|field|playground|tent'
FIRE_FX = {'fireReal', 'fire', 'embers'}
ANIM = {'slam': 'door_close', 'bang': 'door_close', 'tip': 'thud', 'fall': 'paper', 'drop': 'thud'}
OVER = {'fact': 'paper', 'title': 'whoosh_big', 'big': 'tap', 'stamp': 'stamp', 'date': 'type', 'label': 'pop', 'vs': 'hit_big',
        'timer': 'pop', 'headline': 'tap', 'daystamp': None,   # the day stamp lands silently (owner 2026-12-09 bunker draft: a swish over the voice)
        'later': 'whoosh', 'app': 'ui'}  # SAMPLE overlays (2026-12-07)
TRANS = {'wipe': ('whoosh', 0.12), 'cover': ('whoosh', 0.1), 'seam': ('whoosh', 0.15), 'boom': ('whoosh_big', 0.1),
         'zoomThrough': ('whoosh_big', 0.2), 'zoomthrough': ('whoosh_big', 0.2), 'dive': ('whoosh_big', 0.05), 'drop': None,   # silent: any fall sound reads as a bomb (owner 2026-12-09 bunker drafts 2 + 3)
         
         'paper': ('paper', 0.05), 'redline': ('marker', 0.0), 'irisFrom': ('whoosh', 0.1), 'blurSwap': ('whoosh', 0.15), 'whip': ('whoosh', 0.0), 'zoom': ('whoosh', 0.0)}
CROWD = {'laugh': ['laugh_crowd'], 'cheer': ['applause'], 'gasp': ['gasp', 'murmur'], 'shock': ['gasp'], 'scared': ['gasp'],
         'boo': ['shout'], 'point': ['murmur'], 'awe': ['murmur'], 'doubt': ['murmur'], 'mixed': ['murmur']}


def refused():
    """sounds the owner heard and said no to (config/sounds_approved.json)"""
    import json, os
    f = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'config', 'sounds_approved.json')
    return {k.lower() for k in (json.load(open(f, encoding='utf-8')).get('refused') or {})} if os.path.exists(f) else set()


def approved():
    """sounds the owner heard and said yes to: config/sounds_approved.json + the 'owner' lines of SOURCES.txt"""
    import json, os
    R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = set()
    f = os.path.join(R, 'config', 'sounds_approved.json'); g = os.path.join(R, 'assets', 'sfx', 'SOURCES.txt')
    if os.path.exists(f):
        out |= {k.lower() for k in (json.load(open(f, encoding='utf-8')).get('approved') or {})}
    if os.path.exists(g):
        out |= {re.split(r'[\t|]', l, maxsplit=1)[0].strip().lower().replace('.mp3', '') for l in open(g, encoding='utf-8') if 'owner' in l.lower()}
    return out


class Picker:
    """Rotating takes: never the same file twice in a row for a family; quieter when repeated close together."""
    def __init__(self, lib, seed, approved=None):
        lib = {k: v for k, v in lib.items() if k not in refused()} if isinstance(lib, dict) else [k for k in lib if k not in refused()]   # never pick a sound the owner said no to
        self.lib, self.seed, self.recent, self.last_t = lib, seed, {}, {}
        names = sorted(lib)
        self.fams = {f: [n for n in names if re.match(rx, n)] for f, rx in FAM.items()}
        if approved:   # style.approvedSounds (2026-12-17): where the owner has said yes to a clip of a family, only those play by themselves
            self.fams = {f: ([n for n in v if n.lower() in approved] or v) for f, v in self.fams.items()}
        for n in names:
            m = re.match(r'^((?:voc|crowd)_.+)_\d+$', n)
            if m:
                self.fams.setdefault(m.group(1), []).append(n)
            elif n.startswith('voc_'):   # a person's own single clip (voc_scream_pike) is its own family (crush 2026-12-14)
                self.fams.setdefault(n, []).append(n)

    def has(self, fam):
        return bool(self.fams.get(fam))

    def own_laugh(self, who, grp):
        """One laugh per person for the whole video, and never the same clip as another person (owner 2026-12-08:
        Mike, you and a kid all used voc_laugh_boy_1; Mum's laugh was a boy's). -> clip name or None"""
        own = self.__dict__.setdefault('_own', {})
        if who in own:
            return own[who]
        taken = set(own.values())
        cands = []
        order = {'boy': ['boy', 'kid', 'any', 'man'], 'girl': ['girl', 'kid', 'woman'], 'kid': ['kid', 'boy', 'girl', 'any'],
                 'woman': ['woman', 'girl'], 'man': ['man', 'any', 'boy']}.get(grp, [grp] if grp else ['kid', 'any'])
        for gg in order:
            for kind in ('laugh', 'giggle'):
                cands += [n for n in self.fams.get(f'voc_{kind}_{gg}', []) if n not in cands]
        free = [n for n in cands if n not in taken]
        pick = (free or cands or [None])[0]
        own[who] = pick
        return pick

    def pick(self, fam, t_abs):
        c = self.fams.get(fam) or []
        if not c:
            return None, 0
        rec = self.recent.setdefault(fam, [])
        avoid = set(rec[-min(3, len(c) - 1):]) if len(c) > 1 else set()
        h = int(hashlib.sha1(f'{self.seed}|{fam}|{len(rec)}'.encode()).hexdigest(), 16)
        pool = [n for n in c if n not in avoid] or c
        name = pool[h % len(pool)]
        rec.append(name)
        vol = VOL.get(fam.split('_')[0] if fam.startswith(('steps', 'voc_', 'crowd_')) else fam, 0.4)
        prev = self.last_t.get(fam)
        if prev is not None and t_abs - prev < 2.0:
            vol *= 0.8
        self.last_t[fam] = t_abs
        return name, round(vol, 3)


def bed_for(shot, set_spec, preset, lib):
    time = (set_spec or {}).get('time', '') if isinstance(set_spec, dict) else ''
    items = (set_spec or {}).get('items', []) if isinstance(set_spec, dict) else []
    indoor = any(it.get('type') == 'room' for it in items) or bool((set_spec or {}).get('room3d') if isinstance(set_spec, dict) else False)
    cands = []
    if preset and preset not in BEDS and '_' in str(preset) and str(preset).rsplit('_', 1)[0] in BEDS:      # a version of a room (cafe_boom, cafe_broken, kitchen_night) sounds like the room (2026-12-22: cafe_boom got a classroom murmur)
        preset = str(preset).rsplit('_', 1)[0]
    if time == 'storm':
        cands = RAIN
    elif preset in BEDS:
        cands = BEDS[preset]
    elif preset and any(re.search(rx, str(preset)) for rx, _ in ROOM_BEDS):
        cands = next(c for rx, c in ROOM_BEDS if re.search(rx, str(preset)))
        if re.search(OUTDOOR_ROOM, str(preset)) and (time == 'night' or 'night' in str(preset)):
            pass   # 2026-12-13: amb_night is mostly hiss when raised to be heard; night streets keep the street bed
    elif preset:
        cands = INDOOR if preset not in ('street', 'park') else ['bed_street', 'amb_city']
    elif indoor:
        cands = INDOOR
    elif time in ('night',):
        cands = NIGHT_OUT
    elif items:
        cands = ['kresiek_amb_outside_amb_outdoor1_loop', 'amb_wind']
    for c in cands:
        if c in lib:
            return c
    return None


def floor_steps(preset, set_spec):
    if preset in ('park', 'forest', 'island', 'suburb', 'army'):
        return 'steps_grass'
    if preset in ('street', 'city_night', 'prison', 'rooftop', 'oldwest', 'desert', 'hospital', 'lab', 'corridor', 'canteen'):
        return 'steps_concrete'
    if preset in ('bedroom', 'livingroom', 'mansion', 'victorian'):
        return 'steps_carpet'
    import re as _r   # owner 2026-12-13 draft 1: wood footsteps on roads, pavements, fields and garages: read the place's own name
    nm = str(preset or '').lower()
    if _r.search(r'snow|winter|festival', nm):   # the winter square (2026-12-16: wood steps in the snow)
        return 'steps_snow'
    if _r.search(r'gravity|steel|bunker', nm):   # a steel floor sounds like steel (owner 2026-12-16)
        return 'steps_steel'
    if _r.search(r'basement|cellar|vault|canteen|_front\b|square|plaza|forecourt', nm):   # hard floors
        return 'steps_concrete'
    if _r.search(r'campus|path|sidewalk|library_back|hospital|ward|clinic|waiting|\blab|_lab|bath|shower|toilet', nm):   # paths, tiles and hospital floors (2026-12-17: wood steps on a campus path and in a ward)
        return 'steps_concrete'
    if _r.search(r'field|park|garden|grass|lawn|meadow|forest|pitch', nm):
        return 'steps_grass'
    if _r.search(r'road|street|hill|bridge|garage|yard|playground|car|pavement|stairs|corridor|hall(way)?\b|outside|outdoor|town|shop|centre|center|tent|platform|station|subway', nm):
        return 'steps_concrete'
    if _r.search(r'bed|living|lounge|office', nm):
        return 'steps_carpet'
    return 'steps_wood'


def plan(shots, lib, src_shots, seed, style=None):
    import random as _random
    P = Picker(lib, seed, approved() if (style or {}).get("approvedSounds") else None)
    report = []
    groups = (style or {}).get('groups') or {}
    for who, nm in ((style or {}).get('laughs') or {}).items():   # a cast entry's own "laugh" clip wins (owner 2026-12-10: Mike got a second, kid laugh)
        if nm in lib and nm not in P.__dict__.setdefault('_own', {}).values():   # owner 2026-12-13: Jace laughed with Mike's clip
            P.__dict__.setdefault('_own', {})[who] = nm
    for who in groups:            # the same laugh for a person in every chapter: assign in cast order, not first-to-laugh
        P.own_laugh(who, groups[who])
    rng = _random.Random(seed)
    # sound tone (owner 2026-12-13 draft 1): "real" = a serious story: no cartoon families from the automatic picker.
    # Default: real for new-look episodes (style.look miko), comic for the older comedy look; style.sfxTone overrides.
    REAL = ((style or {}).get('sfxTone') or ('real' if (style or {}).get('look') == 'miko' else 'comic')) == 'real'
    # (chapter time, family) of every cue planned: a person's track carries on into the next shot, and the cut must not
    # play the same fall / laugh / step twice (preview2: two thuds, two laughs, footsteps in lockstep at each cut)
    emitted = []
    # a sound already placed by hand (stage "sfx") is not doubled by an auto cue of the same clip (owner 2026-12-11:
    # the customer's and Mike's laughs played twice: the hand-placed one plus the automatic one)
    handset = [(x['start'] + float(c.get('t', 0)) + float(c.get('offset', 0)), c.get('name')) for x in shots
               for c in (x.get('sfx') or []) if isinstance(c, dict) and not c.get('auto') and c.get('t') is not None]

    def vfam(P, kind, grp, who=None):
        # a cast member's own clip wins everywhere, hand-placed or automatic (crush 2026-12-14: Mike's and Nia's own scream/oof)
        own_v = ((((style or {}).get('vocs') or {}).get(who) or {}).get(kind) or '') if who else ''
        if own_v and own_v.lower() in lib:
            return own_v
        for gg in VGROUP.get(grp, [grp]) + ['any']:   # (a group listed earlier wins)
            if gg and P.has(f'voc_{kind}_{gg}'):
                return f'voc_{kind}_{gg}'
        return None
    # owner 2026-12-11 ("it's so quiet you can hear the clock ... why is the murmur not stopped after the gasp"): a line
    # that says the place goes quiet ends the crowd murmur there, from the crowd's gasp just before it if there is one,
    # until the story moves to another place (a shot that names its own "ambience" keeps it)
    import re as _re
    _place = lambda k: (src_shots[k] if k < len(src_shots) else {}).get('set')
    _hush = set()
    for k, x in enumerate(shots):
        if _re.search(r"\b(so quiet|goes quiet|falls quiet|dead quiet|silen(t|ce)|pin drop|hush(ed)?)\b", str(x.get('at') or ''), _re.I):
            j = k
            while j > 0 and _place(j - 1) == _place(k) and not any('gasp' in str((c or {}).get('name', '')) for c in (shots[j].get('sfx') or []) if isinstance(c, dict)):
                j -= 1
            if not any('gasp' in str((c or {}).get('name', '')) for c in (shots[j].get('sfx') or []) if isinstance(c, dict)):
                j = k
            else:
                j += 1   # the gasp's own shot keeps its murmur; the quiet starts at the next cut
            while j < len(shots) and _place(j) == _place(k):
                _hush.add(j); j += 1
    # a burning place keeps its crackle on every shot inside it, not only the shots that draw flames (owner 2026-12-13:
    # "no burning sound" in the garage): fire spreads to the next / previous shots in the same place
    # a fire drawn on a TV / phone screen is news footage, not a fire in the room (2026-12-13: crackle under breakfast)
    _fire = {k for k, x in enumerate(shots) if any((f or {}).get('type') in FIRE_FX and not (f or {}).get('screen') for f in x.get('fx') or [])}
    for k in sorted(_fire):
        for step in (1, -1):
            j = k + step
            while 0 <= j < len(shots) and _place(j) == _place(k) and j not in _fire:
                _fire.add(j); j += step
    # owner 2026-12-13 ("after the fire on the news there is no news murmur"): the news on a TV (a headline, or footage
    # drawn on a screen) is heard under every shot of that place, as a bed, not one 1 s cue on the headline shot
    _news = {k for k, x in enumerate(shots) if any((o or {}).get('type') == 'headline' for o in x.get('overlays') or [])
             or any((f or {}).get('screen') for f in x.get('fx') or [])}
    for k in sorted(_news):
        for step in (1, -1):
            j = k + step
            while 0 <= j < len(shots) and _place(j) == _place(k) and j not in _news:
                _news.add(j); j += step
    # owner 2026-12-13 (pick "burning hands power_up_static"): warm hand glow starting is heard once, where it first appears
    # (not on every shot that carries it on); a cold/blue glow (frost) stays silent
    def _warm_glow(x):
        for f in x.get('fx') or []:
            if (f or {}).get('type') == 'handGlow':
                c = str(f.get('color') or '#ff8a3a').lstrip('#')
                try:
                    r, b = int(c[0:2], 16), int(c[4:6], 16)
                except ValueError:
                    r, b = 255, 0
                if r > b:
                    return f
        return None
    _glow_start = {k: _warm_glow(x) for k, x in enumerate(shots) if _warm_glow(x) and not (k > 0 and _warm_glow(shots[k - 1]))}
    for i, s in enumerate(shots):
        if s.get('sound') is False:
            continue
        if i in _hush and not (src_shots[i] if i < len(src_shots) else {}).get('ambience'):
            s['bed'] = False; s.pop('ambience', None); s['hush'] = True   # the music stays off too: a quiet room has no score
        S = s['start']; dur = s['end'] - S
        src = src_shots[i] if i < len(src_shots) else {}
        st0 = src.get('set')
        # the place: a preset name, a location "@name" (3D rooms: "@classroom"), or {"preset"} / {"room"}
        preset = (st0[1:] if st0.startswith('@') else st0) if isinstance(st0, str) else (st0.get('preset') or st0.get('room') or st0.get('location') if isinstance(st0, dict) else None)
        spec = s.get('set') if isinstance(s.get('set'), dict) else {}
        cues = []

        def add(fam, t, why, vol_mul=1.0, ln=None, pre=False):
            # only a riser may start before its shot (pre); a cue from a person's track belongs to the shot it happens in
            if fam is None or t is None or t < (-1.5 if pre else -0.02) or t > dur + 0.2:
                return
            base = 'steps' if fam.startswith('steps') else fam
            if any(f == base and abs(S + t - at) < 0.25 for at, f in emitted):
                return
            if REAL and (base in COMIC or (base == 'hit_big' and not str(why).startswith(('overlay', 'counter')))):
                return   # owner 2026-12-13 draft 1: boing on jumps, pop on props, sparkle on powers, epic hits on quiet lines
            name, vol = P.pick(fam, S + t)
            ds = (style or {}).get('doorSounds') or {}
            if name and fam in ('door_open', 'door_close') and ds.get(fam.split('_')[1]):
                # an episode can name its own door sounds (owner 2026-12-10: a bunker's doors are heavy steel hatches,
                # not a house door); a door that already has its own named sound in this shot plays only that one
                name = ds[fam.split('_')[1]]
                if fam == 'door_open':   # a chosen door-opening sound is meant to be heard (owner 2026-12-10: buried under the voice)
                    vol_mul = max(vol_mul, 0.9 / max(vol, 1e-3))
                if any(isinstance(x, dict) and x.get('name') in ds.values() and not x.get('auto')
                       and abs(float(x.get('t', t)) - t) < 1.0 for x in (s.get('sfx') or [])):
                    return
            if name:
                extra = {'len': round(ln, 2)} if ln else {}
                if pre:   # a build-up (riser) peaks ON the cut: start it its own peak time early, and the mix must not move it
                    # again (owner 2026-12-13 draft 2: the gym-to-lorry whoosh peaked 1.2 s before the cut)
                    t = -float(_PEAKS().get(name, -t) or -t); extra['noPeak'] = True
                    # 2026-12-14 (owner I4 "the whoosh is not timed to the cut"): the mix ends every sound at its shot's cut
                    # with a fade, so a riser peaking ON the cut lost its peak. It carries 0.35 s past the cut.
                    extra['carry'] = True; extra['len'] = round(-t + 0.35, 2)
                emitted.append((S + t, base))
                cues.append(dict({'name': name, 't': round(t, 3), 'vol': round(vol * vol_mul, 3), 'auto': True, 'why': why}, **extra))

        # 1. bed: owner 2026-12-07 ("switch to music + action sounds"): the reference channels (IFOLOGY, MikoIf)
        #    never run a constant room/outdoor tone, so there is none by default. A scene that needs one asks for it
        #    ("bed": true or a sound name on the shot); a storm set keeps its rain; "ambienceBeds": true restores all.
        want_bed = s.get('bed') or (style or {}).get('ambienceBeds') or (spec.get('time') == 'storm') or (preset in ALWAYS_BED) \
            or (REAL and bool(re.search(OUTDOOR_ROOM, str(preset or '')))) \
            or (REAL and len(s.get('actors') or []) >= 2 and bool(re.search(r'class|gym|corridor|stairs|canteen|hall|mall|library', str(preset or ''))))   # a school room (stairwells too, review 2026-12-13) with people in it murmurs (owner 2026-12-13: no murmur in the class)
        if REAL and not s.get('ambience') and s.get('bed') is not False and not isinstance(s.get('bed'), str) and i in _fire:   # a bed named on the shot wins (owner 2026-12-22: the camera hiss under the camera picture was lost under the fire)
            fb = next((x for x in ('fire', 'antum_fire_fire_1') if x in lib), None)
            if fb:
                s['ambience'] = fb; s.setdefault('ambienceDb', -38)   # a fire on screen is heard crackling (owner 2026-12-13)
        if REAL and not s.get('ambience') and s.get('bed') is not False and not isinstance(s.get('bed'), str) and i in _news and 'tv_murmur_muffled' in lib:
            s['ambience'] = 'tv_murmur_muffled'   # the TV news runs under the whole scene (see _news)
        # owner 2026-12-07 ("what kind of class is silent, where is the background noise"): a place full of people
        # (a seated class, a crowded room) is never dead silent: its crowd bed runs under the shot, louder than a room
        # tone but still under the voice (crowdDb, default -30 dB mean; owner 2026-12-07: at -40 "the class murmur is too low, almost not
        # listenable").
        # owner 2026-12-07 ("no background noise even though there is a crowd", the school hall): a crowd is counted
        # by HEADCOUNT, not by a list of place names (the old list missed the hall and the corridor): 2+ seated extras,
        # or 4+ people on screen anywhere, is a crowded place and gets the murmur bed.
        npeople = len(s.get('actors') or [])
        crowd = (preset in CROWD_PLACES and sum(1 for a in (s.get('actors') or []) if a.get('extra')) >= 2)             or sum(1 for a in (s.get('actors') or []) if a.get('extra')) >= 2 or npeople >= 4
        if crowd and s.get('bed') is not False:
            want_bed = want_bed or True
            s.setdefault('ambienceDb', -50)   # owner 2026-12-08: preview3 "the background murmur is loud, tone it down" (-30 -> -36), "slightly more" (-39), preview4 "tone down the murmur more" (-45), script v3 "lower murmur too" (-50)
        if not s.get('ambience') and s.get('bed') is not False and want_bed:
            b = s.get('bed') if isinstance(s.get('bed'), str) else bed_for(s, spec, preset, lib)
            if crowd and isinstance(b, str) and not b.startswith('bed_') and 'murmur' not in b and not isinstance(s.get('bed'), str):
                b = next((x for x in CROWD_BED if x in lib), b)   # a crowd murmurs, a room tone is not a crowd
            if b:
                s['ambience'] = b
        steps = floor_steps(preset, spec)
        if not P.has(steps):
            steps = 'steps'
        # 2. foley from what happens on screen
        def moved(a):
            pts = sorted(a.get('path') or [], key=lambda p: float(p.get('t', 0)))
            return sum(abs(float(p1.get('x', 0)) - float(p0.get('x', 0))) + abs(float(p1.get('y', 0)) - float(p0.get('y', 0))) for p0, p1 in zip(pts, pts[1:]))
        # footsteps for ONE walker per shot (the hero first, else whoever moves most): two walkers' steps at the same
        # 0.42 s beat read as a drum ("tun tun tun"); steps are uneven (0.44-0.52 s, +-30 ms) and vary in level
        movers = [a for a in (s.get('actors') or []) if not a.get('extra') and moved(a) >= 3]
        walker = max(movers, key=lambda a: ((a.get('who') or a.get('id')) == 'you', moved(a)), default=None)
        step_mul = 0.7 if crowd else 1.0      # under a crowd bed, steps sit back
        for a in s.get('actors', []) or []:
            who_ = a.get('who') or a.get('id')
            grp = None if a.get('extra') else groups.get(who_)
            if a.get('extra'):
                # background people: a door they use and a locker they open, quietly; no steps, no vocals, no pose foley
                for d in a.get('doors', []) or []:
                    add('door_open' if d.get('kind') == 'open' else 'door_close', float(d['t']), f'{who_} door {d.get("kind")}', 0.45)
                if a.get('life') == 'locker':
                    for k in a.get('poses', []) or []:
                        if k.get('pose') == 'reach':
                            ks = sorted(a.get('poses') or [], key=lambda z: float(z.get('t', 0)))
                            end = next((float(z['t']) for z in ks if float(z.get('t', 0)) > float(k.get('t', 0)) and z.get('pose') != 'reach'), None)
                            add('latch', (end if end is not None else float(k.get('t', 0)) + 1.5) - 0.1, f'{who_} shuts their locker', 0.7)
                continue
            en, t0 = a.get('enter'), float(a.get('from') or 0)
            if en in ('left', 'right'):
                for k in range(3):
                    add(steps, t0 + 0.12 + k * 0.3, 'enters')
            elif en == 'drop':
                add('thud', t0 + 0.42, 'lands')
            elif en == 'pop':
                add('pop', t0, 'appears')
            if a.get('path') and a is walker:
                # steps only where the position changes (owner 2026-12-07 preview1: a block path starts with a long
                # stand-still segment, and steps used to play from the shot start, long before anyone moved)
                pts = sorted(a['path'], key=lambda p: float(p.get('t', 0))); n = 0
                slides = lambda t: next((k.get('pose') for k in sorted(a.get('poses') or [], key=lambda k: -float(k.get('t', 0))) if float(k.get('t', 0)) <= t + 0.05), None) in ('skidBack', 'knockback', 'float', 'fly', 'towed')      # somebody pushed back or flying takes no steps (2026-12-21: Ox walked audibly while he slid)
                for p0, p1 in zip(pts, pts[1:]):
                    if abs(float(p1.get('x', 0)) - float(p0.get('x', 0))) + abs(float(p1.get('y', 0)) - float(p0.get('y', 0))) < 3:
                        continue
                    t, end = float(p0.get('t', 0)), float(p1.get('t', 0))
                    if slides(t):
                        continue
                    while t < end - 0.1 and n < 10:
                        add(steps, t + rng.uniform(-0.03, 0.03), 'walks', step_mul * rng.uniform(0.7, 1.0)); t += rng.uniform(0.44, 0.52); n += 1
            if a.get('exit') and a.get('exitAt') is not None:
                ex = a['exit']; t0 = float(a['exitAt'])
                if ex in ('left', 'right'):
                    add(steps, t0, 'leaves'); add(steps, t0 + 0.3, 'leaves')
                elif ex == 'poof':
                    add('pop', t0, 'vanishes')
            for d in a.get('doors', []) or []:   # walked through a door (blocking): it opens, then shuts behind them
                add('door_open' if d.get('kind') == 'open' else 'door_close', float(d['t']), f'door {d.get("kind")}')
            last = None
            pl = a.get('poses', []) or []
            def landing(ki):
                # the lying pose that ends a fall: the next lie/sleep key within 2 s, even past a neutral key in between
                # (a fall with "for" reverts to standing before the lie key: preview3 lost its landing oof that way)
                t_ = float(pl[ki].get('t', 0))
                for k2 in pl[ki + 1:]:
                    if float(k2.get('t', 0)) - t_ >= 2.0:
                        break
                    if k2.get('pose') in ('lie', 'sleep', 'lieFwd'):
                        return k2
                return None
            for ki, k in enumerate(pl):
                p = k.get('pose')
                if isinstance(p, str) and p != last and p in POSE and not (p == 'phone' and 'phone' in str(last).lower()):   # already on the phone: taking it from the ear is no new ring (2026-12-19)
                    fam, off = POSE[p]
                    tt = float(k.get('t', 0)) + off
                    nx = landing(ki) if p in ('fall', 'fallFwd') else (pl[ki + 1] if ki + 1 < len(pl) else None)
                    if p in ('fall', 'fallFwd') and nx and nx.get('pose') in ('lie', 'sleep', 'lieFwd') and 0 < float(nx['t']) - float(k.get('t', 0)) < 2.0:
                        tt = float(nx['t'])   # the thud is the landing, when the body is on the floor (not mid-air)
                    add(fam, tt, f'pose {p}')
                if isinstance(p, str) and p != last and grp and VOCAL.get(p, (None,))[0]:
                    kind, when = VOCAL[p]
                    t_p = float(k.get('t', 0)); nx = landing(ki) if p in ('fall', 'fallFwd') else (pl[ki + 1] if ki + 1 < len(pl) else None)
                    hold = (float(nx['t']) - t_p) if nx else 2.0
                    own_v = (((style or {}).get('vocs') or {}).get(who_) or {}).get(kind)   # a cast member's own clip (owner 2026-12-13: Mike's own "whoa")
                    if t_p < -0.2:
                        pass   # the pose began in an earlier picture: its voice was heard there, not once more after every cut (villain 2026-12-21)
                    elif own_v and own_v.lower() in lib:
                        t_p = max(0.0, t_p)
                        emitted.append((S + t_p, 'voc'))
                        cues.append({'name': own_v, 't': round(t_p + 0.02, 3), 'vol': round(VOL.get('voc', 0.55) * (0.5 if kind == 'strain' else 1), 3), 'auto': True, 'why': f'{who_} {kind} (own)'})   # owner 2026-12-13: strain too loud, -6 dB
                    else:
                        add(vfam(P, kind, grp, who_), t_p + 0.02, f'{who_} {kind}', 0.5 if kind == 'strain' else 1.0, min(4.0, hold + 0.3) if kind == 'strain' else None)
                    if p in ('fall', 'fallFwd') and nx and nx.get('pose') in ('lie', 'sleep', 'lieFwd') and 0 < hold < 2.0:
                        add(vfam(P, 'oof', grp, who_), float(nx['t']) + 0.04, f'{who_} lands: oof')
                if p == 'run':
                    for j in range(4):
                        add(steps, float(k.get('t', 0)) + 0.1 + j * 0.24, 'runs', 0.9)
                    # 2026-12-13: a story person who runs 1.2 s+ is heard breathing (the breath check asked for it by hand
                    # every time); extras and dogs stay quiet
                    nx = pl[ki + 1] if ki + 1 < len(pl) else None
                    run_len = (float(nx['t']) if nx else dur) - float(k.get('t', 0))
                    if grp and run_len >= 1.2:
                        own_p = (((style or {}).get('vocs') or {}).get(who_) or {}).get('pant')   # a cast member's own breath (owner 2026-12-13: Mike's own pant)
                        if own_p and own_p.lower() in lib:
                            t_r = float(k.get('t', 0)) + 0.15
                            if not any(f == 'voc' and abs(S + t_r - at) < 0.25 for at, f in emitted):
                                emitted.append((S + t_r, 'voc'))
                                cues.append({'name': own_p, 't': round(t_r, 3), 'vol': round(VOL.get('voc', 0.55) * 0.6, 3), 'len': round(min(4.0, run_len), 2), 'auto': True, 'why': f'{who_} runs: breath (own)'})
                        else:
                            add(vfam(P, 'pant', grp, who_), float(k.get('t', 0)) + 0.15, f'{who_} runs: breath', 0.45, min(4.0, run_len))
                last = p
        # reactions on faces make sound (owner 2026-12-07: "when laughing people, no laughter"): each burst of laugh
        # (face or pose) onsets within 0.6 s is one cue: 2+ people -> crowd laughter, one person -> a single laugh;
        # 2+ people turning shocked / scared together -> a gasp.
        def onsets(kinds_face, kinds_pose):
            out = []
            for a in s.get('actors', []) or []:
                for key, kinds in (('faces', kinds_face), ('poses', kinds_pose)):
                    prev = None
                    for k in a.get(key, []) or []:
                        v = k.get('face' if key == 'faces' else 'pose')
                        if v in kinds and prev not in kinds and float(k.get('t', 0)) > 0.05:
                            out.append((float(k.get('t', 0)), a.get('id') or a.get('who')))
                        prev = v
            out.sort(); groups = []; last = -9.0
            for t, who in out:
                if groups and t - last < 0.6:        # people joining in one after another are one laugh (chained)
                    groups[-1][1].add(who)
                else:
                    groups.append([t, {who}])
                last = t
            return groups
        def laugh_len(whos, t):
            end = t + 1.5
            for a in s.get('actors', []) or []:
                if (a.get('id') or a.get('who')) in whos:
                    for key in ('faces', 'poses'):
                        ks = sorted(a.get(key, []) or [], key=lambda k: float(k.get('t', 0)))
                        nxt = [float(k['t']) for k in ks if float(k.get('t', 0)) > t + 0.1 and k.get('face' if key == 'faces' else 'pose') != 'laugh']
                        end = max(end, min(nxt) if nxt else t + 3.0)
            return min(4.0, end - t + 0.4)     # the laugh rings across a cut: it is not cut at the shot end
        n_on = len(s.get('actors') or [])
        for t, who in onsets(('laugh',), ('laugh',)):
            if len(who) >= 2 and any(str(f).startswith('crowd_laugh') and abs(S + t - at) < 2.0 for at, f in handset):
                continue      # a crowd laugh placed by hand is the laugh: no second layer over it (owner 2026-12-16; from 4 people up it let three small-child laughs through, so from 2)
            if len(who) >= 4:
                audience = sum(1 for a in s.get('actors') or [] if a.get('seat')) >= 6   # a seated audience (a hall, a class)
                fam = next((f for f in (('crowd_laugh_big', 'crowd_laugh_group') if audience else ('crowd_laugh_group', 'crowd_laugh_big'))
                            + ('laugh_crowd', 'laugh_one') if P.has(f)), None)
                add(fam, t + 0.05, f'{len(who)} people laugh', 1.0, laugh_len(who, t))
            for w1 in (sorted(who) if len(who) < 4 else []):
                a1 = next((a for a in s.get('actors') or [] if (a.get('id') or a.get('who')) == w1), {})
                person = a1.get('who') or w1
                own = None if a1.get('extra') else P.own_laugh(person, groups.get(person) or groups.get(w1))
                if own:
                    if not any(f == own and abs(S + t - at) < 0.25 for at, f in emitted) and not any(
                            f == own and abs(S + t - at) < 1.0 for at, f in handset):
                        emitted.append((S + t + 0.05, own))
                        cues.append({'name': own, 't': round(t + 0.05, 3), 'vol': round(VOL.get('voc', 0.55) * 0.6, 3)   # laughs lower, owner 2026-12-16
                                    , 'auto': True,
                                     'why': f'{person} laughs', 'len': round(laugh_len(who, t), 2)})
                else:
                    add('laugh_one' if P.has('laugh_one') else 'laugh_crowd', t + 0.05, f'{w1} laughs', 0.9, laugh_len(who, t))
        for t, who in onsets(('shock', 'scared'), ('shock', 'scared')):
            if len(who) >= 2:
                add('crowd_gasp' if P.has('crowd_gasp') else 'gasp', t + 0.05, f'{len(who)} people gasp')
        R = (s.get('crowd') or {}).get('react')
        if R and R.get('t') is not None:
            for j, fam in enumerate(CROWD.get(R.get('kind') or 'mixed', ['murmur'])):
                add(fam, float(R['t']) + 0.05 + j * 0.35, f'crowd {R.get("kind")}')
        for p in s.get('props', []) or []:
            fam = (sprite_fam(p.get('of'), p.get('anim')) if p.get('type') == 'sprite' and REAL else None) \
                or PROP_ANIM.get((p.get('type'), p.get('anim'))) or (None if p.get('type') == 'sprite' and REAL else ANIM.get(p.get('anim'))) or PROP.get(p.get('type'))
            if p.get('type') == 'sprite' and not p.get('anim'):
                continue   # a room piece standing still makes no sound
            if p.get('t') is not None and float(p['t']) > 0.05:
                land = (p.get('fallTime') or 0.6) if p.get('anim') in ('drop', 'fall') else 0.0   # drop/fall: 0.6 s ease-out (or its own slow fallTime, 2026-12-22), the sound is the landing (owner 2026-12-10)
                add(fam or 'pop', float(p['t']) + land, f'prop {p.get("type")}')
        if i in _glow_start and P.has('handburn') and not _glow_start[i].get('quiet'):
            add('handburn', float(_glow_start[i].get('t') or 0), 'hands start to burn', 2.0)   # 0.32 was buried 15 dB under the mix (2026-12-13)
        for f in s.get('fx', []) or []:
            fam = None if f.get('quiet') else FX.get(f.get('type'))
            if fam:
                add(fam, float(f.get('t') or 0), f'fx {f.get("type")}')
        for o in s.get('overlays', []) or []:
            t0 = float(o.get('t') or 0)
            if o.get('type') == 'list':
                for j in range(len(o.get('items', []))):
                    add('ui', t0 + 0.2 + j * float(o.get('gap', 0.7)), 'list item')
            elif o.get('type') == 'counter' and (o.get('from', 0) == o.get('to') or o.get('quiet')):
                pass   # a counter that only sits there (a HUD carried into the next shot) makes no sound
            elif o.get('type') == 'counter':
                add('tick', t0 + float(o.get('delay', 0)), 'counter'); add('ding', t0 + float(o.get('delay', 0)) + float(o.get('dur', 1.6)), 'counter lands')
            elif o.get('type') == 'headline':           # one tap per word as it slams in (SAMPLE)
                if REAL and P.has('tv') and s.get('ambience') != 'tv_murmur_muffled':   # a news headline: the news is heard under it (owner 2026-12-13: "the news murmur is not here")
                    add('tv', t0, 'news headline', 1.0, max(0.5, dur - t0 + 0.3))
                for j in range(min(3, len(str(o.get('text', '')).split()))):
                    add('tap', t0 + j * float(o.get('stagger', 0.07)), 'headline word', 0.8 if j else 1.0)
            elif o.get('type') == 'timer':              # pop in, then a soft tick each second (SAMPLE)
                add('pop', t0, 'overlay timer')
                n = int(abs(float(o.get('from', 40)) - float(o.get('to', 0))))
                for j in range(1, min(n, 20) + 1):
                    add('tick', t0 + j / float(o.get('rate', 1)), 'timer tick', 0.7)
            elif OVER.get(o.get('type')):
                add(OVER[o['type']], t0, f'overlay {o["type"]}')
        for b in s.get('bubbles', []) or []:            # punch bubbles pop (SAMPLE); the default bubble stays silent
            if b.get('style') == 'punch' or b.get('kind') == 'punch':
                add('pop', float(b.get('t') or 0), 'punch bubble')
        tr = s.get('transition')
        if TRANS.get(tr):
            fam, off = TRANS[tr]
            add(fam, off, f'transition {tr}')
        cam = s.get('camera') or {}
        if cam.get('burst') not in (None, False):
            add('tap', 0 if cam['burst'] is True else float(cam['burst']), 'punch-in', 0.8)
        # 3. emotion: one cue from the beat
        beat = s.get('beat')
        if beat in ('reveal', 'payoff') and P.has('riser'):
            add('riser', -1.2, f'{beat} riser', 0.9, pre=True)
        if beat == 'reveal':
            add('hit_big', 0.0, 'reveal hit')
        elif beat in ('payoff', 'rehook'):
            add('sting', 0.1, f'{beat} sting')
        elif beat == 'joke':
            add('rimshot' if P.has('rimshot') else 'boing', 0.15, 'joke')
        elif beat == 'twist':
            s['musicDip'] = [-0.9, 1.3]          # AUDIO CUT: music drops out just before the twist, returns with the hit
            add('hit_big', 0.0, 'twist hit')
        elif beat == 'cliffhanger':
            pass   # no riser: it lands as a boom on the next shot (owner 2026-12-09 bunker drafts 3+4: 'a bomb sound on the bunker shot')
        if REAL:
            _ws = [w for w in ((style or {}).get('words') or []) if not w.get('who') and S - 0.05 <= float(w['s']) < s['end']]
            for j, w in enumerate(_ws):
                lw = re.sub(r"[^a-z']", '', str(w['w']).lower())
                prev = re.sub(r"[^a-z']", '', str(_ws[j - 1]['w']).lower()) if j else ''
                if prev in SAID_NOT:
                    continue
                if prev == 'voice' and re.fullmatch(r'(crack|break)(s|ed|ing)?', lw):
                    continue   # "her voice cracks" is a person's voice, not wood (crush c06 2026-12-14: a creak played); it needs their own-voice sound
                for rx, fam in SAID_ADD:
                    if fam == 'cough' and (s.get('actors') or []) and all(str(groups.get(a.get('who'), '')).startswith(('woman', 'girl')) for a in s.get('actors') or []):
                        fam = 'cough_f'   # a cough in the voice of who is there (owner 2026-12-13 review: a woman's cough for Jace)
                    if re.fullmatch(rx, lw) and P.has(fam) and not (fam == 'tv' and s.get('ambience') == 'tv_murmur_muffled'):
                        t_w = max(0.0, float(w['s']) - S + 0.05)
                        if any((fam_of(c.get('name') or '') == fam or (fam == 'scream' and str(c.get('name')).startswith('voc_scream'))) and abs(float(c.get('t', 0)) - t_w) < 1.5 for c in (s.get('sfx') or []) + cues):
                            break
                        add(fam, t_w, f'said "{lw}"', 1.0, (dur - t_w + 0.3) if fam == 'tv' else None)
                        break
        # hand-written cues win: drop auto cues within 0.25 s of one; at most one auto cue per 0.18 s
        for c in s.get('sfx', []) or []:
            if c.get('voc') and not c.get('name'):
                f_ = c['voc'] if c['voc'].startswith('crowd_') else vfam(P, c['voc'], groups.get(c.get('who', 'you')), c.get('who'))
                nm, v_ = P.pick(f_, S + float(c.get('t', 0))) if f_ else (None, 0)
                c['name'] = nm or 'gasp'; c.setdefault('vol', v_ or 0.5)
        # 2026-12-17 (owner: "check if the sound is at the correct frame, not early or late"): steps followed a made-up rhythm. kit3d/footfalls.mjs
        # measures when the feet really land in the 3D scene; a shot it has measured (same start and end) gets its steps exactly there
        ff = ((style or {}).get('footfalls') or {}).get(str(i + 1))
        if ff and abs(ff['start'] - S) < 0.02 and abs(ff['end'] - s['end']) < 0.02:
            cues = [c for c in cues if c['why'] not in ('walks', 'runs', 'enters', 'leaves')]
            w_ = (walker.get('who') or walker.get('id')) if walker else None
            w_ = w_ if w_ in ff['who'] else max(ff['who'], key=lambda k: len(ff['who'][k]), default=None)
            last_ = -9.0
            for t_ in (ff['who'].get(w_) or []):
                if t_ - last_ < 0.24 or t_ - S > dur - 0.08:
                    continue
                nm_, v_ = P.pick(steps, t_); last_ = t_
                own_s = ((style or {}).get('stepSounds') or {}).get(w_)   # a body with its own tread (owner 2026-12-22: the stone man stomps on his own feet, not on the narrator's words)
                if own_s: nm_, v_ = own_s.get('name'), float(own_s.get('vol', 0.5))
                if nm_:
                    cues.append({'name': nm_, 't': round(t_ - S, 3), 'vol': round(v_ * step_mul * rng.uniform(0.7, 1.0), 3), 'auto': True, 'why': 'walks', 'measured': True})
        manual = [c for c in s.get('sfx', []) or [] if not c.get('auto')]
        if s.get('mute'):   # "mute": ["riser", "voc_effort"] on a shot: these never play there by themselves (2026-12-17); a hand-placed one does
            cues = [c for c in cues if not any(str(c['name']).startswith(m_) for m_ in s['mute'])]
        mt = [float(c.get('t', 0)) for c in manual]
        # action sounds (doors, hits, props...) win over footsteps: a step that lands on one is the one dropped
        step = lambda c: c['why'] in ('walks', 'runs', 'enters', 'leaves')
        kept = []
        # a cloth rustle gives way like a step (2026-12-13: it hid the burning-hands cue 0.02 s later)
        for c in sorted(cues, key=lambda c: (step(c) or 'cloth' in c['name'], c['t'])):
            # the written cue wins: an auto cue of the same family close to it (a background locker 0.6 s after
            # the story's latch) is a double
            if any(fam_of(c['name']) and fam_of(c['name']) == fam_of(m_.get('name') or '') and abs(c['t'] - float(m_.get('t', 0))) < 1.5 for m_ in manual):
                continue
            # a voice rides over an impact (the oof lands with the thud), so vocals skip the spacing rule
            vocal = c['name'].startswith(('voc_', 'crowd_'))
            if not vocal and (any(abs(c['t'] - m) < 0.25 for m in mt) or any(abs(c['t'] - k['t']) < 0.18 and not k['name'].startswith(('voc_', 'crowd_')) for k in kept)):
                continue
            kept.append(c)
        if s.get('end') is not None:   # an automatic sound never starts on or after its own picture's cut (a laugh and a step sounded in the next picture, owner 2026-12-20)
            kept = [c for c in kept if c['t'] < float(s['end']) - float(s['start']) - 0.2 or c.get('carry')]
        kept.sort(key=lambda c: c['t'])
        s['sfx'] = manual + kept
        report.append((i, s.get('ambience'), kept))
    # owner 2026-12-14 ("in the corridor, if there is no one there, what is the use of murmur"): a crowd murmur bed plays
    # only where a crowd is seen: 3+ background people (cast "extra") together in one shot of that place, or a shot crowd.
    # Beds were picked from the room's name alone (stairs, corridor) and murmured behind two people.
    ext = set((style or {}).get('extras') or ())
    # owner draft 1 2026-12-14 ("voice comes out of scene"): the library and playground beds carry voices too (Nia
    # alone in a library had whispers and kids behind her), so every bed with people in it follows the same rule
    MURMUR = r'gym|class|corridor|canteen|auditorium|crowd|murmur|library|playground|mall|walla|park'
    def _crowded(k):
        x = shots[k]
        # owner draft 1 2026-12-14 ("no murmur in the classroom"): a seated class (2+ extras on seats) is a lesson in
        # progress: the whole class is in the room even when the camera shows two of them
        ex_ = [a for a in (x.get('actors') or []) if a.get('extra') or a.get('id') in ext]
        return bool(x.get('crowd')) or len(ex_) >= 3 or sum(1 for a in ex_ if a.get('seat')) >= 2
    for k, x in enumerate(shots):
        b = x.get('ambience') or ''
        if not b or x.get('bed') or b == 'tv_murmur_muffled' or not re.search(MURMUR, b):
            continue
        same = [k]   # this scene only: the unbroken run of shots in this place (the same corridor later is another scene)
        for st in (1, -1):
            j = k + st
            while 0 <= j < len(shots) and _place(j) == _place(k) and shots[j].get('ambience') == b:
                same.append(j); j += st
        if not any(_crowded(j) for j in same):
            x.pop('ambience', None); x.pop('ambienceDb', None)
    return report
