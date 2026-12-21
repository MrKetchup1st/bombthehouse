/* ==========================================================================
   Bomb the House — a 2D tunnel-digging game
   No dependencies. Everything is drawn and synthesized in the browser.
   ========================================================================== */
(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // Constants
  // -------------------------------------------------------------------------

  const COLS = 2000;
  const WIDE_COLS = 4000;
  const WIDE_LEVEL_START = 6;
  const ROWS = 36;
  const TILE = 20;
  const W = COLS * TILE;
  const H = ROWS * TILE;
  // The canvas backing store is fixed at 960x720 (see index.html). The camera
  // shows only a 640x480 slice of the long world, so the worker and tunnel
  // stay large and readable while the map runs for 1,000 blocks sideways early
  // on, then doubles to 2,000 blocks from level 6 onward.
  const SCREEN_W = 960;
  const SCREEN_H = 720;
  const ZOOM = 1.5;
  const VIEW_W = SCREEN_W / ZOOM;
  const VIEW_H = SCREEN_H / ZOOM;
  const CAMERA_LEFT_BIAS = 14;
  const CAMERA_FOLLOW_RATE = 18;
  const SKY_H = 120;
  const GROUND_ROW = 6;
  // Leave twenty small blocks of diggable ground behind the start, away from
  // the house. This is the old ten-block lane at the finer grid resolution.
  const BACKWARD_BLOCKS = 20;
  const START_COL = 1 + BACKWARD_BLOCKS;
  const START_ROW = GROUND_ROW;
  // The house waits at the far right end of the map, with a little open ground
  // on the other side of it. The long tunnel from the entrance is the point.
  const HOUSE_END_MARGIN = 12;
  const LEVEL_SELECT_COUNT = 12;
  const MAX_HEALTH = 50;
  // The drawn worker is about 36 px tall and 26.8 px wide at scale 1.
  // These factors make the body 1.3 small blocks tall and 0.8 wide.
  const PLAYER_WIDTH_BLOCKS = 0.8;
  const PLAYER_HEIGHT_BLOCKS = 1.3;
  const PLAYER_SCALE_X = 0.6;
  const PLAYER_SCALE_Y = 0.72;
  const BULLET_DAMAGE = 1;
  const BLAST_SELF_DAMAGE = 10;
  const GOLD_COIN_VALUE = 1;
  const DIAMOND_COIN_VALUE = 2;
  const DEMOLITION_COIN_BONUS = 5;
  const FUSE_TIME = 5.5;
  const BLAST_RADIUS = 8.5;
  const BLAST_RADIUS_PX = BLAST_RADIUS * TILE;
  // The finer grid halves the physical step distance, so the per-cell times
  // halve to preserve the original walking and digging speed.
  const WALK_TIME = 0.045;
  const DIG_TIME = 0.0675;
  const EXPLOSION_DELAY = 2.35;
  // Level 2+ surveillance. Cameras scan the top six underground rows within
  // six blocks of their post; seeing the player calls the police immediately.
  // The alert bar is full only while the camera has the player in view.
  const CAMERA_FIRST_COL = 100;
  const CAMERA_SPACING = 200;
  // Horizontal half-width. Height/depth stays CAMERA_SCAN_DEPTH.
  const CAMERA_SCAN_RADIUS = 12;
  const CAMERA_SCAN_DEPTH = 12;
  const CAMERA_HOUSE_CLEARANCE = 24;
  // Cameras slow both walking through old tunnel and digging new soil.
  const CAMERA_SLOW_FACTOR = 0.75;
  // Level 4+ ground sensors cover the other half of the underground. Their
  // secondary suspicion halo is rows 9-17 within six columns; the inner pulse
  // lane is four small blocks smaller in both directions (radius 8, rows 20-33).
  // Sensors survive detection and only break when the player mines their cell.
  const SENSOR_FIRST_COL = CAMERA_FIRST_COL + CAMERA_SPACING / 2;
  const SENSOR_START_ROW = GROUND_ROW + CAMERA_SCAN_DEPTH;
  const SENSOR_ROW_MID = SENSOR_START_ROW + Math.floor((ROWS - SENSOR_START_ROW) / 2);
  const SENSOR_HOUSE_CLEARANCE = CAMERA_HOUSE_CLEARANCE;
  const SENSOR_SUSPICION_RADIUS = CAMERA_SCAN_RADIUS;
  const SENSOR_SUSPICION_END_ROW = ROWS - 1;
  const SENSOR_PULSE_RADIUS = SENSOR_SUSPICION_RADIUS - 4;
  const SENSOR_PULSE_START_ROW = SENSOR_START_ROW + 2;
  const SENSOR_PULSE_END_ROW = ROWS - 3;
  const SENSOR_PULSE_SLOW_FACTOR = 0.75;
  const SENSOR_SUSPICION_SECONDS = 2;
  const SENSOR_SUSPICION_DRAIN_RATE = 0.10;
  // Level 4+ water pipes: solid 4x4/6x6 small blocks, two mining ticks to burst.
  // A burst flushes the player through soil toward the nearest surveillance
  // device, stopping at stone. Big 3x3 pipes also cause dirty water.
  const PIPE_MIN_LEVEL = 4;
  const PIPE_HITS_TO_BREAK = 2;
  const ROCK_MINING_TICKS = 5;
  const DIRTY_WATER_BLOCKS = 40;
  // Hidden 4x4 dungeon doors appear once per house from house 6 onward. They
  // must sit in the bottom ten rows, at least 100 empty small blocks from the
  // house, and cannot occupy rock, pipe, loot, sensor, or weak-spot cells.
  const DOOR_MIN_LEVEL = 6;
  const DOOR_SIZE = 4;
  const DOOR_BOTTOM_LAYERS = 10;
  const DOOR_HOUSE_CLEARANCE = 100;
  // In houses 06+, the single hidden door sits at the far end of the new
  // backward area, with a clear four-block shaft running down to it.
  const BACKWARD_DOOR_X = 2;
  const BACKWARD_DOOR_Y = ROWS - 6;

  // Secret dungeon arena. A 4x4 hidden door opens into a five-room gauntlet,
  // ending in the MARK III walker's Mecha Bay and an explosion-opened exit.
  // The dungeon is pixel-scaled, not part of the house's block grid.
  const DUNGEON_TILE = 40;
  const DUNGEON_LEFT = 44;
  const DUNGEON_TOP = 76;
  const DUNGEON_RIGHT = 916;
  const DUNGEON_BOTTOM = 676;
  const DUNGEON_PLAYER_SPEED = 176;
  const DUNGEON_PLAYER_RADIUS = 16;
  const DUNGEON_HEALTH = 50;
  const DUNGEON_SHOVEL_RANGE = DUNGEON_TILE * 1.5;
  const DUNGEON_SHOVEL_HALF_ANGLE = (7.5 * Math.PI) / 180;
  const DUNGEON_SHOVEL_COOLDOWN = 0.38;
  const DUNGEON_SHOVEL_DAMAGE = 1;
  const DUNGEON_SHOVEL_STUN = 2.0;
  const DUNGEON_SMG_COOLDOWN = 0.3;
  const DUNGEON_SMG_DAMAGE = 2;
  const DUNGEON_SMG_MAG = 14;
  const DUNGEON_SMG_RELOAD = 0.95;
  const DUNGEON_COP_COUNT = 20;
  const DUNGEON_COP_HP = 6;
  const DUNGEON_COP_SPEED = 62;
  const DUNGEON_COP_SHOOT_RANGE = 420;
  const DUNGEON_COP_SHOOT_INTERVAL = 1.7;
  const DUNGEON_MECHA_HP = 64;
  const DUNGEON_MECHA_RADIUS = 42;
  const DUNGEON_MECHA_HEIGHT = DUNGEON_TILE * 2;
  const DUNGEON_MECHA_FIRE_INTERVAL = 0.1;
  const DUNGEON_MECHA_EXPLOSION_DAMAGE = 15;
  const DUNGEON_MECHA_EXPLOSION_RADIUS = DUNGEON_TILE * 4;
  const DUNGEON_MECHA_EXPLOSION_DELAY = 0.55;
  const DUNGEON_MECHA_KEEP_DISTANCE = 220;
  const DUNGEON_BULLET_SPEED = 215;
  const DUNGEON_COP_BULLET_DAMAGE = 1;
  const DUNGEON_MECHA_BULLET_DAMAGE = 2;
  const DUNGEON_DOOR_Y = 372;
  const DUNGEON_ROOM_DEFS = [
    {
      name: 'Loading Bay',
      floorTop: '#1c1815', floorBottom: '#100e0d', accent: '#7ce6e1',
      cops: [[300, 170], [620, 170], [460, 360], [300, 560], [620, 560]],
    },
    {
      name: 'Armory',
      floorTop: '#171c18', floorBottom: '#0c100d', accent: '#b8d47a',
      cops: [[260, 260], [500, 170], [720, 300], [520, 520], [280, 520]],
    },
    {
      name: 'Holding Cells',
      floorTop: '#171a1f', floorBottom: '#0c0e12', accent: '#90c8ff',
      cops: [[340, 150], [680, 180], [460, 380], [340, 590], [680, 590]],
    },
    {
      name: 'Security Hub',
      floorTop: '#1d1717', floorBottom: '#110b0b', accent: '#ff9b78',
      cops: [[240, 180], [700, 180], [240, 560], [700, 560], [470, 370]],
    },
    {
      name: 'Mecha Bay',
      floorTop: '#171c1c', floorBottom: '#0b1111', accent: '#7ce6e1',
      boss: true,
      cops: [],
    },
  ];
  const DIRTY_WATER_SLOW_FACTOR = 0.65;
  const POLICE_DELAY = 60;
  const POLICE_WAVE_INTERVAL = 45;
  // Final-wave rules: level 12 goes all the way to wave 20 (the ship finale);
  // every other house ends at wave 10 with the bomber.
  const POLICE_FINAL_LEVEL = 12;
  const POLICE_WAVE_LIMIT_DEFAULT = 10;
  const POLICE_WAVE_LIMIT_FINAL = 20;
  const PLANE_BOMB_DAMAGE = 50;
  const PLANE_DROP_AT = 1.1;
  const PLANE_IMPACT_AT = 2.25;
  const PLANE_EVENT_TIME = 3.2;
  // The ship hovers above the view and sweeps its giant laser at a speed that
  // is deliberately a little slower than the player's open-tunnel walk.
  const SHIP_MOVE1_AT = 1.5;
  const SHIP_MOVE2_AT = 6.0;
  const SHIP_MOVE3_AT = 11.5;
  const SHIP_MOVE4_AT = 15.5;
  const SHIP_LASER_SECONDS = 5;
  const SHIP_LASER_DPS = 3;
  const SHIP_LASER_SPEED = (TILE / WALK_TIME) * 0.82;
  const SHIP_LASER_HALF_WIDTH = TILE * 1.6;
  const WALKER_SIZE = 4;
  const WALKER_MARK1_HP = 12;
  const WALKER_MARK2_HP = 18;
  const WALKER_MOVE_INTERVAL = 0.275;
  const WALKER_MARK1_FIRE_INTERVAL = 0.95;
  const WALKER_MARK2_FIRE_INTERVAL = 0.36;
  const WALKER_FIRE_RANGE = 24;
  const ENDING_EXPLOSION_TIME = 0.8;
  const ENDING_BLACKOUT_TIME = 10;
  const ENDING_JAIL_TIME = 2.2;
  const ENDING_ZOOM_TIME = 6;
  const ENDING_BLACKOUT2_TIME = 1.5;
  const ENDING_THE_END_TIME = ENDING_EXPLOSION_TIME + ENDING_BLACKOUT_TIME
    + ENDING_JAIL_TIME + ENDING_ZOOM_TIME + ENDING_BLACKOUT2_TIME;
  const CAMERA_POLICE_TIMER_RATE = 1.1;
  const POLICE_CAR_FIRST_WAVE = 2;
  const POLICE_CAR_STUN_TIME = 2;
  const POLICE_CAR_SUMMON_INTERVAL = 10;
  const COP_MAX_HEALTH = 10;
  const SMG_COOLDOWN = 0.3;
  const SMG_DAMAGE = 1;
  const SMG_HIT_RADIUS = 16;
  const SMG_TRACER_LIFE = 0.12;
  const SMG_TRACER_COLOR = '#fff36a';
  const SMG_MAG_SIZE = 14;
  const SMG_RELOAD_BLOCKS = 50;
  // House shovel: melee weapon and digging implement. Digging is gated behind
  // the attack button; holding attack + a direction digs at the normal pace.
  // Preserve the old 48px reach physically after the grid split.
  const HOUSE_SHOVEL_DIAGONAL_BLOCKS = 1.7;
  const HOUSE_SHOVEL_RANGE = TILE * Math.SQRT2 * HOUSE_SHOVEL_DIAGONAL_BLOCKS;
  const HOUSE_SHOVEL_HALF_ANGLE = (10 * Math.PI) / 180;
  const HOUSE_SHOVEL_COOLDOWN = 0.135;
  const HOUSE_SHOVEL_SWING_TIME = 0.17;
  const HOUSE_SHOVEL_DAMAGE = 1;
  const HOUSE_SHOVEL_STUN = 2.0;
  const HOUSE_SHOVEL_DIG_DEPTH = 3;
  const COP_SIGHT_RANGE = 18;
  const COP_DIG_TIME = 0.12;
  const COP_WALK_TIME = 0.06;
  const COP_SHOT_DELAY = 0.55;
  const COP_SHOT_INTERVAL = 0.2;
  const COP_CHARGE_REACH = 20;
  const COP_CHARGE_FUSE = 0.85;
  const COP_CHARGE_COOLDOWN = 4;
  // Wave 5 is the SWAT wave: a 15-HP van deploys four 15-HP SWAT officers.
  // Each SWAT officer fires eight 1-damage rounds per second (8 DPS).
  const SWAT_WAVE = 5;
  const SWAT_OFFICER_COUNT = 4;
  const SWAT_OFFICER_HP = 15;
  const SWAT_OFFICER_DPS = 8;
  const SWAT_SHOT_INTERVAL = 1 / SWAT_OFFICER_DPS;
  const SWAT_VAN_HP = 15;
  const SWAT_VAN_HIT_RADIUS = TILE * 2.4;
  const HELI_FOLLOW_RATE = 6;
  // The chopper sits slightly right of the player. Its turret rests at a
  // 45-degree down-left angle and can swivel 15 degrees either way.
  const HELI_OFFSET_X = 96;
  const HELI_GUN_PIVOT_X = -15;
  const HELI_GUN_PIVOT_Y = 4;
  const HELI_GUN_LENGTH = 50;
  const HELI_GUN_BARRELS = 6;
  const HELI_GUN_DEPLOY_TIME = 1.2;
  const HELI_GUN_SPINUP_TIME = 1;
  const HELI_GUN_IDLE_SPIN = 8;
  const HELI_GUN_MAX_SPIN = 34;
  const HELI_GUN_REST_ANGLE = Math.PI / 4;
  const HELI_GUN_SWIVEL = Math.PI / 12;
  const HELI_GUN_MIN_ANGLE = HELI_GUN_REST_ANGLE - HELI_GUN_SWIVEL;
  const HELI_GUN_MAX_ANGLE = HELI_GUN_REST_ANGLE + HELI_GUN_SWIVEL;
  // Gatling: 75 rounds/s. Each round gets an independent 15% hit roll; the
  // other 85% are cosmetic tracers that land to either side of the player.
  const HELI_SHOTS_PER_SECOND = 75;
  const HELI_HIT_CHANCE = 0.15;
  const HELI_SHOT_INTERVAL = 1 / HELI_SHOTS_PER_SECOND;
  const HELI_OFFICER_SPEED_BUFF = 1.2;
  const POLICE_HIT_FEEDBACK_COOLDOWN = 0.12;
  // Police cars drive in from off-screen, then rest on the surface until the
  // tile under them is dug out. Two blocks of falling sets them off.
  const CAR_DRIVE_SPEED = TILE * 12;
  const CAR_APPROACH_DISTANCE = TILE * 24;
  const CAR_FALL_ACCEL = 900;
  const CAR_FALL_EXPLODE_DISTANCE = TILE * 4;
  const CAR_STOP_DISTANCE = 20;
  // Terrain is rendered lazily in small chunks instead of one 40,000px canvas.
  const CHUNK_COLS = 16;
  const CHUNK_ROWS = 16;
  const CHUNK_W = CHUNK_COLS * TILE;
  const CHUNK_H = CHUNK_ROWS * TILE;
  const CHUNK_CACHE_LIMIT = 36;
  const SAVE_BEST = 'bombthehouse.best.v1';
  const SAVE_SOUND = 'bombthehouse.sound.v1';
  const SAVE_COINS = 'bombthehouse.coins.v1';
  const SAVE_SMG_UNLOCKED = 'bombthehouse.smg-unlocked.v1';
  const SAVE_LEVELS_UNLOCKED = 'bombthehouse.levels-unlocked.v1';

  const TARGET_COUNTS = [1];
  const TARGET_SIZE = 2;
  const TARGET_ROWS = {
    1: [18],
  };

  const DIRS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const KEY_DIRS = {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  const FONT_DISPLAY = '"Arial Black", Impact, "Trebuchet MS", sans-serif';
  const FONT_BODY = '"Trebuchet MS", "Segoe UI", sans-serif';
  const FONT_MONO = '"Consolas", "Courier New", monospace';

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // -------------------------------------------------------------------------
  // House styles
  // -------------------------------------------------------------------------

  const HOUSE_STYLES = [
    {
      name: 'The Gingerbread Cottage',
      desc: 'One weak spot, one smug little chimney, and absolutely no idea what is coming.',
      width: 6, floors: 1,
      roof: '#c9482f', roofDark: '#8f2d1c', roofLight: '#e26a46',
      wall: '#f2ddb5', wallDark: '#cfaf80', trim: '#7b492a', trimLight: '#fbf0dd',
      door: '#6a3a21', doorDark: '#472414', doorLight: '#8e5433',
      shutters: '#6f8a5b', brick: false, siding: true, timber: false,
      roofKind: 'gable', doorRatio: 0.5, chimney: true, chimneySide: 'right', flowerBoxes: true,
    },
    {
      name: "The Nosy Neighbor's Bungalow",
      desc: 'She has been watching your every move through those curtains. Time to redecorate.',
      width: 7, floors: 1,
      roof: '#2f7d78', roofDark: '#1d5551', roofLight: '#4b9a93',
      wall: '#edd9aa', wallDark: '#cfb681', trim: '#244f4c', trimLight: '#fbf1df',
      door: '#245f5b', doorDark: '#173f3c', doorLight: '#3a817b',
      shutters: '#2f7d78', brick: false, siding: true, timber: false,
      roofKind: 'gable', doorRatio: 0.36, chimney: false, chimneySide: 'right', flowerBoxes: true,
    },
    {
      name: "The Taxman's Townhouse",
      desc: 'Brick by brick, this one is long overdue for a write-off.',
      width: 7, floors: 2,
      roof: '#3b4c72', roofDark: '#232f4b', roofLight: '#586b96',
      wall: '#b45f42', wallDark: '#8e482f', trim: '#f0dfc8', trimLight: '#fbf2e4',
      door: '#2e2a2a', doorDark: '#1c1919', doorLight: '#4b4341',
      shutters: '#2b3854', brick: true, siding: false, timber: false,
      roofKind: 'hip', doorRatio: 0.5, chimney: true, chimneySide: 'left', flowerBoxes: false,
    },
    {
      name: "The HOA President's Hideout",
      desc: 'The lawn is immaculate. The paint is approved. The foundation… less so.',
      width: 8, floors: 2,
      roof: '#a94e2c', roofDark: '#73301a', roofLight: '#c96a44',
      wall: '#eee1c7', wallDark: '#cbb692', trim: '#2f5a53', trimLight: '#fbf2e1',
      door: '#2d5b55', doorDark: '#1c3b37', doorLight: '#4d7b74',
      shutters: '#385f57', brick: false, siding: true, timber: false,
      roofKind: 'gable', doorRatio: 0.38, chimney: true, chimneySide: 'right', flowerBoxes: true,
    },
    {
      name: "The Landlord's Lodge",
      desc: 'He never fixed the damp. You are about to fix the whole building.',
      width: 8, floors: 2,
      roof: '#2e5b3a', roofDark: '#1c3c25', roofLight: '#46774f',
      wall: '#c6925e', wallDark: '#9c6c40', trim: '#3a2619', trimLight: '#f4e7d0',
      door: '#4f2f1d', doorDark: '#321b0f', doorLight: '#71472e',
      shutters: '#355538', brick: false, siding: false, timber: true,
      roofKind: 'gable', doorRatio: 0.62, chimney: true, chimneySide: 'left', flowerBoxes: false,
    },
    {
      name: "The Developer's McMansion",
      desc: 'Too many gables, too many windows, and one very satisfying weak point.',
      width: 9, floors: 2,
      roof: '#504568', roofDark: '#342b49', roofLight: '#6f6289',
      wall: '#e9e0d4', wallDark: '#c5b7a5', trim: '#7b2c2e', trimLight: '#faf3ea',
      door: '#782c2c', doorDark: '#4f1a1b', doorLight: '#9e4746',
      shutters: '#514668', brick: false, siding: false, timber: false,
      roofKind: 'hip', doorRatio: 0.5, chimney: true, chimneySide: 'right', flowerBoxes: false,
    },
    {
      name: "The Mayor's Mansion",
      desc: 'One weak spot and a suspicious amount of gold under the rose garden.',
      width: 9, floors: 2,
      roof: '#7a2e31', roofDark: '#4d1a1c', roofLight: '#9a4746',
      wall: '#d7c5a3', wallDark: '#b29f7d', trim: '#eadbc3', trimLight: '#fbf2e2',
      door: '#263b50', doorDark: '#162636', doorLight: '#405a75',
      shutters: '#5a292b', brick: true, siding: false, timber: false,
      roofKind: 'hip', doorRatio: 0.5, chimney: true, chimneySide: 'left', flowerBoxes: false,
    },
    {
      name: 'The Cookie-Cutter Palace',
      desc: 'They built it in a weekend. You can unbuild it in about a minute.',
      width: 8, floors: 2,
      roof: '#34495c', roofDark: '#1f2e3c', roofLight: '#526c82',
      wall: '#f0e6d6', wallDark: '#cfc1ad', trim: '#d2602c', trimLight: '#fff8ef',
      door: '#d2602c', doorDark: '#8c3c17', doorLight: '#ef8550',
      shutters: '#34495c', brick: false, siding: true, timber: false,
      roofKind: 'gable', doorRatio: 0.42, chimney: true, chimneySide: 'right', flowerBoxes: true,
    },
  ];

  const TIPS = [
    'Rocks take five shovel hits to crack.',
    'Hold the attack button to dig; moving alone only follows open tunnel.',
    'The shovel deals 1 damage, stuns officers for 2 seconds, and digs adjacent dirt in any of 8 directions, including diagonally.',
    'The 20-degree white wedge is the shovel hitbox; it keeps its old reach of about 48px after the block split.',
    'Each old block is now four smaller blocks. The worker is 1.3 smaller blocks tall and 0.8 wide.',
    'Cameras watch yellow tiles and slow you. Dig under a post to knock one down.',
    'Gold is worth 1 coin and diamonds 2 coins when the house falls.',
    'Every successful demolition adds 5 bonus coins to your bank.',
    'The fuse only starts once the charge is planted. Leave yourself a clear way out.',
    'You can keep digging during the fuse, but a tunnel you already dug is faster to run through.',
    'Any tile outside the red blast zones is safe when the fuse hits zero.',
    'Bombs are planted on the weak spot only. Stand right on the glowing target to plant one.',
    'Blast zones reach further than they look. Follow the red tiles and step off the edge before the fuse blows.',
    'Cameras spot you instantly and call the cops. Intact cameras shorten the first response; backup waves are every 45 seconds.',
    'Cops shoot on sight. Each hit costs 1 health.',
    'Wave 5 brings a 15-HP S.W.E.T. van and four 15-HP SWAT officers.',
    'Police cars and the S.W.E.T. van stop 20 smaller blocks ahead of you.',
    'Each SWAT officer fires 8 damage per second.',
    'Shoot the S.W.E.T. van with the SMG to destroy it and stun the whole squad.',
    'The police helicopter needs one continuous second of direct line of sight before its gatling can fire.',
    'The helicopter sprays 75 rounds per second, but each round has only a 15% chance to hit you; the rest land beside you.',
    'Level 4+ introduces water pipes and buried ground sensors. Sensors watch the lower half; cameras watch the upper half.',
    'Breaking a water pipe takes two mining ticks. The burst tears through soil but not stone.',
    'A pipe burst pulls you toward the nearest camera or sensor but stops outside its detection range.',
    'A 6x6 water pipe (the old 3x3 size) splashes dirty water on you: walking and digging are slower for the next 40 smaller blocks.',
    'Ground sensor pulses slow you in the bright inner band.',
    "A ground sensor's wider yellow halo builds suspicion; at 100% it calls the police.",
    'Ground sensors only break when you mine their block.',
    'The Sub machine gun costs 100 coins to unlock in the Arsenal. Once bought, it is selected automatically — press 1 to equip it in a run.',
    'The SMG starts unequipped each house. It cannot reload while equipped — mine 50 smaller blocks while it is unequipped to reload it.',
    'Equipping the SMG resets any blocks-mined reload progress you had built up while it was unequipped.',
    'SMG shots are hitscan — officer damage lands on the same frame as the yellow beam.',
    'SMG beams keep going past your cursor until they hit a solid block, the map edge, or an officer. They cannot pass through blocks.',
    'Clear a house to unlock the next one in the level picker. House 01 is open from the start.',
    'You can dig 20 smaller blocks behind the start, away from the house.',
    'From house 6, the hidden 4x4 door is at the far end of that back area, in the bottom rows.',
    'Dig a hidden door out and press Space to enter the secret dungeon.',
    'The dungeon shovel deals 1 damage and stuns every cop in a 15-degree, 1.5-block cone.',
    'The secret dungeon has five rooms; clear a room to open its door.',
    'The fifth room holds MARK III: a two-block walker with 8-way movement and aim. It fires every 0.1 seconds and explodes for 15 damage.',
    'MARK III’s exit door opens after its explosion. Walk through it to return to the house.',
    'Wave 10 is the last wave except on level 12, which goes to wave 20.',
    'Wave 10 brings a bomber with a map-wide 50-damage bomb.',
    'At level 12 wave 20 the ship makes four moves, then self-destructs.',
    'Mark II walkers are four small blocks tall, mine four small cells per step, and fire faster.',
    "The ship's laser destroys blocks and deals 3 damage per second for 5 seconds.",
    "The ship's laser tracks slightly slower than the player.",
  ];

  const ABILITIES = [
    { id: 'none', name: 'None', description: 'No sidearm. Just your shovel.', cost: 0 },
    {
      id: 'smg',
      name: 'Sub machine gun',
      description: 'Illegally obtained',
      cost: 100,
    },
  ];

  // -------------------------------------------------------------------------
  // Small utilities
  // -------------------------------------------------------------------------

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pad2 = (n) => String(n).padStart(2, '0');
  const pad3 = (n) => String(n).padStart(3, '0');
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  // Mirrors the CSS rule that reveals the on-screen D-pad. Keeping this in one
  // place means hint text matches whichever controls the player can actually see.
  function prefersTouchUi() {
    if (window.matchMedia('(max-width: 760px)').matches) return true;
    return window.matchMedia('(pointer: coarse) and (hover: none)').matches && window.innerWidth <= 1366;
  }

  function roman(n) {
    const table = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '';
    let value = n;
    for (const [amount, symbol] of table) {
      while (value >= amount) {
        out += symbol;
        value -= amount;
      }
    }
    return out;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function levelDisplayName(number) {
    const base = HOUSE_STYLES[(number - 1) % HOUSE_STYLES.length];
    const cycle = Math.floor((number - 1) / HOUSE_STYLES.length);
    return cycle > 0 ? `${base.name} — Mark ${roman(cycle + 1)}` : base.name;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2(x, y, salt = 0) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(salt | 0, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function cellKey(x, y) {
    return `${x},${y}`;
  }

  function cellPX(cx) {
    return cx * TILE + TILE / 2;
  }

  function targetCenterPixel(target) {
    const size = target.size || 1;
    return {
      x: (target.x + size / 2) * TILE,
      y: (target.y + size / 2) * TILE,
    };
  }

  function colsForLevel(number) {
    return number >= WIDE_LEVEL_START ? WIDE_COLS : COLS;
  }

  function mapCols() {
    return currentLevel ? currentLevel.cols : COLS;
  }

  function mapWidth() {
    return currentLevel ? currentLevel.worldW : W;
  }

  function isUnderground(x, y, cols = mapCols()) {
    return x >= 0 && x < cols && y >= GROUND_ROW && y < ROWS;
  }

  function loadNumber(key, fallback = 0) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null || raw === '') return fallback;
      const value = Number(raw);
      return Number.isFinite(value) ? value : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function saveValue(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (err) {
      /* private mode or storage disabled — the game is still fully playable */
    }
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function shuffle(list, rng) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = list[i];
      list[i] = list[j];
      list[j] = tmp;
    }
    return list;
  }

  // -------------------------------------------------------------------------
  // Sound (Web Audio, synthesized — no audio files)
  // -------------------------------------------------------------------------

  const sfx = (() => {
    const MASTER_VOLUME = 0.34;
    let ac = null;
    let master = null;
    let noiseBuffer = null;
    let enabled = true;
    let lastGunshotSfxAt = -1e9;
    const activeNodes = new Set();

    function init() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = enabled ? MASTER_VOLUME : 0;
        master.connect(ac.destination);
      } catch (err) {
        ac = null;
        master = null;
      }
    }

    function ready() {
      return enabled && ac && ac.state !== 'closed';
    }

    function track(node) {
      activeNodes.add(node);
      node.addEventListener('ended', () => activeNodes.delete(node), { once: true });
    }

    function silenceActive() {
      if (master) master.gain.value = 0;
      for (const node of activeNodes) {
        try { node.stop(); } catch (err) { /* already finished or stopped */ }
      }
      activeNodes.clear();
    }

    function tone(freq, dur, opts = {}) {
      if (!ready()) return;
      const { type = 'sine', vol = 0.2, when = 0, slideTo = null, attack = 0.006 } = opts;
      try {
        const t0 = ac.currentTime + when;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        g.connect(master);
        track(osc);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
      } catch (err) {
        /* audio is decorative — never let it break gameplay */
      }
    }

    function noise(dur, opts = {}) {
      if (!ready()) return;
      const { vol = 0.2, when = 0, type = 'lowpass', freq = 800, q = 0.7, freqTo = null, attack = 0.005 } = opts;
      try {
        if (!noiseBuffer) {
          const len = Math.floor(ac.sampleRate * 1.5);
          noiseBuffer = ac.createBuffer(1, len, ac.sampleRate);
          const data = noiseBuffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        const t0 = ac.currentTime + when;
        const src = ac.createBufferSource();
        src.buffer = noiseBuffer;
        src.loop = false;
        const filt = ac.createBiquadFilter();
        filt.type = type;
        filt.frequency.setValueAtTime(freq, t0);
        filt.Q.value = q;
        if (freqTo) filt.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filt);
        filt.connect(g);
        g.connect(master);
        track(src);
        src.start(t0);
        src.stop(t0 + dur + 0.06);
      } catch (err) {
        /* ignore audio errors */
      }
    }

    return {
      init,
      setEnabled(value) {
        enabled = !!value;
        if (master) master.gain.value = enabled ? MASTER_VOLUME : 0;
        if (!enabled) silenceActive();
      },
      get enabled() {
        return enabled;
      },
      get activeCount() {
        return activeNodes.size;
      },
      get contextState() {
        return ac ? ac.state : 'none';
      },
      click() {
        tone(560, 0.045, { type: 'triangle', vol: 0.1 });
      },
      dig() {
        noise(0.11, { vol: 0.16, freq: 380 + Math.random() * 260, freqTo: 150 });
        tone(82 + Math.random() * 26, 0.09, { type: 'sine', vol: 0.13, slideTo: 44 });
      },
      step() {
        noise(0.05, { vol: 0.04, freq: 300, freqTo: 170 });
      },
      bump() {
        tone(96, 0.07, { type: 'square', vol: 0.075, slideTo: 54 });
        noise(0.06, { vol: 0.09, freq: 180 });
      },
      no() {
        tone(155, 0.12, { type: 'triangle', vol: 0.11, slideTo: 105 });
      },
      loot(kind) {
        if (kind === 'gem') {
          [659, 880, 1175, 1568].forEach((f, i) => tone(f, 0.11, { type: 'triangle', vol: 0.14, when: i * 0.052 }));
        } else {
          tone(880, 0.09, { type: 'triangle', vol: 0.14 });
          tone(1318, 0.13, { type: 'triangle', vol: 0.13, when: 0.07 });
        }
      },
      plant() {
        tone(392, 0.08, { type: 'square', vol: 0.085 });
        tone(587, 0.13, { type: 'square', vol: 0.085, when: 0.09 });
        noise(0.08, { vol: 0.07, freq: 900, freqTo: 300 });
      },
      fuseBeep(progress) {
        tone(640 + progress * 560, 0.07, { type: 'triangle', vol: 0.11 });
      },
      safe() {
        tone(784, 0.09, { type: 'sine', vol: 0.12 });
        tone(1047, 0.13, { type: 'sine', vol: 0.12, when: 0.085 });
      },
      explosion() {
        noise(1.15, { vol: 0.4, freq: 1250, freqTo: 70, type: 'lowpass', q: 0.5 });
        noise(0.32, { vol: 0.28, freq: 3200, type: 'bandpass', q: 0.6, when: 0.015 });
        tone(92, 0.95, { type: 'sine', vol: 0.36, slideTo: 30 });
        tone(58, 0.8, { type: 'triangle', vol: 0.17, slideTo: 26, when: 0.02 });
      },
      win() {
        [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, { type: 'triangle', vol: 0.13, when: i * 0.085 }));
      },
      fail() {
        [330, 262, 196].forEach((f, i) => tone(f, 0.23, { type: 'sawtooth', vol: 0.075, when: i * 0.14, slideTo: f * 0.75 }));
      },
      police() {
        tone(520, 0.3, { type: 'sawtooth', vol: 0.075, slideTo: 760 });
        tone(760, 0.32, { type: 'sawtooth', vol: 0.075, slideTo: 520, when: 0.32 });
      },
      gunshot() {
        if (!ready()) return;
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (now - lastGunshotSfxAt < 55) return;
        lastGunshotSfxAt = now;
        noise(0.09, { vol: 0.2, freq: 1500, freqTo: 280 });
        tone(90, 0.1, { type: 'square', vol: 0.11, slideTo: 48 });
      },
      smg() {
        noise(0.055, { vol: 0.14, freq: 2100, freqTo: 700 });
        tone(125, 0.06, { type: 'square', vol: 0.065, slideTo: 72 });
      },
      reload() {
        tone(760, 0.06, { type: 'square', vol: 0.06 });
        tone(1040, 0.09, { type: 'triangle', vol: 0.08, when: 0.08 });
      },
      pipeHit() {
        noise(0.08, { vol: 0.18, freq: 2600, freqTo: 900, type: 'bandpass', q: 0.8 });
        tone(190, 0.09, { type: 'square', vol: 0.08, slideTo: 110 });
      },
      rockHit() {
        noise(0.055, { vol: 0.13, freq: 2200, freqTo: 700, type: 'bandpass', q: 0.9 });
        tone(175, 0.06, { type: 'square', vol: 0.065, slideTo: 108 });
      },
      pipeBurst() {
        noise(0.75, { vol: 0.34, freq: 1400, freqTo: 140, type: 'lowpass', q: 0.6 });
        noise(0.4, { vol: 0.18, freq: 3200, freqTo: 1200, type: 'bandpass', q: 0.5, when: 0.05 });
        tone(88, 0.6, { type: 'sine', vol: 0.22, slideTo: 38 });
      },
      sensorDown() {
        noise(0.2, { vol: 0.16, freq: 2200, freqTo: 500, type: 'bandpass', q: 0.8 });
        tone(760, 0.16, { type: 'sawtooth', vol: 0.06, slideTo: 140 });
      },
      copBlast() {
        noise(0.45, { vol: 0.24, freq: 950, freqTo: 85, type: 'lowpass', q: 0.6 });
        tone(74, 0.36, { type: 'sine', vol: 0.2, slideTo: 34 });
      },
      hurt() {
        tone(170, 0.13, { type: 'sawtooth', vol: 0.14, slideTo: 85 });
        noise(0.09, { vol: 0.09, freq: 600, freqTo: 180 });
      },
      cameraDown() {
        noise(0.16, { vol: 0.16, freq: 1600, freqTo: 260, type: 'bandpass', q: 0.8 });
        tone(210, 0.18, { type: 'square', vol: 0.08, slideTo: 70 });
      },
      carExplosion() {
        noise(0.55, { vol: 0.28, freq: 1200, freqTo: 110, type: 'lowpass', q: 0.6 });
        tone(76, 0.45, { type: 'sine', vol: 0.24, slideTo: 32 });
      },
    };
  })();

  // -------------------------------------------------------------------------
  // Level generation
  // -------------------------------------------------------------------------

  function bfsReach(tiles, cols) {
    const seen = Array.from({ length: ROWS }, () => new Array(cols).fill(false));
    const queue = [[START_COL, START_ROW]];
    seen[START_ROW][START_COL] = true;
    for (let head = 0; head < queue.length; head++) {
      const [x, y] = queue[head];
      for (const dir of Object.values(DIRS)) {
        const nx = x + dir.x;
        const ny = y + dir.y;
        if (!isUnderground(nx, ny, cols) || seen[ny][nx]) continue;
        // Water pipes are solid until mined. Level generation validates a path
        // around them so a pipe can never seal off a target.
        if (tiles[ny][nx] === 'rock' || tiles[ny][nx] === 'pipe') continue;
        seen[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
    return seen;
  }

  function allTargetsReachable(tiles, targets, cols) {
    const seen = bfsReach(tiles, cols);
    return targets.every((t) => {
      const size = t.size || 1;
      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) {
          if (!seen[t.y + dy][t.x + dx]) return false;
        }
      }
      return true;
    });
  }

  function buildLevel(number) {
    const cols = colsForLevel(number);
    const worldW = cols * TILE;
    const styleIndex = (number - 1) % HOUSE_STYLES.length;
    const cycle = Math.floor((number - 1) / HOUSE_STYLES.length);
    const base = HOUSE_STYLES[styleIndex];
    const targetCount = TARGET_COUNTS[Math.min(number - 1, TARGET_COUNTS.length - 1)];
    const widthOld = Math.min(9, base.width + (cycle > 0 ? 1 : 0));
    const width = widthOld * 2;
    const houseLeft = cols - HOUSE_END_MARGIN - width;
    const houseRight = houseLeft + width - 1;
    const floors = base.floors;
    const seed = (Math.imul(number, 2654435761) ^ 0x9E3779B9) >>> 0;
    const rng = mulberry32(seed);
    // Keep loot counts modest; the extra length mostly comes from stone and soil.
    const widthBonus = Math.min(2, Math.max(0, Math.round((cols - 24) / 12)));

    const style = Object.assign({}, base);
    const name = levelDisplayName(number);
    const description = cycle > 0
      ? `${base.desc} It is back, and the foundation is still questionable.`
      : base.desc;

    // Tile maps. Sky rows stay null; only rows GROUND_ROW..ROWS-1 are playable.
    const tiles = Array.from({ length: ROWS }, (_, y) =>
      Array.from({ length: cols }, (_, x) => (y >= GROUND_ROW ? 'dirt' : null))
    );
    const dug = Array.from({ length: ROWS }, () => new Array(cols).fill(false));
    const items = Array.from({ length: ROWS }, () => new Array(cols).fill(null));
    dug[START_ROW][START_COL] = true;

    // One weak spot per house, centered under the footprint. Each former
    // block is now a 2x2 cluster of smaller weak cells, so the old physical
    // spot size is preserved.
    const oldHouseLeft = houseLeft / 2;
    const usableColsOld = [];
    for (let x = oldHouseLeft + 1; x <= oldHouseLeft + widthOld - 2; x++) usableColsOld.push(x);
    const targetColsOld = [];
    if (targetCount === 1) {
      targetColsOld.push(usableColsOld[Math.floor((usableColsOld.length - 1) / 2)]);
    } else {
      for (let i = 0; i < targetCount; i++) {
        const idx = Math.round((i * (usableColsOld.length - 1)) / Math.max(1, targetCount - 1));
        targetColsOld.push(usableColsOld[idx]);
      }
    }
    const rows = TARGET_ROWS[targetCount];
    const targets = targetColsOld.map((oldCol, i) => ({
      x: oldCol * 2,
      y: rows[i],
      size: TARGET_SIZE,
      planted: false,
      index: i,
    }));
    for (const t of targets) {
      for (let dy = 0; dy < t.size; dy++) {
        for (let dx = 0; dx < t.size; dx++) tiles[t.y + dy][t.x + dx] = 'weak';
      }
    }
    const hasBackwardDoor = number >= DOOR_MIN_LEVEL;
    function inBackwardDoorZone(x, y) {
      return hasBackwardDoor
        && x >= BACKWARD_DOOR_X && x < BACKWARD_DOOR_X + DOOR_SIZE
        && y >= BACKWARD_DOOR_Y && y < BACKWARD_DOOR_Y + DOOR_SIZE;
    }
    function inBackwardDoorShaft(x, y) {
      return hasBackwardDoor
        && x >= BACKWARD_DOOR_X && x < BACKWARD_DOOR_X + DOOR_SIZE
        && y >= GROUND_ROW && y < ROWS;
    }

    // Rocks: placed in small clusters across the full crossing. Reachability is
    // validated once per layout attempt instead of on every single cluster.
    const rockBudget = Math.min(12000, Math.round((9 + number * 3 + cycle * 3) * (cols / 12)));

    function rockAllowed(x, y) {
      if (x < 0 || x >= cols || y < GROUND_ROW + 4 || y >= ROWS) return false;
      if (tiles[y][x] !== 'dirt') return false;
      if (x <= START_COL + 4 && y <= 16) return false;
      // Houses 06+ keep a clear four-block shaft down to the backward door.
      if (inBackwardDoorShaft(x, y)) return false;
      for (const t of targets) {
        const size = t.size || 1;
        if (x >= t.x - 1 && x < t.x + size + 1 && y >= t.y - 1 && y < t.y + size + 1) return false;
      }
      return true;
    }

    for (let layoutTry = 0; layoutTry < 6; layoutTry++) {
      let placedRocks = 0;
      let attempts = 0;
      const placements = [];
      const maxAttempts = Math.max(6000, rockBudget * 4);
      while (placedRocks < rockBudget && attempts < maxAttempts) {
        attempts++;
        const sx = Math.floor(rng() * cols);
        const sy = GROUND_ROW + 4 + Math.floor(rng() * (ROWS - GROUND_ROW - 4));
        if (!rockAllowed(sx, sy)) continue;
        const clusterSize = 1 + (rng() < 0.46 ? 1 : 0) + (rng() < 0.2 ? 1 : 0);
        const added = [];
        let cx = sx;
        let cy = sy;
        for (let k = 0; k < clusterSize && placedRocks + added.length < rockBudget; k++) {
          if (k > 0) {
            const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
              .map(([dx, dy]) => [cx + dx, cy + dy])
              .filter(([nx, ny]) => rockAllowed(nx, ny));
            if (!options.length) break;
            const pick = options[Math.floor(rng() * options.length)];
            cx = pick[0];
            cy = pick[1];
          }
          if (!rockAllowed(cx, cy)) continue;
          tiles[cy][cx] = 'rock';
          added.push([cx, cy]);
        }
        if (!added.length) continue;
        placedRocks += added.length;
        placements.push(...added);
      }
      if (allTargetsReachable(tiles, targets, cols)) break;
      for (const [rx, ry] of placements) tiles[ry][rx] = 'dirt';
    }
    // Extremely defensive fallback: if six layouts all boxed a target in, clear
    // the rock so the level can never become unwinnable.
    if (!allTargetsReachable(tiles, targets, cols)) {
      for (let y = GROUND_ROW; y < ROWS; y++) {
        for (let x = 0; x < cols; x++) {
          if (tiles[y][x] === 'rock') tiles[y][x] = 'dirt';
        }
      }
    }

    // Level 4+: big solid water pipes. They are part of the terrain until the
    // player spends two mining ticks on one; placement never cuts off a target.
    const pipes = [];
    if (number >= PIPE_MIN_LEVEL) {
      const desiredPipeCount = Math.min(6, Math.max(2, Math.round(cols / 500)));
      const pipeSizes = [4, 6, 4, 6, 4, 6];
      const minPipeX = Math.max(24, START_COL + 20);
      for (let i = 0; i < desiredPipeCount; i++) {
        const size = pipeSizes[i % pipeSizes.length];
        const maxPipeX = Math.min(cols - size, houseLeft - size - 4);
        const minPipeY = GROUND_ROW + 4;
        const maxPipeY = ROWS - size;
        const spanX = maxPipeX - minPipeX + 1;
        const spanY = maxPipeY - minPipeY + 1;
        if (spanX <= 0 || spanY <= 0) continue;
        for (let attempt = 0; attempt < 700; attempt++) {
          const px = minPipeX + Math.floor(rng() * spanX);
          const py = minPipeY + Math.floor(rng() * spanY);
          let fits = true;
          for (let yy = py; yy < py + size && fits; yy++) {
            for (let xx = px; xx < px + size; xx++) {
              if (tiles[yy][xx] !== 'dirt') {
                fits = false;
                break;
              }
            }
          }
          if (!fits) continue;
          for (let yy = py; yy < py + size; yy++) {
            for (let xx = px; xx < px + size; xx++) tiles[yy][xx] = 'pipe';
          }
          if (!allTargetsReachable(tiles, targets, cols)) {
            for (let yy = py; yy < py + size; yy++) {
              for (let xx = px; xx < px + size; xx++) tiles[yy][xx] = 'dirt';
            }
            continue;
          }
          pipes.push({
            id: pipes.length,
            x: px,
            y: py,
            size,
            hp: PIPE_HITS_TO_BREAK,
            hits: 0,
            broken: false,
          });
          break;
        }
      }
    }

    // Loot: only on cells the player can actually reach.
    const reachable = bfsReach(tiles, cols);
    const lootCandidates = [];
    for (let y = GROUND_ROW; y < ROWS; y++) {
      for (let x = 0; x < cols; x++) {
        if (!reachable[y][x] || tiles[y][x] !== 'dirt') continue;
        if (x === START_COL && y === START_ROW) continue;
        if (Math.abs(x - START_COL) <= 2 && Math.abs(y - START_ROW) <= 2) continue;
        if (inBackwardDoorZone(x, y)) continue;
        if (targets.some((t) => {
          const size = t.size || 1;
          return x >= t.x - 1 && x < t.x + size + 1 && y >= t.y - 1 && y < t.y + size + 1;
        })) continue;
        lootCandidates.push([x, y]);
      }
    }
    shuffle(lootCandidates, rng);
    const goldCount = Math.min(lootCandidates.length, 3 + targetCount + widthBonus);
    const gemCount = Math.min(
      lootCandidates.length - goldCount,
      Math.min(4, 1 + Math.floor((number - 1) / 3) + (widthBonus >= 2 ? 1 : 0))
    );
    let cursor = 0;
    const itemCoords = [];
    for (let i = 0; i < goldCount; i++) {
      const [x, y] = lootCandidates[cursor++];
      items[y][x] = 'gold';
      itemCoords.push([x, y]);
    }
    for (let i = 0; i < gemCount; i++) {
      const [x, y] = lootCandidates[cursor++];
      items[y][x] = 'gem';
      itemCoords.push([x, y]);
    }
    const totalItems = goldCount + gemCount;

    const targetLookup = new Map();
    for (const t of targets) {
      const size = t.size || 1;
      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) targetLookup.set(cellKey(t.x + dx, t.y + dy), t.index);
      }
    }

    // Cameras sit on the surface from level 2 onward, well clear of the house.
    const cameras = [];
    if (number > 1) {
      for (let col = CAMERA_FIRST_COL; col < cols - 60; col += CAMERA_SPACING) {
        if (col >= houseLeft - CAMERA_HOUSE_CLEARANCE) continue;
        cameras.push({ col, progress: 0, scanning: false, destroyed: false });
      }
    }

    // Level 4+: buried ground-sensor nodes. Their scan covers the lower half
    // (the complement of the camera band). They sit between camera columns so
    // no vertical slice is watched from top to bottom, and they only break when
    // the player mines the sensor's block.
    const sensors = [];
    if (number >= PIPE_MIN_LEVEL) {
      for (let col = SENSOR_FIRST_COL; col < cols - 60; col += CAMERA_SPACING) {
        if (col >= houseLeft - SENSOR_HOUSE_CLEARANCE) continue;
        // Keep the two scan bands apart: a camera and a sensor never share a
        // horizontal band, so the pair cannot form a full-height alarm wall.
        if (cameras.some((cam) => Math.abs(cam.col - col) <= CAMERA_SCAN_RADIUS * 2)) continue;
        const rows = [];
        for (let y = SENSOR_START_ROW; y < ROWS; y++) rows.push(y);
        rows.sort((a, b) => Math.abs(a - SENSOR_ROW_MID) - Math.abs(b - SENSOR_ROW_MID));
        const row = rows.find((y) => tiles[y][col] === 'dirt' && !items[y][col]);
        if (row === undefined) continue;
        sensors.push({ col, row, destroyed: false, suspicion: 0 });
      }
    }

    // One hidden dungeon door per house from house 6 onward. The backward door
    // sits at the far end of the new 20-small-block back area. A reserved
    // four-column shaft keeps the way down free of rock; the door stays invisible
    // until the player digs its cells out.
    const doors = [];
    if (number >= DOOR_MIN_LEVEL) {
      const reachable = bfsReach(tiles, cols);
      const doorFitsAt = (x, y) => {
        if (x < 2 || x + DOOR_SIZE > cols) return false;
        if (x > houseLeft - DOOR_HOUSE_CLEARANCE - DOOR_SIZE) return false;
        if (y < ROWS - DOOR_BOTTOM_LAYERS || y + DOOR_SIZE > ROWS) return false;
        for (let dy = 0; dy < DOOR_SIZE; dy++) {
          for (let dx = 0; dx < DOOR_SIZE; dx++) {
            const cx = x + dx;
            const cy = y + dy;
            if (tiles[cy][cx] !== 'dirt' || !reachable[cy][cx] || items[cy][cx]) return false;
            if (targets.some((t) => {
              const size = t.size || 1;
              return cx >= t.x && cx < t.x + size && cy >= t.y && cy < t.y + size;
            })) return false;
            if (sensors.some((s) => s.col === cx && s.row === cy)) return false;
          }
        }
        return true;
      };
      let chosen = null;
      if (doorFitsAt(BACKWARD_DOOR_X, BACKWARD_DOOR_Y)) {
        chosen = { x: BACKWARD_DOOR_X, y: BACKWARD_DOOR_Y };
      } else {
        // Defensive fallback: keep one door available if a future generator
        // change ever makes the fixed back corner unusable.
        const candidates = [];
        const maxX = houseLeft - DOOR_HOUSE_CLEARANCE - DOOR_SIZE;
        for (let y = ROWS - DOOR_BOTTOM_LAYERS; y <= ROWS - DOOR_SIZE; y++) {
          for (let x = 2; x <= maxX; x++) {
            if (doorFitsAt(x, y)) candidates.push([x, y]);
          }
        }
        if (candidates.length) {
          const [x, y] = candidates[Math.floor(rng() * candidates.length)];
          chosen = { x, y };
        }
      }
      if (chosen) doors.push({ x: chosen.x, y: chosen.y, size: DOOR_SIZE, entered: false });
    }

    // Each intact rock needs five stationary mining ticks. The parallel health
    // map is read by the rock renderer and the player's rock-hit handler.
    const rockHp = Array.from({ length: ROWS }, (_, y) =>
      Array.from({ length: cols }, (_, x) => (tiles[y][x] === 'rock' ? ROCK_MINING_TICKS : 0))
    );

    const level = {
      number,
      cols,
      worldW,
      name,
      description,
      style,
      floors,
      houseLeft,
      houseRight,
      houseWidth: width,
      houseX0: houseLeft * TILE,
      houseX1: (houseRight + 1) * TILE,
      start: { x: START_COL, y: START_ROW },
      totalItems,
      targets,
      targetLookup,
      tiles,
      dug,
      items,
      rockHp,
      itemCoords,
      cameras,
      sensors,
      pipes,
      doors,
      rng,
      seed,
      houseDestroyed: false,
      meta: null,
    };
    level.meta = buildHouseLayer(level);
    return level;
  }

  // -------------------------------------------------------------------------
  // House artwork
  // -------------------------------------------------------------------------

  function buildHouseLayer(level) {
    const style = level.style;
    const floors = level.floors;
    const x0 = level.houseLeft * TILE;
    const x1 = (level.houseRight + 1) * TILE;
    const width = x1 - x0;
    const baseY = SKY_H - 2;
    const wallH = floors === 1 ? 48 : 70;
    const roofH = floors === 1 ? 42 : 36;
    const wallTop = baseY - wallH;
    const roofBase = wallTop;
    const roofTop = roofBase - roofH;
    const midX = x0 + width / 2;
    const floorH = wallH / floors;
    const overhang = 11;
    const ridgeHalf = width * 0.28;

    const pad = 24;
    const layer = document.createElement('canvas');
    layer.width = Math.ceil(width + pad * 2);
    layer.height = SKY_H + 8;
    const c = layer.getContext('2d');
    // Draw in normal world coordinates, but on a small canvas that only covers
    // the house. A full-map canvas would be 40,000 pixels wide.
    const layerOffsetX = x0 - pad;
    c.translate(-layerOffsetX, 0);
    const glowPoints = [];
    let chimney = null;

    // Soft ground shadow.
    c.save();
    c.fillStyle = 'rgba(8, 5, 3, 0.3)';
    c.beginPath();
    c.ellipse(midX, baseY + 4, width / 2 + 18, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // ---- Walls ----
    c.save();
    c.beginPath();
    c.rect(x0, wallTop, width, wallH);
    c.clip();
    c.fillStyle = style.wall;
    c.fillRect(x0, wallTop, width, wallH);

    if (style.brick) {
      c.strokeStyle = 'rgba(40, 18, 10, 0.18)';
      c.lineWidth = 1;
      let row = 0;
      for (let y = wallTop + 5; y < baseY; y += 6, row++) {
        c.beginPath();
        c.moveTo(x0, y + 0.5);
        c.lineTo(x1, y + 0.5);
        c.stroke();
        for (let xx = x0 + (row % 2 ? 6 : 12); xx < x1; xx += 13) {
          c.beginPath();
          c.moveTo(xx + 0.5, y);
          c.lineTo(xx + 0.5, Math.min(y + 6, baseY));
          c.stroke();
        }
      }
    } else if (style.siding) {
      for (let y = wallTop + 7; y < baseY; y += 7) {
        c.fillStyle = 'rgba(0, 0, 0, 0.11)';
        c.fillRect(x0, y, width, 1.3);
        c.fillStyle = 'rgba(255, 255, 255, 0.055)';
        c.fillRect(x0, y + 1.3, width, 0.9);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        const hx = hash2(i, level.number, 501);
        const hy = hash2(i, level.number, 733);
        c.fillStyle = i % 2 ? 'rgba(0, 0, 0, 0.035)' : 'rgba(255, 255, 255, 0.035)';
        c.beginPath();
        c.ellipse(x0 + hx * width, wallTop + hy * wallH, 8 + hx * 12, 4 + hy * 7, hx * 3, 0, Math.PI * 2);
        c.fill();
      }
    }

    if (style.timber) {
      c.fillStyle = style.trim;
      c.fillRect(x0, wallTop, 5, wallH);
      c.fillRect(x1 - 5, wallTop, 5, wallH);
      c.fillRect(midX - 3, wallTop, 6, wallH);
      if (floors === 2) c.fillRect(x0, wallTop + floorH - 3, width, 5);
      c.strokeStyle = style.trim;
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x0 + 7, wallTop + 6);
      c.lineTo(x0 + width * 0.22, wallTop + floorH * 0.55);
      c.stroke();
      c.beginPath();
      c.moveTo(x1 - 7, wallTop + 6);
      c.lineTo(x1 - width * 0.22, wallTop + floorH * 0.55);
      c.stroke();
    } else {
      c.fillStyle = style.trim;
      c.fillRect(x0, wallTop, 5, wallH);
      c.fillRect(x1 - 5, wallTop, 5, wallH);
      if (floors === 2) {
        c.fillRect(x0, wallTop + floorH - 2, width, 4);
        c.fillStyle = 'rgba(0, 0, 0, 0.15)';
        c.fillRect(x0, wallTop + floorH + 2, width, 1.5);
      }
    }

    c.fillStyle = 'rgba(0, 0, 0, 0.22)';
    c.fillRect(x0, wallTop, width, 4);
    c.fillStyle = 'rgba(255, 255, 255, 0.07)';
    c.fillRect(x0, wallTop + 4, width, 1);
    c.fillStyle = 'rgba(40, 20, 10, 0.12)';
    c.fillRect(x0, baseY - 12, width, 12);
    c.restore();

    // ---- Chimney (drawn before the roof so the roof overlaps it) ----
    if (style.chimney) {
      const cw = 15;
      const ccx = style.chimneySide === 'left' ? x0 + width * 0.25 : x0 + width * 0.75;
      const dx = Math.abs(ccx - midX);
      const halfSpan = width / 2 + overhang;
      let roofYAt;
      if (style.roofKind === 'hip') {
        roofYAt = dx <= ridgeHalf
          ? roofTop
          : roofTop + roofH * (dx - ridgeHalf) / Math.max(1, halfSpan - ridgeHalf);
      } else {
        roofYAt = roofTop + roofH * Math.min(1, dx / halfSpan);
      }
      const top = Math.max(7, roofYAt - 22);
      c.fillStyle = 'rgba(0, 0, 0, 0.22)';
      c.fillRect(ccx - cw / 2 + 2, top + 3, cw, roofBase - top + 2);
      c.fillStyle = '#8a5842';
      c.fillRect(ccx - cw / 2, top, cw, roofBase - top + 3);
      c.strokeStyle = 'rgba(40, 20, 12, 0.24)';
      c.lineWidth = 1;
      for (let yy = top + 6; yy < roofBase; yy += 6) {
        c.beginPath();
        c.moveTo(ccx - cw / 2, yy + 0.5);
        c.lineTo(ccx + cw / 2, yy + 0.5);
        c.stroke();
      }
      c.fillStyle = '#9c6b53';
      c.fillRect(ccx - cw / 2, top, 4, roofBase - top + 3);
      c.fillStyle = '#5d3a2b';
      c.fillRect(ccx - cw / 2 - 3, top - 4, cw + 6, 5);
      c.fillStyle = '#b17c62';
      c.fillRect(ccx - cw / 2 - 3, top - 4, cw + 6, 1.5);
      chimney = { x: ccx, y: top };
    }

    // ---- Roof ----
    const roofX0 = x0 - overhang;
    const roofX1 = x1 + overhang;

    function traceRoof() {
      c.beginPath();
      c.moveTo(roofX0, roofBase);
      if (style.roofKind === 'hip') {
        c.lineTo(midX - ridgeHalf, roofTop);
        c.lineTo(midX + ridgeHalf, roofTop);
      } else {
        c.lineTo(midX, roofTop);
      }
      c.lineTo(roofX1, roofBase);
      c.closePath();
    }

    traceRoof();
    c.fillStyle = style.roof;
    c.fill();
    c.save();
    traceRoof();
    c.clip();

    // Plane shading.
    if (style.roofKind === 'hip') {
      c.fillStyle = 'rgba(255, 255, 255, 0.055)';
      c.beginPath();
      c.moveTo(midX - ridgeHalf, roofTop);
      c.lineTo(midX - ridgeHalf, roofBase);
      c.lineTo(roofX0, roofBase);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(0, 0, 0, 0.11)';
      c.beginPath();
      c.moveTo(midX + ridgeHalf, roofTop);
      c.lineTo(midX + ridgeHalf, roofBase);
      c.lineTo(roofX1, roofBase);
      c.closePath();
      c.fill();
    } else {
      c.fillStyle = 'rgba(255, 255, 255, 0.06)';
      c.beginPath();
      c.moveTo(midX, roofTop);
      c.lineTo(midX, roofBase);
      c.lineTo(roofX0, roofBase);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(0, 0, 0, 0.1)';
      c.beginPath();
      c.moveTo(midX, roofTop);
      c.lineTo(midX, roofBase);
      c.lineTo(roofX1, roofBase);
      c.closePath();
      c.fill();
    }

    // Shingle rows.
    let roofRow = 0;
    for (let y = roofTop + 5; y < roofBase; y += 7, roofRow++) {
      c.fillStyle = 'rgba(0, 0, 0, 0.16)';
      c.fillRect(roofX0, y, roofX1 - roofX0, 1.2);
      for (let sx = roofX0 + (roofRow % 2 ? 3 : 8); sx < roofX1; sx += 10) {
        c.fillStyle = 'rgba(0, 0, 0, 0.1)';
        c.fillRect(sx, y, 1, 6);
        c.fillStyle = 'rgba(255, 255, 255, 0.055)';
        c.fillRect(sx + 1, y + 1.2, 1, 5);
      }
    }
    c.restore();

    traceRoof();
    c.strokeStyle = style.roofDark;
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.stroke();

    // Ridge cap.
    c.strokeStyle = style.roofLight;
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    if (style.roofKind === 'hip') {
      c.moveTo(midX - ridgeHalf, roofTop + 1.2);
      c.lineTo(midX + ridgeHalf, roofTop + 1.2);
    } else {
      c.moveTo(midX - 4, roofTop + 1.2);
      c.lineTo(midX + 4, roofTop + 1.2);
    }
    c.stroke();

    // Eave / fascia.
    c.fillStyle = style.trim;
    c.fillRect(x0 - 13, roofBase - 2, width + 26, 5);
    c.fillStyle = 'rgba(0, 0, 0, 0.25)';
    c.fillRect(x0 - 13, roofBase + 3, width + 26, 2);
    c.fillStyle = 'rgba(255, 255, 255, 0.12)';
    c.fillRect(x0 - 13, roofBase - 2, width + 26, 1);

    // ---- Windows ----
    const nSlots = width >= 360 ? 6 : width >= 280 ? 5 : 4;
    const doorSlot = clamp(Math.round(style.doorRatio * (nSlots - 1)), 0, nSlots - 1);
    const winW = floors === 1 ? 21 : 17;
    const winH = floors === 1 ? 24 : 18;

    function drawWindow(cx, cy, w, h, opts) {
      const x = cx - w / 2;
      const y = cy - h / 2;

      if (opts.shutters) {
        const sw = 5;
        c.fillStyle = style.shutters;
        c.fillRect(x - 3 - sw, y - 1, sw, h + 2);
        c.fillRect(x + w + 3, y - 1, sw, h + 2);
        c.fillStyle = 'rgba(0, 0, 0, 0.2)';
        for (let yy = y + 3; yy < y + h; yy += 5) {
          c.fillRect(x - 3 - sw + 1, yy, sw - 2, 1);
          c.fillRect(x + w + 4, yy, sw - 2, 1);
        }
      }

      // Shadow, frame, glass.
      c.fillStyle = 'rgba(0, 0, 0, 0.18)';
      fillRoundRect(c, x - 1.5, y - 0.5, w + 4.5, h + 4.5, 3, 'rgba(0, 0, 0, 0.18)');
      fillRoundRect(c, x - 2, y - 2, w + 4, h + 4, 3, style.trimLight);

      const glass = c.createLinearGradient(0, y, 0, y + h);
      glass.addColorStop(0, '#ffe9ab');
      glass.addColorStop(0.55, '#ffc76f');
      glass.addColorStop(1, '#ff9f47');
      c.fillStyle = glass;
      c.fillRect(x, y, w, h);

      // Reflection + curtains.
      c.fillStyle = 'rgba(255, 255, 255, 0.2)';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w * 0.58, y);
      c.lineTo(x, y + h * 0.74);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(78, 38, 20, 0.28)';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + w * 0.24, y);
      c.lineTo(x + w * 0.08, y + h * 0.7);
      c.lineTo(x, y + h * 0.8);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(x + w, y);
      c.lineTo(x + w * 0.76, y);
      c.lineTo(x + w * 0.92, y + h * 0.7);
      c.lineTo(x + w, y + h * 0.8);
      c.closePath();
      c.fill();

      // Crossbars.
      c.fillStyle = style.trimLight;
      c.fillRect(cx - 1, y, 2, h);
      c.fillRect(x, cy - 1, w, 2);
      c.strokeStyle = 'rgba(70, 38, 18, 0.35)';
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      // Sill.
      c.fillStyle = style.trimLight;
      c.fillRect(x - 4, y + h + 2, w + 8, 3);
      c.fillStyle = 'rgba(0, 0, 0, 0.22)';
      c.fillRect(x - 4, y + h + 5, w + 8, 1.5);

      if (opts.flowerBox) {
        c.fillStyle = '#5e3a22';
        c.fillRect(x - 2, y + h + 6, w + 4, 4);
        c.fillStyle = 'rgba(255, 255, 255, 0.12)';
        c.fillRect(x - 2, y + h + 6, w + 4, 1);
        for (let i = 0; i < 5; i++) {
          const fx = x + 2 + (i * (w - 4)) / 4;
          c.fillStyle = i % 2 ? '#4d7f48' : '#659651';
          c.beginPath();
          c.arc(fx, y + h + 4.5, 2.4, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = i % 3 === 0 ? '#ffd36e' : '#ff8064';
          c.beginPath();
          c.arc(fx + 1, y + h + 4.2, 1.3, 0, Math.PI * 2);
          c.fill();
        }
      }
    }

    for (let f = 0; f < floors; f++) {
      const floorTop = wallTop + f * floorH;
      const isGround = f === floors - 1;
      for (let i = 0; i < nSlots; i++) {
        if (isGround && i === doorSlot) continue;
        const cx = x0 + ((i + 0.5) * width) / nSlots;
        const cy = floorTop + floorH / 2 - (floors === 2 ? 2 : 3);
        const useShutters = !!style.shutters && (!isGround || width >= 240);
        drawWindow(cx, cy, winW, winH, {
          shutters: useShutters,
          flowerBox: isGround && !!style.flowerBoxes,
        });
        glowPoints.push({ x: cx, y: cy, w: winW, h: winH });
      }
    }

    // ---- Door ----
    const doorW = floors === 1 ? 28 : 27;
    const doorH = floors === 1 ? 34 : 31;
    const doorCx = x0 + ((doorSlot + 0.5) * width) / nSlots;
    const doorX = doorCx - doorW / 2;
    const doorY = baseY - 5 - doorH;

    fillRoundRect(c, doorX - 3, doorY - 3, doorW + 6, doorH + 5, 3, 'rgba(0, 0, 0, 0.25)');
    fillRoundRect(c, doorX - 3, doorY - 3, doorW + 6, doorH + 5, 3, style.trimLight);
    fillRoundRect(c, doorX - 1, doorY - 1, doorW + 2, doorH + 2, 2, 'rgba(0, 0, 0, 0.2)');

    const doorGrad = c.createLinearGradient(0, doorY, 0, doorY + doorH);
    doorGrad.addColorStop(0, style.doorLight);
    doorGrad.addColorStop(0.22, style.door);
    doorGrad.addColorStop(1, style.doorDark);
    fillRoundRect(c, doorX, doorY, doorW, doorH, 2, doorGrad);
    c.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    c.lineWidth = 1;
    roundRectPath(c, doorX + 0.5, doorY + 0.5, doorW - 1, doorH - 1, 2);
    c.stroke();

    // Small lit window near the top of the door.
    c.fillStyle = 'rgba(255, 217, 142, 0.92)';
    c.fillRect(doorCx - 4.5, doorY + 4, 9, 6.5);
    c.strokeStyle = style.doorDark;
    c.lineWidth = 1;
    c.strokeRect(doorCx - 4.5, doorY + 4, 9, 6.5);
    c.beginPath();
    c.moveTo(doorCx, doorY + 4);
    c.lineTo(doorCx, doorY + 10.5);
    c.stroke();

    // Panels.
    c.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    c.lineWidth = 1.2;
    c.strokeRect(doorX + 5, doorY + 14, doorW - 10, doorH * 0.27);
    c.strokeRect(doorX + 5, doorY + 17 + doorH * 0.27, doorW - 10, doorH * 0.37);

    // Knob.
    c.fillStyle = 'rgba(0, 0, 0, 0.3)';
    c.beginPath();
    c.arc(doorX + doorW - 4.5, doorY + doorH * 0.56 + 1, 2.4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#efc66a';
    c.beginPath();
    c.arc(doorX + doorW - 4.5, doorY + doorH * 0.56, 2.2, 0, Math.PI * 2);
    c.fill();

    // Threshold.
    c.fillStyle = style.trimLight;
    c.fillRect(doorX - 5, baseY - 8, doorW + 10, 3);
    c.fillStyle = 'rgba(0, 0, 0, 0.25)';
    c.fillRect(doorX - 5, baseY - 5, doorW + 10, 1.5);

    // ---- Attic window on gable roofs ----
    if (style.roofKind !== 'hip') {
      const r = Math.max(5, roofH * 0.15);
      const ay = roofTop + roofH * 0.55;
      c.fillStyle = style.trimLight;
      c.beginPath();
      c.arc(midX, ay, r + 2.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffd07a';
      c.beginPath();
      c.arc(midX, ay, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = style.trim;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(midX - r, ay);
      c.lineTo(midX + r, ay);
      c.moveTo(midX, ay - r);
      c.lineTo(midX, ay + r);
      c.stroke();
      glowPoints.push({ x: midX, y: ay, w: r * 2, h: r * 2 });
    }

    // ---- Foundation ----
    c.fillStyle = '#8b8176';
    c.fillRect(x0 - 2, baseY - 5, width + 4, 7);
    c.fillStyle = 'rgba(255, 255, 255, 0.17)';
    c.fillRect(x0 - 2, baseY - 5, width + 4, 1.3);
    c.fillStyle = 'rgba(30, 22, 16, 0.28)';
    for (let fx = x0 + 12; fx < x1; fx += 18) c.fillRect(fx, baseY - 5, 1, 7);
    c.fillRect(x0 - 2, baseY + 1.5, width + 4, 1.5);

    // ---- Shatter pieces for the collapse animation ----
    const pieceTop = chimney ? Math.min(roofTop, chimney.y - 4) : roofTop;
    const roofPieceH = roofBase + 4 - pieceTop;
    const piece = (sx, sy, sw, sh) => ({
      sx: sx - layerOffsetX,
      sy,
      sw,
      sh,
      x: sx + sw / 2,
      y: sy + sh / 2,
    });
    const pieces = [
      piece(roofX0, pieceTop, midX - roofX0, roofPieceH),
      piece(midX, pieceTop, roofX1 - midX, roofPieceH),
    ];
    const lowerTop = wallTop + floorH;
    const lowerH = baseY + 3 - lowerTop;

    if (floors === 2) {
      pieces.push(piece(x0, wallTop, width / 2, floorH));
      pieces.push(piece(x0 + width / 2, wallTop, width / 2, floorH));
    }
    pieces.push(piece(x0, lowerTop, width * 0.34, lowerH));
    pieces.push(piece(x0 + width * 0.34, lowerTop, width * 0.32, lowerH));
    pieces.push(piece(x0 + width * 0.66, lowerTop, width * 0.34, lowerH));

    return { layer, layerOffsetX, glowPoints, chimney, pieces, baseY, x0, x1, width, midX };
  }

  // -------------------------------------------------------------------------
  // Terrain rendering (pre-rendered to an offscreen canvas whenever a tile is dug)
  // -------------------------------------------------------------------------

  function drawDirtTile(c, x, y, level) {
    const px = x * TILE;
    const py = y * TILE;
    const h1 = hash2(x, y, level.seed);
    const h2 = hash2(x, y, level.seed + 7);
    const h3 = hash2(x, y, level.seed + 19);
    const h4 = hash2(x, y, level.seed + 31);
    const depth = (y - GROUND_ROW) / Math.max(1, ROWS - GROUND_ROW - 1);
    const palette = ['#7a4b2c', '#714326', '#673c22', '#5c341e', '#50301c', '#462919'];
    const ci = clamp(Math.floor(depth * (palette.length - 1) + (h1 - 0.5) * 1.4), 0, palette.length - 1);

    c.fillStyle = palette[ci];
    c.fillRect(px, py, TILE, TILE);
    c.fillStyle = 'rgba(255, 206, 156, 0.05)';
    c.fillRect(px, py, TILE, 10);
    c.fillStyle = 'rgba(0, 0, 0, 0.12)';
    c.fillRect(px, py + TILE - 11, TILE, 11);

    // Grit and speckles.
    for (let i = 0; i < 7; i++) {
      const hx = hash2(x * 13 + i, y * 7 + i * 3, level.seed + 101 + i);
      const hy = hash2(x * 5 + i * 2, y * 11 + i, level.seed + 207 + i);
      const sx = px + 2 + hx * 36;
      const sy = py + 3 + hy * 34;
      const r = 1 + hash2(x + i, y - i, level.seed + 301) * 2.1;
      c.fillStyle = i % 3 === 0 ? 'rgba(255, 205, 155, 0.12)' : 'rgba(24, 12, 6, 0.22)';
      c.beginPath();
      c.ellipse(sx, sy, r * 1.5, r, hx * 3, 0, Math.PI * 2);
      c.fill();
    }

    // A buried pebble.
    if (h2 > 0.55) {
      const sx = px + 8 + h3 * 24;
      const sy = py + 10 + h4 * 22;
      const r = 2.5 + h2 * 2.4;
      c.fillStyle = 'rgba(0, 0, 0, 0.24)';
      c.beginPath();
      c.ellipse(sx + 1, sy + 2, r + 1, r * 0.7, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#9b8c7a';
      c.beginPath();
      c.ellipse(sx, sy, r, r * 0.7, h3 * 2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(40, 25, 16, 0.55)';
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = 'rgba(255, 255, 255, 0.17)';
      c.beginPath();
      c.ellipse(sx - r * 0.3, sy - r * 0.25, r * 0.35, r * 0.2, h3 * 2, 0, Math.PI * 2);
      c.fill();
    }

    // A root poking in from an edge.
    if (h4 > 0.72) {
      c.save();
      c.strokeStyle = 'rgba(48, 28, 16, 0.55)';
      c.lineWidth = 1.5;
      c.lineCap = 'round';
      const rx = px + 5 + h3 * 28;
      const ry = py + (h2 > 0.5 ? 0 : TILE);
      const dirY = h2 > 0.5 ? 1 : -1;
      c.beginPath();
      c.moveTo(rx, ry);
      c.quadraticCurveTo(rx + (h1 - 0.5) * 18, ry + dirY * 8, rx + (h3 - 0.5) * 22, ry + dirY * 16);
      c.stroke();
      if (h1 > 0.5) {
        c.beginPath();
        c.moveTo(rx + (h1 - 0.5) * 9, ry + dirY * 8);
        c.quadraticCurveTo(rx + (h1 - 0.5) * 18, ry + dirY * 2, rx + 12, ry + dirY * 4);
        c.stroke();
      }
      c.restore();
    }

    // Packed-earth edges.
    c.fillStyle = 'rgba(20, 10, 5, 0.16)';
    c.fillRect(px, py + TILE - 2, TILE, 2);
    c.fillRect(px + TILE - 2, py, 2, TILE);
    c.fillStyle = 'rgba(255, 220, 180, 0.035)';
    c.fillRect(px, py, TILE, 2);

    // Grassy topsoil.
    if (y === GROUND_ROW) {
      c.fillStyle = '#3f663d';
      c.fillRect(px, py, TILE, 8);
      c.fillStyle = '#577f49';
      c.fillRect(px, py, TILE, 5);
      c.fillStyle = 'rgba(15, 30, 15, 0.25)';
      c.fillRect(px, py + 8, TILE, 2);
      for (let i = 0; i < 11; i++) {
        const bx = px + 2 + i * 3.5 + hash2(x * 11 + i, y, level.seed + 90) * 2;
        const bh = 3 + hash2(x * 3 + i, y * 5, level.seed + 77) * 5;
        c.fillStyle = i % 2 ? '#648f4e' : '#497444';
        c.beginPath();
        c.moveTo(bx - 1.4, py + 2);
        c.lineTo(bx + (hash2(i, x, level.seed) > 0.5 ? 1 : -1) * 1.6, py - bh);
        c.lineTo(bx + 1.6, py + 2);
        c.closePath();
        c.fill();
      }
      if (h1 > 0.78) {
        const fx = px + 10 + h2 * 20;
        const fy = py - 2;
        c.fillStyle = '#ffe08a';
        c.beginPath();
        c.arc(fx, fy, 2.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#e26a46';
        c.beginPath();
        c.arc(fx + 2.8, fy + 1, 1.6, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  function drawRockTile(c, x, y, level) {
    const px = x * TILE;
    const py = y * TILE;
    const cx = px + TILE / 2;
    const cy = py + TILE / 2;

    // Bed of dark soil beneath the boulder.
    c.fillStyle = '#3d291b';
    c.fillRect(px, py, TILE, TILE);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? 'rgba(255, 205, 155, 0.05)' : 'rgba(0, 0, 0, 0.18)';
      c.beginPath();
      c.arc(px + 6 + hash2(x * 3 + i, y * 7, level.seed + 811) * 28, py + 6 + hash2(x + i, y * 5, level.seed + 921) * 28, 1.5, 0, Math.PI * 2);
      c.fill();
    }

    const pts = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const rr = (i % 2 ? 14.5 : 17.5) + (hash2(x * 9 + i, y * 5, level.seed + 600) - 0.5) * 4;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    const trace = () => {
      c.beginPath();
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
      c.closePath();
    };

    c.fillStyle = 'rgba(0, 0, 0, 0.28)';
    c.beginPath();
    c.ellipse(cx + 1.5, cy + 9, 18, 6, 0, 0, Math.PI * 2);
    c.fill();

    trace();
    const grad = c.createLinearGradient(px, py, px + TILE, py + TILE);
    grad.addColorStop(0, '#a7a095');
    grad.addColorStop(0.55, '#77716a');
    grad.addColorStop(1, '#4c4741');
    c.fillStyle = grad;
    c.fill();

    c.save();
    trace();
    c.clip();
    c.fillStyle = 'rgba(255, 255, 255, 0.15)';
    c.beginPath();
    c.moveTo(cx - 14, cy - 6);
    c.lineTo(cx - 4, cy - 17);
    c.lineTo(cx + 3, cy - 5);
    c.lineTo(cx - 5, cy + 1);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(0, 0, 0, 0.18)';
    c.beginPath();
    c.moveTo(cx + 3, cy - 5);
    c.lineTo(cx + 15, cy - 3);
    c.lineTo(cx + 12, cy + 10);
    c.lineTo(cx - 2, cy + 8);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(24, 20, 17, 0.4)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(cx - 10, cy + 3);
    c.lineTo(cx - 2, cy + 6);
    c.lineTo(cx + 2, cy + 12);
    c.stroke();

    // Progressive cracks show how many of the five mining ticks remain.
    const rockHp = level.rockHp && level.rockHp[y] ? level.rockHp[y][x] : ROCK_MINING_TICKS;
    const rockDamage = clamp(ROCK_MINING_TICKS - rockHp, 0, ROCK_MINING_TICKS);
    const crackPaths = [
      [[-10, -8], [-3, -2], [-1, 5]],
      [[10, -10], [3, -3], [7, 3]],
      [[-8, 10], [-1, 4], [5, 10]],
      [[-3, -15], [1, -6], [-3, -1]],
    ];
    for (let i = 0; i < rockDamage; i++) {
      const path = crackPaths[i % crackPaths.length];
      c.strokeStyle = 'rgba(22, 17, 14, 0.78)';
      c.lineWidth = 1.25;
      c.beginPath();
      c.moveTo(cx + path[0][0], cy + path[0][1]);
      for (let j = 1; j < path.length; j++) c.lineTo(cx + path[j][0], cy + path[j][1]);
      c.stroke();
      c.strokeStyle = 'rgba(255, 246, 230, 0.32)';
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(cx + path[0][0] + 1, cy + path[0][1] - 1);
      for (let j = 1; j < path.length; j++) c.lineTo(cx + path[j][0] + 1, cy + path[j][1] - 1);
      c.stroke();
    }
    c.restore();

    trace();
    c.strokeStyle = 'rgba(28, 24, 20, 0.82)';
    c.lineWidth = 1.6;
    c.stroke();

    if (hash2(x, y, level.seed + 700) > 0.55) {
      c.fillStyle = 'rgba(100, 135, 84, 0.5)';
      c.beginPath();
      c.ellipse(cx - 8, cy - 13, 8, 3.5, -0.3, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = 'rgba(255, 255, 255, 0.25)';
    c.beginPath();
    c.arc(cx - 9, cy - 9, 1.6, 0, Math.PI * 2);
    c.fill();
  }

  function drawTunnelCell(c, x, y, level) {
    const px = x * TILE;
    const py = y * TILE;

    c.fillStyle = '#1b120d';
    c.fillRect(px, py, TILE, TILE);

    // Faint floor grit so tunnels don't read as flat holes.
    for (let i = 0; i < 4; i++) {
      const sx = px + 6 + hash2(x * 7 + i, y, level.seed + 1100) * 28;
      const sy = py + 6 + hash2(x, y * 5 + i, level.seed + 1200) * 28;
      c.fillStyle = i % 2 ? 'rgba(255, 196, 140, 0.045)' : 'rgba(0, 0, 0, 0.2)';
      c.beginPath();
      c.arc(sx, sy, 1 + hash2(x + i, y - i, level.seed + 1300) * 1.3, 0, Math.PI * 2);
      c.fill();
    }

    // Soft inner shadow.
    c.fillStyle = 'rgba(0, 0, 0, 0.15)';
    c.fillRect(px, py, TILE, 4);
    c.fillRect(px, py, 4, TILE);

    const lip = (nx, ny) => {
      if (!isUnderground(nx, ny, level.cols)) return { light: 'rgba(255, 196, 140, 0.2)', dark: 'rgba(20, 11, 7, 0.55)' };
      if (level.tiles[ny][nx] === 'rock') return { light: 'rgba(206, 200, 190, 0.3)', dark: 'rgba(18, 16, 14, 0.6)' };
      return { light: 'rgba(255, 196, 140, 0.2)', dark: 'rgba(20, 11, 7, 0.55)' };
    };

    if (y > GROUND_ROW && !level.dug[y - 1][x]) {
      const lp = lip(x, y - 1);
      c.fillStyle = lp.light;
      c.fillRect(px, py, TILE, 2);
      c.fillStyle = lp.dark;
      c.fillRect(px, py + 2, TILE, 2);
    }
    if (y < ROWS - 1 && !level.dug[y + 1][x]) {
      const lp = lip(x, y + 1);
      c.fillStyle = lp.light;
      c.fillRect(px, py + TILE - 2, TILE, 2);
      c.fillStyle = lp.dark;
      c.fillRect(px, py + TILE - 4, TILE, 2);
    }
    if (x > 0 && !level.dug[y][x - 1]) {
      const lp = lip(x - 1, y);
      c.fillStyle = lp.light;
      c.fillRect(px, py, 2, TILE);
      c.fillStyle = lp.dark;
      c.fillRect(px + 2, py, 2, TILE);
    } else if (x === 0) {
      const lp = lip(-1, y);
      c.fillStyle = lp.light;
      c.fillRect(px, py, 2, TILE);
      c.fillStyle = lp.dark;
      c.fillRect(px + 2, py, 2, TILE);
    }
    if (x < level.cols - 1 && !level.dug[y][x + 1]) {
      const lp = lip(x + 1, y);
      c.fillStyle = lp.light;
      c.fillRect(px + TILE - 2, py, 2, TILE);
      c.fillStyle = lp.dark;
      c.fillRect(px + TILE - 4, py, 2, TILE);
    } else if (x === level.cols - 1) {
      const lp = lip(level.cols, y);
      c.fillStyle = lp.light;
      c.fillRect(px + TILE - 2, py, 2, TILE);
      c.fillStyle = lp.dark;
      c.fillRect(px + TILE - 4, py, 2, TILE);
    }

    // A creaky wooden ladder at the entrance.
    if (x === level.start.x && y === level.start.y) {
      c.fillStyle = '#6e4528';
      c.fillRect(px - 3, py - 4, TILE + 6, 5);
      c.fillStyle = '#a37247';
      c.fillRect(px - 3, py - 4, TILE + 6, 1.5);
      c.fillRect(px + 3, py + 1, 4, TILE - 3);
      c.fillRect(px + TILE - 7, py + 1, 4, TILE - 3);
      c.fillStyle = '#9a6a3f';
      for (let ry = py + 8; ry < py + TILE - 3; ry += 9) {
        c.fillRect(px + 6, ry, TILE - 12, 2.6);
        c.fillStyle = 'rgba(255, 225, 180, 0.18)';
        c.fillRect(px + 6, ry, TILE - 12, 1);
        c.fillStyle = '#9a6a3f';
      }
      c.fillStyle = 'rgba(0, 0, 0, 0.24)';
      c.fillRect(px, py - 1, 3, TILE);
      c.fillRect(px + TILE - 3, py - 1, 3, TILE);
    }
  }

  function buildTerrainChunk(cx, cy) {
    const key = `${cx},${cy}`;
    const canvas = document.createElement('canvas');
    canvas.width = CHUNK_W;
    canvas.height = CHUNK_H;
    const c = canvas.getContext('2d');
    c.translate(-cx * CHUNK_W, -cy * CHUNK_H);
    const x0 = cx * CHUNK_COLS;
    const x1 = Math.min(currentLevel.cols - 1, x0 + CHUNK_COLS - 1);
    const y0 = Math.max(GROUND_ROW, cy * CHUNK_ROWS);
    const y1 = Math.min(ROWS - 1, (cy + 1) * CHUNK_ROWS - 1);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (currentLevel.dug[y][x]) drawTunnelCell(c, x, y, currentLevel);
        else if (currentLevel.tiles[y][x] === 'rock') drawRockTile(c, x, y, currentLevel);
        else drawDirtTile(c, x, y, currentLevel);
      }
    }
    terrainChunks.delete(key);
    terrainChunks.set(key, canvas);
    while (terrainChunks.size > CHUNK_CACHE_LIMIT) {
      terrainChunks.delete(terrainChunks.keys().next().value);
    }
    return canvas;
  }

  function drawTerrainChunks() {
    if (!currentLevel) return;
    const lastCx = Math.floor((currentLevel.cols - 1) / CHUNK_COLS);
    const lastCy = Math.floor((ROWS - 1) / CHUNK_ROWS);
    const cx0 = Math.floor(camX / CHUNK_W);
    const cx1 = Math.min(lastCx, Math.floor((camX + VIEW_W) / CHUNK_W));
    const cy0 = Math.max(0, Math.floor(camY / CHUNK_H));
    const cy1 = Math.min(lastCy, Math.floor((camY + VIEW_H) / CHUNK_H));
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const key = `${cx},${cy}`;
        const chunk = terrainChunks.get(key) || buildTerrainChunk(cx, cy);
        ctx.drawImage(chunk, cx * CHUNK_W, cy * CHUNK_H);
      }
    }
  }

  function invalidateTerrain(x, y) {
    terrainChunks.delete(`${Math.floor(x / CHUNK_COLS)},${Math.floor(y / CHUNK_ROWS)}`);
  }

  function clearTerrainCache() {
    terrainChunks.clear();
  }

  function drawPipes(t) {
    if (!currentLevel || !currentLevel.pipes || !currentLevel.pipes.length) return;
    const viewLeft = camX - TILE;
    const viewRight = camX + VIEW_W + TILE;
    const viewTop = camY - TILE;
    const viewBottom = camY + VIEW_H + TILE;
    for (const pipe of currentLevel.pipes) {
      if (pipe.broken) continue;
      const px = pipe.x * TILE;
      const py = pipe.y * TILE;
      const w = pipe.size * TILE;
      const h = pipe.size * TILE;
      if (px + w < viewLeft || px > viewRight || py + h < viewTop || py > viewBottom) continue;
      const cx = px + w / 2;
      const cy = py + h / 2;
      const radius = pipe.size === 2 ? 17 : 23;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + pipe.x * 0.7);

      ctx.save();
      // Soft contact shadow.
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, py + h - 3, w * 0.44, h * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cylindrical metal body.
      const body = ctx.createLinearGradient(0, py, 0, py + h);
      body.addColorStop(0, '#334c58');
      body.addColorStop(0.12, '#98b5c3');
      body.addColorStop(0.34, '#d6e8ef');
      body.addColorStop(0.55, '#8aa5b4');
      body.addColorStop(0.82, '#455f6d');
      body.addColorStop(1, '#1c2e38');
      fillRoundRect(ctx, px + 2, py + 2, w - 4, h - 4, radius, body);
      ctx.strokeStyle = 'rgba(8, 16, 22, 0.88)';
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, px + 2, py + 2, w - 4, h - 4, radius);
      ctx.stroke();

      // Pressure bands and rivets.
      for (let i = 1; i < pipe.size; i++) {
        const bx = px + (w * i) / pipe.size;
        ctx.fillStyle = 'rgba(15, 30, 38, 0.36)';
        ctx.fillRect(bx - 3, py + 5, 6, h - 10);
        ctx.fillStyle = 'rgba(225, 247, 255, 0.2)';
        ctx.fillRect(bx - 1, py + 6, 1.5, h - 12);
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(px + radius, py + 7, w - radius * 2, Math.max(2, h * 0.045));

      const boltR = pipe.size === 2 ? 2.8 : 3.4;
      for (const [bx, by] of [
        [px + 12, py + 12],
        [px + w - 12, py + 12],
        [px + 12, py + h - 12],
        [px + w - 12, py + h - 12],
      ]) {
        ctx.fillStyle = '#1a2a32';
        ctx.beginPath();
        ctx.arc(bx, by, boltR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(236, 250, 255, 0.42)';
        ctx.beginPath();
        ctx.arc(bx - 0.8, by - 0.8, boltR * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }

      // Central valve wheel.
      const wheelR = pipe.size === 2 ? 14 : 18;
      ctx.fillStyle = 'rgba(8, 20, 27, 0.62)';
      ctx.beginPath();
      ctx.arc(cx, cy, wheelR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8d5e0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, wheelR - 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(190, 226, 238, 0.72)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 4) + i * (Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * (wheelR - 5), cy - Math.sin(a) * (wheelR - 5));
        ctx.lineTo(cx + Math.cos(a) * (wheelR - 5), cy + Math.sin(a) * (wheelR - 5));
        ctx.stroke();
      }
      ctx.fillStyle = pipe.size === 2 ? '#72d8ec' : '#a9c65c';
      ctx.globalAlpha = 0.65 + 0.3 * pulse;
      ctx.beginPath();
      ctx.arc(cx, cy, pipe.size === 2 ? 3.6 : 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (pipe.size >= 3) {
        // The big pipe's pressure stained the housing green-brown.
        ctx.fillStyle = 'rgba(116, 132, 44, 0.13)';
        roundRectPath(ctx, px + 4, py + 4, w - 8, h - 8, radius - 2);
        ctx.fill();
      }

      if (pipe.hp < PIPE_HITS_TO_BREAK) {
        // One crack after the first hit, plus a few leaking beads.
        ctx.strokeStyle = 'rgba(8, 16, 22, 0.9)';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(px + w * 0.2, py + h * 0.2);
        ctx.lineTo(px + w * 0.34, py + h * 0.4);
        ctx.lineTo(px + w * 0.28, py + h * 0.54);
        ctx.lineTo(px + w * 0.42, py + h * 0.68);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + w * 0.7, py + h * 0.16);
        ctx.lineTo(px + w * 0.6, py + h * 0.34);
        ctx.lineTo(px + w * 0.67, py + h * 0.45);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const drip = (t * 0.65 + i * 0.33 + pipe.x * 0.06) % 1;
          ctx.fillStyle = `rgba(140, 225, 250, ${0.55 * (1 - drip)})`;
          ctx.beginPath();
          ctx.ellipse(px + w * (0.38 + i * 0.09), py + h * 0.6 + drip * 24, 2, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Sky, landscape and house drawing
  // -------------------------------------------------------------------------

  const STAR_SPACING = 38;
  const CLOUD_PERIOD = 1200;
  const CLOUDS = [
    { offset: 80, y: 25, w: 74, speed: 4.2, alpha: 0.15 },
    { offset: 420, y: 16, w: 62, speed: 3.4, alpha: 0.11 },
    { offset: 760, y: 38, w: 88, speed: 4.8, alpha: 0.13 },
    { offset: 1030, y: 22, w: 78, speed: 3.2, alpha: 0.14 },
  ];

  function drawCloud(x, y, w, alpha) {
    ctx.save();
    ctx.fillStyle = `rgba(222, 220, 232, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, w * 0.17, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.22, y + 2, w * 0.3, w * 0.15, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.22, y - 3, w * 0.28, w * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSky(t) {
    // Only paint the slice of sky that can actually be on screen. The same
    // functions work at x = 14 or x = 199,000 without looping across the map.
    const skyLeft = camX - 20;
    const skyWidth = VIEW_W + 40;
    const sky = ctx.createLinearGradient(0, 0, 0, SKY_H);
    sky.addColorStop(0, '#101a2f');
    sky.addColorStop(0.5, '#394665');
    sky.addColorStop(0.82, '#a9655a');
    sky.addColorStop(1, '#e79b5e');
    ctx.fillStyle = sky;
    ctx.fillRect(skyLeft, 0, skyWidth, SKY_H + 1);

    const firstStar = Math.floor((camX - 20) / STAR_SPACING) - 1;
    const lastStar = Math.ceil((camX + VIEW_W + 20) / STAR_SPACING) + 1;
    for (let i = firstStar; i <= lastStar; i++) {
      const sx = i * STAR_SPACING + hash2(i, 11, 3) * STAR_SPACING;
      const sy = 4 + hash2(i, 23, 5) * 52;
      const size = 0.6 + hash2(i, 31, 7) * 1.4;
      const phase = hash2(i, 41, 9) * Math.PI * 2;
      const speed = 0.5 + hash2(i, 51, 11) * 1.7;
      const alpha = 0.2 + hash2(i, 61, 13) * 0.4;
      const a = alpha * (0.55 + 0.45 * Math.sin(t * speed + phase));
      ctx.fillStyle = `rgba(255, 242, 224, ${a})`;
      ctx.beginPath();
      ctx.arc(sx, sy, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // The sun hangs over the destination house, so the long walk ends in a sunset.
    const sunX = currentLevel && currentLevel.meta ? currentLevel.meta.midX - 250 : camX + VIEW_W * 0.45;
    const sunY = 88;
    if (sunX > camX - 150 && sunX < camX + VIEW_W + 150) {
      const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
      glow.addColorStop(0, 'rgba(255, 205, 130, 0.3)');
      glow.addColorStop(0.45, 'rgba(255, 175, 100, 0.1)');
      glow.addColorStop(1, 'rgba(255, 170, 90, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(skyLeft, 0, skyWidth, SKY_H);
      ctx.fillStyle = '#ffd399';
      ctx.beginPath();
      ctx.arc(sunX, sunY, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 239, 200, 0.55)';
      ctx.beginPath();
      ctx.arc(sunX - 6, sunY - 6, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    const cloudLeft = camX - 140;
    const cloudRight = camX + VIEW_W + 140;
    for (const cloud of CLOUDS) {
      const drift = (cloud.offset + t * cloud.speed) % CLOUD_PERIOD;
      const firstCopy = Math.floor((cloudLeft - drift) / CLOUD_PERIOD);
      const lastCopy = Math.ceil((cloudRight - drift) / CLOUD_PERIOD);
      for (let k = firstCopy; k <= lastCopy; k++) {
        const x = k * CLOUD_PERIOD + drift;
        drawCloud(x, cloud.y, cloud.w, cloud.alpha);
      }
    }

    // Layered dusk hills, sampled only across the visible span.
    const hillStart = Math.max(0, Math.floor((camX - 24) / 12) * 12);
    const hillEnd = Math.min(mapWidth(), camX + VIEW_W + 24);
    const drawHillLayer = (fill, base, amp1, freq1, phase1, amp2, freq2, phase2) => {
      const heightAt = (x) => base - amp1 * Math.sin(x * freq1 + phase1) - amp2 * Math.sin(x * freq2 + phase2);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(hillStart, SKY_H);
      ctx.lineTo(hillStart, heightAt(hillStart));
      for (let x = hillStart + 12; x <= hillEnd; x += 12) {
        ctx.lineTo(x, heightAt(x));
      }
      ctx.lineTo(hillEnd, SKY_H);
      ctx.closePath();
      ctx.fill();
    };
    drawHillLayer('#2c384d', 100, 15, 0.0100, 0.4, 6, 0.031, 1.2);
    drawHillLayer('#1e2a3c', 111, 9, 0.0140, 2.1, 4, 0.043, 0.3);
  }

  function drawTree(cx, groundY, scale, t, flip) {
    ctx.save();
    ctx.translate(cx, groundY);
    ctx.scale(scale * (flip ? -1 : 1), scale);

    ctx.fillStyle = 'rgba(8, 5, 3, 0.25)';
    ctx.beginPath();
    ctx.ellipse(4, -1, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3d2a1b';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-3, -26);
    ctx.lineTo(-7, -48);
    ctx.lineTo(2, -48);
    ctx.lineTo(4, -26);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#3d2a1b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -32);
    ctx.quadraticCurveTo(-14, -42, -18, -52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2, -36);
    ctx.quadraticCurveTo(14, -44, 16, -54);
    ctx.stroke();

    const sway = Math.sin(t * 0.8 + cx * 0.02) * 2;
    ctx.save();
    ctx.translate(sway, 0);
    const dark = [[-17, -59, 16], [0, -66, 20], [18, -58, 15], [-3, -50, 16]];
    const mid = [[-12, -63, 11], [4, -70, 13], [13, -60, 10], [0, -54, 10]];
    const light = [[-15, -66, 5], [0, -73, 6], [10, -64, 5]];
    for (const [x, y, r] of dark) {
      ctx.fillStyle = '#23422e';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [x, y, r] of mid) {
      ctx.fillStyle = '#31583b';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [x, y, r] of light) {
      ctx.fillStyle = '#43704b';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawSiteSign(t) {
    ctx.save();
    ctx.translate(START_COL * TILE + TILE / 2, SKY_H + 2);

    ctx.fillStyle = 'rgba(8, 5, 3, 0.25)';
    ctx.beginPath();
    ctx.ellipse(2, -1, 14, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a3b22';
    ctx.fillRect(-2.5, -30, 5, 30);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(-2.5, -30, 1.5, 30);

    const bw = 40;
    const bh = 19;
    const by = -50;
    fillRoundRect(ctx, -bw / 2 + 1, by + 2.5, bw, bh, 3, 'rgba(0, 0, 0, 0.28)');
    fillRoundRect(ctx, -bw / 2, by, bw, bh, 3, '#e8d4ae');
    ctx.strokeStyle = '#5a3b22';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -bw / 2, by, bw, bh, 3);
    ctx.stroke();

    fillRoundRect(ctx, -bw / 2 + 3, by + 3, 11, 13, 2, '#ff6b35');
    ctx.fillStyle = '#20110a';
    ctx.beginPath();
    ctx.arc(-bw / 2 + 8.5, by + 9.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#20110a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + 10.5, by + 7);
    ctx.lineTo(-bw / 2 + 13, by + 4.6);
    ctx.stroke();
    // Direction arrow pointing toward the house.
    ctx.strokeStyle = '#4a3520';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-bw / 2 + 19, by + 9.5);
    ctx.lineTo(-bw / 2 + 33, by + 9.5);
    ctx.moveTo(-bw / 2 + 28, by + 5.2);
    ctx.lineTo(-bw / 2 + 33, by + 9.5);
    ctx.lineTo(-bw / 2 + 28, by + 13.8);
    ctx.stroke();
    ctx.restore();
  }

  function drawBush(cx, baseY, scale, t) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(8, 5, 3, 0.24)';
    ctx.beginPath();
    ctx.ellipse(2, -1, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#274b32';
    for (const [x, y, r] of [[-9, -8, 9], [2, -12, 11], [11, -8, 8], [0, -5, 10]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#396746';
    for (const [x, y, r] of [[-7, -11, 5], [3, -15, 6], [9, -10, 4]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Trees are generated deterministically for the span around the camera, so
  // the same spots appear at the same world x without storing 1,000 columns.
  const TREE_SPACING = 186;

  function drawSurfaceDecor(t) {
    if (!currentLevel) return;
    const left = camX - 80;
    const right = camX + VIEW_W + 80;
    const firstTree = Math.floor(left / TREE_SPACING) - 1;
    const lastTree = Math.ceil(right / TREE_SPACING) + 1;
    const houseClearLeft = currentLevel.houseX0 - 44;
    const houseClearRight = currentLevel.houseX1 + 44;
    for (let i = firstTree; i <= lastTree; i++) {
      const x = i * TREE_SPACING + 50 + hash2(i, 3, 9) * 86;
      if (x < 120 || x > mapWidth() - 70) continue;
      if (x > houseClearLeft && x < houseClearRight) continue;
      const scale = 0.84 + hash2(i, 17, 5) * 0.16;
      const flip = hash2(i, 29, 7) > 0.5;
      drawTree(x, SKY_H + 2, scale, t, flip);
    }
    drawSiteSign(t);
    drawBush(currentLevel.houseX0 - 7, SKY_H, 0.9, t);
    drawBush(currentLevel.houseX1 + 7, SKY_H, 0.9, t);
  }

  function drawWindowGlow(t, points, ox, oy) {
    if (!points || !points.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const pulse = 0.085 + 0.025 * Math.sin(t * 6.5 + i * 1.7);
      const r = Math.max(p.w, p.h) * 1.75;
      const g = ctx.createRadialGradient(p.x + ox, p.y + oy, 1, p.x + ox, p.y + oy, r);
      g.addColorStop(0, `rgba(255, 196, 104, ${pulse + 0.16})`);
      g.addColorStop(0.5, `rgba(255, 155, 64, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x + ox, p.y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawChimneySmoke(t, chimney, ox, oy) {
    if (!chimney) return;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const age = (t * 0.24 + i * 0.25) % 1;
      const x = chimney.x + ox + age * 34 + Math.sin(age * 5 + i * 1.3) * 5;
      const y = chimney.y + oy - 4 - age * 42;
      const r = 3 + age * 8;
      const a = 0.24 * (1 - age);
      ctx.fillStyle = `rgba(224, 214, 200, ${a})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHouse(t) {
    if (!currentLevel) return;
    const meta = currentLevel.meta;
    if (!currentLevel.houseDestroyed) {
      const shake = houseShake(t);
      ctx.drawImage(meta.layer, meta.layerOffsetX + shake.x, shake.y);
      drawWindowGlow(t, meta.glowPoints, shake.x, shake.y);
      drawChimneySmoke(t, meta.chimney, shake.x, shake.y);
    } else {
      const sorted = housePieces.slice().sort((a, b) => a.y - b.y);
      for (const p of sorted) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.drawImage(meta.layer, p.sx, p.sy, p.sw, p.sh, -p.sw / 2, -p.sh / 2, p.sw, p.sh);
        ctx.restore();
      }
    }
  }

  // -------------------------------------------------------------------------
  // Dynamic world details
  // -------------------------------------------------------------------------

  function isInDangerAt(px, py) {
    if (!currentLevel) return false;
    for (const t of currentLevel.targets) {
      if (!t.planted) continue;
      const center = targetCenterPixel(t);
      const dx = px - center.x;
      const dy = py - center.y;
      if (dx * dx + dy * dy <= BLAST_RADIUS_PX * BLAST_RADIUS_PX) return true;
    }
    return false;
  }

  function drawDangerZone(t) {
    if (!currentLevel || currentLevel.houseDestroyed || plantedCount === 0) return;
    const planted = currentLevel.targets.filter((target) => target.planted);
    if (!planted.length) return;
    // Only cells near a planted charge can be red; never scan all 1,000 columns.
    let minTX = Infinity;
    let maxTX = -Infinity;
    let minTY = Infinity;
    let maxTY = -Infinity;
    for (const target of planted) {
      minTX = Math.min(minTX, target.x);
      maxTX = Math.max(maxTX, target.x);
      minTY = Math.min(minTY, target.y);
      maxTY = Math.max(maxTY, target.y);
    }
    const pad = 12;
    const x0 = Math.max(0, minTX - pad);
    const x1 = Math.min(currentLevel.cols - 1, maxTX + pad);
    const y0 = Math.max(GROUND_ROW, minTY - pad);
    const y1 = Math.min(ROWS - 1, maxTY + pad);
    const isFuse = state === 'fuse';
    const pulse = 0.5 + 0.5 * Math.sin(t * (isFuse ? 7.5 : 2.2));
    const pattern = ctx.createPattern(dangerPattern, 'repeat');
    ctx.save();
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (currentLevel.tiles[y][x] === 'rock') continue;
        if (!isInDangerAt(cellPX(x), cellPX(y))) continue;
        const px = x * TILE;
        const py = y * TILE;
        ctx.fillStyle = isFuse
          ? `rgba(255, 69, 54, ${0.1 + 0.08 * pulse})`
          : 'rgba(255, 69, 54, 0.062)';
        ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        ctx.save();
        ctx.globalAlpha = isFuse ? 0.5 + 0.2 * pulse : 0.19;
        ctx.fillStyle = pattern;
        ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawTargets(t) {
    if (!currentLevel || currentLevel.houseDestroyed) return;
    for (const target of currentLevel.targets) {
      if (target.planted) continue;
      const center = targetCenterPixel(target);
      const cx = center.x;
      const cy = center.y;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.3 + target.index * 1.2);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 34 + 4 * pulse);
      glow.addColorStop(0, `rgba(255, 116, 60, ${0.3 + 0.14 * pulse})`);
      glow.addColorStop(0.55, 'rgba(255, 90, 40, 0.1)');
      glow.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(cx, cy);

      ctx.strokeStyle = 'rgba(28, 12, 7, 0.88)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffd27a';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -t * 7 - target.index;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#ff8a4c';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        ctx.beginPath();
        ctx.moveTo(dx * 16, dy * 16);
        ctx.lineTo(dx * 20, dy * 20);
        ctx.stroke();
      }

      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(0, -6.5);
      ctx.lineTo(6.5, 0);
      ctx.lineTo(0, 6.5);
      ctx.lineTo(-6.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff1d4';
      ctx.beginPath();
      ctx.arc(0, 0, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawItems(t) {
    if (!currentLevel) return;
    const minX = Math.floor((camX - 40) / TILE);
    const maxX = Math.ceil((camX + VIEW_W + 40) / TILE);
    const minY = Math.max(GROUND_ROW, Math.floor((camY - 40) / TILE));
    const maxY = Math.min(ROWS - 1, Math.ceil((camY + VIEW_H + 40) / TILE));
    for (const [x, y] of currentLevel.itemCoords) {
      if (x < minX || x > maxX || y < minY || y > maxY) continue;
      const item = currentLevel.items[y][x];
      if (!item || currentLevel.dug[y][x]) continue;
      const cx = cellPX(x);
        const cy = cellPX(y) + Math.sin(t * 2.3 + x * 0.7 + y * 0.9) * 1.7;
        const isGem = item === 'gem';

        ctx.save();
        ctx.translate(cx, cy);
        const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 25);
        glow.addColorStop(0, isGem ? 'rgba(110, 225, 255, 0.28)' : 'rgba(255, 205, 90, 0.3)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 25, 0, Math.PI * 2);
        ctx.fill();

        if (isGem) {
          const gemGrad = ctx.createLinearGradient(-9, -10, 9, 11);
          gemGrad.addColorStop(0, '#d9fbff');
          gemGrad.addColorStop(0.45, '#7be0ff');
          gemGrad.addColorStop(1, '#2a91b5');
          ctx.fillStyle = gemGrad;
          ctx.strokeStyle = '#1a627b';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(9, -2);
          ctx.lineTo(0, 11);
          ctx.lineTo(-9, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(9, -2);
          ctx.lineTo(0, -2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-9, -2);
          ctx.lineTo(9, -2);
          ctx.moveTo(0, -11);
          ctx.lineTo(0, 11);
          ctx.stroke();
        } else {
          const goldGrad = ctx.createLinearGradient(-9, -9, 8, 10);
          goldGrad.addColorStop(0, '#fff0a8');
          goldGrad.addColorStop(0.45, '#f3b63a');
          goldGrad.addColorStop(1, '#b97714');
          ctx.fillStyle = goldGrad;
          ctx.strokeStyle = '#8f5a0e';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-10, 1);
          ctx.quadraticCurveTo(-9, -7, -2, -6);
          ctx.quadraticCurveTo(3, -11, 8, -6);
          ctx.quadraticCurveTo(13, -2, 10, 5);
          ctx.quadraticCurveTo(6, 10, 1, 8);
          ctx.quadraticCurveTo(-5, 11, -10, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.beginPath();
          ctx.ellipse(-3.5, -3.5, 4, 2.2, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(120, 72, 8, 0.3)';
          ctx.beginPath();
          ctx.ellipse(4.5, 4.5, 3, 1.7, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Twinkle.
        const tw = 0.5 + 0.5 * Math.sin(t * 3.4 + x * 1.3 + y * 0.6);
        if (tw > 0.45) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + tw * 0.4})`;
          ctx.lineWidth = 1.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(8, -12);
          ctx.lineTo(8, -6);
          ctx.moveTo(5, -9);
          ctx.lineTo(11, -9);
          ctx.stroke();
        }
        ctx.restore();
      }
  }

  function drawBombs(t) {
    if (!currentLevel || currentLevel.houseDestroyed) return;
    for (const target of currentLevel.targets) {
      if (!target.planted) continue;
      const center = targetCenterPixel(target);
      const cx = center.x;
      const cy = center.y + 5;
      const blink = 0.5 + 0.5 * Math.sin(t * (state === 'fuse' ? 20 : 6) + target.index * 1.7);

      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 13, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();

      const body = ctx.createRadialGradient(-4, -5, 2, 0, 0, 13);
      body.addColorStop(0, '#514c47');
      body.addColorStop(0.5, '#22201e');
      body.addColorStop(1, '#0c0b0a');
      ctx.fillStyle = body;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-4.2, -5.2, 3.2, 2, -0.6, 0, Math.PI * 2);
      ctx.fill();

      // Cap.
      ctx.fillStyle = '#b98f51';
      ctx.strokeStyle = '#6b4c25';
      ctx.lineWidth = 1;
      fillRoundRect(ctx, -4.3, -15.5, 8.6, 5.2, 1.6, '#b98f51');
      roundRectPath(ctx, -4.3, -15.5, 8.6, 5.2, 1.6);
      ctx.stroke();

      // Fuse.
      ctx.strokeStyle = '#d8b376';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2.5, -15);
      ctx.quadraticCurveTo(8, -19, 8, -23);
      ctx.stroke();

      // Spark.
      const flicker = 0.75 + 0.25 * Math.sin(t * 31 + target.index * 2.3);
      ctx.fillStyle = `rgba(255, 144, 62, ${0.85 * flicker})`;
      ctx.beginPath();
      ctx.arc(8, -24, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff0b8';
      ctx.beginPath();
      ctx.arc(8, -24, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Blinking tell-tale light.
      const lampGlow = ctx.createRadialGradient(8.5, -3.5, 0.5, 8.5, -3.5, 9);
      lampGlow.addColorStop(0, `rgba(255, 78, 58, ${0.55 * blink})`);
      lampGlow.addColorStop(1, 'rgba(255, 78, 58, 0)');
      ctx.fillStyle = lampGlow;
      ctx.beginPath();
      ctx.arc(8.5, -3.5, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 92, 70, ${0.35 + 0.65 * blink})`;
      ctx.beginPath();
      ctx.arc(8.5, -3.5, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function doorAtPlayer() {
    if (!currentLevel || !currentLevel.doors || !player || player.moving) return null;
    if (state !== 'playing') return null;
    return currentLevel.doors.find((door) => !door.entered
      && player.cx >= door.x && player.cx < door.x + door.size
      && player.cy >= door.y && player.cy < door.y + door.size
      && currentLevel.dug[player.cy][player.cx]) || null;
  }

  function drawDoors(t) {
    if (!currentLevel || !currentLevel.doors || !currentLevel.doors.length) return;
    for (const door of currentLevel.doors) {
      if (door.entered) continue;
      const px = door.x * TILE;
      const py = door.y * TILE;
      const size = door.size * TILE;
      for (let dy = 0; dy < door.size; dy++) {
        for (let dx = 0; dx < door.size; dx++) {
          if (!currentLevel.dug[door.y + dy][door.x + dx]) continue;
          ctx.save();
          ctx.beginPath();
          ctx.rect((door.x + dx) * TILE, (door.y + dy) * TILE, TILE, TILE);
          ctx.clip();
          drawHiddenDoorArt(px, py, size, t);
          ctx.restore();
        }
      }
    }
  }

  function drawHiddenDoorArt(px, py, size, t) {
    const glow = 0.55 + 0.45 * Math.sin(t * 2.4 + px * 0.01);
    ctx.save();
    // Stone surround.
    fillRoundRect(ctx, px + 2, py + 2, size - 4, size - 4, 10, 'rgba(8, 7, 6, 0.7)');
    fillRoundRect(ctx, px + 4, py + 4, size - 8, size - 8, 8, '#504b43');
    ctx.strokeStyle = 'rgba(20, 17, 14, 0.9)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, px + 4, py + 4, size - 8, size - 8, 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 239, 207, 0.12)';
    ctx.fillRect(px + 8, py + 6, size - 16, 2.2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(px + 5, py + size - 12, size - 10, 5);

    // Heavy iron-banded door.
    const innerX = px + 11;
    const innerY = py + 10;
    const innerW = size - 22;
    const innerH = size - 21;
    const wood = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
    wood.addColorStop(0, '#3c2a1e');
    wood.addColorStop(0.5, '#241811');
    wood.addColorStop(1, '#160e0a');
    fillRoundRect(ctx, innerX, innerY, innerW, innerH, 4, wood);
    ctx.strokeStyle = '#0e0907';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, innerX, innerY, innerW, innerH, 4);
    ctx.stroke();

    // Planks.
    ctx.strokeStyle = 'rgba(10, 6, 4, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(innerX + (innerW * i) / 4, innerY + 1);
      ctx.lineTo(innerX + (innerW * i) / 4, innerY + innerH - 1);
      ctx.stroke();
    }

    // Iron bands and rivets.
    for (const bandY of [innerY + 7, innerY + innerH - 14]) {
      ctx.fillStyle = '#5b5d5a';
      ctx.fillRect(innerX, bandY, innerW, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(innerX, bandY + 0.5, innerW, 1.2);
      ctx.fillStyle = '#1b1d1d';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(innerX + 7 + (i * (innerW - 14)) / 4, bandY + 3.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Teal dungeon sigil.
    const cx = px + size * 0.5;
    const cy = py + size * 0.52;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(cx, cy, 1, cx, cy, 19);
    aura.addColorStop(0, `rgba(98, 226, 246, ${0.18 + glow * 0.12})`);
    aura.addColorStop(1, 'rgba(66, 188, 214, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = `rgba(148, 236, 247, ${0.55 + glow * 0.25})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 7, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 7, cy);
    ctx.closePath();
    ctx.stroke();

    // Ring handle on the right.
    ctx.fillStyle = '#b9a36b';
    ctx.beginPath();
    ctx.arc(px + size * 0.72, py + size * 0.6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#17100c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawBubble(px, py, text, bg, fg, border) {
    ctx.save();
    ctx.font = `800 10px ${FONT_BODY}`;
    const tw = ctx.measureText(text).width;
    const w = Math.max(38, tw + 18);
    const h = 20;
    const x = px - w / 2;
    const y = py - h - 6;

    fillRoundRect(ctx, x + 1, y + 2.5, w, h, 8, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(px - 5, y + h - 1);
    ctx.lineTo(px + 5, y + h - 1);
    ctx.lineTo(px, y + h + 6);
    ctx.closePath();
    ctx.fill();
    fillRoundRect(ctx, x, y, w, h, 8, bg);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x, y, w, h, 8);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawDigger(t) {
    if (!player) return;
    const pp = playerPixel();
    const facing = player.facing;
    const dx = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
    const dy = facing === 'up' ? -1 : facing === 'down' ? 1 : 0;
    const moving = player.moving;
    const digging = (moving && player.digStep) || houseShovelSwing > 0;
    const bob = moving ? -Math.abs(Math.sin(t * 23)) * 1.4 : Math.sin(t * 2.6) * 0.55;
    const jitter = state === 'fuse' && !fuseSafe ? Math.sin(t * 46) * 0.6 : 0;
    const step = moving ? Math.sin(t * 26 + player.stepParity * 1.6) * 2.1 : 0;
    const dazed = state === 'exploding'
      || (!!currentLevel && currentLevel.houseDestroyed && (state === 'levelclear' || state === 'gameover'));
    const outline = '#2b1a11';

    ctx.save();
    ctx.translate(pp.x + jitter, pp.y);
    ctx.scale(PLAYER_SCALE_X, PLAYER_SCALE_Y);

    if (dirtyWaterBlocks > 0) {
      // Murky drips clinging to the worker while the dirty-water debuff lasts.
      for (let i = 0; i < 6; i++) {
        const fall = (t * 1.1 + i * 0.23) % 1;
        const dropX = -8 + (i % 3) * 7 + Math.sin(t * 2.1 + i) * 1.5;
        const dropY = -8 + fall * 24;
        ctx.fillStyle = `rgba(139, 162, 70, ${0.42 * (1 - fall)})`;
        ctx.beginPath();
        ctx.ellipse(dropX, dropY, 1.3, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Contact shadow on the tunnel floor.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 14.2, 12.5, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- Legs and boots ----
    const leftLift = moving ? Math.max(0, step) * 0.9 : 0;
    const rightLift = moving ? Math.max(0, -step) * 0.9 : 0;

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    fillRoundRect(ctx, -4.9, 7.0 - leftLift, 4.3, 6.6, 1.6, '#34465d');
    roundRectPath(ctx, -4.9, 7.0 - leftLift, 4.3, 6.6, 1.6);
    ctx.stroke();
    fillRoundRect(ctx, 0.6, 7.0 - rightLift, 4.3, 6.6, 1.6, '#34465d');
    roundRectPath(ctx, 0.6, 7.0 - rightLift, 4.3, 6.6, 1.6);
    ctx.stroke();

    const toeShift = dx * 1.1;
    fillRoundRect(ctx, -6.1 + toeShift, 12.6 - leftLift, 6.7, 3.6, 1.8, '#6b4326');
    roundRectPath(ctx, -6.1 + toeShift, 12.6 - leftLift, 6.7, 3.6, 1.8);
    ctx.stroke();
    fillRoundRect(ctx, -0.6 + toeShift, 12.6 - rightLift, 6.7, 3.6, 1.8, '#6b4326');
    roundRectPath(ctx, -0.6 + toeShift, 12.6 - rightLift, 6.7, 3.6, 1.8);
    ctx.stroke();

    // ---- Torso, head and arms bob above the legs ----
    ctx.save();
    ctx.translate(0, bob);

    // Neck.
    ctx.fillStyle = '#d79b6c';
    ctx.fillRect(-2.4, -2.8, 4.8, 3.0);

    // Free arm behind the body.
    const freeArmSwing = moving
      ? Math.sin(t * 26 + player.stepParity * 1.6 + Math.PI) * 1.0
      : Math.sin(t * 2.6) * 0.25;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6.8, 0.2);
    ctx.lineTo(-9.8, 4.2 + freeArmSwing);
    ctx.stroke();
    ctx.strokeStyle = '#3e5066';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(-6.8, 0.2);
    ctx.lineTo(-9.8, 4.2 + freeArmSwing);
    ctx.stroke();
    ctx.fillStyle = '#e9b284';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-10.1, 5.3 + freeArmSwing, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hi-vis vest.
    const torsoGrad = ctx.createLinearGradient(-8, -1, 8, 11);
    torsoGrad.addColorStop(0, '#ff9a45');
    torsoGrad.addColorStop(0.55, '#ff7b2b');
    torsoGrad.addColorStop(1, '#e55c17');
    fillRoundRect(ctx, -7.9, -1.0, 15.8, 11.6, 4.4, torsoGrad);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    roundRectPath(ctx, -7.9, -1.0, 15.8, 11.6, 4.4);
    ctx.stroke();

    ctx.save();
    roundRectPath(ctx, -7.9, -1.0, 15.8, 11.6, 4.4);
    ctx.clip();
    // Reflective bands.
    ctx.fillStyle = '#ffe7a8';
    ctx.fillRect(-7.9, 3.2, 15.8, 2.0);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(-7.9, 3.2, 15.8, 0.7);
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(-7.9, 7.0, 15.8, 1.5);
    // Zipper and shading.
    ctx.strokeStyle = 'rgba(70, 30, 10, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -0.4);
    ctx.lineTo(0, 10.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(-7.9, -1.0, 3.2, 11.6);
    ctx.restore();

    // Dark shirt shoulders peeking over the vest.
    fillRoundRect(ctx, -7.2, -1.8, 4.4, 2.8, 1.4, '#3a4a60');
    fillRoundRect(ctx, 2.8, -1.8, 4.4, 2.8, 1.4, '#3a4a60');

    // ---- Head ----
    const headX = dx * 1.3;
    const headY = -6.4 + (dy > 0 ? 0.5 : 0);

    // Ears.
    ctx.fillStyle = '#e9b284';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    for (const ex of [-7.4, 7.4]) {
      ctx.beginPath();
      ctx.arc(headX + ex, headY + 0.9, 2.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Face, or the back of the head when facing away.
    ctx.fillStyle = '#e9b284';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(headX, headY, 7.2, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (facing === 'up') {
      ctx.fillStyle = '#6b472b';
      ctx.beginPath();
      ctx.ellipse(headX, headY - 1.2, 6.2, 6.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 24, 14, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(headX, headY - 1.0, 4.2, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      // Hair peeking out below the helmet rim.
      ctx.strokeStyle = '#6b472b';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(headX, headY - 0.8, 6.9, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      // Eyes.
      const eyeY = headY + 1.5 + dy * 0.8;
      const eyeLift = state === 'fuse' ? 0.45 : 0;
      for (const ex of [-2.9, 2.9]) {
        const exx = headX + ex + dx * 1.55;
        ctx.fillStyle = '#fff8ec';
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(exx, eyeY, 2.0, 2.55 + eyeLift, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!dazed) {
          ctx.fillStyle = '#1d130d';
          ctx.beginPath();
          ctx.arc(exx + dx * 1.1, eyeY + dy * 1.45, 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.beginPath();
          ctx.arc(exx + dx * 1.1 - 0.4, eyeY + dy * 1.45 - 0.5, 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#1d130d';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(exx - 1.8, eyeY - 1.8);
          ctx.lineTo(exx + 1.8, eyeY + 1.8);
          ctx.moveTo(exx + 1.8, eyeY - 1.8);
          ctx.lineTo(exx - 1.8, eyeY + 1.8);
          ctx.stroke();
        }
      }

      // Nose.
      ctx.fillStyle = '#d59a6e';
      ctx.strokeStyle = 'rgba(79, 42, 26, 0.8)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(headX + dx * 3.5, headY + 3.3 + dy * 0.8, 1.6, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mouth: a smile, or a little "o" while the fuse burns.
      ctx.strokeStyle = 'rgba(80, 40, 24, 0.8)';
      ctx.lineWidth = 1.15;
      ctx.lineCap = 'round';
      if (state === 'fuse') {
        ctx.fillStyle = 'rgba(70, 30, 20, 0.85)';
        ctx.beginPath();
        ctx.ellipse(headX + dx * 1.3, headY + 5.2, 1.55, 1.85, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(headX + dx * 1.3, headY + 4.5, 2.1, 0.15, Math.PI - 0.25);
        ctx.stroke();
      }
    }

    // ---- Hard hat ----
    const hatX = headX;
    const hatBaseY = headY - 4.6;
    ctx.fillStyle = '#f4b33d';
    ctx.strokeStyle = '#7a4c1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hatX, hatBaseY, 8.8, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(122, 76, 29, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hatX - 2.6, hatBaseY);
    ctx.quadraticCurveTo(hatX - 2.4, hatBaseY - 4.5, hatX, hatBaseY - 8.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(hatX + 2.6, hatBaseY);
    ctx.quadraticCurveTo(hatX + 2.4, hatBaseY - 4.5, hatX, hatBaseY - 8.3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 236, 170, 0.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hatX, hatBaseY - 7.6);
    ctx.lineTo(hatX, hatBaseY - 0.8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 235, 170, 0.6)';
    ctx.beginPath();
    ctx.ellipse(hatX - 3.8, hatBaseY - 5.2, 2.9, 1.45, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Brim.
    ctx.fillStyle = '#e4a12e';
    ctx.strokeStyle = '#7a4c1d';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, hatX - 13.4, hatBaseY - 0.8, 26.8, 4.0, 2.0);
    ctx.fill();
    ctx.stroke();

    // Headlamp.
    ctx.fillStyle = '#fff5d2';
    ctx.strokeStyle = '#9a6a2a';
    ctx.lineWidth = 1.2;
    const lampX = hatX - 3.2 + dx * 1.5;
    fillRoundRect(ctx, lampX, hatBaseY - 8.6, 6.4, 4.1, 1.6, '#fff5d2');
    roundRectPath(ctx, lampX, hatBaseY - 8.6, 6.4, 4.1, 1.6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 220, 0.5)';
    ctx.beginPath();
    ctx.ellipse(lampX + 3.2, hatBaseY - 6.5, 2.6, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // ---- Shovel and the arm holding it ----
    let hx = 8;
    let hy = 2;
    let bx = 19;
    let by = 6;
    if (facing === 'left') {
      hx = -8; hy = 2; bx = -19; by = 6;
    } else if (facing === 'up') {
      hx = 5; hy = -3; bx = 7; by = -18;
    } else if (facing === 'down') {
      hx = 5; hy = 3; bx = 8; by = 17;
    }

    const swing = digging
      ? Math.sin(t * 34 + player.stepParity * 1.3) * 2.2
      : moving ? Math.sin(t * 20) * 0.6 : Math.sin(t * 2.6) * 0.25;
    if (dx !== 0) by += swing;
    else bx += swing;

    const shoulderX = dx !== 0 ? dx * 5.4 : 4.6;
    const shoulderY = facing === 'up' ? -0.9 : 0.2;

    // Tool arm (sleeve).
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = '#3e5066';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(shoulderX, shoulderY);
    ctx.lineTo(hx, hy);
    ctx.stroke();

    // Shovel shaft.
    ctx.strokeStyle = '#9c6a3d';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 225, 180, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hx - 0.5, hy - 0.6);
    ctx.lineTo(bx - 0.5, by - 0.6);
    ctx.stroke();

    // Shovel blade.
    const angle = Math.atan2(by - hy, bx - hx);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = '#c9cdd2';
    ctx.strokeStyle = '#6f747b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2.8, 4.2, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-1.2, 1.3, 1.3, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 84, 90, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(0, -4.2);
    ctx.stroke();
    ctx.restore();

    // Hand gripping the shaft.
    ctx.fillStyle = '#e9b284';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx, hy, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore(); // bob
    ctx.restore(); // world position

    // Prompt / warning bubble above the digger.
    const bubbleY = pp.y - 24;
    if (state === 'fuse') {
      if (fuseSafe) {
        drawBubble(pp.x, bubbleY, 'SAFE', '#1e7a49', '#f1fff4', '#9df0ae');
      } else {
        drawBubble(pp.x, bubbleY, 'RUN!', '#d92f25', '#fff5e8', '#ffb09d');
      }
    } else if (state === 'playing' && standingTarget >= 0) {
      drawBubble(pp.x, bubbleY, 'PLANT', '#ffd36e', '#2a1608', '#fff1c7');
    } else if (doorAtPlayer()) {
      drawBubble(pp.x, bubbleY, 'ENTER', '#2e6f78', '#f2feff', '#9cebf4');
    }
  }

  function drawHouseShovelHitbox() {
    if (houseShovelSwing <= 0 || !player || !currentLevel) return;
    if (state !== 'playing' && state !== 'fuse') return;
    const pp = playerPixel();
    const alpha = clamp(houseShovelSwing / HOUSE_SHOVEL_SWING_TIME, 0, 1);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.24 * alpha})`;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.9 * alpha})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(
      0,
      0,
      HOUSE_SHOVEL_RANGE,
      houseShovelAngle - HOUSE_SHOVEL_HALF_ANGLE,
      houseShovelAngle + HOUSE_SHOVEL_HALF_ANGLE
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Particles, floaters and flying house pieces
  // -------------------------------------------------------------------------

  function addFloater(text, x, y, color, size = 16, life = 1) {
    if (!floaters) return;
    floaters.push({ text, x, y, color, size, life, maxLife: life, vy: -28 });
    if (floaters.length > 28) floaters.shift();
  }

  function dirtBurst(px, py, count = 6) {
    const colors = ['#9a6a45', '#7b4d2d', '#c08658', '#5e3a22', '#a97b54'];
    for (let i = 0; i < count; i++) {
      particles.push({
        type: 'dirt',
        x: px + (Math.random() - 0.5) * 24,
        y: py + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * 150,
        vy: -35 - Math.random() * 120,
        gravity: 560,
        drag: 0.5,
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.67,
        size: 2.2 + Math.random() * 3.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 11,
      });
    }
    capParticles();
  }

  function lootBurst(px, py, item) {
    const colors = item === 'gem'
      ? ['#d8fbff', '#7be0ff', '#b18cff', '#ffffff']
      : ['#fff3ba', '#ffd166', '#ffb347', '#ffffff'];
    for (let i = 0; i < 14; i++) {
      particles.push({
        type: 'spark',
        x: px + (Math.random() - 0.5) * 16,
        y: py + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 210,
        vy: -40 - Math.random() * 170,
        gravity: 260,
        drag: 0.85,
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
        size: 1.4 + Math.random() * 2.4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: 0,
        vr: 0,
      });
    }
    capParticles();
  }

  function sparkBurst(px, py, color = '#ffd166', count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 120;
      particles.push({
        type: 'spark',
        x: px,
        y: py,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 45,
        gravity: 260,
        drag: 1.3,
        life: 0.28 + Math.random() * 0.28,
        maxLife: 0.56,
        size: 1.4 + Math.random() * 1.8,
        color,
        rot: 0,
        vr: 0,
      });
    }
    capParticles();
  }

  function bumpBurst(px, py) {
    for (let i = 0; i < 5; i++) {
      particles.push({
        type: 'dirt',
        x: px + (Math.random() - 0.5) * 16,
        y: py + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 80,
        gravity: 480,
        drag: 0.6,
        life: 0.25 + Math.random() * 0.2,
        maxLife: 0.45,
        size: 1.6 + Math.random() * 2,
        color: '#a39a90',
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 10,
      });
    }
    capParticles();
  }

  function smokeBurst(px, py, count = 5, pale = false) {
    for (let i = 0; i < count; i++) {
      particles.push({
        type: 'smoke',
        x: px + (Math.random() - 0.5) * 24,
        y: py + (Math.random() - 0.5) * 12,
        vx: (Math.random() - 0.5) * 90 + 18,
        vy: -18 - Math.random() * 55,
        gravity: -20,
        drag: 1.8,
        life: 0.55 + Math.random() * 0.5,
        maxLife: 1.05,
        size: 8 + Math.random() * 11,
        rgb: pale ? '192, 174, 150' : '92, 76, 63',
        rot: 0,
        vr: 0,
      });
    }
    capParticles();
  }

  function spawnExplosion(px, py, index = 0) {
    // A hot pressure ring.
    particles.push({
      type: 'ring',
      x: px,
      y: py,
      startR: 10,
      r: 10,
      maxR: 98 + Math.random() * 28,
      life: 0.48,
      maxLife: 0.48,
      rot: 0,
      vr: 0,
      vx: 0,
      vy: 0,
      gravity: 0,
    });

    // A few overlapping fireballs give each blast a hot core.
    for (let i = 0; i < 4; i++) {
      const fireLife = 0.4 + Math.random() * 0.32;
      particles.push({
        type: 'fire',
        x: px + (Math.random() - 0.5) * 18,
        y: py + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 75,
        vy: -15 - Math.random() * 75,
        gravity: -20,
        drag: 1.4,
        life: fireLife,
        maxLife: fireLife,
        size: 24 + Math.random() * 24,
        rot: 0,
        vr: 0,
      });
    }

    const sparkColors = ['#fff3b8', '#ffd166', '#ffa23f', '#ff6b35', '#fff7de'];
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 360;
      particles.push({
        type: 'spark',
        x: px + (Math.random() - 0.5) * 12,
        y: py + (Math.random() - 0.5) * 12,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 80,
        gravity: 400,
        drag: 1.2,
        life: 0.4 + Math.random() * 0.55,
        maxLife: 0.95,
        size: 1.6 + Math.random() * 2.9,
        color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
        rot: 0,
        vr: 0,
      });
    }
    for (let i = 0; i < 11; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 60 + Math.random() * 220;
      particles.push({
        type: 'dirt',
        x: px + (Math.random() - 0.5) * 20,
        y: py + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 130,
        gravity: 760,
        drag: 0.25,
        life: 0.75 + Math.random() * 0.55,
        maxLife: 1.3,
        size: 3 + Math.random() * 4.5,
        color: ['#6d4428', '#54331f', '#8a5c39', '#3b2416'][Math.floor(Math.random() * 4)],
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 14,
      });
    }
    for (let i = 0; i < 9; i++) {
      particles.push({
        type: 'smoke',
        x: px + (Math.random() - 0.5) * 30,
        y: py + (Math.random() - 0.5) * 24,
        vx: (Math.random() - 0.5) * 110,
        vy: -30 - Math.random() * 110,
        gravity: -25,
        drag: 1.5,
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6,
        size: 12 + Math.random() * 16,
        rgb: i % 3 === 0 ? '156, 126, 100' : '80, 64, 54',
        rot: 0,
        vr: 0,
      });
    }
    capParticles();
  }

  function capParticles() {
    if (particles.length > 700) particles.splice(0, particles.length - 700);
  }

  function spawnHousePieces() {
    if (!currentLevel) return;
    const meta = currentLevel.meta;
    housePieces = meta.pieces.map((r, i) => {
      const cx = r.x;
      const cy = r.y;
      const dir = cx < meta.midX ? -1 : 1;
      return {
        sx: r.sx,
        sy: r.sy,
        sw: r.sw,
        sh: r.sh,
        x: cx,
        y: cy,
        vx: dir * (25 + Math.random() * 130) + (Math.random() - 0.5) * 70,
        vy: -(90 + Math.random() * 190 + (i < 2 ? 70 : 0)),
        rot: (Math.random() - 0.5) * 0.07,
        vr: (Math.random() - 0.5) * 3.2,
        bounces: 0,
        settled: false,
        restY: SKY_H + 6 + r.sh / 2 + Math.random() * 34,
      };
    });
  }

  function updateHousePieces(dt) {
    if (!housePieces.length) return;
    for (const p of housePieces) {
      if (p.settled) continue;
      p.vy += 1650 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      if (p.x < p.sw / 2) {
        p.x = p.sw / 2;
        p.vx = Math.abs(p.vx) * 0.35;
        p.vr *= 0.6;
      } else if (p.x > mapWidth() - p.sw / 2) {
        p.x = mapWidth() - p.sw / 2;
        p.vx = -Math.abs(p.vx) * 0.35;
        p.vr *= 0.6;
      }

      if (p.y >= p.restY) {
        p.y = p.restY;
        if (Math.abs(p.vy) > 95 && p.bounces < 2) {
          p.vy = -p.vy * 0.3;
          p.vx *= 0.56;
          p.vr *= 0.52;
          p.bounces++;
          smokeBurst(p.x, p.y + p.sh * 0.3, 3, true);
          if (!reduceMotion) shake = Math.max(shake, 4);
        } else {
          p.y = p.restY;
          p.vx = 0;
          p.vy = 0;
          p.vr = 0;
          p.settled = true;
        }
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      if (p.type === 'ring') {
        const k = 1 - p.life / p.maxLife;
        p.r = p.startR + (p.maxR - p.startR) * (1 - Math.pow(1 - k, 3));
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.drag) {
          const d = Math.max(0, 1 - p.drag * dt);
          p.vx *= d;
          p.vy *= d;
        }
        if (p.vr) p.rot += p.vr * dt;
      }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      if (p.type === 'fire') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const r = p.size * (1.18 - 0.36 * a);
        const fire = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        fire.addColorStop(0, `rgba(255, 247, 206, ${a * 0.8})`);
        fire.addColorStop(0.35, `rgba(255, 186, 86, ${a * 0.52})`);
        fire.addColorStop(0.75, `rgba(255, 104, 44, ${a * 0.2})`);
        fire.addColorStop(1, 'rgba(255, 78, 30, 0)');
        ctx.fillStyle = fire;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'ring') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 194, 112, ${a * 0.85})`;
        ctx.lineWidth = 3 + 6 * a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 246, 220, ${a * 0.55})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.r * 0.72), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'spark') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, a * 1.7);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'smoke') {
        ctx.save();
        const r = p.size * (1 + (1 - a) * 1.35);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(${p.rgb}, ${0.3 * a})`);
        g.addColorStop(0.65, `rgba(${p.rgb}, ${0.18 * a})`);
        g.addColorStop(1, `rgba(${p.rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = Math.min(1, a * 1.5);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.78);
        ctx.restore();
      }
    }
  }

  function updateFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) {
        floaters.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= Math.max(0, 1 - 2.4 * dt);
    }
  }

  function drawFloaters() {
    for (const f of floaters) {
      const a = clamp((f.life / f.maxLife) * 1.6, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${f.size}px ${FONT_BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(14, 9, 6, 0.82)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function updateEffects(dt) {
    shake = Math.max(0, shake - dt * 42);
    flash = Math.max(0, flash - dt * 2.9);
    updateParticles(dt);
    updateFloaters(dt);
    updateHousePieces(dt);
  }

  // -------------------------------------------------------------------------
  // Secret dungeon
  // -------------------------------------------------------------------------

  function setDungeonUi(active) {
    if (dom.app) dom.app.classList.toggle('is-dungeon', active);
    if (dom.game) dom.game.classList.toggle('is-dungeon-cursor', active);
    if (dom.touchBombLabel) dom.touchBombLabel.textContent = active ? 'Attack' : 'Plant charge';
    if (dom.touchNote) {
      dom.touchNote.textContent = active
        ? 'Move with the arrows. Tap or hold the dungeon to use your weapon.'
        : 'Hold the playfield to attack. Hold attack + an arrow to dig. Plant on a weak spot.';
    }
    if (dom.touchBomb) dom.touchBomb.setAttribute('aria-label', active ? 'Attack' : 'Plant charge');
  }

  function dungeonWeapon() {
    return selectedAbilityId === 'smg' && smgUnlocked ? 'smg' : 'shovel';
  }

  function makeDungeonCop(id, x, y) {
    return {
      id,
      x,
      y,
      hp: DUNGEON_COP_HP,
      maxHp: DUNGEON_COP_HP,
      stun: 0,
      shootTimer: 0.8 + ((id * 37) % 80) / 45,
      flash: 0,
      alive: true,
    };
  }

  function makeDungeon() {
    let nextDungeonCopId = 0;
    const rooms = DUNGEON_ROOM_DEFS.map((def) => ({
      ...def,
      cops: def.cops.map(([x, y]) => makeDungeonCop(nextDungeonCopId++, x, y)),
    }));
    const startX = 120;
    const startY = DUNGEON_DOOR_Y;
    const mecha = {
      name: 'MARK III',
      x: 700,
      y: 382,
      hp: DUNGEON_MECHA_HP,
      maxHp: DUNGEON_MECHA_HP,
      radius: DUNGEON_MECHA_RADIUS,
      height: DUNGEON_MECHA_HEIGHT,
      shootTimer: 0.8,
      muzzleFlash: 0,
      flash: 0,
      active: false,
      alive: true,
      aim8: 4,
      move8: 4,
      moving: false,
      strafeDir: 1,
      explosionTimer: 0,
      explosionAge: 0,
      exploded: false,
    };
    if (rooms[rooms.length - 1]) rooms[rooms.length - 1].mecha = mecha;
    return {
      time: 0,
      weapon: dungeonWeapon(),
      player: { x: startX, y: startY, radius: DUNGEON_PLAYER_RADIUS },
      health: DUNGEON_HEALTH,
      maxHealth: DUNGEON_HEALTH,
      aim: { x: startX + 230, y: startY },
      pointerHeld: false,
      pointerId: null,
      attackCooldown: 0,
      swingTimer: 0,
      swingAngle: 0,
      smgAmmo: DUNGEON_SMG_MAG,
      smgReload: 0,
      roomIndex: 0,
      rooms,
      cops: rooms[0].cops,
      doorOpen: false,
      bullets: [],
      shots: [],
      sparks: [],
      mecha,
      hurtCooldown: 0,
      shake: 0,
      flash: 0,
      stats: { copsDown: 0, shovelSwings: 0, shots: 0, mechaShots: 0 },
    };
  }

  function startDungeon() {
    clearInputs();
    dungeon = makeDungeon();
    pausedFrom = null;
    state = 'dungeon';
    hideOverlay();
    setDungeonUi(true);
    syncTouchControls();
    syncTopbar();
    focusFrame();
  }

  function enterDungeon(door) {
    if (!door || state !== 'playing' || door.entered) return false;
    door.entered = true;
    startDungeon();
    showToast(
      dungeon.weapon === 'smg'
        ? 'The hidden door seals behind you. Cleared with the SMG.'
        : 'The hidden door seals behind you. Your shovel is the weapon here.',
      3000
    );
    return true;
  }

  function retryDungeon() {
    if (state !== 'dungeongameover') return;
    startDungeon();
  }

  function leaveDungeonToHouse() {
    clearInputs();
    dungeon = null;
    pausedFrom = null;
    state = 'playing';
    hideOverlay();
    setDungeonUi(false);
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    syncTopbar();
    focusFrame();
    showToast('You climb back out into the house.', 2200);
  }

  function returnFromDungeon() {
    if (state !== 'dungeongameover') return;
    leaveDungeonToHouse();
  }

  function exitDungeonThroughDoor() {
    if (!dungeon || state !== 'dungeon' || !dungeon.doorOpen) return;
    leaveDungeonToHouse();
  }

  function enterDungeonRoom(index) {
    const d = dungeon;
    if (!d || !d.rooms[index]) return false;
    d.roomIndex = index;
    d.cops = d.rooms[index].cops;
    d.doorOpen = false;
    d.bullets = [];
    d.shots = [];
    d.sparks = [];
    d.player.x = DUNGEON_LEFT + 76;
    d.player.y = DUNGEON_DOOR_Y;
    d.aim = { x: d.player.x + 230, y: d.player.y };
    d.attackCooldown = 0;
    d.swingTimer = 0;
    d.hurtCooldown = 0;
    if (d.rooms[index].boss) d.mecha.shootTimer = 0.8;
    clearInputs();
    const room = d.rooms[index];
    showToast(
      room.boss
        ? `Room ${index + 1}/${d.rooms.length} — ${room.name}. MARK III is waiting.`
        : `Room ${index + 1}/${d.rooms.length} — ${room.name}.`,
      2300
    );
    return true;
  }

  function openDungeonPauseOverlay() {
    const html = `
      <p class="overlay-kicker">Secret dungeon</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">Paused<span class="title-line">The cops are waiting.</span></h2>
      <p class="overlay-lead">The dungeon is frozen. Resume when you are ready; the house security is paused too.</p>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="resume" data-primary>Resume dungeon</button>
        <button class="btn btn-ghost" type="button" data-action="mainmenu">Main menu</button>
      </div>
    `;
    mountOverlay(html, 'dungeon-pause');
  }

  function openDungeonGameOverOverlay() {
    const html = `
      <p class="overlay-kicker overlay-kicker--danger">Secret dungeon</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">Caught.<span class="title-line">The dungeon wins this round.</span></h2>
      <p class="overlay-lead">The officers drag you out of the mecha bay. The hidden door is still sealed; try the gauntlet again or climb back to the house empty-handed.</p>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="dungeon-retry" data-primary>Try again</button>
        <button class="btn btn-ghost" type="button" data-action="dungeon-return">Return to the house</button>
      </div>
    `;
    mountOverlay(html, 'dungeongameover');
  }

  function failDungeon() {
    if (!dungeon || state !== 'dungeon') return;
    state = 'dungeongameover';
    dungeon.pointerHeld = false;
    clearInputs();
    syncTouchControls();
    syncTopbar();
    sfx.fail();
    openDungeonGameOverOverlay();
  }

  function dungeonAimPoint() {
    const p = dungeon.player;
    if (!dungeon.aim) return { x: p.x + 200, y: p.y };
    return dungeon.aim;
  }

  function spawnDungeonSparks(x, y, color, count = 8) {
    if (!dungeon) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 150;
      dungeon.sparks.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        life: 0.2 + Math.random() * 0.3,
        maxLife: 0.5,
        color,
        size: 1.5 + Math.random() * 2.4,
      });
    }
    if (dungeon.sparks.length > 160) dungeon.sparks.splice(0, dungeon.sparks.length - 160);
  }

  function damageDungeonCop(cop, amount, stun = false) {
    if (!cop || !cop.alive) return;
    cop.hp = Math.max(0, cop.hp - amount);
    cop.flash = 0.16;
    if (stun) cop.stun = Math.max(cop.stun, DUNGEON_SHOVEL_STUN);
    if (cop.hp <= 0) {
      cop.alive = false;
      dungeon.stats.copsDown++;
      spawnDungeonSparks(cop.x, cop.y - 10, '#ffd166', 12);
      sfx.cameraDown();
    }
  }

  function beginDungeonMechaDeath(m) {
    if (!m || m.exploded) return;
    m.alive = false;
    m.hp = 0;
    m.active = false;
    m.moving = false;
    m.shootTimer = 0;
    m.explosionTimer = DUNGEON_MECHA_EXPLOSION_DELAY;
    m.explosionAge = 0;
    spawnDungeonSparks(m.x, m.y, '#8fe9e1', 28);
  }

  function explodeDungeonMecha() {
    const d = dungeon;
    if (!d) return;
    const m = d.mecha;
    if (!m || m.exploded) return;
    m.exploded = true;
    m.explosionTimer = 0;
    m.explosionAge = 0;
    spawnDungeonSparks(m.x, m.y, '#ffd166', 72);
    spawnDungeonSparks(m.x, m.y, '#8fe9e1', 48);
    d.shake = Math.max(d.shake, 26);
    d.flash = Math.max(d.flash, 0.85);
    sfx.carExplosion();
    if (Math.hypot(d.player.x - m.x, d.player.y - m.y) <= DUNGEON_MECHA_EXPLOSION_RADIUS) {
      d.hurtCooldown = 0;
      hurtDungeonPlayer(DUNGEON_MECHA_EXPLOSION_DAMAGE);
    }
    if (d.roomIndex === d.rooms.length - 1) {
      d.doorOpen = true;
      showToast('MARK III destroyed — the exit door is open.', 2600);
    }
  }

  function damageDungeonMecha(amount) {
    const m = dungeon.mecha;
    if (!m.alive || m.hp <= 0) return;
    m.hp = Math.max(0, m.hp - amount);
    m.flash = 0.16;
    spawnDungeonSparks(m.x, m.y, '#b5fff4', 8);
    if (m.hp <= 0) beginDungeonMechaDeath(m);
  }

  function dungeonShovelAttack(angle) {
    const d = dungeon;
    d.stats.shovelSwings++;
    d.swingTimer = 0.17;
    d.swingAngle = angle;
    d.attackCooldown = DUNGEON_SHOVEL_COOLDOWN;
    const p = d.player;
    let hits = 0;
    const inCone = (ex, ey, radius) => {
      const dx = ex - p.x;
      const dy = ey - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist - radius > DUNGEON_SHOVEL_RANGE) return false;
      if (dist < 0.001) return true;
      const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle));
      return Math.abs(diff) <= DUNGEON_SHOVEL_HALF_ANGLE;
    };
    for (const cop of d.cops) {
      if (!cop.alive || !inCone(cop.x, cop.y, 14)) continue;
      damageDungeonCop(cop, DUNGEON_SHOVEL_DAMAGE, true);
      hits++;
    }
    const m = d.mecha;
    if (d.rooms[d.roomIndex].boss && m.alive && inCone(m.x, m.y, m.radius)) {
      damageDungeonMecha(DUNGEON_SHOVEL_DAMAGE);
      hits++;
    }
    if (hits > 0) sfx.pipeHit();
    else sfx.bump();
    return true;
  }

  function rayCircleHit(ox, oy, dx, dy, cx, cy, radius) {
    const fx = ox - cx;
    const fy = oy - cy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - radius * radius;
    const disc = b * b - 4 * c;
    if (disc < 0) return Infinity;
    const t = (-b - Math.sqrt(disc)) / 2;
    return t >= 0 ? t : Infinity;
  }

  function dungeonEdgeDistance(ox, oy, dx, dy) {
    let t = 1400;
    if (dx > 0.0001) t = Math.min(t, (DUNGEON_RIGHT - 0.5 - ox) / dx);
    else if (dx < -0.0001) t = Math.min(t, (DUNGEON_LEFT + 0.5 - ox) / dx);
    if (dy > 0.0001) t = Math.min(t, (DUNGEON_BOTTOM - 0.5 - oy) / dy);
    else if (dy < -0.0001) t = Math.min(t, (DUNGEON_TOP + 0.5 - oy) / dy);
    return Math.max(0, t);
  }

  function dungeonSmgAttack(angle) {
    const d = dungeon;
    if (d.smgReload > 0) return false;
    if (d.smgAmmo <= 0) {
      d.smgReload = DUNGEON_SMG_RELOAD;
      return false;
    }
    const p = d.player;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const edge = dungeonEdgeDistance(p.x, p.y, dx, dy);
    let hitDist = edge;
    let target = null;
    let targetKind = null;
    for (const cop of d.cops) {
      if (!cop.alive) continue;
      const t = rayCircleHit(p.x, p.y, dx, dy, cop.x, cop.y, 15);
      if (t < hitDist) { hitDist = t; target = cop; targetKind = 'cop'; }
    }
    const m = d.mecha;
    if (d.rooms[d.roomIndex].boss && m.alive) {
      const t = rayCircleHit(p.x, p.y, dx, dy, m.x, m.y, m.radius);
      if (t < hitDist) { hitDist = t; target = m; targetKind = 'mecha'; }
    }
    d.smgAmmo--;
    d.stats.shots++;
    d.attackCooldown = DUNGEON_SMG_COOLDOWN;
    d.shots.push({
      x1: p.x + dx * 18,
      y1: p.y + dy * 18,
      x2: p.x + dx * hitDist,
      y2: p.y + dy * hitDist,
      life: 0.1,
      maxLife: 0.1,
    });
    if (d.shots.length > 16) d.shots.shift();
    if (target) {
      if (targetKind === 'cop') damageDungeonCop(target, DUNGEON_SMG_DAMAGE);
      else damageDungeonMecha(DUNGEON_SMG_DAMAGE);
    }
    sfx.smg();
    if (d.smgAmmo <= 0) {
      d.smgReload = DUNGEON_SMG_RELOAD;
      showToast('SMG reloading…', 900);
    }
    return true;
  }

  function dungeonAttack() {
    if (!dungeon || state !== 'dungeon') return false;
    if (dungeon.attackCooldown > 0) return false;
    const p = dungeon.player;
    const aim = dungeonAimPoint();
    let angle = Math.atan2(aim.y - p.y, aim.x - p.x);
    if (!Number.isFinite(angle)) angle = 0;
    if (dungeon.weapon === 'shovel') return dungeonShovelAttack(angle);
    return dungeonSmgAttack(angle);
  }

  function fireDungeonBullet(x, y, angle, speed, damage, source = 'cop') {
    dungeon.bullets.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 4.2,
      damage,
      source,
    });
  }

  function hurtDungeonPlayer(amount) {
    const d = dungeon;
    if (!d || state !== 'dungeon' || d.hurtCooldown > 0) return;
    d.health = Math.max(0, d.health - amount);
    d.hurtCooldown = 0.3;
    d.flash = 0.22;
    d.shake = Math.max(d.shake, 7);
    sfx.hurt();
    if (d.health <= 0) failDungeon();
  }

  function dungeonDirection8(angle) {
    const index = Math.round(angle / (Math.PI / 4)) % 8;
    return (index + 8) % 8;
  }

  function updateDungeon(dt) {
    if (!dungeon) return;
    const d = dungeon;
    d.time += dt;
    d.attackCooldown = Math.max(0, d.attackCooldown - dt);
    d.swingTimer = Math.max(0, d.swingTimer - dt);
    d.hurtCooldown = Math.max(0, d.hurtCooldown - dt);
    d.shake = Math.max(0, d.shake - dt * 44);
    d.flash = Math.max(0, d.flash - dt * 3.2);
    d.mecha.flash = Math.max(0, d.mecha.flash - dt);
    d.mecha.muzzleFlash = Math.max(0, d.mecha.muzzleFlash - dt);

    const p = d.player;
    let mx = 0;
    let my = 0;
    for (const input of inputs) {
      const dir = DIRS[input.dir];
      if (!dir) continue;
      mx += dir.x;
      my += dir.y;
    }
    const mag = Math.hypot(mx, my);
    if (mag > 0) {
      mx /= mag;
      my /= mag;
      p.x = clamp(p.x + mx * DUNGEON_PLAYER_SPEED * dt, DUNGEON_LEFT + p.radius, DUNGEON_RIGHT - p.radius);
      p.y = clamp(p.y + my * DUNGEON_PLAYER_SPEED * dt, DUNGEON_TOP + p.radius, DUNGEON_BOTTOM - p.radius);
    }

    if (d.pointerHeld) dungeonAttack();

    if (d.weapon === 'smg' && d.smgReload > 0) {
      d.smgReload -= dt;
      if (d.smgReload <= 0) {
        d.smgReload = 0;
        d.smgAmmo = DUNGEON_SMG_MAG;
      }
    }

    for (const shot of d.shots) shot.life -= dt;
    d.shots = d.shots.filter((shot) => shot.life > 0);
    for (const spark of d.sparks) {
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 170 * dt;
      spark.vx *= Math.max(0, 1 - 2.4 * dt);
      spark.life -= dt;
    }
    d.sparks = d.sparks.filter((spark) => spark.life > 0);

    for (const cop of d.cops) {
      if (!cop.alive) continue;
      cop.flash = Math.max(0, cop.flash - dt);
      if (cop.stun > 0) {
        cop.stun = Math.max(0, cop.stun - dt);
        continue;
      }
      const dx = p.x - cop.x;
      const dy = p.y - cop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > 84) {
        cop.x = clamp(cop.x + (dx / dist) * DUNGEON_COP_SPEED * dt, DUNGEON_LEFT + 14, DUNGEON_RIGHT - 14);
        cop.y = clamp(cop.y + (dy / dist) * DUNGEON_COP_SPEED * dt, DUNGEON_TOP + 14, DUNGEON_BOTTOM - 14);
      }
      cop.shootTimer -= dt;
      if (dist <= DUNGEON_COP_SHOOT_RANGE && cop.shootTimer <= 0) {
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.11;
        fireDungeonBullet(cop.x, cop.y - 8, angle, DUNGEON_BULLET_SPEED, DUNGEON_COP_BULLET_DAMAGE, 'cop');
        cop.shootTimer = DUNGEON_COP_SHOOT_INTERVAL + Math.random() * 0.35;
        sfx.gunshot();
      }
    }

    for (const bullet of d.bullets) {
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      bullet.life -= dt;
      if (Math.hypot(bullet.x - p.x, bullet.y - p.y) <= p.radius + 4) {
        bullet.life = 0;
        hurtDungeonPlayer(bullet.damage);
      } else if (bullet.x < DUNGEON_LEFT || bullet.x > DUNGEON_RIGHT || bullet.y < DUNGEON_TOP || bullet.y > DUNGEON_BOTTOM) {
        bullet.life = 0;
      }
    }
    d.bullets = d.bullets.filter((bullet) => bullet.life > 0);

    const m = d.mecha;
    const room = d.rooms[d.roomIndex];
    const bossRoom = !!(room && room.boss);
    if (bossRoom && m.alive) {
      m.active = true;
      const dx = p.x - m.x;
      const dy = p.y - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      const aimAngle = Math.atan2(dy, dx);
      m.aim8 = dungeonDirection8(aimAngle);
      const want = DUNGEON_MECHA_KEEP_DISTANCE;
      let moveAngle = null;
      let moveSpeed = 0;
      let strafing = false;
      if (dist > want + 30) {
        moveAngle = aimAngle;
        moveSpeed = 64;
      } else if (dist < want - 30) {
        moveAngle = aimAngle + Math.PI;
        moveSpeed = 52;
      } else {
        moveAngle = aimAngle + (Math.PI / 2) * m.strafeDir;
        moveSpeed = 34;
        strafing = true;
      }
      if (moveAngle !== null) {
        const oldX = m.x;
        const oldY = m.y;
        m.x = clamp(m.x + Math.cos(moveAngle) * moveSpeed * dt, DUNGEON_LEFT + m.radius + 6, DUNGEON_RIGHT - m.radius - 6);
        m.y = clamp(m.y + Math.sin(moveAngle) * moveSpeed * dt, DUNGEON_TOP + m.radius + 6, DUNGEON_BOTTOM - m.radius - 6);
        const moved = Math.hypot(m.x - oldX, m.y - oldY);
        if (moved > 0.001) {
          m.moving = true;
          m.move8 = dungeonDirection8(Math.atan2(m.y - oldY, m.x - oldX));
        } else {
          m.moving = false;
          if (strafing) m.strafeDir *= -1;
        }
      }
      m.shootTimer -= dt;
      let volleys = 0;
      while (m.shootTimer <= 0 && volleys < 5) {
        const shootAngle = m.aim8 * (Math.PI / 4);
        const originX = m.x + Math.cos(shootAngle) * (m.radius + 6);
        const originY = m.y + Math.sin(shootAngle) * (m.radius + 6);
        fireDungeonBullet(originX, originY, shootAngle, DUNGEON_BULLET_SPEED, DUNGEON_MECHA_BULLET_DAMAGE, 'mecha');
        d.stats.mechaShots++;
        m.shootTimer += DUNGEON_MECHA_FIRE_INTERVAL;
        volleys++;
      }
      if (volleys > 0) {
        m.muzzleFlash = 0.09;
        sfx.gunshot();
      }
    } else {
      m.active = false;
      m.moving = false;
    }
    if (!m.alive && !m.exploded) {
      m.explosionTimer -= dt;
      if (m.explosionTimer <= 0) explodeDungeonMecha();
    }
    if (m.exploded) m.explosionAge += dt;

    if (!bossRoom && !d.doorOpen && d.cops.length > 0 && d.cops.every((cop) => !cop.alive)) {
      d.doorOpen = true;
      sfx.click();
      showToast(`Room ${d.roomIndex + 1} clear — the door opens.`, 1900);
    }

    if (d.health <= 0) {
      failDungeon();
      return;
    }

    if (d.doorOpen && p.x >= DUNGEON_RIGHT - 62 && Math.abs(p.y - DUNGEON_DOOR_Y) < 58) {
      if (d.roomIndex < d.rooms.length - 1) {
        enterDungeonRoom(d.roomIndex + 1);
      } else {
        exitDungeonThroughDoor();
      }
    }
  }

  function drawDungeonRoom(t) {
    ctx.fillStyle = '#080707';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    const d = dungeon;
    const room = d && d.rooms ? d.rooms[d.roomIndex] : null;
    const floorTop = room ? room.floorTop : '#1c1815';
    const floorBottom = room ? room.floorBottom : '#100e0d';
    const accent = room ? room.accent : '#7ce6e1';
    const x = DUNGEON_LEFT;
    const y = DUNGEON_TOP;
    const w = DUNGEON_RIGHT - DUNGEON_LEFT;
    const h = DUNGEON_BOTTOM - DUNGEON_TOP;

    ctx.save();
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.clip();
    const floor = ctx.createLinearGradient(x, y, x, y + h);
    floor.addColorStop(0, floorTop);
    floor.addColorStop(0.55, floorTop);
    floor.addColorStop(1, floorBottom);
    ctx.fillStyle = floor;
    ctx.fillRect(x, y, w, h);
    for (let row = 0; row * 48 < h; row++) {
      for (let col = 0; col * 48 < w; col++) {
        const tileX = x + col * 48;
        const tileY = y + row * 48;
        ctx.fillStyle = (row + col) % 2 === 0 ? 'rgba(255, 229, 196, 0.025)' : 'rgba(0, 0, 0, 0.09)';
        ctx.fillRect(tileX, tileY, 48, 48);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tileX + 0.5, tileY + 0.5, 47, 47);
      }
    }
    // Faint bay marking under the final-room walker.
    if (room && room.boss) {
      ctx.strokeStyle = 'rgba(124, 230, 225, 0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 8]);
      roundRectPath(ctx, 700, 294, 220, 190, 22);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    ctx.strokeStyle = '#3c3530';
    ctx.lineWidth = 11;
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(8, 6, 5, 0.95)';
    ctx.lineWidth = 3;
    roundRectPath(ctx, x - 5, y - 5, w + 10, h + 10, 22);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 233, 200, 0.08)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x - 1, y - 1, w + 2, h + 2, 18);
    ctx.stroke();

    // Sealed entrance door in the left wall.
    ctx.save();
    ctx.translate(18, 312);
    fillRoundRect(ctx, -4, -4, 34, 142, 8, 'rgba(7, 6, 5, 0.7)');
    fillRoundRect(ctx, 0, 0, 24, 134, 6, '#3b332b');
    fillRoundRect(ctx, 3, 5, 18, 124, 3, '#211812');
    ctx.fillStyle = 'rgba(255, 232, 190, 0.14)';
    ctx.fillRect(5, 8, 2, 118);
    ctx.fillStyle = '#67645e';
    for (let i = 0; i < 3; i++) ctx.fillRect(3, 18 + i * 44, 18, 5);
    ctx.fillStyle = `rgba(127, 236, 242, ${0.55 + 0.25 * Math.sin(t * 2.6)})`;
    ctx.beginPath();
    ctx.arc(12, 68, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Wall torches around the room.
    for (const tx of [150, 470, 790]) {
      const ty = y + 8;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(tx, ty, 2, tx, ty, 120);
      glow.addColorStop(0, 'rgba(255, 166, 70, 0.2)');
      glow.addColorStop(0.45, 'rgba(255, 130, 50, 0.07)');
      glow.addColorStop(1, 'rgba(255, 100, 30, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(tx, ty, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#2c2119';
      ctx.fillRect(tx - 2, ty - 4, 4, 23);
      ctx.fillStyle = '#80664e';
      ctx.fillRect(tx - 7, ty, 14, 4);
      const flicker = 0.8 + 0.2 * Math.sin(t * 13 + tx);
      ctx.fillStyle = `rgba(255, 168, 65, ${flicker})`;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 8);
      ctx.bezierCurveTo(tx - 10, ty - 4, tx - 3, ty - 20, tx, ty - 24);
      ctx.bezierCurveTo(tx + 4, ty - 13, tx + 10, ty - 2, tx, ty + 8);
      ctx.fill();
      ctx.fillStyle = '#ffe7a4';
      ctx.beginPath();
      ctx.ellipse(tx, ty - 5, 3.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Broken chains and runes along the top wall.
    ctx.strokeStyle = 'rgba(85, 73, 60, 0.55)';
    ctx.lineWidth = 2;
    for (const cx of [260, 600, 870]) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + Math.sin(i * 1.7) * 3, y + 18 + i * 11, 4, 6, 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawDungeonDoor(t, accent);
  }

  function drawDungeonDoor(t, accent = '#7ce6e1') {
    const d = dungeon;
    if (!d || !d.doorOpen) return;
    const finalDoor = d.roomIndex === d.rooms.length - 1;
    const x = DUNGEON_RIGHT - 34;
    const y = DUNGEON_DOOR_Y - 60;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(x + 18, y + 60, 4, x + 18, y + 60, 110);
    glow.addColorStop(0, finalDoor ? 'rgba(255, 210, 110, 0.35)' : 'rgba(124, 230, 225, 0.3)');
    glow.addColorStop(1, 'rgba(124, 230, 225, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 18, y + 60, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    fillRoundRect(ctx, x - 5, y - 5, 36, 130, 10, '#211b17');
    fillRoundRect(ctx, x, y, 26, 120, 7, finalDoor ? '#ffd36e' : accent);
    fillRoundRect(ctx, x + 5, y + 6, 16, 108, 4, finalDoor ? '#fff4c7' : 'rgba(255,255,255,0.7)');
    ctx.fillStyle = 'rgba(14, 18, 18, 0.78)';
    for (let i = 0; i < 3; i++) {
      const cy = y + 33 + i * 28;
      ctx.beginPath();
      ctx.moveTo(x + 20, cy - 10);
      ctx.lineTo(x + 8, cy);
      ctx.lineTo(x + 20, cy + 10);
      ctx.lineTo(x + 20, cy + 4);
      ctx.lineTo(x + 28, cy);
      ctx.lineTo(x + 20, cy - 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = finalDoor ? '#fff2b8' : '#d7ffff';
    ctx.font = `800 9px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(finalDoor ? 'EXIT' : 'NEXT', x + 13, y - 13);
  }

  function drawDungeonPlayer(d, t) {
    const p = d.player;
    const aim = dungeonAimPoint();
    const angle = Math.atan2(aim.y - p.y, aim.x - p.x);
    const moving = inputs.length > 0;
    const bob = moving ? Math.sin(t * 18) * 1.2 : Math.sin(t * 2.8) * 0.5;
    ctx.save();
    if (d.hurtCooldown > 0 && Math.sin(t * 56) > 0) ctx.globalAlpha = 0.72;
    ctx.translate(p.x, p.y + bob);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots and legs.
    ctx.strokeStyle = '#2b1c13';
    ctx.lineWidth = 1.4;
    fillRoundRect(ctx, -9, 5, 7, 13, 2, '#3b4d65');
    roundRectPath(ctx, -9, 5, 7, 13, 2);
    ctx.stroke();
    fillRoundRect(ctx, 2, 5, 7, 13, 2, '#3b4d65');
    roundRectPath(ctx, 2, 5, 7, 13, 2);
    ctx.stroke();
    ctx.fillStyle = '#241810';
    fillRoundRect(ctx, -11, 16, 9, 4.5, 2, '#241810');
    fillRoundRect(ctx, 2, 16, 9, 4.5, 2, '#241810');

    // Hi-vis torso.
    const vest = ctx.createLinearGradient(-11, -16, 11, 8);
    vest.addColorStop(0, '#ff9b3d');
    vest.addColorStop(1, '#d85a1e');
    fillRoundRect(ctx, -12, -17, 24, 25, 6, vest);
    ctx.strokeStyle = '#5f2b11';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -12, -17, 24, 25, 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 239, 179, 0.9)';
    ctx.fillRect(-12, -8, 24, 3);
    ctx.fillRect(-12, 0, 24, 2.5);
    ctx.fillStyle = '#f5d06d';
    ctx.beginPath();
    ctx.arc(-7, -11, 2, 0, Math.PI * 2);
    ctx.fill();

    // Head and hard hat.
    ctx.fillStyle = '#e8b48d';
    ctx.strokeStyle = '#3d2417';
    ctx.beginPath();
    ctx.arc(0, -26, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2d1e14';
    ctx.beginPath();
    ctx.arc(-3, -26, 1.1, 0, Math.PI * 2);
    ctx.arc(3, -26, 1.1, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, -10, -38, 20, 10, 5, '#ffd36e');
    ctx.strokeStyle = '#6f4d1d';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, -10, -38, 20, 10, 5);
    ctx.stroke();
    ctx.fillStyle = '#ffedb0';
    ctx.beginPath();
    ctx.ellipse(0, -29, 14, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6f4d1d';
    ctx.beginPath();
    ctx.ellipse(0, -29, 14, 3.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Arms and weapon. The shovel cursor itself is drawn at the pointer.
    ctx.save();
    ctx.rotate(angle);
    if (d.weapon === 'shovel') {
      ctx.strokeStyle = '#2b1c13';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(7, -2);
      ctx.lineTo(34, -2);
      ctx.stroke();
      ctx.strokeStyle = '#b98f59';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -2);
      ctx.lineTo(32, -2);
      ctx.stroke();
      ctx.fillStyle = '#d6d9dc';
      ctx.strokeStyle = '#343b40';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(30, -9);
      ctx.lineTo(47, -6);
      ctx.lineTo(50, 0);
      ctx.lineTo(47, 6);
      ctx.lineTo(30, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      fillRoundRect(ctx, 8, -7, 23, 7, 2, '#1b303d');
      ctx.strokeStyle = '#0c151b';
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, 8, -7, 23, 7, 2);
      ctx.stroke();
      ctx.fillStyle = '#78d9e2';
      ctx.fillRect(31, -6, 3, 5);
      fillRoundRect(ctx, 14, -1, 5, 11, 2, '#243d48');
    }
    ctx.restore();

    // Forward arm over the weapon.
    ctx.strokeStyle = '#e78732';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.lineTo(10 + Math.cos(angle) * 17, -7 + Math.sin(angle) * 17);
    ctx.stroke();
    ctx.strokeStyle = '#6b3217';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.lineTo(10 + Math.cos(angle) * 17, -7 + Math.sin(angle) * 17);
    ctx.stroke();
    ctx.restore();
  }

  function drawDungeonCop(cop, d, t) {
    if (!cop.alive) return;
    const face = d.player.x < cop.x ? -1 : 1;
    const bob = cop.stun > 0 ? Math.sin(t * 6 + cop.id) * 1.2 : Math.sin(t * 3 + cop.id * 1.7) * 0.5;
    ctx.save();
    ctx.translate(cop.x, cop.y + bob);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 14, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs.
    ctx.fillStyle = '#18243b';
    ctx.fillRect(-7, 3, 5.5, 12);
    ctx.fillRect(1.5, 3, 5.5, 12);
    ctx.fillStyle = '#0d1422';
    ctx.fillRect(-8.5, 14, 7.2, 3.4);
    ctx.fillRect(1, 14, 7.2, 3.4);

    // Blue uniform torso.
    const torso = ctx.createLinearGradient(-10, -9, 10, 8);
    torso.addColorStop(0, '#4b75ce');
    torso.addColorStop(1, '#23458f');
    fillRoundRect(ctx, -10, -9, 20, 15, 5, torso);
    ctx.strokeStyle = '#0f1a32';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -10, -9, 20, 15, 5);
    ctx.stroke();
    ctx.fillStyle = '#f0c24f';
    ctx.beginPath();
    ctx.arc(-4.5, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#13223f';
    ctx.fillRect(-10, 3, 20, 2.8);

    // Head and cap.
    ctx.fillStyle = '#e5b18b';
    ctx.strokeStyle = '#2e1c12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -15, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b1a11';
    ctx.beginPath();
    ctx.arc(-2.6, -15, 0.9, 0, Math.PI * 2);
    ctx.arc(2.6, -15, 0.9, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, -8, -23.5, 16, 6.4, 2.5, '#15294e');
    ctx.beginPath();
    if (face > 0) {
      ctx.moveTo(5, -18);
      ctx.lineTo(13, -18);
      ctx.lineTo(10.5, -15.8);
      ctx.lineTo(5, -15.8);
    } else {
      ctx.moveTo(-5, -18);
      ctx.lineTo(-13, -18);
      ctx.lineTo(-10.5, -15.8);
      ctx.lineTo(-5, -15.8);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath();
    ctx.arc(0, -20, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Pistol.
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(face * 6, -4);
    ctx.lineTo(face * 17, -5.5);
    ctx.stroke();
    ctx.strokeStyle = '#d7dce4';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(face * 7, -4.4);
    ctx.lineTo(face * 16, -5.4);
    ctx.stroke();

    if (cop.stun > 0) {
      ctx.save();
      ctx.fillStyle = '#ffe36e';
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + i * (Math.PI * 2 / 3) + cop.id;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 11, -32 + Math.sin(a) * 3.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (cop.hp < cop.maxHp) {
      const ratio = clamp(cop.hp / cop.maxHp, 0, 1);
      fillRoundRect(ctx, -15, -41, 30, 4.5, 2, 'rgba(7, 10, 16, 0.85)');
      fillRoundRect(ctx, -13.5, -39.7, 27 * ratio, 2, 1, '#ff6b4f');
    }
    if (cop.flash > 0) {
      ctx.globalAlpha = Math.min(1, cop.flash * 5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -10, 19, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDungeonMecha(m, t) {
    if (!m || !m.alive) return;
    const aim8 = ((m.aim8 || 0) % 8 + 8) % 8;
    const hull8 = m.moving ? (((m.move8 ?? aim8) % 8 + 8) % 8) : aim8;
    const aimAngle = aim8 * Math.PI / 4;
    const hullAngle = hull8 * Math.PI / 4;
    const bob = Math.sin(t * 2.4) * 1.3;
    const glow = m.active ? 0.95 : 0.55;
    ctx.save();
    ctx.translate(m.x, m.y + bob);

    // Compact two-block-tall walker. Its hull and gun are quantized to the
    // eight cardinal/diagonal sides.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 40, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(hullAngle);
    for (const side of [-1, 1]) {
      const walk = m.moving ? Math.sin(t * 13 + side * 1.7) * 3 : 0;
      const legY = side * 27 + walk;
      fillRoundRect(ctx, -16, legY - 9, 34, 18, 7, '#1e4a4f');
      ctx.strokeStyle = '#081518';
      ctx.lineWidth = 3;
      roundRectPath(ctx, -16, legY - 9, 34, 18, 7);
      ctx.stroke();
      fillRoundRect(ctx, 12, legY - 6, 14, 12, 5, '#4b7b77');
      ctx.strokeStyle = '#0a181b';
      ctx.lineWidth = 2;
      roundRectPath(ctx, 12, legY - 6, 14, 12, 5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(147, 230, 220, 0.42)';
      ctx.fillRect(-8, legY - 2, 16, 3);
    }

    const octagon = (radius) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + i * Math.PI / 4;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    const chest = ctx.createLinearGradient(-32, -32, 32, 32);
    chest.addColorStop(0, '#44978f');
    chest.addColorStop(0.48, '#2d7071');
    chest.addColorStop(1, '#163a40');
    octagon(36);
    ctx.fillStyle = chest;
    ctx.fill();
    ctx.strokeStyle = '#071317';
    ctx.lineWidth = 4;
    ctx.stroke();
    octagon(25);
    ctx.fillStyle = 'rgba(11, 40, 45, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#78cfc3';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0c2429';
    fillRoundRect(ctx, -8, -7, 16, 14, 5, '#0c2429');
    ctx.fillStyle = `rgba(129, 245, 236, ${glow})`;
    ctx.fillRect(-5, -3, 10, 3);
    ctx.fillStyle = 'rgba(155, 235, 224, 0.28)';
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(24, -7);
    ctx.lineTo(24, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.rotate(aimAngle);
    fillRoundRect(ctx, -12, -11, 28, 22, 8, '#2b6666');
    ctx.strokeStyle = '#071316';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -12, -11, 28, 22, 8);
    ctx.stroke();
    fillRoundRect(ctx, 12, -6, 32, 12, 5, '#5d8582');
    ctx.strokeStyle = '#0a181b';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, 12, -6, 32, 12, 5);
    ctx.stroke();
    fillRoundRect(ctx, 42, -8, 10, 16, 4, '#39494a');
    ctx.strokeStyle = '#0a1314';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 42, -8, 10, 16, 4);
    ctx.stroke();
    if (m.muzzleFlash > 0) {
      const flash = ctx.createRadialGradient(50, 0, 1, 50, 0, 24);
      flash.addColorStop(0, 'rgba(255, 248, 196, 0.95)');
      flash.addColorStop(0.35, 'rgba(255, 190, 75, 0.75)');
      flash.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(50, 0, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (m.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(195, 255, 249, ${Math.min(0.35, m.flash * 2.4)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 48, 48, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(180, 255, 246, 0.86)';
    ctx.font = `800 9px ${FONT_MONO}`;
    ctx.fillText(m.name || 'MARK III', 0, -52);
    ctx.restore();
  }

  function drawDungeonMechaExplosion(d) {
    const m = d.mecha;
    if (!m || !m.exploded || m.explosionAge > 0.8) return;
    const k = clamp(m.explosionAge / 0.8, 0, 1);
    const alpha = 1 - k;
    const radius = DUNGEON_MECHA_EXPLOSION_RADIUS * (0.35 + 0.65 * Math.sqrt(k));
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 1.15);
    glow.addColorStop(0, `rgba(255, 255, 224, ${0.95 * alpha})`);
    glow.addColorStop(0.28, `rgba(255, 202, 98, ${0.78 * alpha})`);
    glow.addColorStop(0.65, `rgba(255, 107, 45, ${0.34 * alpha})`);
    glow.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 251, 226, ${0.9 * alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawDungeonBullets(d) {
    for (const bullet of d.bullets) {
      const boss = bullet.source === 'mecha';
      const color = boss ? '#ffb14a' : '#ffe37a';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(bullet.x, bullet.y, 0, bullet.x, bullet.y, boss ? 16 : 11);
      glow.addColorStop(0, boss ? 'rgba(255, 170, 70, 0.8)' : 'rgba(255, 235, 140, 0.55)');
      glow.addColorStop(1, 'rgba(255, 200, 80, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, boss ? 16 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, boss ? 4.4 : 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbe5';
      ctx.beginPath();
      ctx.arc(bullet.x - 0.6, bullet.y - 0.8, boss ? 1.8 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDungeonShots(d) {
    for (const shot of d.shots) {
      const alpha = clamp(shot.life / shot.maxLife, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 240, 112, ${alpha * 0.32})`;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shot.x1, shot.y1);
      ctx.lineTo(shot.x2, shot.y2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 249, 176, ${alpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(shot.x1, shot.y1);
      ctx.lineTo(shot.x2, shot.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawDungeonSlash(d, t) {
    if (d.swingTimer <= 0) return;
    const p = d.player;
    const alpha = clamp(d.swingTimer / 0.17, 0, 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalCompositeOperation = 'lighter';
    const radius = DUNGEON_SHOVEL_RANGE;
    ctx.fillStyle = `rgba(255, 212, 117, ${0.2 * alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, d.swingAngle - DUNGEON_SHOVEL_HALF_ANGLE, d.swingAngle + DUNGEON_SHOVEL_HALF_ANGLE);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 238, 173, ${0.85 * alpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, d.swingAngle - DUNGEON_SHOVEL_HALF_ANGLE, d.swingAngle + DUNGEON_SHOVEL_HALF_ANGLE);
    ctx.stroke();
    ctx.restore();
  }

  function drawDungeonSparks(d) {
    for (const spark of d.sparks) {
      ctx.globalAlpha = clamp(spark.life / spark.maxLife, 0, 1);
      ctx.fillStyle = spark.color;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawDungeonCursor(d, t) {
    if (!d.aim || state !== 'dungeon') return;
    const x = d.aim.x;
    const y = d.aim.y;
    if (d.weapon === 'shovel') {
      const angle = Math.atan2(y - d.player.y, x - d.player.x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.lineCap = 'round';
      // Handle running back toward the player.
      ctx.strokeStyle = 'rgba(12, 8, 5, 0.95)';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      ctx.strokeStyle = '#d8ad70';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      // Little blade.
      ctx.fillStyle = '#d9dfe2';
      ctx.strokeStyle = '#182126';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -8.5);
      ctx.lineTo(18, -6);
      ctx.lineTo(22, 0);
      ctx.lineTo(18, 6);
      ctx.lineTo(4, 8.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(7, -5);
      ctx.lineTo(16, -3.5);
      ctx.lineTo(16, -1);
      ctx.lineTo(7, -2.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      const armed = d.weapon === 'smg';
      ctx.save();
      ctx.strokeStyle = armed ? 'rgba(255, 249, 176, 0.95)' : 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      const gap = 4;
      const arm = 11;
      ctx.beginPath();
      ctx.moveTo(x - arm, y);
      ctx.lineTo(x - gap, y);
      ctx.moveTo(x + gap, y);
      ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm);
      ctx.lineTo(x, y - gap);
      ctx.moveTo(x, y + gap);
      ctx.lineTo(x, y + arm);
      ctx.stroke();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(x, y, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDungeonHud(t) {
    const d = dungeon;
    if (!d) return;
    const healthRatio = clamp(d.health / d.maxHealth, 0, 1);
    const aliveCops = d.cops.filter((cop) => cop.alive).length;
    const m = d.mecha;
    const room = d.rooms[d.roomIndex];
    ctx.save();
    ctx.fillStyle = 'rgba(7, 6, 7, 0.94)';
    ctx.fillRect(0, 0, SCREEN_W, 72);
    ctx.strokeStyle = 'rgba(255, 221, 169, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 72.5);
    ctx.lineTo(SCREEN_W, 72.5);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffe9c9';
    ctx.font = `900 18px ${FONT_BODY}`;
    ctx.fillText('SECRET DUNGEON', 24, 27);
    ctx.fillStyle = 'rgba(255, 227, 190, 0.62)';
    ctx.font = `700 9px ${FONT_MONO}`;
    const houseNo = currentLevel ? pad2(currentLevel.number) : '—';
    ctx.fillText(`HOUSE ${houseNo} · ROOM ${d.roomIndex + 1}/${d.rooms.length} · ${room.name.toUpperCase()}`, 24, 42);

    fillRoundRect(ctx, 24, 49, 220, 11, 5.5, 'rgba(255, 255, 255, 0.12)');
    fillRoundRect(ctx, 24, 49, 220 * healthRatio, 11, 5.5, healthRatio <= 0.25 ? '#ff5a3d' : '#ffb347');
    ctx.fillStyle = '#fff0d8';
    ctx.font = `800 11px ${FONT_MONO}`;
    ctx.fillText(`HEALTH ${Math.ceil(d.health)}/${d.maxHealth}`, 254, 59);

    ctx.textAlign = 'right';
    let weaponText = 'SHOVEL · 15° CONE · STUNS';
    if (d.weapon === 'smg') {
      weaponText = d.smgReload > 0
        ? 'SMG RELOADING…'
        : `SMG ${d.smgAmmo}/${DUNGEON_SMG_MAG}`;
    }
    ctx.fillStyle = '#ffeccc';
    ctx.font = `800 13px ${FONT_BODY}`;
    ctx.fillText(weaponText, 936, 26);
    ctx.fillStyle = 'rgba(255, 227, 190, 0.7)';
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.fillText(`ROOM ${d.roomIndex + 1}/${d.rooms.length} · COPS ${aliveCops}`, 936, 44);

    ctx.textAlign = 'center';
    if (room.boss) {
      ctx.fillStyle = 'rgba(255, 234, 204, 0.62)';
      ctx.font = `700 9px ${FONT_MONO}`;
      ctx.fillText(m.name || 'MARK III', 490, 18);
      const mechaRatio = clamp(m.hp / m.maxHp, 0, 1);
      fillRoundRect(ctx, 390, 25, 200, 10, 5, 'rgba(255, 255, 255, 0.12)');
      fillRoundRect(ctx, 390, 25, 200 * mechaRatio, 10, 5, m.hp <= 0 ? '#666' : '#6ee3dc');
      ctx.fillStyle = 'rgba(255, 234, 204, 0.55)';
      ctx.font = `700 9px ${FONT_MONO}`;
      ctx.fillText(m.hp > 0 ? `${Math.ceil(m.hp)}/${m.maxHp}` : 'DOWN', 490, 55);
    } else {
      ctx.fillStyle = 'rgba(255, 234, 204, 0.62)';
      ctx.font = `700 9px ${FONT_MONO}`;
      ctx.fillText(`ROOM ${d.roomIndex + 1} / ${d.rooms.length}`, 490, 22);
      ctx.fillStyle = '#ffeccc';
      ctx.font = `800 12px ${FONT_BODY}`;
      ctx.fillText(room.name.toUpperCase(), 490, 43);
    }
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 232, 204, 0.46)';
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.fillText('WASD / arrows move · Mouse aim · Click, hold, or Space to use your weapon', SCREEN_W / 2, 704);
    ctx.restore();
  }

  function drawDungeon(t) {
    if (!ctx || !dungeon) return;
    const d = dungeon;
    const shakeAmount = reduceMotion ? 0 : d.shake;
    const shakeX = shakeAmount > 0.1 ? Math.sin(t * 68) * shakeAmount : 0;
    const shakeY = shakeAmount > 0.1 ? Math.cos(t * 79) * shakeAmount * 0.7 : 0;

    ctx.save();
    ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawDungeonRoom(t);
    drawDungeonBullets(d);
    for (const cop of d.cops) drawDungeonCop(cop, d, t);
    if (d.rooms[d.roomIndex].boss) {
      drawDungeonMecha(d.mecha, t);
      drawDungeonMechaExplosion(d);
    }
    drawDungeonPlayer(d, t);
    drawDungeonSlash(d, t);
    drawDungeonShots(d);
    drawDungeonSparks(d);
    ctx.restore();

    if (d.flash > 0.005) {
      ctx.fillStyle = `rgba(255, 240, 218, ${Math.min(0.65, d.flash)})`;
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    }
    const vignette = ctx.createRadialGradient(
      SCREEN_W / 2, SCREEN_H * 0.52, SCREEN_H * 0.3,
      SCREEN_W / 2, SCREEN_H * 0.52, SCREEN_H * 0.86
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.44)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    drawDungeonHud(t);
    drawDungeonCursor(d, t);
    ctx.restore();
  }

  function drawShipFinale(f, t) {
    const s = f.ship;
    const bob = Math.sin(t * 2.1) * 2.2;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(-0.14);

    // Under-ship glow.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 22, 8, 0, 22, 190);
    halo.addColorStop(0, 'rgba(88, 182, 255, 0.22)');
    halo.addColorStop(0.45, 'rgba(45, 122, 214, 0.08)');
    halo.addColorStop(1, 'rgba(20, 60, 120, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.ellipse(0, 22, 200, 100, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Angular hull from the supplied reference.
    const hull = ctx.createLinearGradient(-160, -55, 160, 55);
    hull.addColorStop(0, '#20262c');
    hull.addColorStop(0.45, '#3a424a');
    hull.addColorStop(0.72, '#252b32');
    hull.addColorStop(1, '#11161b');
    ctx.fillStyle = hull;
    ctx.strokeStyle = '#070a0d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-164, 12);
    ctx.lineTo(-125, -24);
    ctx.lineTo(-48, -38);
    ctx.lineTo(50, -44);
    ctx.lineTo(124, -26);
    ctx.lineTo(160, -4);
    ctx.lineTo(146, 20);
    ctx.lineTo(68, 33);
    ctx.lineTo(-34, 36);
    ctx.lineTo(-112, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Forward blade and upper plates.
    ctx.fillStyle = '#4b5359';
    ctx.beginPath();
    ctx.moveTo(-164, 12);
    ctx.lineTo(-125, -24);
    ctx.lineTo(-42, -38);
    ctx.lineTo(-72, -10);
    ctx.lineTo(-135, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(223, 233, 240, 0.14)';
    ctx.beginPath();
    ctx.moveTo(-116, -21);
    ctx.lineTo(-48, -34);
    ctx.lineTo(50, -40);
    ctx.lineTo(28, -31);
    ctx.lineTo(-55, -27);
    ctx.closePath();
    ctx.fill();

    // Lower armor and cannon pod.
    ctx.fillStyle = '#171c21';
    ctx.beginPath();
    ctx.moveTo(-55, 25);
    ctx.lineTo(64, 27);
    ctx.lineTo(126, 11);
    ctx.lineTo(102, 25);
    ctx.lineTo(29, 38);
    ctx.lineTo(-47, 31);
    ctx.closePath();
    ctx.fill();
    fillRoundRect(ctx, -34, 19, 96, 16, 6, '#42494f');
    ctx.strokeStyle = '#0a0f13';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -34, 19, 96, 16, 6);
    ctx.stroke();
    ctx.fillStyle = '#7be5ff';
    ctx.fillRect(46, 25, 9, 3.5);

    // Side light strips and panels.
    ctx.fillStyle = '#5f6870';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(-104 + i * 42, -5, 25, 7);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const lx = -108 + i * 42;
      ctx.fillStyle = 'rgba(88, 211, 255, 0.72)';
      ctx.fillRect(lx, 3, 24, 5);
      ctx.fillStyle = 'rgba(195, 246, 255, 0.7)';
      ctx.fillRect(lx + 3, 4.5, 16, 1.5);
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(11, 16, 20, 0.5)';
    ctx.fillRect(-70, -28, 115, 6);

    // Antennae / spines on top.
    ctx.strokeStyle = '#68737b';
    ctx.lineWidth = 3;
    for (const ax of [-46, -18, 12]) {
      ctx.beginPath();
      ctx.moveTo(ax, -35);
      ctx.lineTo(ax - 8, -55);
      ctx.stroke();
    }
    ctx.fillStyle = '#7e8a91';
    ctx.beginPath();
    ctx.arc(-54, -56, 3, 0, Math.PI * 2);
    ctx.fill();

    // Tail engines.
    for (const ey of [-12, 13]) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const engine = ctx.createRadialGradient(125, ey, 2, 125, ey, 45);
      engine.addColorStop(0, 'rgba(123, 230, 255, 0.75)');
      engine.addColorStop(0.45, 'rgba(51, 144, 230, 0.26)');
      engine.addColorStop(1, 'rgba(20, 60, 120, 0)');
      ctx.fillStyle = engine;
      ctx.beginPath();
      ctx.arc(125, ey, 45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      fillRoundRect(ctx, 114, ey - 8, 28, 16, 7, '#1a2228');
      ctx.strokeStyle = '#070b0e';
      ctx.lineWidth = 2;
      roundRectPath(ctx, 114, ey - 8, 28, 16, 7);
      ctx.stroke();
      ctx.fillStyle = '#88e7ff';
      ctx.beginPath();
      ctx.arc(139, ey, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Belly beam emitter.
    ctx.fillStyle = '#141b20';
    ctx.beginPath();
    ctx.ellipse(0, 35, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(115, 231, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 34, 12, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hovering shadow on the world below (subtle, drawn separately).
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y + 90, 128, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawShipLaser(f, t) {
    const x = f.ship.x;
    const top = f.ship.y + 26;
    const bottom = camY + VIEW_H + TILE;
    const pulse = 0.88 + 0.12 * Math.sin(t * 21);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const outer = ctx.createLinearGradient(0, top, 0, bottom);
    outer.addColorStop(0, 'rgba(90, 214, 255, 0.38)');
    outer.addColorStop(0.35, 'rgba(60, 178, 255, 0.2)');
    outer.addColorStop(1, 'rgba(35, 110, 255, 0.12)');
    ctx.fillStyle = outer;
    ctx.fillRect(x - 67 * pulse, top, 134 * pulse, bottom - top);
    ctx.fillStyle = 'rgba(83, 209, 255, 0.34)';
    ctx.fillRect(x - 37 * pulse, top, 74 * pulse, bottom - top);
    ctx.fillStyle = 'rgba(173, 241, 255, 0.78)';
    ctx.fillRect(x - 15 * pulse, top, 30 * pulse, bottom - top);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(x - 4.5 * pulse, top, 9 * pulse, bottom - top);
    const flare = ctx.createRadialGradient(x, top, 2, x, top, 92);
    flare.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    flare.addColorStop(0.24, 'rgba(124, 231, 255, 0.58)');
    flare.addColorStop(1, 'rgba(53, 155, 255, 0)');
    ctx.fillStyle = flare;
    ctx.beginPath();
    ctx.arc(x, top, 92, 0, Math.PI * 2);
    ctx.fill();
    // Energy streaks racing down the beam.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const yy = top + ((t * 480 + i * 113) % Math.max(1, bottom - top));
      ctx.beginPath();
      ctx.moveTo(x - 19 + (i % 3) * 14, yy);
      ctx.lineTo(x - 17 + (i % 3) * 14, yy + 34);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlaneFinale(f, t) {
    ctx.save();
    ctx.translate(f.planeX, f.planeY);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-10, 31, 95, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    const hull = ctx.createLinearGradient(-100, -20, 100, 20);
    hull.addColorStop(0, '#343b42');
    hull.addColorStop(0.5, '#22282e');
    hull.addColorStop(1, '#101418');
    ctx.fillStyle = hull;
    ctx.strokeStyle = '#06090c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-108, 2);
    ctx.lineTo(-70, -17);
    ctx.lineTo(42, -23);
    ctx.lineTo(106, -5);
    ctx.lineTo(90, 15);
    ctx.lineTo(5, 20);
    ctx.lineTo(-69, 17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Wings and tail.
    ctx.fillStyle = '#293139';
    ctx.beginPath();
    ctx.moveTo(-20, -5);
    ctx.lineTo(43, -32);
    ctx.lineTo(65, -21);
    ctx.lineTo(10, 7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-45, -14);
    ctx.lineTo(-82, -38);
    ctx.lineTo(-61, -28);
    ctx.lineTo(-29, -19);
    ctx.closePath();
    ctx.fill();
    // Cockpit and engines.
    ctx.fillStyle = '#7ed9f3';
    ctx.beginPath();
    ctx.moveTo(58, -16);
    ctx.lineTo(89, -8);
    ctx.lineTo(76, 1);
    ctx.lineTo(50, -5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#161d22';
    fillRoundRect(ctx, -14, 1, 42, 8, 4, '#161d22');
    ctx.fillStyle = '#5ba7c2';
    ctx.beginPath();
    ctx.arc(22, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Wing light.
    ctx.fillStyle = 'rgba(255, 88, 74, 0.9)';
    ctx.beginPath();
    ctx.arc(58, -29, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (f.bomb) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const targetGlow = ctx.createRadialGradient(f.bomb.x, f.bomb.y, 2, f.bomb.x, f.bomb.y, 54);
      targetGlow.addColorStop(0, 'rgba(255, 174, 86, 0.35)');
      targetGlow.addColorStop(1, 'rgba(255, 100, 40, 0)');
      ctx.fillStyle = targetGlow;
      ctx.beginPath();
      ctx.arc(f.bomb.x, f.bomb.y, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(f.bomb.x, f.bomb.y);
      ctx.rotate(0.25);
      ctx.fillStyle = 'rgba(255, 185, 97, 0.35)';
      ctx.fillRect(-2, -65, 4, 46);
      ctx.fillStyle = '#13181d';
      ctx.strokeStyle = '#070a0d';
      ctx.lineWidth = 2;
      fillRoundRect(ctx, -6, -16, 12, 31, 6, '#161d23');
      ctx.stroke();
      ctx.fillStyle = '#313d46';
      ctx.beginPath();
      ctx.moveTo(-6, -12);
      ctx.lineTo(-13, -21);
      ctx.lineTo(-6, -19);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -12);
      ctx.lineTo(13, -21);
      ctx.lineTo(6, -19);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0b24d';
      ctx.beginPath();
      ctx.arc(0, 16, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWaveFinale(t) {
    if (!finalEvent || !currentLevel) return;
    if (finalEvent.type === 'ship') {
      if (finalEvent.laserActive) drawShipLaser(finalEvent, t);
      drawShipFinale(finalEvent, t);
    } else if (finalEvent.type === 'plane') {
      drawPlaneFinale(finalEvent, t);
    }
  }

  function drawJailScene(t) {
    // Internal scene coordinates are 640x480; the caller scales it into the
    // photograph frame.
    ctx.fillStyle = '#1b262d';
    ctx.fillRect(0, 0, 640, 480);
    ctx.fillStyle = '#202d35';
    ctx.fillRect(0, 0, 640, 310);
    ctx.strokeStyle = 'rgba(9, 15, 19, 0.55)';
    ctx.lineWidth = 3;
    for (let y = 38; y < 300; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }
    for (let y = 0; y < 3; y++) {
      for (let x = -30; x < 700; x += 130) {
        ctx.beginPath();
        ctx.moveTo(x + (y % 2) * 65, 38 + y * 54);
        ctx.lineTo(x + (y % 2) * 65, 92 + y * 54);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#0e171c';
    ctx.fillRect(0, 302, 640, 178);
    ctx.fillStyle = 'rgba(116, 148, 158, 0.14)';
    for (let x = 0; x < 640; x += 80) ctx.fillRect(x, 302, 1.5, 178);

    // Height chart on the wall.
    ctx.strokeStyle = 'rgba(219, 234, 234, 0.24)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(30, 100 + i * 34);
      ctx.lineTo(78, 100 + i * 34);
      ctx.stroke();
    }

    // Prisoner.
    const crowd = 0.5 + 0.5 * Math.sin(t * 1.4);
    ctx.save();
    ctx.translate(330, 0);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 430, 96, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jumpsuit legs and body.
    fillRoundRect(ctx, -56, 315, 46, 116, 14, '#d36b27');
    fillRoundRect(ctx, 10, 315, 46, 116, 14, '#d36b27');
    ctx.strokeStyle = '#643012';
    ctx.lineWidth = 3;
    roundRectPath(ctx, -56, 315, 46, 116, 14);
    ctx.stroke();
    roundRectPath(ctx, 10, 315, 46, 116, 14);
    ctx.stroke();
    ctx.fillStyle = '#3d3c3c';
    fillRoundRect(ctx, -61, 421, 52, 17, 6, '#3d3c3c');
    fillRoundRect(ctx, 11, 421, 52, 17, 6, '#3d3c3c');
    const suits = ctx.createLinearGradient(-78, 208, 80, 365);
    suits.addColorStop(0, '#ef8a38');
    suits.addColorStop(1, '#b54e1d');
    fillRoundRect(ctx, -75, 206, 150, 132, 20, suits);
    ctx.strokeStyle = '#643012';
    ctx.lineWidth = 4;
    roundRectPath(ctx, -75, 206, 150, 132, 20);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 234, 188, 0.65)';
    ctx.fillRect(-64, 236, 128, 4);
    ctx.fillRect(-9, 214, 18, 118);
    // Arms.
    ctx.strokeStyle = '#c66024';
    ctx.lineWidth = 27;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-70, 230);
    ctx.lineTo(-88, 318);
    ctx.lineTo(-26, 330);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(70, 230);
    ctx.lineTo(88, 318);
    ctx.lineTo(26, 330);
    ctx.stroke();
    ctx.fillStyle = '#e2b08b';
    ctx.beginPath();
    ctx.arc(-23, 332, 13, 0, Math.PI * 2);
    ctx.arc(23, 332, 13, 0, Math.PI * 2);
    ctx.fill();

    // Head.
    ctx.fillStyle = '#e7b28b';
    ctx.strokeStyle = '#3a2117';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 170, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2a1a13';
    ctx.beginPath();
    ctx.arc(-15, 165, 3.5, 0, Math.PI * 2);
    ctx.arc(15, 165, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Bruise and worried mouth.
    ctx.fillStyle = 'rgba(73, 112, 128, 0.45)';
    ctx.beginPath();
    ctx.ellipse(22, 182, 13, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a2a1b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 193, 9, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    // Hair.
    ctx.fillStyle = '#2b1b13';
    ctx.beginPath();
    ctx.arc(0, 157, 43, Math.PI * 1.02, Math.PI * 1.98);
    ctx.fill();
    // Booking placard.
    fillRoundRect(ctx, -82, 286, 164, 58, 6, '#f0e9d9');
    ctx.strokeStyle = '#4e4032';
    ctx.lineWidth = 4;
    roundRectPath(ctx, -82, 286, 164, 58, 6);
    ctx.stroke();
    ctx.fillStyle = '#221a14';
    ctx.font = `900 25px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CRIMINAL', 0, 305);
    ctx.font = `800 17px ${FONT_MONO}`;
    ctx.fillText('No. 12', 0, 330);
    ctx.restore();

    // Cell bars in front.
    ctx.save();
    ctx.strokeStyle = '#090e12';
    ctx.lineWidth = 16;
    for (const x of [75, 186, 297, 408, 519, 630]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 480);
      ctx.stroke();
    }
    for (const y of [40, 466]) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(640, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(163, 190, 196, 0.28)';
    ctx.lineWidth = 2.5;
    for (const x of [75, 186, 297, 408, 519, 630]) {
      ctx.beginPath();
      ctx.moveTo(x - 2, 0);
      ctx.lineTo(x - 2, 480);
      ctx.stroke();
    }
    ctx.restore();

    // Camera grain and dark corners.
    ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + crowd * 0.015})`;
    ctx.fillRect(0, 0, 640, 480);
  }

  function drawJailPhotoRect(x, y, w, h, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.fillRect(x + 7, y + 10, w + 12, h + 12);
    ctx.fillStyle = '#f7f1e3';
    ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
    ctx.fillStyle = '#11181c';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(w / 640, h / 480);
    drawJailScene(t);
    ctx.restore();
    ctx.restore();
  }

  function drawNewsLines(x, y, w, count, gap) {
    ctx.fillStyle = 'rgba(39, 33, 26, 0.5)';
    for (let i = 0; i < count; i++) {
      const lw = w * (0.72 + 0.22 * Math.sin(i * 2.7 + x * 0.01));
      ctx.fillRect(x, y + i * gap, lw, 3);
    }
  }

  function drawNewspaper(alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(72, 34, 832, 672);
    ctx.fillStyle = '#efe5cf';
    ctx.fillRect(64, 26, 832, 672);
    ctx.strokeStyle = 'rgba(42, 35, 26, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 26, 832, 672);

    ctx.fillStyle = '#231c15';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '900 24px Georgia, "Times New Roman", serif';
    ctx.fillText('THE DAILY DIG', 480, 68);
    ctx.fillStyle = 'rgba(35, 28, 21, 0.75)';
    ctx.font = '700 10px Georgia, "Times New Roman", serif';
    ctx.fillText('SPECIAL EDITION  ·  LATE NIGHT BULLETIN', 480, 86);
    ctx.strokeStyle = 'rgba(35, 28, 21, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, 96);
    ctx.lineTo(872, 96);
    ctx.stroke();

    // Headline fitted across the front page.
    let size = 48;
    ctx.font = `900 ${size}px Georgia, "Times New Roman", serif`;
    while (ctx.measureText('BIGGEST CRIMINAL CAUGHT').width > 760 && size > 28) {
      size -= 1;
      ctx.font = `900 ${size}px Georgia, "Times New Roman", serif`;
    }
    ctx.fillStyle = '#14100d';
    ctx.fillText('BIGGEST CRIMINAL CAUGHT', 480, 146);

    ctx.strokeStyle = 'rgba(35, 28, 21, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(88, 160);
    ctx.lineTo(872, 160);
    ctx.stroke();
    ctx.fillStyle = 'rgba(35, 28, 21, 0.62)';
    ctx.font = '600 11px Georgia, "Times New Roman", serif';
    ctx.fillText('Demolition worker caught after midnight standoff with the law', 480, 176);
    ctx.strokeStyle = 'rgba(35, 28, 21, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(88, 184);
    ctx.lineTo(872, 184);
    ctx.stroke();

    // Right column.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1c1611';
    ctx.font = '700 19px Georgia, "Times New Roman", serif';
    ctx.fillText('A quiet neighborhood,', 500, 220);
    ctx.fillText('a very loud ending', 500, 243);
    drawNewsLines(500, 260, 330, 7, 16);
    drawNewsLines(500, 392, 330, 9, 15);
    drawNewsLines(100, 500, 360, 5, 16);

    ctx.fillStyle = 'rgba(35, 28, 21, 0.74)';
    ctx.font = 'italic 600 11px Georgia, "Times New Roman", serif';
    ctx.fillText('Above: the suspect after the secret dungeon standoff.', 100, 487);
    ctx.textAlign = 'center';
    ctx.font = 'italic 600 10px Georgia, "Times New Roman", serif';
    ctx.fillText('THE DAILY DIG  ·  LATE EDITION', 480, 672);
    ctx.restore();
  }

  function drawNewspaperZoom(p, t) {
    const smooth = p * p * (3 - 2 * p);
    const start = { x: 40, y: 14, w: 880, h: 660 };
    const final = { x: 100, y: 196, w: 350, h: 262.5 };
    const rect = {
      x: start.x + (final.x - start.x) * smooth,
      y: start.y + (final.y - start.y) * smooth,
      w: start.w + (final.w - start.w) * smooth,
      h: start.h + (final.h - start.h) * smooth,
    };
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    drawNewspaper(Math.min(1, smooth * 2.1));
    drawJailPhotoRect(rect.x, rect.y, rect.w, rect.h, t);
  }

  function drawEndingExplosion(time) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    const p = clamp(time / ENDING_EXPLOSION_TIME, 0, 1);
    const alpha = 1 - p;
    const cx = 480;
    const cy = 320;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 150 + p * 600);
    glow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    glow.addColorStop(0.18, `rgba(181, 241, 255, ${alpha * 0.95})`);
    glow.addColorStop(0.45, `rgba(255, 176, 71, ${alpha * 0.6})`);
    glow.addColorStop(1, 'rgba(255, 86, 34, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.strokeStyle = `rgba(255, 246, 211, ${alpha * 0.7})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      const a = i * (Math.PI * 2 / 16) + p * 0.6;
      const len = 120 + p * 300 + (i % 3) * 40;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTheEnd(t) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe3b3';
    ctx.font = '900 92px Georgia, "Times New Roman", serif';
    ctx.fillText('THE END', 480, 330);
    ctx.strokeStyle = 'rgba(255, 170, 83, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(370, 398);
    ctx.lineTo(590, 398);
    ctx.stroke();
    if (t > 1.2) {
      ctx.globalAlpha = clamp((t - 1.2) / 0.8, 0, 1) * 0.75;
      ctx.fillStyle = '#e8c79c';
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.fillText('PRESS ENTER OR TAP TO RETURN TO THE MENU', 480, 448);
    }
    ctx.restore();
  }

  function drawEnding(t) {
    if (!ctx || !ending) return;
    ctx.save();
    ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
    const time = ending.time;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
    if (time < ENDING_EXPLOSION_TIME) {
      drawEndingExplosion(time);
      ctx.restore();
      return;
    }
    const blackoutEnd = ENDING_EXPLOSION_TIME + ENDING_BLACKOUT_TIME;
    if (time < blackoutEnd) {
      ctx.restore();
      return;
    }
    const jailStart = blackoutEnd;
    const jailEnd = jailStart + ENDING_JAIL_TIME;
    if (time < jailEnd) {
      const rect = { x: 40, y: 14, w: 880, h: 660 };
      drawJailPhotoRect(rect.x, rect.y, rect.w, rect.h, t);
      const flash = clamp(1 - (time - jailStart) / 0.28, 0, 1);
      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
        ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      }
      ctx.restore();
      return;
    }
    const zoomEnd = jailEnd + ENDING_ZOOM_TIME;
    if (time < zoomEnd) {
      drawNewspaperZoom((time - jailEnd) / ENDING_ZOOM_TIME, t);
      ctx.restore();
      return;
    }
    if (time < ENDING_THE_END_TIME) {
      ctx.restore();
      return;
    }
    drawTheEnd(time - ENDING_THE_END_TIME);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Main draw
  // -------------------------------------------------------------------------

  function draw(t) {
    if (!ctx) return;
    if (state === 'ending' && ending) {
      drawEnding(t);
      return;
    }
    if (dungeon && (state === 'dungeon' || state === 'dungeongameover'
      || (state === 'paused' && pausedFrom === 'dungeon'))) {
      drawDungeon(t);
      return;
    }
    if (!currentLevel) return;
    const shakeAmount = reduceMotion ? 0 : shake;
    const shakeX = shakeAmount > 0.1 ? Math.sin(t * 71) * shakeAmount : 0;
    const shakeY = shakeAmount > 0.1 ? Math.cos(t * 83) * shakeAmount * 0.75 : 0;

    ctx.save();
    ctx.clearRect(0, 0, SCREEN_W, SCREEN_H);
    ctx.scale(ZOOM, ZOOM);
    ctx.translate(-camX + shakeX, -camY + shakeY);

    drawSky(t);
    drawTerrainChunks();
    drawPipes(t);
    drawCameraZones();
    drawSensorZones();
    drawSurfaceDecor(t);
    drawHouse(t);
    drawCameras(t);
    drawSensors(t);
    drawTargets(t);
    drawDangerZone(t);
    drawItems(t);
    drawDoors(t);
    drawHouseShovelHitbox();
    drawDigger(t);
    drawPolice(t);
    drawMechaUnits(t);
    drawPlayerShots();
    drawBombs(t);
    drawParticles();
    drawFloaters();
    drawWaveFinale(t);

    ctx.restore();

    // Explosion flash.
    if (flash > 0.005) {
      ctx.save();
      ctx.globalAlpha = clamp(flash, 0, 1) * 0.85;
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      ctx.restore();
    }

    // Soft vignette to frame the scene.
    const vignette = ctx.createRadialGradient(
      SCREEN_W / 2, SCREEN_H * 0.48, SCREEN_H * 0.3,
      SCREEN_W / 2, SCREEN_H * 0.5, SCREEN_H * 0.82
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    drawHousePointer();
    drawStatusBadge();
    drawSmgReticle();
  }

  function drawSmgReticle() {
    if (!smgAim || selectedAbilityId !== 'smg' || !smgUnlocked) return;
    if (state !== 'playing' && state !== 'fuse') return;
    const x = smgAim.x;
    const y = smgAim.y;
    ctx.save();
    ctx.strokeStyle = smgActive ? SMG_TRACER_COLOR : 'rgba(204, 215, 224, 0.78)';
    ctx.lineWidth = smgActive ? 2.1 : 1.5;
    ctx.lineCap = 'round';
    const gap = 3.4;
    const arm = smgActive ? 10 : 8;
    ctx.beginPath();
    ctx.moveTo(x - arm, y);
    ctx.lineTo(x - gap, y);
    ctx.moveTo(x + gap, y);
    ctx.lineTo(x + arm, y);
    ctx.moveTo(x, y - arm);
    ctx.lineTo(x, y - gap);
    ctx.moveTo(x, y + gap);
    ctx.lineTo(x, y + arm);
    ctx.stroke();
    ctx.fillStyle = smgActive ? '#fff9be' : 'rgba(224, 232, 238, 0.85)';
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStatusBadge() {
    if (!currentLevel || (state !== 'playing' && state !== 'fuse')) return;
    const rows = [];
    if (selectedAbilityId === 'smg' && smgUnlocked) {
      if (!smgActive) {
        const needsReload = smgAmmo < SMG_MAG_SIZE;
        rows.push({
          label: 'SMG OFF',
          value: needsReload
            ? `R ${smgMinedSinceReload}/${SMG_RELOAD_BLOCKS} · ${smgAmmo}/${SMG_MAG_SIZE}`
            : `PRESS 1 · ${smgAmmo}/${SMG_MAG_SIZE}`,
          fraction: needsReload ? smgMinedSinceReload / SMG_RELOAD_BLOCKS : smgAmmo / SMG_MAG_SIZE,
          color: '#c7d0d8',
        });
      } else if (smgAmmo <= 0) {
        rows.push({
          label: 'SMG EMPTY',
          value: 'UNEQUIP TO RELOAD',
          fraction: 0,
          color: '#ffd166',
        });
      } else {
        rows.push({
          label: 'SMG ON',
          value: `${smgAmmo}/${SMG_MAG_SIZE}${smgAmmo < SMG_MAG_SIZE ? ' · UNEQUIP' : ''}`,
          fraction: smgAmmo / SMG_MAG_SIZE,
          color: '#fff36a',
        });
      }
    }
    if (dirtyWaterBlocks > 0) {
      rows.push({
        label: 'DIRTY WATER',
        value: `${dirtyWaterBlocks} blocks left`,
        fraction: dirtyWaterBlocks / DIRTY_WATER_BLOCKS,
        color: '#b8d46a',
      });
    }
    if (!rows.length) return;
    const w = 224;
    const rowH = 29;
    const h = 12 + rows.length * rowH;
    const x = 14;
    const y = SCREEN_H - h - 14;
    ctx.save();
    fillRoundRect(ctx, x + 1, y + 2.5, w, h, 12, 'rgba(0, 0, 0, 0.32)');
    fillRoundRect(ctx, x, y, w, h, 12, 'rgba(10, 13, 16, 0.9)');
    ctx.strokeStyle = 'rgba(255, 224, 190, 0.25)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.stroke();
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const ry = y + 8 + i * rowH;
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(250, 233, 211, 0.72)';
      ctx.fillText(row.label, x + 12, ry + 5);
      ctx.font = `800 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = row.color;
      ctx.fillText(row.value, x + w - 12, ry + 5);
      const barX = x + 12;
      const barY = ry + 15;
      const barW = w - 24;
      fillRoundRect(ctx, barX, barY, barW, 4.5, 2.25, 'rgba(255, 255, 255, 0.12)');
      fillRoundRect(ctx, barX, barY, barW * clamp(row.fraction, 0, 1), 4.5, 2.25, row.color);
    }
    ctx.restore();
  }

  function drawHousePointer() {
    if (!currentLevel || currentLevel.houseDestroyed || state !== 'playing') return;
    const houseCenter = currentLevel.meta.midX;
    const leftEdge = camX + 80;
    const rightEdge = camX + VIEW_W - 80;
    if (houseCenter >= leftEdge && houseCenter <= rightEdge) return;

    const toRight = houseCenter > rightEdge;
    const dir = toRight ? 1 : -1;
    const pp = player ? playerPixel() : { x: camX };
    const blocksLeft = Math.max(0, Math.round(Math.abs(houseCenter - pp.x) / TILE));
    const label = blocksLeft > 0 ? `HOUSE ${blocksLeft}` : 'HOUSE';
    ctx.save();
    ctx.font = `800 12px ${FONT_BODY}`;
    const tw = ctx.measureText(label).width;
    const w = tw + 48;
    const h = 28;
    const x = toRight ? SCREEN_W - w - 16 : 16;
    const y = 16;

    fillRoundRect(ctx, x + 1, y + 2.5, w, h, 14, 'rgba(0, 0, 0, 0.32)');
    fillRoundRect(ctx, x, y, w, h, 14, 'rgba(18, 12, 9, 0.92)');
    ctx.strokeStyle = 'rgba(255, 138, 76, 0.55)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, x, y, w, h, 14);
    ctx.stroke();

    const arrowX = toRight ? x + w - 18 : x + 18;
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowX - dir * 5, y + h / 2 - 5);
    ctx.lineTo(arrowX + dir, y + h / 2);
    ctx.lineTo(arrowX - dir * 5, y + h / 2 + 5);
    ctx.stroke();

    ctx.fillStyle = '#f7e8d0';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, toRight ? x + 14 : x + 32, y + h / 2 + 0.5);
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Runtime state
  // -------------------------------------------------------------------------

  const dom = {};
  let ctx = null;
  const terrainChunks = new Map();
  let dangerPattern = null;

  let state = 'menu';
  let currentLevel = null;
  let dungeon = null;
  let player = null;
  let score = 0;
  let best = 0;
  let housesDemolished = 0;
  let health = MAX_HEALTH;
  let coins = 0;
  let goldCollected = 0;
  let gemsCollected = 0;
  let levelStartScore = 0;
  let plantedCount = 0;
  let fuseTimer = 0;
  let policeCalled = false;
  let policeTimer = 0;
  let policeArrived = false;
  let policeWave = 0;
  let policeWaveTimer = 0;
  let policeFinalWaveActive = false;
  let policeStunTimer = 0;
  let policeUnits = [];
  let policeCars = [];
  let nextCopId = 0;
  let nextCarId = 0;
  let heli = null;
  let extraHelis = [];
  let mechaUnits = [];
  let nextMechaId = 0;
  let finalEvent = null;
  let ending = null;
  let policeShots = [];
  let policeHurtFxCooldown = 0;
  let fuseSafe = false;
  let fuseBeepTimer = 0;
  let explosionTimer = 0;
  let pendingSafe = true;
  let itemsCollected = 0;
  let dugCount = 0;
  let standingTarget = -1;
  let shownHints = new Set();
  let particles = [];
  let floaters = [];
  let housePieces = [];
  let inputs = [];
  let shake = 0;
  let flash = 0;
  let camX = CAMERA_LEFT_BIAS;
  let camY = 0;
  let bumpCooldown = 0;
  let lastMoveSfxAt = -1e9;
  let pausedFrom = null;
  let soundEnabled = true;
  let selectedAbilityId = 'none';
  let highestUnlockedLevel = 1;
  let smgUnlocked = false;
  let smgCooldown = 0;
  let smgHeld = false;
  let smgPointerId = null;
  let smgAim = null;
  let smgShotsFired = 0;
  let smgAmmo = SMG_MAG_SIZE;
  let smgMinedSinceReload = 0;
  let smgActive = false;
  let houseShovelHeld = false;
  let houseShovelPointerId = null;
  let houseShovelAim = null;
  let houseShovelCooldown = 0;
  let houseShovelSwing = 0;
  let houseShovelAngle = 0;
  let dirtyWaterBlocks = 0;
  let playerShots = [];
  let visualTime = 0;
  let toastTimer = null;
  let lastFrame = 0;
  let debugApi = null;

  function cacheDom() {
    const ids = [
      'game', 'gameFrame', 'overlay', 'overlayCard', 'toast', 'soundBtn', 'soundLabel',
      'pauseBtn', 'pauseLabel', 'hudLevel', 'hudHealth', 'healthBar', 'healthFill', 'hudCoins',
      'hudCharges', 'hudPips', 'hudScore', 'hudBest', 'fuseBanner', 'fuseBannerText',
      'policeBanner', 'policeBannerText', 'abilityToggle', 'abilityToggleLabel',
      'touchBomb', 'orderNo', 'houseName', 'houseDesc', 'targetProgressText', 'targetPips',
      'targetHelp', 'sideLoot', 'sideLevel', 'tipText',
    ];
    for (const id of ids) dom[id] = byId(id);
    dom.padButtons = Array.from(document.querySelectorAll('.pad-btn'));
    dom.app = document.querySelector('.app');
    dom.touchBombLabel = dom.touchBomb ? dom.touchBomb.querySelector('span') : null;
    dom.touchNote = document.querySelector('.touch-note');
  }

  function makeDangerPattern() {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 16;
    patternCanvas.height = 16;
    const c = patternCanvas.getContext('2d');
    c.strokeStyle = 'rgba(255, 164, 144, 0.46)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-4, 20);
    c.lineTo(20, -4);
    c.moveTo(4, 20);
    c.lineTo(20, 4);
    c.stroke();
    return patternCanvas;
  }

  function playerPixel() {
    if (!player) return { x: 0, y: 0, gx: 0, gy: 0 };
    if (!player.moving) {
      return { x: cellPX(player.cx), y: cellPX(player.cy), gx: player.cx, gy: player.cy };
    }
    const k = clamp(player.t / player.duration, 0, 1);
    const gx = lerp(player.from.x, player.to.x, k);
    const gy = lerp(player.from.y, player.to.y, k);
    return { x: cellPX(gx), y: cellPX(gy), gx, gy };
  }

  function houseFrameTarget() {
    if (!currentLevel || !currentLevel.meta) return { x: 0, y: 0 };
    return {
      x: clamp(currentLevel.meta.midX - VIEW_W * 0.5, 0, mapWidth() - VIEW_W),
      y: 0,
    };
  }

  function cameraTarget() {
    if (!player) return { x: CAMERA_LEFT_BIAS, y: 0 };
    if (currentLevel && currentLevel.meta) {
      // The title screen shows off the house. Once the house falls, cut back to
      // it so the collapse is never missed, even if the worker ran far away.
      if (state === 'menu') return houseFrameTarget();
      if (currentLevel.houseDestroyed && (state === 'exploding' || state === 'levelclear' || state === 'gameover')) {
        return houseFrameTarget();
      }
    }
    const pp = playerPixel();
    return {
      x: clamp(pp.x - VIEW_W * 0.5, CAMERA_LEFT_BIAS, mapWidth() - VIEW_W),
      y: clamp(pp.y - VIEW_H * 0.68, 0, H - VIEW_H),
    };
  }

  function snapCamera() {
    const target = cameraTarget();
    camX = target.x;
    camY = target.y;
  }

  function updateCamera(dt) {
    const target = cameraTarget();
    const k = 1 - Math.exp(-dt * CAMERA_FOLLOW_RATE);
    camX += (target.x - camX) * k;
    camY += (target.y - camY) * k;
    if (Math.abs(target.x - camX) < 0.05) camX = target.x;
    if (Math.abs(target.y - camY) < 0.05) camY = target.y;
    camX = clamp(camX, CAMERA_LEFT_BIAS, mapWidth() - VIEW_W);
    camY = clamp(camY, 0, H - VIEW_H);
  }

  function houseShake(t) {
    if (state !== 'fuse') return { x: 0, y: 0 };
    const k = 1 - fuseTimer / FUSE_TIME;
    return {
      x: Math.sin(t * 54) * (1.0 + k * 2.0),
      y: Math.cos(t * 47) * (0.4 + k * 0.9),
    };
  }

  // -------------------------------------------------------------------------
  // HUD, briefing, sound and toast sync
  // -------------------------------------------------------------------------

  function syncTopbar() {
    const active = state === 'playing' || state === 'fuse' || state === 'dungeon';
    const paused = state === 'paused';
    dom.pauseBtn.disabled = !(active || paused);
    setText(dom.pauseLabel, paused ? 'Resume' : 'Pause');
    dom.pauseBtn.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
    dom.pauseBtn.title = paused ? 'Resume game' : 'Pause game';
  }

  function syncTouchControls() {
    const active = state === 'playing' || state === 'fuse' || state === 'dungeon';
    for (const btn of dom.padButtons) {
      if (btn.disabled !== !active) btn.disabled = !active;
    }
    const canTouch = state === 'dungeon' || (state === 'playing' && !!player && !player.moving);
    if (dom.touchBomb.disabled !== !canTouch) dom.touchBomb.disabled = !canTouch;
    dom.touchBomb.classList.toggle('is-ready', state === 'dungeon' || standingTarget >= 0);
  }

  function updateHUD() {
    if (!currentLevel) return;

    setText(dom.hudLevel, pad2(currentLevel.number));

    const healthPct = clamp(health / MAX_HEALTH, 0, 1) * 100;
    if (dom.healthFill) dom.healthFill.style.width = `${healthPct.toFixed(1)}%`;
    if (dom.healthBar) {
      dom.healthBar.setAttribute('aria-valuenow', String(health));
      dom.healthBar.setAttribute('aria-valuetext', `${health} of ${MAX_HEALTH} health`);
      dom.healthBar.classList.toggle('is-low', health <= MAX_HEALTH * 0.2);
    }
    setText(dom.hudHealth, String(health));
    setText(dom.hudCoins, fmt(coins));

    setText(dom.hudCharges, `${plantedCount}/${currentLevel.targets.length}`);
    const pipHtml = currentLevel.targets.map((t) => `<span class="pip${t.planted ? ' is-on' : ''}"></span>`).join('');
    if (dom.hudPips.dataset.sig !== pipHtml) {
      dom.hudPips.innerHTML = pipHtml;
      dom.hudPips.dataset.sig = pipHtml;
    }

    setText(dom.hudScore, fmt(score));
    setText(dom.hudBest, fmt(best));
    syncTopbar();
    syncTouchControls();
  }

  function updateSidePanel() {
    if (!currentLevel) return;
    setText(dom.orderNo, `No. ${pad3(currentLevel.number)}`);
    setText(dom.houseName, currentLevel.name);
    setText(dom.houseDesc, currentLevel.description);
    setText(dom.targetProgressText, `${plantedCount} / ${currentLevel.targets.length} charged`);

    const pipsHtml = currentLevel.targets.map((t, i) =>
      `<span class="t-pip${t.planted ? ' is-done' : ''}" title="${t.planted ? 'Charge planted' : 'Waiting for a charge'}"><span class="t-pip-dot"></span>${i + 1}</span>`
    ).join('');
    if (dom.targetPips.dataset.sig !== pipsHtml) {
      dom.targetPips.innerHTML = pipsHtml;
      dom.targetPips.dataset.sig = pipsHtml;
    }

    let help;
    if (state === 'fuse') {
      help = 'Fuse lit! Get out of the red blast zone before it blows.';
    } else if (currentLevel.houseDestroyed) {
      help = 'House demolished. Nothing left to charge.';
    } else if (plantedCount === 0) {
      help = 'Dig right toward the house — the glowing weak spot is under it.';
    } else if (plantedCount < currentLevel.targets.length) {
      help = `${plantedCount} of ${currentLevel.targets.length} charges planted. Keep digging.`;
    } else {
      help = 'All charges planted.';
    }
    setText(dom.targetHelp, help);

    setText(dom.sideLoot, `${itemsCollected} / ${currentLevel.totalItems}`);
    setText(dom.sideLevel, String(currentLevel.number));
    setText(dom.tipText, selectedAbilityId === 'smg' && smgUnlocked ? smgTipText() : TIPS[(currentLevel.number - 1) % TIPS.length]);
  }

  function syncSoundUi() {
    dom.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    dom.soundBtn.setAttribute('aria-label', soundEnabled ? 'Mute sound' : 'Unmute sound');
    dom.soundBtn.title = soundEnabled ? 'Mute sound' : 'Unmute sound';
    setText(dom.soundLabel, soundEnabled ? 'Sound on' : 'Sound off');
  }

  function setSound(enabled, persist = true) {
    soundEnabled = !!enabled;
    sfx.setEnabled(soundEnabled);
    syncSoundUi();
    if (persist) saveValue(SAVE_SOUND, soundEnabled ? '1' : '0');
  }

  function toggleSound() {
    setSound(!soundEnabled);
    if (soundEnabled) {
      sfx.init();
      sfx.click();
    }
  }

  function showToast(message, ms = 2000) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => dom.toast.classList.remove('is-visible'), ms);
  }

  function hideToast() {
    if (!dom.toast) return;
    dom.toast.classList.remove('is-visible');
    window.clearTimeout(toastTimer);
  }

  function commitBest() {
    if (score > best) {
      best = Math.floor(score);
      saveValue(SAVE_BEST, best);
      setText(dom.hudBest, fmt(best));
    }
  }

  // -------------------------------------------------------------------------
  // Level lifecycle
  // -------------------------------------------------------------------------

  function makePlayer() {
    return {
      cx: START_COL,
      cy: START_ROW,
      from: { x: START_COL, y: START_ROW },
      to: { x: START_COL, y: START_ROW },
      moving: false,
      t: 0,
      duration: 0,
      facing: 'right',
      stepParity: 0,
      digStep: false,
      pipeHit: null,
      rockHit: null,
    };
  }

  function hideOverlay() {
    dom.overlay.hidden = true;
    delete dom.overlay.dataset.kind;
    dom.overlayCard.innerHTML = '';
    focusFrame();
  }

  function focusFrame() {
    if (!dom.gameFrame) return;
    try {
      dom.gameFrame.focus({ preventScroll: true });
    } catch (err) {
      try { dom.gameFrame.focus(); } catch (err2) { /* ignore */ }
    }
  }

  function loadLevelData(number, keepHealth) {
    currentLevel = buildLevel(number);
    if (!keepHealth) health = MAX_HEALTH;
    levelStartScore = score;
    plantedCount = 0;
    fuseTimer = 0;
    fuseSafe = false;
    fuseBeepTimer = 0;
    explosionTimer = 0;
    pendingSafe = true;
    itemsCollected = 0;
    goldCollected = 0;
    gemsCollected = 0;
    dugCount = 1;
    player = makePlayer();
    snapCamera();
    shownHints = new Set();
    standingTarget = -1;
    inputs = [];
    bumpCooldown = 0;
    particles = [];
    floaters = [];
    housePieces = [];
    policeCalled = false;
    policeTimer = 0;
    policeArrived = false;
    policeWave = 0;
    policeWaveTimer = 0;
    policeFinalWaveActive = false;
    policeStunTimer = 0;
    policeUnits = [];
    policeCars = [];
    nextCopId = 0;
    nextCarId = 0;
    heli = null;
    extraHelis = [];
    mechaUnits = [];
    nextMechaId = 0;
    finalEvent = null;
    ending = null;
    setEndingUi(false);
    policeShots = [];
    playerShots = [];
    smgCooldown = 0;
    smgHeld = false;
    smgPointerId = null;
    smgAim = null;
    smgShotsFired = 0;
    smgAmmo = SMG_MAG_SIZE;
    smgMinedSinceReload = 0;
    smgActive = false;
    houseShovelHeld = false;
    houseShovelPointerId = null;
    houseShovelAim = null;
    houseShovelCooldown = 0;
    houseShovelSwing = 0;
    houseShovelAngle = 0;
    dirtyWaterBlocks = 0;
    policeHurtFxCooldown = 0;
    shake = 0;
    flash = 0;
    dom.fuseBanner.hidden = true;
    dom.fuseBanner.classList.remove('is-safe');
    dom.policeBanner.hidden = true;
    delete dom.policeBanner.dataset.text;
    dom.toast.classList.remove('is-visible');
    window.clearTimeout(toastTimer);
    clearTerrainCache();
    syncSmgCursor();
    syncAbilityButton();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
  }

  function clearInputs() {
    inputs = [];
    if (dom.padButtons) {
      for (const btn of dom.padButtons) btn.classList.remove('is-pressed');
    }
    if (smgHeld && dom.game && smgPointerId !== null) {
      try { dom.game.releasePointerCapture(smgPointerId); } catch (err) { /* ignore */ }
    }
    smgHeld = false;
    smgPointerId = null;
    if (houseShovelHeld && dom.game && houseShovelPointerId !== null) {
      try { dom.game.releasePointerCapture(houseShovelPointerId); } catch (err) { /* ignore */ }
    }
    houseShovelHeld = false;
    houseShovelPointerId = null;
    if (dungeon && dungeon.pointerHeld && dom.game && dungeon.pointerId !== null) {
      try { dom.game.releasePointerCapture(dungeon.pointerId); } catch (err) { /* ignore */ }
    }
    if (dungeon) {
      dungeon.pointerHeld = false;
      dungeon.pointerId = null;
    }
  }

  function addInput(id, dir) {
    if (inputs.some((item) => item.id === id)) return;
    inputs.push({ id, dir });
    if (inputs.length > 6) inputs.shift();
  }

  function removeInput(id) {
    inputs = inputs.filter((item) => item.id !== id);
  }

  function openMenuOverlay() {
    mountOverlay(menuHTML(), 'menu');
  }

  function returnToMainMenu() {
    if (state === 'menu') {
      if (dom.overlay.dataset.kind !== 'menu') openMenuOverlay();
      return;
    }
    clearInputs();
    dungeon = null;
    setDungeonUi(false);
    pausedFrom = null;
    state = 'menu';
    score = 0;
    housesDemolished = 0;
    loadLevelData(1, false);
    openMenuOverlay();
  }

  function openLevelSelectOverlay() {
    mountOverlay(levelSelectHTML(), 'levelselect');
  }

  function isLevelUnlocked(level) {
    return Number.isInteger(level)
      && level >= 1
      && level <= LEVEL_SELECT_COUNT
      && level <= highestUnlockedLevel;
  }

  function unlockLevel(level) {
    if (!Number.isInteger(level) || level < 1 || level > LEVEL_SELECT_COUNT) return false;
    if (level <= highestUnlockedLevel) return false;
    highestUnlockedLevel = level;
    saveValue(SAVE_LEVELS_UNLOCKED, String(highestUnlockedLevel));
    return true;
  }

  function showLevelStartToast(number) {
    if (number >= PIPE_MIN_LEVEL) {
      showToast(`House ${pad2(number)} — water pipes and ground sensors are in the soil. Head right and watch the lower half.`, 3200);
    } else if (currentLevel && currentLevel.cameras && currentLevel.cameras.length) {
      showToast(`House ${pad2(number)} — head right and stay deep to evade the cameras.`, 3000);
    } else {
      showToast(`House ${pad2(number)} — head right and dig toward the house.`, 2600);
    }
  }

  function startAtLevel(number) {
    if (!isLevelUnlocked(number)) {
      showToast(`House ${pad2(number)} is locked — clear house ${pad2(number - 1)} first.`, 1900);
      return false;
    }
    sfx.init();
    score = 0;
    housesDemolished = 0;
    dungeon = null;
    setDungeonUi(false);
    if (selectedAbilityId === 'smg' && !smgUnlocked) selectedAbilityId = 'none';
    loadLevelData(number, false);
    state = 'playing';
    snapCamera();
    hideOverlay();
    clearInputs();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    focusFrame();
    showLevelStartToast(number);
    return true;
  }

  function startNewRun() {
    startAtLevel(1);
  }

  function advanceLevel() {
    if (state !== 'levelclear') return;
    sfx.init();
    const nextNumber = currentLevel.number + 1;
    loadLevelData(nextNumber, false);
    state = 'playing';
    hideOverlay();
    clearInputs();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    focusFrame();
    snapCamera();
    showLevelStartToast(nextNumber);
  }

  // -------------------------------------------------------------------------
  // Overlays
  // -------------------------------------------------------------------------

  function bindLevelPreview() {
    const buttons = dom.overlayCard.querySelectorAll('.level-btn');
    const preview = dom.overlayCard.querySelector('#levelPreview');
    if (!buttons.length || !preview) return;
    const show = (button) => {
      const number = Number(button.dataset.level);
      preview.textContent = isLevelUnlocked(number)
        ? `${pad2(number)} — ${button.dataset.name}`
        : `${pad2(number)} — Locked. Clear house ${pad2(number - 1)} first.`;
    };
    for (const button of buttons) {
      button.addEventListener('mouseenter', () => show(button));
      button.addEventListener('focus', () => show(button));
    }
    show(buttons[0]);
  }

  function mountOverlay(html, kind) {
    hideToast();
    dom.overlayCard.innerHTML = html;
    dom.overlay.dataset.kind = kind;
    dom.overlay.hidden = false;
    if (kind === 'levelselect') bindLevelPreview();
    const focusPrimary = () => {
      if (dom.overlay.hidden) return;
      const primary = dom.overlay.querySelector('[data-primary]');
      if (primary) {
        try { primary.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      }
    };
    focusPrimary();
    window.requestAnimationFrame(focusPrimary);
  }

  function isAbilityUnlocked(ability) {
    if (!ability) return false;
    return ability.id !== 'smg' || smgUnlocked;
  }

  function unlockSmg() {
    if (smgUnlocked) return false;
    smgUnlocked = true;
    saveValue(SAVE_SMG_UNLOCKED, '1');
    if (selectedAbilityId !== 'smg') selectedAbilityId = 'smg';
    syncSmgCursor();
    syncAbilityButton();
    return true;
  }

  function abilityStripHTML() {
    const cards = ABILITIES.map((ability) => {
      const unlocked = isAbilityUnlocked(ability);
      const locked = !unlocked;
      const selected = unlocked && ability.id === selectedAbilityId;
      const cost = `${ability.cost} coin${ability.cost === 1 ? '' : 's'}`;
      const canAfford = coins >= ability.cost;
      const costLabel = unlocked && ability.cost > 0 ? 'Unlocked' : cost;
      const description = ability.description;
      const title = locked
        ? (canAfford ? `Unlock for ${cost}` : `Need ${ability.cost - coins} more coins to unlock`)
        : ability.name;
      return `<button class="ability-card${selected ? ' is-selected' : ''}${locked ? ' is-locked' : ''}" type="button" data-action="choose-ability" data-ability="${escapeHtml(ability.id)}" data-cost="${ability.cost}" aria-pressed="${selected}" title="${escapeHtml(title)}">
        <span class="ability-head">
          <span class="ability-name">${escapeHtml(ability.name)}</span>
          <span class="ability-cost">${escapeHtml(costLabel)}</span>
        </span>
        <span class="ability-desc">${escapeHtml(description)}</span>
      </button>`;
    }).join('');
    return `
      <div class="ability-strip" role="group" aria-label="Arsenal">
        <span class="ability-strip-label">Arsenal</span>
        <div class="ability-list">${cards}</div>
      </div>
    `;
  }

  function menuHTML() {
    const no = currentLevel ? pad3(currentLevel.number) : '001';
    const smgHint = selectedAbilityId === 'smg' && smgUnlocked
      ? ' · <kbd>Mouse</kbd> aim &amp; hold to shovel/fire · in-run <kbd>1</kbd> equips/unequips SMG'
      : '';
    return `
      <p class="overlay-kicker">Demolition order no. ${no}</p>
      <h2 class="overlay-title" id="overlayTitle"><span class="title-accent">Bomb</span><span class="title-line">the House</span></h2>
      <p class="overlay-lead">Dig beneath the house, plant a charge on its weak spot, and get clear before the fuse burns down.</p>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="start" data-primary>Play <span class="btn-arrow" aria-hidden="true">→</span></button>
      </div>
      ${abilityStripHTML()}
      <p class="overlay-hint"><kbd>WASD</kbd> / <kbd>arrows</kbd> to move · hold <kbd>Left click</kbd> to attack/dig · <kbd>Space</kbd> to plant · <kbd>P</kbd> to pause${smgHint}</p>
    `;
  }

  function levelSelectHTML() {
    const buttons = [];
    for (let n = 1; n <= LEVEL_SELECT_COUNT; n++) {
      const name = levelDisplayName(n);
      const safeName = escapeHtml(name);
      const unlocked = isLevelUnlocked(n);
      const label = unlocked
        ? `Level ${n}: ${safeName}`
        : `Level ${n}: locked — clear house ${pad2(n - 1)} first`;
      buttons.push(
        `<button class="level-btn${unlocked ? '' : ' is-locked'}" type="button" data-action="choose-level" data-level="${n}" data-name="${safeName}" title="${label}" aria-label="${label}"${unlocked ? '' : ' disabled aria-disabled="true"'}${n === 1 ? ' data-primary' : ''}>${pad2(n)}</button>`
      );
    }
    return `
      <p class="overlay-kicker">Choose a house</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">Pick a level.</h2>
      <p class="overlay-lead">Clear a house to unlock the next. House 01 is open from the start; after house 12, play continues automatically.</p>
      <div class="level-grid" role="group" aria-label="Levels">
        ${buttons.join('')}
      </div>
      <p class="level-preview" id="levelPreview">${pad2(1)} — ${escapeHtml(levelDisplayName(1))}</p>
      <div class="overlay-actions">
        <button class="btn btn-ghost" type="button" data-action="menu-back">Back</button>
      </div>
    `;
  }

  function pauseOverlayHTML() {
    return `
      <p class="overlay-kicker">Taking five</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">Paused.</h2>
      <p class="overlay-lead">Take your time. Your tunnel will wait. Press M for the main menu.</p>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="resume" data-primary>Resume digging</button>
        <button class="btn btn-ghost" type="button" data-action="restart">Restart house</button>
        <button class="btn btn-ghost" type="button" data-action="mainmenu">Main menu</button>
      </div>
    `;
  }

  function openPauseOverlay() {
    mountOverlay(pauseOverlayHTML(), 'paused');
  }

  function openLevelClearOverlay(safe, bonus) {
    const nextNumber = currentLevel.number + 1;
    const html = `
      <p class="overlay-kicker ${safe ? 'overlay-kicker--success' : 'overlay-kicker--danger'}">${safe ? 'House demolished' : 'Demolished — with a singe'}</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">Boom!<span class="title-line">${safe ? 'One house down.' : 'Ouch. It still counts.'}</span></h2>
      <p class="overlay-lead">${safe ? 'Timber, bricks, and one very surprised chimney. The next house is already nervous.' : 'You were still in the blast zone when the house went up. It is rubble, you took the blast damage, and the clean-getaway bonus is gone.'}</p>
      <div class="result-grid">
        <div><span>Loot found</span><b>${itemsCollected} / ${currentLevel.totalItems}</b></div>
        <div><span>Clear bonus</span><b>${bonus > 0 ? '+' + fmt(bonus) : '—'}</b></div>
        <div><span>Health left</span><b>${health} / ${MAX_HEALTH}</b></div>
        <div class="result-total"><span>Score</span><b>${fmt(score)}</b></div>
      </div>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="next" data-primary>Dig house ${pad2(nextNumber)} <span class="btn-arrow" aria-hidden="true">→</span></button>
      </div>
    `;
    mountOverlay(html, 'levelclear');
  }

  function openGameOverOverlay(reason) {
    const blast = reason === 'blast';
    const police = reason === 'police';
    const plane = reason === 'plane';
    const lead = blast
      ? 'The house came down, but you were still in the blast zone with no health left. The neighborhood is quieter. Your crew is not.'
      : plane
        ? 'The final wave bomber found you. The bomb covered the whole map for 50 damage, so there was nowhere left to dig.'
        : police
          ? 'The police caught up with you before the house came down. You are out of health, and the crew is packing up.'
          : 'You are out of health, and the crew is packing up.';
    const titleHtml = plane
      ? 'Bombed.<span class="title-line">Game over.</span>'
      : blast
        ? 'Boom.<span class="title-line">Game over.</span>'
        : police
          ? 'Busted.<span class="title-line">Game over.</span>'
          : 'Game over.';
    const html = `
      <p class="overlay-kicker overlay-kicker--danger">Out of health</p>
      <h2 class="overlay-title overlay-title--sm" id="overlayTitle">${titleHtml}</h2>
      <p class="overlay-lead">${lead}</p>
      <div class="result-grid">
        <div><span>Houses down</span><b>${housesDemolished}</b></div>
        <div><span>Final score</span><b>${fmt(score)}</b></div>
        <div><span>Best score</span><b>${fmt(best)}</b></div>
      </div>
      <div class="overlay-actions">
        <button class="btn btn-primary" type="button" data-action="newrun" data-primary>Start a fresh run <span class="btn-arrow" aria-hidden="true">→</span></button>
      </div>
    `;
    mountOverlay(html, 'gameover');
  }

  function onOverlayClick(event) {
    const button = event.target && event.target.closest ? event.target.closest('[data-action]') : null;
    if (!button || !dom.overlay.contains(button)) return;
    sfx.init();
    sfx.click();
    const action = button.dataset.action;
    if (action === 'start' && state === 'menu') {
      openLevelSelectOverlay();
    } else if (action === 'choose-ability' && state === 'menu') {
      const id = button.dataset.ability;
      const chosen = ABILITIES.find((ability) => ability.id === id);
      if (!chosen) return;
      if (!isAbilityUnlocked(chosen)) {
        if (chosen.id === 'smg' && coins >= chosen.cost) {
          coins -= chosen.cost;
          saveValue(SAVE_COINS, coins);
          unlockSmg();
          updateHUD();
          openMenuOverlay();
          showToast(`Sub machine gun unlocked for ${chosen.cost} coins.`, 2100);
        } else {
          const needed = Math.max(0, chosen.cost - coins);
          showToast(`Need ${needed} more coin${needed === 1 ? '' : 's'} to unlock the Sub machine gun.`, 2100);
        }
        return;
      }
      if (id !== selectedAbilityId) {
        selectedAbilityId = id;
        syncSmgCursor();
        syncAbilityButton();
        openMenuOverlay();
      }
    } else if (action === 'choose-level' && state === 'menu') {
      const level = Number(button.dataset.level);
      if (isLevelUnlocked(level)) startAtLevel(level);
    } else if (action === 'menu-back' && state === 'menu') {
      openMenuOverlay();
    } else if (action === 'next' && state === 'levelclear') {
      advanceLevel();
    } else if (action === 'resume' && state === 'paused') {
      resumeGame();
    } else if (action === 'restart' && state === 'paused') {
      restartHouseFromPause();
    } else if (action === 'mainmenu' && state === 'paused') {
      returnToMainMenu();
    } else if (action === 'newrun' && state === 'gameover') {
      startNewRun();
    } else if (action === 'dungeon-return' && state === 'dungeongameover') {
      returnFromDungeon();
    } else if (action === 'dungeon-retry' && state === 'dungeongameover') {
      retryDungeon();
    }
  }

  // -------------------------------------------------------------------------
  // Movement and digging
  // -------------------------------------------------------------------------

  function refreshStanding() {
    if (!player || !currentLevel) return;
    let idx = -1;
    if (state === 'playing' && !player.moving) {
      const found = currentLevel.targetLookup.get(cellKey(player.cx, player.cy));
      if (found !== undefined && !currentLevel.targets[found].planted) idx = found;
    }
    if (idx !== standingTarget) {
      standingTarget = idx;
      dom.touchBomb.classList.toggle('is-ready', idx >= 0);
    }
    if (idx >= 0 && !shownHints.has(idx) && inputs.length === 0) {
      shownHints.add(idx);
      showToast(prefersTouchUi() ? 'Weak spot reached — tap Plant charge!' : 'Weak spot reached — press Space to plant!', 1900);
    }
  }

  function pendingLootCoins() {
    return goldCollected * GOLD_COIN_VALUE + gemsCollected * DIAMOND_COIN_VALUE;
  }

  function bankPendingLoot() {
    const payout = pendingLootCoins();
    if (payout > 0) {
      coins += payout;
      saveValue(SAVE_COINS, coins);
    }
    return payout;
  }

  function collectItem(x, y, item) {
    currentLevel.items[y][x] = null;
    itemsCollected++;
    const px = cellPX(x);
    const py = cellPX(y);
    const isGem = item === 'gem';
    if (isGem) gemsCollected++;
    else goldCollected++;
    const coinValue = isGem ? DIAMOND_COIN_VALUE : GOLD_COIN_VALUE;

    lootBurst(px, py, item);
    addFloater(isGem ? `DIAMOND +${coinValue}` : `GOLD +${coinValue}`, px, py - 16, isGem ? '#9aedff' : '#ffe08a', 16, 1.15);
    sfx.loot(item);
    updateHUD();
    updateSidePanel();
  }

  function digCell(x, y) {
    if (!currentLevel || currentLevel.dug[y][x]) return;
    currentLevel.dug[y][x] = true;
    dugCount++;
    noteBlocksMined(1);
    const px = cellPX(x);
    const py = cellPX(y);
    dirtBurst(px, py, 4);
    if (!reduceMotion) shake = Math.max(shake, 1.1);
    if (visualTime - lastMoveSfxAt >= 0.06) {
      sfx.dig();
      lastMoveSfxAt = visualTime;
    }

    const item = currentLevel.items[y][x];
    if (item) collectItem(x, y, item);

    invalidateTerrain(x, y);
    breakGroundSensorAt(x, y);
    updateHUD();
  }

  function ensureRockHp() {
    if (!currentLevel) return;
    if (!currentLevel.rockHp) {
      currentLevel.rockHp = Array.from({ length: ROWS }, (_, y) =>
        Array.from({ length: currentLevel.cols }, (_, x) =>
          currentLevel.tiles[y][x] === 'rock' ? ROCK_MINING_TICKS : 0
        )
      );
    }
  }

  function hitRock(x, y) {
    if (!currentLevel || !isUnderground(x, y) || currentLevel.tiles[y][x] !== 'rock') return false;
    ensureRockHp();
    const px = cellPX(x);
    const py = cellPX(y);
    const hp = Math.max(1, currentLevel.rockHp[y][x] || ROCK_MINING_TICKS);
    const next = hp - 1;
    currentLevel.rockHp[y][x] = next;
    bumpBurst(px, py);
    sfx.rockHit();
    if (!reduceMotion) shake = Math.max(shake, next > 0 ? 1.2 : 2.2);

    if (next > 0) {
      invalidateTerrain(x, y);
      return false;
    }

    currentLevel.rockHp[y][x] = 0;
    currentLevel.tiles[y][x] = 'dirt';
    digCell(x, y);
    return true;
  }

  function pipeAtCell(x, y) {
    if (!currentLevel || !currentLevel.pipes) return null;
    for (const pipe of currentLevel.pipes) {
      if (pipe.broken) continue;
      if (x >= pipe.x && x < pipe.x + pipe.size && y >= pipe.y && y < pipe.y + pipe.size) return pipe;
    }
    return null;
  }

  function sensorAtCell(x, y) {
    if (!currentLevel || !currentLevel.sensors) return null;
    for (const sensor of currentLevel.sensors) {
      if (!sensor.destroyed && sensor.col === x && sensor.row === y) return sensor;
    }
    return null;
  }

  function breakGroundSensor(sensor) {
    if (!sensor || sensor.destroyed) return false;
    sensor.destroyed = true;
    sensor.suspicion = 0;
    const px = cellPX(sensor.col);
    const py = cellPX(sensor.row);
    sparkBurst(px, py, '#9ceeff', 12);
    smokeBurst(px, py, 3);
    addFloater('SENSOR DOWN', px, py - 18, '#b8f4ff', 13, 0.9);
    sfx.sensorDown();
    return true;
  }

  function breakGroundSensorAt(x, y) {
    const sensor = sensorAtCell(x, y);
    return sensor ? breakGroundSensor(sensor) : false;
  }

  function lineCellsBetween(x0, y0, x1, y1) {
    const cells = [];
    let x = x0;
    let y = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (x !== x1 || y !== y1) {
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
      cells.push({ x, y });
    }
    return cells;
  }

  function nearestSurveillanceDevice(fromX, fromY) {
    if (!currentLevel) return null;
    const devices = [];
    for (const cam of currentLevel.cameras || []) {
      devices.push({ kind: 'camera', source: cam, x: cam.col, y: GROUND_ROW, destroyed: cam.destroyed });
    }
    for (const sensor of currentLevel.sensors || []) {
      devices.push({ kind: 'sensor', source: sensor, x: sensor.col, y: sensor.row, destroyed: sensor.destroyed });
    }
    let best = null;
    const consider = (device) => {
      const dx = device.x - fromX;
      const dy = device.y - fromY;
      const dist = dx * dx + dy * dy;
      if (!best || dist < best.dist) best = { ...device, dist };
    };
    for (const device of devices) if (!device.destroyed) consider(device);
    if (!best) for (const device of devices) consider(device);
    return best;
  }

  function flushPlayerTowardNearestSurveillance() {
    if (!player || !currentLevel) return { moved: 0, target: null };
    const target = nearestSurveillanceDevice(player.cx, player.cy);
    if (!target) return { moved: 0, target: null };
    const cells = lineCellsBetween(player.cx, player.cy, target.x, target.y);
    let moved = 0;
    let finalX = player.cx;
    let finalY = player.cy;
    for (const cell of cells) {
      const { x, y } = cell;
      // Never deposit the player on a device or inside any intact camera watch
      // band / sensor suspicion halo. The flush stops at the first safe cell.
      if (x === target.x && y === target.y) break;
      if (cellUnderSurveillance(x, y)) break;
      if (!isUnderground(x, y)) break;
      const tile = currentLevel.tiles[y][x];
      if (tile === 'rock' || tile === 'weak') break;
      // A second intact pipe is another pressure vessel: the burst cannot
      // tunnel through it to reach the device.
      if (pipeAtCell(x, y)) break;
      if (!currentLevel.dug[y][x]) {
        currentLevel.dug[y][x] = true;
        dugCount++;
        const item = currentLevel.items[y][x];
        if (item) collectItem(x, y, item);
        invalidateTerrain(x, y);
        if (moved % 4 === 2) dirtBurst(cellPX(x), cellPX(y), 2);
      }
      finalX = x;
      finalY = y;
      moved++;
    }
    if (moved > 0) {
      player.cx = finalX;
      player.cy = finalY;
      player.from = { x: finalX, y: finalY };
      player.to = { x: finalX, y: finalY };
      player.t = 0;
      player.moving = false;
      player.digStep = false;
      player.pipeHit = null;
      player.rockHit = null;
      snapCamera();
      refreshStanding();
    }
    return { moved, target };
  }

  function burstPipe(pipe) {
    if (!pipe || pipe.broken) return;
    pipe.broken = true;
    pipe.hp = 0;
    const centerX = (pipe.x + pipe.size / 2) * TILE;
    const centerY = (pipe.y + pipe.size / 2) * TILE;
    const cells = pipe.size * pipe.size;
    for (let y = pipe.y; y < pipe.y + pipe.size; y++) {
      for (let x = pipe.x; x < pipe.x + pipe.size; x++) {
        currentLevel.tiles[y][x] = 'dirt';
        if (!currentLevel.dug[y][x]) {
          currentLevel.dug[y][x] = true;
          dugCount++;
        }
        currentLevel.items[y][x] = null;
        invalidateTerrain(x, y);
      }
    }
    noteBlocksMined(cells);
    sfx.pipeBurst();
    addFloater('PIPE BURST', centerX, centerY - (pipe.size * TILE) / 2 - 6, '#b9f0ff', 15, 1.1);
    sparkBurst(centerX, centerY, '#b9f0ff', 14);
    dirtBurst(centerX, centerY, 8);
    if (!reduceMotion) {
      shake = Math.max(shake, 7);
      flash = Math.max(flash, 0.08);
    }

    const result = flushPlayerTowardNearestSurveillance();
    if (pipe.size >= 3) {
      dirtyWaterBlocks = DIRTY_WATER_BLOCKS;
      const pp = playerPixel();
      addFloater(`DIRTY WATER — ${DIRTY_WATER_BLOCKS} BLOCKS`, pp.x, pp.y - 44, '#b8d46a', 14, 1.2);
    }
    const targetText = result.target
      ? (result.target.kind === 'sensor' ? 'a ground sensor' : 'a camera')
      : 'the surface';
    showToast(
      pipe.size >= 3
        ? `Pipe burst — flushed toward ${targetText}. Dirty water slows you for ${DIRTY_WATER_BLOCKS} blocks.`
        : `Pipe burst — flushed toward ${targetText}.`,
      3000
    );
    updateHUD();
    updateSidePanel();
  }

  function handlePipeHit(pipe) {
    if (!pipe || pipe.broken) return false;
    pipe.hits++;
    pipe.hp = Math.max(0, pipe.hp - 1);
    const centerX = (pipe.x + pipe.size / 2) * TILE;
    const centerY = (pipe.y + pipe.size / 2) * TILE;
    if (pipe.hp > 0) {
      sfx.pipeHit();
      sparkBurst(centerX, centerY, '#f0f8ff', 5);
      if (!reduceMotion) shake = Math.max(shake, 1.8);
      addFloater('PIPE 1/2', centerX, centerY - (pipe.size * TILE) / 2 - 4, '#d7f4ff', 12, 0.8);
      return false;
    }
    burstPipe(pipe);
    return true;
  }

  function startStep(dirName) {
    if (!player || !currentLevel) return false;
    const dir = DIRS[dirName];
    if (!dir) return false;
    const nx = player.cx + dir.x;
    const ny = player.cy + dir.y;
    if (!isUnderground(nx, ny)) return false;
    // Movement alone only traverses existing tunnel. New terrain requires the
    // shovel attack to be held.
    if (!currentLevel.dug[ny][nx] && !houseShovelHeld) return false;
    if (currentLevel.tiles[ny][nx] === 'rock') {
      // Rock is a stationary mining tick. The player stays put for all five
      // cracks; the fifth tick breaks the rock and leaves the cell open.
      const here = { x: player.cx, y: player.cy };
      player.from = here;
      player.to = here;
      player.moving = true;
      player.t = 0;
      player.duration = DIG_TIME;
      player.facing = dirName;
      player.digStep = true;
      player.pipeHit = null;
      player.rockHit = { x: nx, y: ny };
      player.stepParity ^= 1;
      bumpCooldown = 0;
      standingTarget = -1;
      dom.touchBomb.classList.remove('is-ready');
      return true;
    }

    const pipe = pipeAtCell(nx, ny);
    if (pipe) {
      // A pipe hit is a stationary mining tick. The second tick bursts it and
      // flushes the player; both ticks consume the normal dig duration.
      const here = { x: player.cx, y: player.cy };
      player.from = here;
      player.to = here;
      player.moving = true;
      player.t = 0;
      player.duration = DIG_TIME;
      player.facing = dirName;
      player.digStep = true;
      player.pipeHit = pipe;
      player.rockHit = null;
      player.stepParity ^= 1;
      bumpCooldown = 0;
      standingTarget = -1;
      dom.touchBomb.classList.remove('is-ready');
      return true;
    }

    const wasDug = currentLevel.dug[ny][nx];
    const from = { x: player.cx, y: player.cy };
    if (!wasDug) digCell(nx, ny);

    player.from = from;
    player.to = { x: nx, y: ny };
    player.cx = nx;
    player.cy = ny;
    player.moving = true;
    player.t = 0;
    player.duration = wasDug ? WALK_TIME : DIG_TIME;
    player.facing = dirName;
    player.digStep = !wasDug;
    player.pipeHit = null;
    player.rockHit = null;
    player.stepParity ^= 1;
    if (wasDug && visualTime - lastMoveSfxAt >= 0.06) {
      sfx.step();
      lastMoveSfxAt = visualTime;
    }

    bumpCooldown = 0;
    standingTarget = -1;
    dom.touchBomb.classList.remove('is-ready');
    return true;
  }

  function bumpInto(dirName) {
    const dir = DIRS[dirName];
    if (!dir || !player) return;
    player.facing = dirName;
    if (bumpCooldown > 0) return;
    bumpCooldown = 0.24;
    sfx.bump();
    if (!reduceMotion) shake = Math.max(shake, 1.8);
    const nx = player.cx + dir.x;
    const ny = player.cy + dir.y;
    if (isUnderground(nx, ny)) bumpBurst(cellPX(nx), cellPX(ny));
  }

  function updateMovement(dt) {
    const slow = movementSlowFactor();
    const dirtySlow = dirtyWaterBlocks > 0 ? DIRTY_WATER_SLOW_FACTOR : 1;
    const speed = (state === 'fuse' ? 1.1 : 1) * slow * dirtySlow;
    // Treat frame time as a travel budget so movement stays consistent even when
    // a frame has to cover more than one cell. Cameras, sensor pulses, and dirty
    // water scale that budget, so digs and walks stay reliable while slowed.
    let budget = dt * speed;
    if (bumpCooldown > 0) bumpCooldown -= dt;

    for (let guard = 0; guard < 12; guard++) {
      if (player.moving) {
        const left = player.duration - player.t;
        if (budget < left) {
          player.t += budget;
          break;
        }
        budget -= left;
        player.t = player.duration;
        player.moving = false;
        const pipeHit = player.pipeHit;
        const rockHit = player.rockHit;
        player.pipeHit = null;
        player.rockHit = null;
        player.digStep = false;
        if (pipeHit) {
          const burst = handlePipeHit(pipeHit);
          if (burst) break;
        } else {
          if (rockHit) hitRock(rockHit.x, rockHit.y);
          if (dirtyWaterBlocks > 0) {
            // "20 blocks" is a distance: old tunnel and newly dug blocks both
            // count as the player works the dirty water off.
            dirtyWaterBlocks--;
            if (dirtyWaterBlocks === 0) {
              const pp = playerPixel();
              addFloater('DIRTY WATER GONE', pp.x, pp.y - 38, '#b8d46a', 12, 0.85);
            }
          }
        }
      }
      if (!inputs.length) break;

      let started = false;
      for (let i = inputs.length - 1; i >= 0; i--) {
        if (startStep(inputs[i].dir)) {
          started = true;
          break;
        }
      }
      if (!started) {
        bumpInto(inputs[inputs.length - 1].dir);
        break;
      }
      if (budget <= 0) break;
    }
  }

  // -------------------------------------------------------------------------
  // Charges, fuse and detonation
  // -------------------------------------------------------------------------

  function tryPlant() {
    if (state === 'fuse') {
      sfx.no();
      showToast('Fuse is already lit — get clear!', 1400);
      return;
    }
    if (state !== 'playing' || !player || !currentLevel) return;
    if (player.moving) return;

    const door = doorAtPlayer();
    if (door) {
      enterDungeon(door);
      return;
    }

    const idx = currentLevel.targetLookup.get(cellKey(player.cx, player.cy));
    if (idx === undefined || currentLevel.targets[idx].planted) {
      sfx.no();
      if (plantedCount >= currentLevel.targets.length) {
        showToast('All charges are already planted.', 1700);
      } else {
        showToast(prefersTouchUi() ? 'Stand on a glowing weak spot, then tap Plant charge.' : 'Stand on a glowing weak spot and press Space to plant.', 1800);
      }
      return;
    }

    const target = currentLevel.targets[idx];
    target.planted = true;
    plantedCount++;
    const center = targetCenterPixel(target);
    const px = center.x;
    const py = center.y;
    score += 50;
    addFloater('+50', px, py - 20, '#ffd166', 16, 0.9);
    sparkBurst(px, py - 2, '#ffd166', 10);
    if (!reduceMotion) shake = Math.max(shake, 3);
    sfx.plant();

    updateHUD();
    updateSidePanel();
    refreshStanding();

    if (plantedCount >= currentLevel.targets.length) {
      beginFuse();
    } else {
      showToast(`Charge planted — ${plantedCount} of ${currentLevel.targets.length}.`, 1300);
    }
  }

  function updateFuseChip() {
    if (state !== 'fuse') {
      dom.fuseBanner.hidden = true;
      return;
    }
    dom.fuseBanner.hidden = false;
    dom.fuseBanner.classList.toggle('is-safe', fuseSafe);
    setText(dom.fuseBannerText, fuseSafe ? 'Safe — hold tight!' : 'Fuse lit — get clear!');
  }

  function beginFuse() {
    state = 'fuse';
    hideToast();
    fuseTimer = FUSE_TIME;
    fuseBeepTimer = 0;
    const pp = playerPixel();
    fuseSafe = !isInDangerAt(pp.x, pp.y);
    dom.fuseBanner.hidden = false;
    updateFuseChip();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    addFloater('FUSE LIT!', pp.x, pp.y - 46, '#ff9a7f', 16, 1.05);
    if (!reduceMotion) shake = Math.max(shake, 2);
  }

  function detonate() {
    if (!currentLevel || !player) return;

    if (player.moving) {
      player.moving = false;
      player.t = 0;
      player.digStep = false;
      player.pipeHit = null;
      player.rockHit = null;
    }
    const pp = playerPixel();
    pendingSafe = !isInDangerAt(pp.x, pp.y);

    clearInputs();
    state = 'exploding';
    explosionTimer = 0;
    dom.fuseBanner.hidden = true;
    dom.fuseBanner.classList.remove('is-safe');

    if (!pendingSafe) {
      health = Math.max(0, health - BLAST_SELF_DAMAGE);
      addFloater('SINGED!', pp.x, pp.y - 30, '#ff9382', 17, 1.4);
    }

    currentLevel.houseDestroyed = true;
    snapCamera();
    spawnHousePieces();

    for (const target of currentLevel.targets) {
      const center = targetCenterPixel(target);
      spawnExplosion(center.x, center.y, target.index);
    }
    for (let i = 0; i < 3; i++) {
      const px = currentLevel.houseX0 + currentLevel.houseWidth * TILE * (0.2 + 0.3 * i);
      spawnExplosion(px, SKY_H - 6, 10 + i);
    }

    shake = reduceMotion ? 0 : 34;
    flash = reduceMotion ? 0.35 : 0.95;
    sfx.explosion();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
  }

  function finishLevel() {
    if (state !== 'exploding' || !currentLevel) return;

    housesDemolished++;
    let bonus = 0;
    if (pendingSafe) {
      bonus = 250 + health * 3;
      score += bonus;
    }
    commitBest();

    if (!pendingSafe && health <= 0) {
      state = 'gameover';
      clearInputs();
      updateHUD();
      updateSidePanel();
      refreshStanding();
      syncTouchControls();
      sfx.fail();
      openGameOverOverlay('blast');
      return;
    }

    // Successful clears unlock the next house in the picker. Clearing a later
    // house never relocks anything, and house 12 has no selectable successor.
    unlockLevel(currentLevel.number + 1);

    bankPendingLoot();
    coins += DEMOLITION_COIN_BONUS;
    saveValue(SAVE_COINS, coins);
    state = 'levelclear';
    clearInputs();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    if (pendingSafe) sfx.win();
    else sfx.fail();
    openLevelClearOverlay(pendingSafe, bonus);
  }

  // -------------------------------------------------------------------------
  // Pause
  // -------------------------------------------------------------------------

  function pauseGame(silent = false) {
    if (state !== 'playing' && state !== 'fuse' && state !== 'dungeon') return;
    pausedFrom = state;
    state = 'paused';
    clearInputs();
    updateHUD();
    updateSidePanel();
    syncTouchControls();
    if (pausedFrom === 'dungeon') openDungeonPauseOverlay();
    else openPauseOverlay();
    if (!silent) sfx.click();
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = pausedFrom || 'playing';
    pausedFrom = null;
    hideOverlay();
    clearInputs();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    focusFrame();
    sfx.click();
  }

  function restartHouseFromPause() {
    if (state !== 'paused' || !currentLevel) return;
    sfx.init();
    pausedFrom = null;
    clearInputs();
    score = levelStartScore;
    dom.fuseBanner.hidden = true;
    dom.fuseBanner.classList.remove('is-safe');

    loadLevelData(currentLevel.number, true);
    state = 'playing';
    hideOverlay();
    clearInputs();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    focusFrame();
    sfx.click();
    showToast('House restarted — no health cost.', 2200);
  }

  // -------------------------------------------------------------------------
  // Input handlers
  // -------------------------------------------------------------------------

  function isInteractiveTarget(target) {
    return !!(target && target.closest && target.closest('button, a, input, select, textarea, [contenteditable="true"]'));
  }

  function onKeyDown(event) {
    const active = state === 'playing' || state === 'fuse' || state === 'dungeon';

    if (state === 'ending') {
      if (event.code === 'KeyM' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        returnToMainMenu();
        return;
      }
      if ((event.code === 'Enter' || event.code === 'Space')
        && ending && ending.time >= ENDING_THE_END_TIME + 1.2) {
        event.preventDefault();
        returnToMainMenu();
      }
      return;
    }

    if (event.code === 'KeyM' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (!event.repeat) returnToMainMenu();
      return;
    }

    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (state === 'paused') {
        event.preventDefault();
        resumeGame();
        return;
      }
      if (active) {
        event.preventDefault();
        pauseGame();
        return;
      }
      return;
    }

    if (active) {
      const dir = KEY_DIRS[event.code];
      if (dir) {
        event.preventDefault();
        if (!event.repeat) {
          sfx.init();
          addInput(`key:${event.code}`, dir);
        }
        return;
      }
      if (event.code === 'Space') {
        event.preventDefault();
        if (!event.repeat) {
          sfx.init();
          if (state === 'dungeon') dungeonAttack();
          else tryPlant();
        }
        return;
      }
      if (event.code === 'Digit1' || event.code === 'Numpad1' || event.key === '1') {
        event.preventDefault();
        if (!event.repeat && state !== 'dungeon') {
          sfx.init();
          toggleSmgActive();
        }
        return;
      }
      return;
    }

    if (!dom.overlay.hidden && (event.code === 'Enter' || event.code === 'Space') && !isInteractiveTarget(event.target)) {
      const primary = dom.overlay.querySelector('[data-primary]');
      if (primary) {
        event.preventDefault();
        primary.click();
      }
    }
  }

  function onKeyUp(event) {
    if (KEY_DIRS[event.code]) removeInput(`key:${event.code}`);
  }

  function bindTouch() {
    for (const btn of dom.padButtons) {
      const dir = btn.dataset.dir;
      btn.addEventListener('pointerdown', (event) => {
        if (btn.disabled || !dir) return;
        sfx.init();
        event.preventDefault();
        addInput(`touch:${event.pointerId}`, dir);
        btn.classList.add('is-pressed');
      });
      const release = (event) => {
        removeInput(`touch:${event.pointerId}`);
        btn.classList.remove('is-pressed');
      };
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('contextmenu', (event) => event.preventDefault());
    }

    dom.touchBomb.addEventListener('click', () => {
      sfx.init();
      if (state === 'dungeon') dungeonAttack();
      else tryPlant();
    });
  }

  // -------------------------------------------------------------------------
  // Arsenal SMG
  // -------------------------------------------------------------------------

  function syncSmgCursor() {
    if (!dom.game) return;
    dom.game.classList.toggle('is-smg-armed', selectedAbilityId === 'smg' && smgUnlocked);
  }

  function syncAbilityButton() {
    if (!dom.abilityToggle) return;
    const available = selectedAbilityId === 'smg' && smgUnlocked;
    dom.abilityToggle.hidden = !available;
    const on = available && smgActive;
    dom.abilityToggle.classList.toggle('is-on', on);
    dom.abilityToggle.setAttribute('aria-pressed', String(on));
    setText(dom.abilityToggleLabel, on ? 'SMG ON' : 'SMG OFF');
  }

  function stopSmgFiring() {
    if (smgHeld && dom.game && smgPointerId !== null) {
      try { dom.game.releasePointerCapture(smgPointerId); } catch (err) { /* ignore */ }
    }
    smgHeld = false;
    smgPointerId = null;
  }

  function toggleSmgActive() {
    if (state !== 'playing' && state !== 'fuse') return false;
    if (!smgUnlocked) {
      showToast('The Sub machine gun is locked — unlock it in the Arsenal for 100 coins.', 1900);
      return false;
    }
    if (selectedAbilityId !== 'smg') {
      showToast('The Sub machine gun is not in your Arsenal — select it from the main menu.', 1900);
      return false;
    }
    const equipping = !smgActive;
    let resetProgress = false;
    if (equipping) {
      // Equipping counts as drawing the weapon: any reload progress built while
      // it was stowed is lost and reloading is disabled while it is in hand.
      resetProgress = smgMinedSinceReload > 0;
      smgMinedSinceReload = 0;
    }
    smgActive = equipping;
    if (!smgActive) stopSmgFiring();
    sfx.init();
    sfx.click();
    const pp = playerPixel();
    addFloater(
      smgActive ? 'SMG ON' : 'SMG OFF',
      pp.x,
      pp.y - 48,
      smgActive ? '#fff36a' : '#c7d0d8',
      13,
      0.8
    );
    showToast(
      smgActive
        ? `SMG equipped — reloading is disabled until you press 1 to unequip.${resetProgress ? ' Reload progress reset.' : ''}`
        : 'SMG unequipped — mining blocks now counts toward reloading.',
      1900
    );
    updateSidePanel();
    syncAbilityButton();
    return smgActive;
  }

  function pointerToGameScreen(event) {
    if (!dom.game) return null;
    const rect = dom.game.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: clamp(((event.clientX - rect.left) / rect.width) * SCREEN_W, 0, SCREEN_W),
      y: clamp(((event.clientY - rect.top) / rect.height) * SCREEN_H, 0, SCREEN_H),
    };
  }

  function onSmgPointerDown(event) {
    if (state === 'ending' && ending && ending.time >= ENDING_THE_END_TIME + 1.2) {
      event.preventDefault();
      returnToMainMenu();
      return;
    }
    if (state === 'dungeon') {
      if (event.button !== 0 || !dungeon || dungeon.pointerId !== null) return;
      const aim = pointerToGameScreen(event);
      if (!aim) return;
      dungeon.aim = aim;
      dungeon.pointerHeld = true;
      dungeon.pointerId = event.pointerId;
      sfx.init();
      focusFrame();
      event.preventDefault();
      try { dom.game.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      dungeonAttack();
      return;
    }
    if (state !== 'playing' && state !== 'fuse') return;
    if (event.button !== 0 || houseShovelPointerId !== null || smgPointerId !== null) return;
    const aim = pointerToGameScreen(event);
    if (!aim) return;
    const useSmg = selectedAbilityId === 'smg' && smgUnlocked && smgActive && smgAmmo > 0;
    houseShovelAim = aim;
    houseShovelHeld = true;
    houseShovelPointerId = event.pointerId;
    sfx.init();
    focusFrame();
    event.preventDefault();
    try { dom.game.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    if (useSmg) {
      smgAim = aim;
      smgHeld = true;
      smgPointerId = event.pointerId;
      tryFireSmg();
    }
    // The shovel is always the house melee weapon; when the SMG is equipped
    // and loaded, the same attack input also fires it.
    tryHouseShovel();
  }

  function onSmgPointerMove(event) {
    if (state === 'dungeon') {
      if (!dungeon) return;
      const aim = pointerToGameScreen(event);
      if (aim) dungeon.aim = aim;
      return;
    }
    const aim = pointerToGameScreen(event);
    if (!aim) return;
    if (houseShovelPointerId === event.pointerId) houseShovelAim = aim;
    if (selectedAbilityId === 'smg' && smgUnlocked) smgAim = aim;
  }

  function onSmgPointerEnd(event) {
    if (state === 'dungeon' && dungeon && dungeon.pointerId === event.pointerId) {
      dungeon.pointerHeld = false;
      dungeon.pointerId = null;
      try { dom.game.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      return;
    }
    let released = false;
    if (houseShovelPointerId === event.pointerId) {
      houseShovelHeld = false;
      houseShovelPointerId = null;
      released = true;
    }
    if (smgPointerId === event.pointerId) {
      smgHeld = false;
      smgPointerId = null;
      released = true;
    }
    if (released) {
      try { dom.game.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    }
  }

  function smgAimWorld() {
    if (!smgAim) return null;
    return {
      x: camX + smgAim.x / ZOOM,
      y: camY + smgAim.y / ZOOM,
    };
  }

  function smgRaycast(originX, originY, targetX, targetY) {
    let dx = targetX - originX;
    let dy = targetY - originY;
    let len = Math.hypot(dx, dy);
    if (len < 0.0001) {
      const facing = player ? DIRS[player.facing] : null;
      dx = facing ? facing.x : 1;
      dy = facing ? facing.y : 0;
      len = 1;
    } else {
      dx /= len;
      dy /= len;
    }

    const cols = mapCols();
    const solid = (x, y) => x >= 0 && x < cols && y >= GROUND_ROW && y < ROWS && !currentLevel.dug[y][x];
    let mapX = Math.floor(originX / TILE);
    let mapY = Math.floor(originY / TILE);
    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const tDeltaX = stepX === 0 ? Infinity : TILE / Math.abs(dx);
    const tDeltaY = stepY === 0 ? Infinity : TILE / Math.abs(dy);
    let tMaxX = stepX === 0 ? Infinity : (stepX > 0 ? (mapX + 1) * TILE - originX : originX - mapX * TILE) / Math.abs(dx);
    let tMaxY = stepY === 0 ? Infinity : (stepY > 0 ? (mapY + 1) * TILE - originY : originY - mapY * TILE) / Math.abs(dy);
    let t = 0;
    let blockDist = Infinity;
    let boundaryDist = Infinity;
    const EPS = 1e-9;

    // The entry cell (the player's tunnel) is ignored. The trace continues
    // past the cursor until it meets an undug block, an officer, or the map
    // boundary. On exact grid-corner crossings both side cells are tested too,
    // so a shot cannot slip through a diagonal crack between two blocks.
    for (let guard = 0; guard < 100000; guard++) {
      if (tMaxX < tMaxY - EPS) {
        t = tMaxX;
        tMaxX += tDeltaX;
        mapX += stepX;
      } else if (tMaxY < tMaxX - EPS) {
        t = tMaxY;
        tMaxY += tDeltaY;
        mapY += stepY;
      } else {
        t = tMaxX;
        const nx = mapX + stepX;
        const ny = mapY + stepY;
        const sideBlocked = solid(nx, mapY) || solid(mapX, ny);
        tMaxX += tDeltaX;
        tMaxY += tDeltaY;
        mapX = nx;
        mapY = ny;
        if (mapX < 0 || mapX >= cols || mapY < 0 || mapY >= ROWS) {
          boundaryDist = t;
          break;
        }
        if (sideBlocked || solid(mapX, mapY)) {
          blockDist = t;
          break;
        }
        continue;
      }
      if (mapX < 0 || mapX >= cols || mapY < 0 || mapY >= ROWS) {
        boundaryDist = t;
        break;
      }
      if (solid(mapX, mapY)) {
        blockDist = t;
        break;
      }
    }

    const endDist = Math.min(blockDist, boundaryDist);
    return {
      dirX: dx,
      dirY: dy,
      blockDist,
      boundaryDist,
      endDist,
      blocked: blockDist <= boundaryDist,
    };
  }

  function findSmgHit(originX, originY, targetX, targetY) {
    const ray = smgRaycast(originX, originY, targetX, targetY);
    let best = null;
    const consider = (kind, target, cx, cy, radius) => {
      const rx = cx - originX;
      const ry = cy - originY;
      const along = rx * ray.dirX + ry * ray.dirY;
      if (along < 0 || along > ray.endDist) return;
      const px = rx - ray.dirX * along;
      const py = ry - ray.dirY * along;
      if (px * px + py * py > radius * radius) return;
      if (!best || along < best.t) best = { kind, target, t: along, x: cx, y: cy };
    };
    for (const cop of policeUnits) {
      if (cop.hp <= 0) continue;
      consider('cop', cop, cellPX(cop.x), cellPX(cop.y) - 4, SMG_HIT_RADIUS);
    }
    for (const mech of mechaUnits) {
      if (!mech.alive) continue;
      consider('mecha', mech, cellPX(mech.x + mech.size / 2), cellPX(mech.y + mech.size / 2), SMG_HIT_RADIUS + (WALKER_SIZE * TILE) / 2);
    }
    for (const car of policeCars) {
      if (!car || car.exploded || car.kind !== 'swat' || !(car.hp > 0)) continue;
      consider('car', car, car.x, car.y - 16, SWAT_VAN_HIT_RADIUS);
    }
    return {
      cop: best && best.kind === 'cop' ? best.target : null,
      mecha: best && best.kind === 'mecha' ? best.target : null,
      car: best && best.kind === 'car' ? best.target : null,
      t: best ? best.t : ray.endDist,
      endX: best ? best.x : originX + ray.dirX * ray.endDist,
      endY: best ? best.y : originY + ray.dirY * ray.endDist,
      blocked: ray.blocked,
      endDist: ray.endDist,
    };
  }

  function damageCop(cop, amount = SMG_DAMAGE) {
    if (!cop || cop.hp <= 0) return;
    cop.hp = Math.max(0, cop.hp - amount);
    const px = cellPX(cop.x);
    const py = cellPX(cop.y) - 4;
    if (cop.hp > 0) {
      sparkBurst(px, py, '#ffe7b0', 3);
      return;
    }
    policeUnits = policeUnits.filter((unit) => unit !== cop);
    addFloater(cop.swat ? 'SWAT DOWN' : 'COP DOWN', px, py - 28, '#ffd166', 15, 1.0);
    sparkBurst(px, py, '#ffd166', 8);
    updatePoliceHud();
  }

  function damageSwatVan(car, amount = SMG_DAMAGE) {
    if (!car || car.kind !== 'swat' || car.exploded || !(car.hp > 0)) return;
    car.hp = Math.max(0, car.hp - amount);
    const px = car.x;
    const py = car.y - 18;
    if (car.hp > 0) {
      sparkBurst(px, py, '#ffe7b0', 3);
      addFloater(`S.W.E.T. VAN ${car.hp}/${car.maxHp}`, px, py - 34, '#d7e9ff', 13, 0.75);
      return;
    }
    explodePoliceCar(car);
  }

  function smgTipText() {
    if (!smgActive) {
      if (smgAmmo <= 0) {
        return `SMG OFF — press 1 to equip. Reload: ${smgMinedSinceReload}/${SMG_RELOAD_BLOCKS} blocks mined while unequipped.`;
      }
      if (smgAmmo < SMG_MAG_SIZE) {
        return `SMG OFF — press 1 to equip. ${smgAmmo}/${SMG_MAG_SIZE} rounds. Reload: ${smgMinedSinceReload}/${SMG_RELOAD_BLOCKS} blocks mined while unequipped.`;
      }
      return `SMG OFF — press 1 to equip. ${smgAmmo}/${SMG_MAG_SIZE} rounds.`;
    }
    if (smgAmmo <= 0) {
      return `SMG empty while equipped — press 1 to unequip, then mine ${Math.max(1, SMG_RELOAD_BLOCKS - smgMinedSinceReload)} blocks to reload.`;
    }
    if (smgAmmo < SMG_MAG_SIZE) {
      return `SMG equipped — ${smgAmmo}/${SMG_MAG_SIZE} rounds. Reloading is disabled while equipped; press 1 to unequip.`;
    }
    return `SMG equipped — ${smgAmmo}/${SMG_MAG_SIZE} rounds. Hold mouse/touch to fire. Press 1 to unequip.`;
  }

  function refreshSmgTip() {
    if (selectedAbilityId === 'smg' && smgUnlocked && currentLevel) setText(dom.tipText, smgTipText());
  }

  function noteBlocksMined(count = 1) {
    if (selectedAbilityId !== 'smg' || !smgUnlocked || !player) return;
    // The SMG only reloads while it is stowed (unequipped). Equipping it reset
    // the counter, so mining with it in hand never advances reload progress.
    if (smgActive) return;
    if (smgAmmo >= SMG_MAG_SIZE) return;
    smgMinedSinceReload += count;
    if (smgMinedSinceReload >= SMG_RELOAD_BLOCKS) {
      smgAmmo = SMG_MAG_SIZE;
      smgMinedSinceReload = 0;
      const pp = playerPixel();
      addFloater('SMG RELOADED', pp.x, pp.y - 50, '#bcecff', 14, 1.0);
      sfx.reload();
      showToast(`SMG reloaded — ${SMG_MAG_SIZE} rounds ready.`, 1600);
    }
    refreshSmgTip();
  }

  function tryFireSmg() {
    if (selectedAbilityId !== 'smg' || !smgUnlocked || !smgActive || !player || !smgAim) return false;
    if (state !== 'playing' && state !== 'fuse') return false;
    if (smgCooldown > 0) return false;
    if (smgAmmo <= 0) return false;
    const target = smgAimWorld();
    if (!target) return false;
    const pp = playerPixel();
    const originX = pp.x;
    const originY = pp.y - 4;
    const hit = findSmgHit(originX, originY, target.x, target.y);
    playerShots.push({
      x1: originX,
      y1: originY,
      x2: hit.endX,
      y2: hit.endY,
      life: SMG_TRACER_LIFE,
      maxLife: SMG_TRACER_LIFE,
    });
    if (playerShots.length > 24) playerShots.shift();
    smgCooldown = SMG_COOLDOWN;
    smgShotsFired++;
    smgAmmo = Math.max(0, smgAmmo - 1);
    sfx.smg();
    if (hit.cop) damageCop(hit.cop);
    else if (hit.mecha) damageMechaUnit(hit.mecha);
    else if (hit.car) damageSwatVan(hit.car);
    if (smgAmmo === 0) {
      showToast('SMG empty — press 1 to unequip, then mine blocks to reload it.', 2100);
    }
    refreshSmgTip();
    return true;
  }

  function houseShovelLineClear(ox, oy, tx, ty) {
    if (!currentLevel) return false;
    const dx = tx - ox;
    const dy = ty - oy;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 3));
    const cols = mapCols();
    for (let i = 1; i < steps; i++) {
      const x = Math.floor((ox + (dx * i) / steps) / TILE);
      const y = Math.floor((oy + (dy * i) / steps) / TILE);
      if (y < GROUND_ROW || y >= ROWS || x < 0 || x >= cols) continue;
      if (!currentLevel.dug[y][x]) return false;
    }
    return true;
  }

  function houseShovelDigTargets(angle) {
    if (!player || !currentLevel) return [];
    // Pick a cardinal or diagonal direction inside the wedge.
    let dir = null;
    let bestDiff = Infinity;
    for (const candidate of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const centerAngle = Math.atan2(candidate[1], candidate[0]);
      const diff = Math.abs(Math.atan2(
        Math.sin(centerAngle - angle),
        Math.cos(centerAngle - angle)
      ));
      if (diff <= HOUSE_SHOVEL_HALF_ANGLE && diff < bestDiff) {
        bestDiff = diff;
        dir = candidate;
      }
    }
    if (!dir) return [];

    const targets = [];
    const originX = cellPX(player.cx);
    const originY = cellPX(player.cy);
    for (let step = 1; step <= HOUSE_SHOVEL_DIG_DEPTH; step++) {
      const x = player.cx + dir[0] * step;
      const y = player.cy + dir[1] * step;
      if (!isUnderground(x, y)) break;
      // Measure to the nearest edge of the target cell so a diagonal block is
      // reachable while its center is still past the short 0.85-diagonal range.
      const edgeDx = Math.max(Math.abs(cellPX(x) - originX) - TILE / 2, 0);
      const edgeDy = Math.max(Math.abs(cellPX(y) - originY) - TILE / 2, 0);
      if (Math.hypot(edgeDx, edgeDy) > HOUSE_SHOVEL_RANGE) break;
      if (currentLevel.dug[y][x]) continue;
      if (pipeAtCell(x, y) || currentLevel.tiles[y][x] === 'rock') {
        // Only a rock/pipe at the front of the line gets a single hit; dirt
        // under the wedge is cleared as one simultaneous multi-block dig.
        if (targets.length === 0) targets.push({ x, y });
        break;
      }
      targets.push({ x, y });
    }
    return targets;
  }

  function shovelDigCell(x, y) {
    if (!currentLevel || !isUnderground(x, y)) return false;
    const pipe = pipeAtCell(x, y);
    if (pipe) {
      handlePipeHit(pipe);
      return true;
    }
    if (currentLevel.tiles[y][x] === 'rock') {
      hitRock(x, y);
      return true;
    }
    if (!currentLevel.dug[y][x]) {
      digCell(x, y);
      return true;
    }
    return false;
  }

  function tryHouseShovel() {
    if (!currentLevel || !player) return false;
    if (state !== 'playing' && state !== 'fuse') return false;
    if (houseShovelCooldown > 0) return false;
    const pp = playerPixel();
    let targetX;
    let targetY;
    if (houseShovelAim) {
      targetX = camX + houseShovelAim.x / ZOOM;
      targetY = camY + houseShovelAim.y / ZOOM;
    } else {
      const facing = DIRS[player.facing] || DIRS.right;
      targetX = pp.x + facing.x * TILE * 2;
      targetY = pp.y + facing.y * TILE * 2;
    }
    let angle = Math.atan2(targetY - pp.y, targetX - pp.x);
    if (!Number.isFinite(angle)) {
      const facing = DIRS[player.facing] || DIRS.right;
      angle = Math.atan2(facing.y, facing.x);
    }
    houseShovelAngle = angle;
    houseShovelSwing = HOUSE_SHOVEL_SWING_TIME;
    houseShovelCooldown = HOUSE_SHOVEL_COOLDOWN;
    let hits = 0;
    const inCone = (ex, ey, radius) => {
      const dx = ex - pp.x;
      const dy = ey - pp.y;
      const dist = Math.hypot(dx, dy);
      if (dist - radius > HOUSE_SHOVEL_RANGE) return false;
      if (dist < 0.001) return true;
      const diff = Math.atan2(
        Math.sin(Math.atan2(dy, dx) - angle),
        Math.cos(Math.atan2(dy, dx) - angle)
      );
      return Math.abs(diff) <= HOUSE_SHOVEL_HALF_ANGLE;
    };

    for (const cop of policeUnits) {
      if (cop.hp <= 0) continue;
      const cx = cellPX(cop.x);
      const cy = cellPX(cop.y) - 4;
      if (!inCone(cx, cy, 14) || !houseShovelLineClear(pp.x, pp.y, cx, cy)) continue;
      damageCop(cop, HOUSE_SHOVEL_DAMAGE);
      if (cop.hp > 0) cop.stun = Math.max(cop.stun || 0, HOUSE_SHOVEL_STUN);
      hits++;
    }
    for (const mech of mechaUnits) {
      if (!mech.alive) continue;
      const cx = cellPX(mech.x + mech.size / 2);
      const cy = cellPX(mech.y + mech.size / 2);
      if (!inCone(cx, cy, (WALKER_SIZE * TILE) / 2) || !houseShovelLineClear(pp.x, pp.y, cx, cy)) continue;
      damageMechaUnit(mech, HOUSE_SHOVEL_DAMAGE);
      hits++;
    }
    for (const car of policeCars) {
      if (!car || car.exploded || car.kind !== 'swat' || !(car.hp > 0)) continue;
      const cx = car.x;
      const cy = car.y - 16;
      if (!inCone(cx, cy, SWAT_VAN_HIT_RADIUS) || !houseShovelLineClear(pp.x, pp.y, cx, cy)) continue;
      damageSwatVan(car, HOUSE_SHOVEL_DAMAGE);
      hits++;
    }

    // When standing still, the short wedge digs the adjacent dirt cell in
    // any of 8 directions, including diagonally. Movement plus attack digs normally.
    if (!player.moving) {
      for (const target of houseShovelDigTargets(angle)) {
        if (shovelDigCell(target.x, target.y)) hits++;
      }
      if (!player.moving) {
        if (Math.abs(Math.cos(angle)) >= Math.abs(Math.sin(angle))) {
          player.facing = Math.cos(angle) >= 0 ? 'right' : 'left';
        } else {
          player.facing = Math.sin(angle) >= 0 ? 'down' : 'up';
        }
      }
    }
    if (hits > 0) sfx.pipeHit();
    else sfx.bump();
    return true;
  }

  function updateHouseShovel(dt) {
    if (houseShovelCooldown > 0) houseShovelCooldown = Math.max(0, houseShovelCooldown - dt);
    if (houseShovelSwing > 0) houseShovelSwing = Math.max(0, houseShovelSwing - dt);
    if (state !== 'playing' && state !== 'fuse') return;
    if (!houseShovelHeld || houseShovelCooldown > 0) return;
    tryHouseShovel();
  }

  function updateSmg(dt) {
    if (smgCooldown > 0) smgCooldown = Math.max(0, smgCooldown - dt);
    if (playerShots.length) {
      for (const shot of playerShots) shot.life -= dt;
      playerShots = playerShots.filter((shot) => shot.life > 0);
    }
    if (selectedAbilityId === 'smg' && smgUnlocked && smgActive && smgHeld && smgCooldown <= 0 && smgAmmo > 0) {
      tryFireSmg();
    }
  }

  function bindEvents() {
    dom.overlay.addEventListener('click', onOverlayClick);
    if (dom.abilityToggle) {
      dom.abilityToggle.addEventListener('click', () => {
        if (state !== 'playing' && state !== 'fuse') return;
        toggleSmgActive();
        focusFrame();
      });
    }
    dom.soundBtn.addEventListener('click', toggleSound);
    dom.pauseBtn.addEventListener('click', () => {
      if (state === 'paused') resumeGame();
      else if (state === 'playing' || state === 'fuse' || state === 'dungeon') pauseGame();
    });

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    dom.game.addEventListener('pointerdown', onSmgPointerDown);
    dom.game.addEventListener('pointermove', onSmgPointerMove);
    dom.game.addEventListener('lostpointercapture', onSmgPointerEnd);
    window.addEventListener('pointerup', onSmgPointerEnd);
    window.addEventListener('pointercancel', onSmgPointerEnd);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (state === 'playing' || state === 'fuse' || state === 'dungeon')) pauseGame(true);
    });

    bindTouch();
  }

  // -------------------------------------------------------------------------
  // Surveillance cameras and police response
  // -------------------------------------------------------------------------

  function cameraCoversCell(cam, x, y) {
    if (!cam) return false;
    if (y < GROUND_ROW || y >= GROUND_ROW + CAMERA_SCAN_DEPTH) return false;
    return Math.abs(x - cam.col) <= CAMERA_SCAN_RADIUS;
  }

  function cameraSeesPlayer(cam) {
    if (!player || !cam || cam.destroyed) return false;
    return cameraCoversCell(cam, player.cx, player.cy);
  }

  function playerUnderCameraWatch() {
    if (!currentLevel || !currentLevel.cameras || !player) return false;
    return currentLevel.cameras.some((cam) => cameraSeesPlayer(cam));
  }

  function sensorSuspicionCoversCell(sensor, x, y) {
    if (!sensor) return false;
    if (y < SENSOR_START_ROW || y > SENSOR_SUSPICION_END_ROW) return false;
    return Math.abs(x - sensor.col) <= SENSOR_SUSPICION_RADIUS;
  }

  function sensorPulseCoversCell(sensor, x, y) {
    if (!sensor) return false;
    if (y < SENSOR_PULSE_START_ROW || y > SENSOR_PULSE_END_ROW) return false;
    return Math.abs(x - sensor.col) <= SENSOR_PULSE_RADIUS;
  }

  function sensorSeesPlayer(sensor) {
    if (!player || !sensor || sensor.destroyed) return false;
    return sensorSuspicionCoversCell(sensor, player.cx, player.cy);
  }

  function sensorPulsesPlayer(sensor) {
    if (!player || !sensor || sensor.destroyed) return false;
    return sensorPulseCoversCell(sensor, player.cx, player.cy);
  }

  function playerUnderSensorPulse() {
    if (!currentLevel || !currentLevel.sensors || !player) return false;
    return currentLevel.sensors.some((sensor) => sensorPulsesPlayer(sensor));
  }

  function movementSlowFactor() {
    const camera = playerUnderCameraWatch() ? CAMERA_SLOW_FACTOR : 1;
    const sensorPulse = playerUnderSensorPulse() ? SENSOR_PULSE_SLOW_FACTOR : 1;
    return camera * sensorPulse;
  }

  function cellUnderSurveillance(x, y) {
    if (!currentLevel) return false;
    if ((currentLevel.cameras || []).some((cam) => !cam.destroyed && cameraCoversCell(cam, x, y))) return true;
    return (currentLevel.sensors || []).some((sensor) => !sensor.destroyed && sensorSuspicionCoversCell(sensor, x, y));
  }

  function destroyCamera(cam) {
    if (!cam || cam.destroyed) return;
    cam.destroyed = true;
    cam.scanning = false;
    cam.progress = 0;
    const px = cellPX(cam.col);
    const py = SKY_H - 14;
    sparkBurst(px, py, '#ffd166', 12);
    smokeBurst(px, py, 3);
    addFloater('CAMERA DOWN', px, py - 18, '#ffe08a', 13, 0.9);
    sfx.cameraDown();
    showToast('Camera destroyed — its watch zone is gone.', 1800);
  }

  function destroyCamerasUnderPlayer() {
    if (!currentLevel || !player || !currentLevel.cameras) return;
    if (player.cy !== GROUND_ROW) return;
    for (const cam of currentLevel.cameras) {
      if (!cam.destroyed && cam.col === player.cx) destroyCamera(cam);
    }
  }

  function updateCameras(dt) {
    if (!currentLevel || !currentLevel.cameras) return;
    destroyCamerasUnderPlayer();
    for (const cam of currentLevel.cameras) {
      if (cam.destroyed) {
        cam.scanning = false;
        continue;
      }
      const scanning = cameraSeesPlayer(cam) && (state === 'playing' || state === 'fuse');
      cam.scanning = scanning;
      if (scanning) {
        cam.progress = 1;
        if (!policeCalled) callPolice(cam);
      } else {
        cam.progress = 0;
      }
    }
  }

  function callPolice(source = null, kind = 'camera') {
    if (policeCalled) return;
    policeCalled = true;
    policeTimer = POLICE_DELAY;
    if (kind === 'camera' && source) source.progress = 1;
    sfx.police();
    showToast(
      kind === 'sensor'
        ? 'Ground sensor suspicion maxed — police are on the way.'
        : 'Camera tripped — police are on the way.',
      3200
    );
    updatePoliceHud();
  }

  function updateGroundSensors(dt) {
    if (!currentLevel || !currentLevel.sensors) return;
    if (state !== 'playing' && state !== 'fuse') return;
    for (const sensor of currentLevel.sensors) {
      if (sensor.destroyed) {
        sensor.suspicion = 0;
        continue;
      }
      if (sensorSeesPlayer(sensor)) {
        // One suspicious second adds 50%; two continuous seconds reaches 100%.
        sensor.suspicion = Math.min(1, (sensor.suspicion || 0) + dt / SENSOR_SUSPICION_SECONDS);
        if (sensor.suspicion >= 1 && !policeCalled) callPolice(null, 'sensor');
      } else {
        // The suspicion meter drains by 10 percentage points per second.
        sensor.suspicion = Math.max(0, (sensor.suspicion || 0) - dt * SENSOR_SUSPICION_DRAIN_RATE);
      }
    }
  }

  function updatePoliceHud() {
    if (!dom.policeBanner) return;
    const active = policeCalled && (state === 'playing' || (state === 'fuse' && dom.fuseBanner.hidden));
    dom.policeBanner.hidden = !active;
    if (!active) return;
    let text;
    if (policeFinalWaveActive) {
      if (finalEvent && finalEvent.type === 'ship') text = 'Final wave — the ship is here';
      else if (finalEvent && finalEvent.type === 'plane') text = 'Final wave — bomber inbound';
      else text = 'Final wave';
    } else if (policeArrived) {
      const seconds = Math.max(0, Math.ceil(policeWaveTimer));
      text = `Police ${policeUnits.length} — next wave ${Math.floor(seconds / 60)}:${pad2(seconds % 60)}`;
    } else {
      const seconds = Math.max(0, Math.ceil(policeTimer));
      text = `Police called — ${Math.floor(seconds / 60)}:${pad2(seconds % 60)}`;
    }
    if (dom.policeBanner.dataset.text !== text) {
      dom.policeBanner.dataset.text = text;
      setText(dom.policeBannerText, text);
    }
  }

  function makeCop(col, moveTimer, swat = false) {
    const x = clamp(Math.round(col), 0, mapCols() - 1);
    currentLevel.dug[GROUND_ROW][x] = true;
    invalidateTerrain(x, GROUND_ROW);
    const cop = {
      id: nextCopId++,
      x,
      y: GROUND_ROW,
      hp: swat ? SWAT_OFFICER_HP : COP_MAX_HEALTH,
      maxHp: swat ? SWAT_OFFICER_HP : COP_MAX_HEALTH,
      swat: !!swat,
      fireInterval: swat ? SWAT_SHOT_INTERVAL : COP_SHOT_INTERVAL,
      aimDelay: COP_SHOT_DELAY,
      moveTimer,
      shootTimer: 0,
      sightTime: 0,
      sight: false,
      shotsFired: 0,
      chargeCooldown: 0,
      plantTimer: 0,
      plantDir: 0,
      blasts: 0,
      firing: false,
      stun: 0,
    };
    policeUnits.push(cop);
    return cop;
  }

  function policeWaveLimit() {
    return currentLevel && currentLevel.number === POLICE_FINAL_LEVEL
      ? POLICE_WAVE_LIMIT_FINAL
      : POLICE_WAVE_LIMIT_DEFAULT;
  }

  function arrivePolice() {
    policeArrived = true;
    policeTimer = 0;
    policeWave = 1;
    policeWaveTimer = POLICE_WAVE_INTERVAL;
    policeFinalWaveActive = false;
    finalEvent = null;
    nextCopId = 0;
    const first = clamp(player.cx - 18, 0, mapCols() - 1);
    let second = clamp(player.cx - 26, 0, mapCols() - 1);
    if (second === first) second = clamp(first + 4, 0, mapCols() - 1);
    policeUnits = [];
    makeCop(first, 0.35);
    makeCop(second, 0.5);
    heli = {
      x: cellPX(player.cx) + HELI_OFFSET_X,
      y: 50,
      shotTimer: 1.0,
      shotsFired: 0,
      hits: 0,
      misses: 0,
      gunAngle: HELI_GUN_REST_ANGLE,
      gunDeploy: 0,
      spinup: 0,
      spin: 0,
      muzzleFlash: 0,
    };
    sfx.police();
    showToast('Police on site — they are digging toward you!', 3000);
  }

  function copSpawnBlocked(col) {
    if (col < 0 || col >= mapCols()) return true;
    if (player && player.cx === col) return true;
    if (policeUnits.some((cop) => cop.x === col && cop.y === GROUND_ROW)) return true;
    if (policeCars.some((car) => !car.exploded && Math.abs(car.col - col) <= 2)) return true;
    if (currentLevel.cameras && currentLevel.cameras.some((cam) => !cam.destroyed && cam.col === col)) return true;
    if (currentLevel.sensors && currentLevel.sensors.some((sensor) => !sensor.destroyed && sensor.col === col)) return true;
    if (currentLevel.tiles[GROUND_ROW][col] === 'rock') return true;
    return false;
  }

  function chooseCopSpawnColumn(wave) {
    if (!player) return 0;
    const offset = 18 + Math.floor((wave - POLICE_CAR_FIRST_WAVE) / 2) * 8;
    const side = wave % 2 === 0 ? 1 : -1;
    const base = clamp(player.cx + side * offset, 0, mapCols() - 1);
    for (let d = 0; d < 160; d++) {
      const candidates = d === 0 ? [base] : [base + d, base - d];
      for (const col of candidates) {
        if (!copSpawnBlocked(col)) return col;
      }
    }
    return clamp(base, 0, mapCols() - 1);
  }

  function carParkingBlocked(col, strict, allowHouse = false, ignoreCars = false) {
    if (col < 0 || col >= mapCols()) return true;
    if (player && player.cx === col) return true;
    if (!allowHouse && col >= currentLevel.houseLeft - 2 && col <= currentLevel.houseRight + 2) return true;
    if (policeUnits.some((cop) => cop.x === col && cop.y === GROUND_ROW)) return true;
    if (!ignoreCars && policeCars.some((car) => !car.exploded && Math.abs(car.col - col) <= 2)) return true;
    if (currentLevel.cameras && currentLevel.cameras.some((cam) => !cam.destroyed && cam.col === col)) return true;
    if (currentLevel.sensors && currentLevel.sensors.some((sensor) => !sensor.destroyed && sensor.col === col)) return true;
    if (strict) {
      if (currentLevel.dug[GROUND_ROW][col]) return true;
      if (currentLevel.tiles[GROUND_ROW][col] === 'rock') return true;
      if (currentLevel.tiles[GROUND_ROW + 1][col] === 'rock') return true;
    }
    return false;
  }

  function carParkingSupportIntact(col) {
    return col >= 0 && col < mapCols() && !currentLevel.dug[GROUND_ROW][col];
  }

  function carFrontDirection() {
    const { houseLeft, houseRight } = currentLevel;
    if (player.cx < houseLeft) return 1;
    if (player.cx > houseRight) return -1;
    if (player.facing === 'left') return -1;
    if (player.facing === 'right') return 1;
    return player.cx <= Math.floor((houseLeft + houseRight) / 2) ? 1 : -1;
  }

  function carStopColumnSafe(col, ignoreCars = false) {
    if (col < 0 || col >= mapCols()) return false;
    if (!carParkingSupportIntact(col)) return false;
    return !carParkingBlocked(col, true, true, ignoreCars);
  }

  function chooseCarParkingColumn() {
    if (!player) return 0;
    const dir = carFrontDirection();
    // Aim for exactly 10 blocks ahead toward the house. Other vehicles may
    // share the target (the wave's newest vehicle always gets the 10-block
    // spot); if terrain, a camera/sensor, or an officer blocks it, move inward
    // toward the player rather than sending the vehicle into a hole.
    const desired = clamp(player.cx + dir * CAR_STOP_DISTANCE, 0, mapCols() - 1);
    for (let d = 0; d < CAR_STOP_DISTANCE; d++) {
      const col = desired - dir * d;
      if (carStopColumnSafe(col, true)) return col;
    }
    // Keep the fallback on solid ground rather than ever targeting a hole.
    for (let d = CAR_STOP_DISTANCE; d < mapCols(); d++) {
      for (const col of [desired - dir * d, desired + dir * d]) {
        if (carStopColumnSafe(col, true)) return col;
      }
    }
    return desired;
  }

  function spawnPoliceCar(kind = 'police') {
    const swat = kind === 'swat';
    const col = chooseCarParkingColumn();
    const targetX = cellPX(col);
    const side = targetX < cellPX(player.cx) ? -1 : 1;
    const car = {
      id: nextCarId++,
      kind: swat ? 'swat' : 'police',
      x: targetX + side * CAR_APPROACH_DISTANCE,
      y: SKY_H,
      baseY: SKY_H,
      targetX,
      col,
      arriving: true,
      speed: CAR_DRIVE_SPEED,
      vy: 0,
      exploded: false,
      hp: swat ? SWAT_VAN_HP : null,
      maxHp: swat ? SWAT_VAN_HP : null,
      swatSpawned: false,
      summonTimer: POLICE_CAR_SUMMON_INTERVAL,
      summoned: 0,
    };
    policeCars.push(car);
    return car;
  }

  function chooseCarSummonColumn(car) {
    for (let d = 1; d <= 24; d++) {
      for (const col of [car.col + d, car.col - d]) {
        if (col < 0 || col >= mapCols()) continue;
        if (!copSpawnBlocked(col)) return col;
      }
    }
    return clamp(car.col, 0, mapCols() - 1);
  }

  function summonCopFromCar(car) {
    const col = chooseCarSummonColumn(car);
    makeCop(col, 0.35);
    car.summoned++;
  }

  function summonSwatSquad(car) {
    if (!car || car.kind !== 'swat' || car.swatSpawned) return 0;
    car.swatSpawned = true;
    for (let i = 0; i < SWAT_OFFICER_COUNT; i++) {
      const col = chooseCarSummonColumn(car);
      makeCop(col, 0.25 + i * 0.12, true);
    }
    showToast('S.W.E.T. van deployed — four SWAT officers are moving in!', 2600);
    return SWAT_OFFICER_COUNT;
  }

  function walkerMineCell(x, y) {
    if (!currentLevel || !isUnderground(x, y)) return false;
    if (currentLevel.tiles[y][x] === 'pipe' || pipeAtCell(x, y)) return false;
    let changed = false;
    if (currentLevel.tiles[y][x] === 'rock') {
      currentLevel.tiles[y][x] = 'dirt';
      if (currentLevel.rockHp) currentLevel.rockHp[y][x] = 0;
      changed = true;
    }
    if (!currentLevel.dug[y][x]) {
      currentLevel.dug[y][x] = true;
      dugCount++;
      changed = true;
    }
    if (changed) invalidateTerrain(x, y);
    return changed;
  }

  function spawnWalkerMecha(mark = 1, col = null, row = GROUND_ROW) {
    if (!currentLevel || !player) return null;
    let x = Number.isFinite(col) ? Math.round(col) : player.cx - 28;
    x = clamp(x, 0, Math.max(0, mapCols() - WALKER_SIZE));
    const y = clamp(Number.isFinite(Number(row)) ? Math.round(Number(row)) : GROUND_ROW, GROUND_ROW, ROWS - WALKER_SIZE);
    const hp = mark >= 2 ? WALKER_MARK2_HP : WALKER_MARK1_HP;
    const mech = {
      id: nextMechaId++,
      mark: mark >= 2 ? 2 : 1,
      x,
      y,
      size: WALKER_SIZE,
      hp,
      maxHp: hp,
      moveTimer: 0.45,
      fireTimer: 0.7,
      muzzleFlash: 0,
      mined: 0,
      alive: true,
    };
    // The walker arrives in a two-block-high breach so its first visible step
    // is already legal.
    for (let dy = 0; dy < WALKER_SIZE; dy++) {
      for (let dx = 0; dx < WALKER_SIZE; dx++) walkerMineCell(x + dx, y + dy);
    }
    mechaUnits.push(mech);
    return mech;
  }

  function walkerHasSight(mech) {
    if (!mech || !player || !currentLevel) return false;
    const pp = playerPixel();
    const targetX = pp.x;
    const targetY = pp.y - 4;
    const originX = (mech.x + mech.size / 2) * TILE;
    const originY = (mech.y + mech.size / 2) * TILE;
    const distance = Math.hypot(targetX - originX, targetY - originY);
    if (distance < 1) return true;
    const steps = Math.max(1, Math.ceil(distance / 2));
    const dx = (targetX - originX) / steps;
    const dy = (targetY - originY) / steps;
    const cols = mapCols();
    for (let i = 1; i <= steps; i++) {
      const x = Math.floor((originX + dx * i) / TILE);
      const y = Math.floor((originY + dy * i) / TILE);
      if (y < 0 || y >= ROWS || x < 0 || x >= cols) continue;
      if (y >= GROUND_ROW && !currentLevel.dug[y][x]) return false;
    }
    return true;
  }

  function walkerStep(mech, dirX, dirY) {
    if (!currentLevel || !player) return false;
    const nx = mech.x + dirX;
    const ny = mech.y + dirY;
    if (nx < 0 || nx + mech.size > mapCols() || ny < GROUND_ROW || ny + mech.size > ROWS) return false;
    const leading = [];
    if (dirX !== 0) {
      for (let dy = 0; dy < mech.size; dy++) leading.push([nx, ny + dy]);
    } else {
      for (let dx = 0; dx < mech.size; dx++) leading.push([nx + dx, ny]);
    }
    for (const [x, y] of leading) {
      if (!isUnderground(x, y)) return false;
      if (pipeAtCell(x, y)) return false;
      if (player.cx === x && player.cy === y) return false;
    }
    let mined = 0;
    for (const [x, y] of leading) {
      if (walkerMineCell(x, y)) mined++;
    }
    mech.x = nx;
    mech.y = ny;
    mech.mined += mined;
    return true;
  }

  function updateMechaUnits(dt) {
    if (!currentLevel || !player || !mechaUnits.length) return;
    for (const mech of mechaUnits) {
      if (!mech.alive) continue;
      mech.muzzleFlash = Math.max(0, mech.muzzleFlash - dt);
      mech.moveTimer -= dt;
      const playerInFootprint = player.cx >= mech.x && player.cx < mech.x + mech.size
        && player.cy >= mech.y && player.cy < mech.y + mech.size;
      if (mech.moveTimer <= 0 && !playerInFootprint) {
        mech.moveTimer = WALKER_MOVE_INTERVAL;
        const centerX = mech.x + mech.size / 2;
        const centerY = mech.y + mech.size / 2;
        const dx = player.cx - centerX;
        const dy = player.cy - centerY;
        const horizontal = Math.abs(dx) >= Math.abs(dy);
        const candidates = horizontal
          ? [[Math.sign(dx), 0], [0, Math.sign(dy)]]
          : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
        for (const [dirX, dirY] of candidates) {
          if (!dirX && !dirY) continue;
          if (walkerStep(mech, dirX, dirY)) break;
        }
      }
      mech.fireTimer -= dt;
      if (mech.fireTimer <= 0) {
        const dx = player.cx - (mech.x + mech.size / 2);
        const dy = player.cy - (mech.y + mech.size / 2);
        const dist = Math.hypot(dx, dy);
        if (dist <= WALKER_FIRE_RANGE && walkerHasSight(mech)) {
          const shotX = cellPX(mech.x + mech.size / 2);
          const shotY = cellPX(mech.y + mech.size / 2) - 8;
          firePoliceShot(shotX, shotY);
          mech.muzzleFlash = 0.12;
          mech.fireTimer = mech.mark >= 2 ? WALKER_MARK2_FIRE_INTERVAL : WALKER_MARK1_FIRE_INTERVAL;
        } else {
          mech.fireTimer = 0.14;
        }
      }
    }
  }

  function damageMechaUnit(mech, amount = SMG_DAMAGE) {
    if (!mech || !mech.alive) return;
    mech.hp = Math.max(0, mech.hp - amount);
    const px = cellPX(mech.x + mech.size / 2);
    const py = cellPX(mech.y) + 18;
    if (mech.hp > 0) {
      sparkBurst(px, py, '#b5f0ff', 4);
      return;
    }
    mech.alive = false;
    mechaUnits = mechaUnits.filter((unit) => unit !== mech);
    addFloater(mech.mark >= 2 ? 'MARK II DOWN' : 'MARK I DOWN', px, py - 48, '#ffd166', 14, 1.1);
    sparkBurst(px, py, '#9feaff', 14);
  }

  function startPlaneFinale() {
    finalEvent = {
      type: 'plane',
      time: 0,
      planeX: camX - 180,
      planeY: camY + 55,
      bomb: null,
      impact: false,
      done: false,
    };
    showToast('Final wave 10 — bomber inbound!', 3000);
    sfx.police();
  }

  function startShipFinale() {
    const pp = playerPixel();
    finalEvent = {
      type: 'ship',
      time: 0,
      moveIndex: 0,
      ship: { x: pp.x, y: camY + 80 },
      laserActive: false,
      laserTimer: 0,
      laserColumns: new Set(),
      laserDamageCarry: 0,
      mechaSpawned: false,
      heliSpawned: false,
      selfDestructed: false,
    };
    showToast('Final wave 20 — the ship appears!', 3400);
    sfx.police();
  }

  function clearCellForLaser(x, y) {
    if (!currentLevel || !isUnderground(x, y)) return;
    if (currentLevel.rockHp && currentLevel.tiles[y][x] === 'rock') currentLevel.rockHp[y][x] = 0;
    const pipe = pipeAtCell(x, y);
    if (pipe) {
      pipe.broken = true;
      pipe.hp = 0;
      for (let py = pipe.y; py < pipe.y + pipe.size; py++) {
        for (let px = pipe.x; px < pipe.x + pipe.size; px++) {
          currentLevel.tiles[py][px] = 'dirt';
          currentLevel.dug[py][px] = true;
          currentLevel.items[py][px] = null;
          invalidateTerrain(px, py);
        }
      }
    }
    const sensor = sensorAtCell(x, y);
    if (sensor) {
      sensor.destroyed = true;
      sensor.suspicion = 0;
    }
    currentLevel.tiles[y][x] = 'dirt';
    currentLevel.items[y][x] = null;
    if (!currentLevel.dug[y][x]) {
      currentLevel.dug[y][x] = true;
      dugCount++;
    }
    invalidateTerrain(x, y);
  }

  function laserCarveBeam(f) {
    if (!currentLevel || !f || !f.ship) return;
    const beamX = f.ship.x;
    const minCol = clamp(Math.floor((beamX - SHIP_LASER_HALF_WIDTH) / TILE), 0, mapCols() - 1);
    const maxCol = clamp(Math.floor((beamX + SHIP_LASER_HALF_WIDTH) / TILE), 0, mapCols() - 1);
    for (let col = minCol; col <= maxCol; col++) {
      if (f.laserColumns.has(col)) continue;
      f.laserColumns.add(col);
      for (let row = GROUND_ROW; row < ROWS; row++) clearCellForLaser(col, row);
    }
  }

  function updatePlaneFinale(f) {
    if (!currentLevel || !player) return;
    const progress = clamp(f.time / 2.6, 0, 1);
    f.planeX = camX - 180 + progress * (VIEW_W + 360);
    f.planeY = camY + 55;
    if (f.time >= PLANE_DROP_AT && !f.bomb) {
      const pp = playerPixel();
      f.bomb = {
        x: f.planeX,
        startX: f.planeX,
        targetX: pp.x,
        startY: f.planeY + 18,
        targetY: pp.y - 6,
        y: f.planeY + 18,
      };
    }
    if (f.bomb) {
      const p = clamp((f.time - PLANE_DROP_AT) / (PLANE_IMPACT_AT - PLANE_DROP_AT), 0, 1);
      f.bomb.x = f.bomb.startX + (f.bomb.targetX - f.bomb.startX) * p;
      f.bomb.y = f.bomb.startY + (f.bomb.targetY - f.bomb.startY) * p;
    }
    if (!f.impact && f.time >= PLANE_IMPACT_AT) {
      f.impact = true;
      planeBombDamage();
      if (state !== 'playing' && state !== 'fuse') return;
    }
    if (f.time >= PLANE_EVENT_TIME) f.done = true;
  }

  function planeBombDamage() {
    if (!currentLevel || !player) return;
    const pp = playerPixel();
    for (let i = 0; i < 7; i++) {
      spawnExplosion(camX + ((i + 0.5) / 7) * VIEW_W, camY + VIEW_H * 0.72, i);
    }
    spawnExplosion(pp.x, pp.y - 4, 7);
    flash = Math.max(flash, 1);
    if (!reduceMotion) shake = Math.max(shake, 16);
    sfx.carExplosion();
    health = Math.max(0, health - PLANE_BOMB_DAMAGE);
    updateHUD();
    updateSidePanel();
    if (health > 0) {
      showToast(`Bomber hit — ${PLANE_BOMB_DAMAGE} damage across the whole map!`, 2600);
      return;
    }
    state = 'gameover';
    clearInputs();
    dom.fuseBanner.hidden = true;
    dom.fuseBanner.classList.remove('is-safe');
    commitBest();
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    sfx.fail();
    openGameOverOverlay('plane');
  }

  function triggerShipSelfDestruct() {
    if (!finalEvent || finalEvent.type !== 'ship' || finalEvent.selfDestructed) return;
    finalEvent.selfDestructed = true;
    finalEvent.laserActive = false;
    beginEnding(finalEvent);
  }

  function updateFinalEvent(dt) {
    const f = finalEvent;
    if (!f || !currentLevel || !player) return;
    f.time += dt;
    if (f.type === 'plane') {
      updatePlaneFinale(f);
      return;
    }
    if (f.type !== 'ship') return;

    const pp = playerPixel();
    const step = SHIP_LASER_SPEED * dt;
    if (pp.x > f.ship.x) f.ship.x = Math.min(pp.x, f.ship.x + step);
    else if (pp.x < f.ship.x) f.ship.x = Math.max(pp.x, f.ship.x - step);
    f.ship.y = camY + 80;

    if (f.moveIndex < 1 && f.time >= SHIP_MOVE1_AT) {
      f.moveIndex = 1;
      f.mechaSpawned = true;
      const sideCandidates = [player.cx - 28, player.cx + 28, player.cx - 40, player.cx + 40];
      const spawnRow = clamp(player.cy - 2, GROUND_ROW, ROWS - WALKER_SIZE);
      let spawnCol = null;
      for (const raw of sideCandidates) {
        const candidate = clamp(Math.round(raw), 0, Math.max(0, mapCols() - WALKER_SIZE));
        const overlapsPlayer = player.cx >= candidate && player.cx < candidate + WALKER_SIZE
          && player.cy >= spawnRow && player.cy < spawnRow + WALKER_SIZE;
        if (!overlapsPlayer) { spawnCol = candidate; break; }
      }
      spawnWalkerMecha(
        2,
        spawnCol === null ? player.cx + 28 : spawnCol,
        spawnRow
      );
      showToast('Ship move 1 — Mark II walker deployed!', 2300);
    }
    if (f.moveIndex < 2 && f.time >= SHIP_MOVE2_AT) {
      f.moveIndex = 2;
      f.laserActive = true;
      f.laserTimer = SHIP_LASER_SECONDS;
      f.laserColumns = new Set();
      f.laserDamageCarry = 0;
      showToast('Ship move 2 — giant laser online!', 2300);
    }
    if (f.moveIndex < 3 && f.time >= SHIP_MOVE3_AT) {
      f.moveIndex = 3;
      f.heliSpawned = true;
      spawnExtraHeli();
      showToast('Ship move 3 — a second police helicopter answers!', 2400);
    }
    if (f.moveIndex < 4 && f.time >= SHIP_MOVE4_AT) {
      f.moveIndex = 4;
      triggerShipSelfDestruct();
      return;
    }

    if (f.laserActive) {
      f.laserTimer -= dt;
      laserCarveBeam(f);
      if (Math.abs(pp.x - f.ship.x) <= SHIP_LASER_HALF_WIDTH) {
        f.laserDamageCarry += SHIP_LASER_DPS * dt;
        while (f.laserDamageCarry >= 1 && (state === 'playing' || state === 'fuse')) {
          f.laserDamageCarry -= 1;
          policeHit();
        }
      } else {
        f.laserDamageCarry = 0;
      }
      if (f.laserTimer <= 0) {
        f.laserActive = false;
        f.laserTimer = 0;
        f.laserColumns = new Set();
        f.laserDamageCarry = 0;
      }
    }
  }

  function setEndingUi(active) {
    if (dom.app) dom.app.classList.toggle('is-ending', active);
    if (dom.game) dom.game.classList.toggle('is-ending', active);
  }

  function beginEnding(source) {
    if (!currentLevel || !player) return;
    health = 1;
    commitBest();
    updateHUD();
    updateSidePanel();
    state = 'ending';
    ending = {
      time: 0,
      shipX: source && source.ship ? source.ship.x : playerPixel().x,
      shipY: source && source.ship ? source.ship.y : camY + 80,
    };
    clearInputs();
    hideOverlay();
    dom.fuseBanner.hidden = true;
    dom.fuseBanner.classList.remove('is-safe');
    dom.policeBanner.hidden = true;
    dom.toast.classList.remove('is-visible');
    window.clearTimeout(toastTimer);
    setEndingUi(true);
    syncTopbar();
    syncTouchControls();
    sfx.carExplosion();
  }

  function updateEnding(dt) {
    if (ending) ending.time += dt;
  }

  function endingPhase() {
    if (!ending) return null;
    const t = ending.time;
    if (t < ENDING_EXPLOSION_TIME) return 'explosion';
    if (t < ENDING_EXPLOSION_TIME + ENDING_BLACKOUT_TIME) return 'blackout';
    if (t < ENDING_EXPLOSION_TIME + ENDING_BLACKOUT_TIME + ENDING_JAIL_TIME) return 'jail';
    if (t < ENDING_EXPLOSION_TIME + ENDING_BLACKOUT_TIME + ENDING_JAIL_TIME + ENDING_ZOOM_TIME) return 'newspaper';
    if (t < ENDING_THE_END_TIME) return 'blackout2';
    return 'theend';
  }

  function startPoliceWave() {
    if (!policeArrived || policeFinalWaveActive) return;
    const limit = policeWaveLimit();
    policeWave++;
    if (policeWave >= limit) {
      policeFinalWaveActive = true;
      policeWaveTimer = 0;
      if (policeWaveLimit() === POLICE_WAVE_LIMIT_FINAL) startShipFinale();
      else startPlaneFinale();
      return;
    }
    policeWaveTimer = POLICE_WAVE_INTERVAL;
    makeCop(chooseCopSpawnColumn(policeWave), 0.35 + (policeWave % 3) * 0.1);
    const car = policeWave >= POLICE_CAR_FIRST_WAVE
      ? spawnPoliceCar(policeWave === SWAT_WAVE ? 'swat' : 'police')
      : null;
    sfx.police();
    const carText = car
      ? (car.kind === 'swat' ? ' A S.W.E.T. van is pulling up.' : ' A police car is pulling up.')
      : '';
    showToast(`Police wave ${policeWave} — ${policeUnits.length} officers.${carText}`, 2400);
  }

  function copAt(x, y, except) {
    return policeUnits.some((other) => other !== except && other.x === x && other.y === y);
  }

  function copNextStep(cop) {
    if (!player) return null;
    const dx = player.cx - cop.x;
    const dy = player.cy - cop.y;
    if (dx === 0 && dy === 0) return null;
    const horizontal = dx !== 0
      ? { x: cop.x + Math.sign(dx), y: cop.y, horizontal: true }
      : null;
    const vertical = dy !== 0
      ? { x: cop.x, y: cop.y + Math.sign(dy), horizontal: false }
      : null;
    const ordered = Math.abs(dx) >= Math.abs(dy)
      ? [horizontal, vertical]
      : [vertical, horizontal];
    for (const option of ordered) {
      if (!option) continue;
      const { x: nx, y: ny } = option;
      if (!isUnderground(nx, ny)) continue;
      if (nx === player.cx && ny === player.cy) continue;
      if (copAt(nx, ny, cop)) continue;
      // Cops cannot tunnel through pressurised water pipes; those are the
      // player's hazard to trigger.
      if (pipeAtCell(nx, ny)) continue;
      return option;
    }
    return null;
  }

  function copStep(cop) {
    const next = copNextStep(cop);
    if (!next) return false;
    const { x: nx, y: ny } = next;
    const wasDug = currentLevel.dug[ny][nx];
    if (!wasDug) {
      currentLevel.dug[ny][nx] = true;
      if (currentLevel.tiles[ny][nx] === 'rock') {
        currentLevel.tiles[ny][nx] = 'dirt';
        if (currentLevel.rockHp) currentLevel.rockHp[ny][nx] = 0;
      }
      invalidateTerrain(nx, ny);
    }
    cop.x = nx;
    cop.y = ny;
    cop.moveTimer = wasDug ? COP_WALK_TIME : COP_DIG_TIME;
    return true;
  }

  function copHasSight(cop) {
    if (!player) return false;
    const dx = player.cx - cop.x;
    const dy = player.cy - cop.y;
    if (dx !== 0 && dy !== 0) return false;
    const dist = Math.abs(dx) + Math.abs(dy);
    if (dist < 1 || dist > COP_SIGHT_RANGE) return false;
    const stepX = Math.sign(dx);
    const stepY = Math.sign(dy);
    for (let i = 1; i < dist; i++) {
      if (!currentLevel.dug[cop.y + stepY * i][cop.x + stepX * i]) return false;
    }
    return true;
  }

  function spawnPoliceShot(originX, originY) {
    if (!player) return;
    const pp = playerPixel();
    policeShots.push({
      x1: originX,
      y1: originY,
      x2: pp.x,
      y2: pp.y - 4,
      life: 0.16,
      maxLife: 0.16,
    });
  }

  function spawnHeliMissShot(originX, originY) {
    if (!player) return;
    const pp = playerPixel();
    const side = Math.random() < 0.5 ? -1 : 1;
    const spread = 24 + Math.random() * 48;
    policeShots.push({
      x1: originX,
      y1: originY,
      x2: pp.x + side * spread,
      y2: pp.y + 10 + Math.random() * 8,
      life: 0.12,
      maxLife: 0.12,
    });
  }

  function firePoliceShot(originX, originY) {
    spawnPoliceShot(originX, originY);
    sfx.gunshot();
    policeHit();
  }

  function fireHeliRound(unit, originX, originY) {
    if (!unit) return;
    unit.shotsFired++;
    unit.muzzleFlash = 0.07;
    if (Math.random() < HELI_HIT_CHANCE) {
      unit.hits++;
      spawnPoliceShot(originX, originY);
      policeHit();
    } else {
      unit.misses++;
      spawnHeliMissShot(originX, originY);
    }
    sfx.gunshot();
  }

  function policeHit() {
    if (!currentLevel || (state !== 'playing' && state !== 'fuse')) return;
    // The wave-20 ship finale is a scripted ending: bullets and the laser can
    // hurt the player, but cannot end the run before the self-destruct. That
    // self-destruct is what drops the player to exactly 1 HP.
    const healthFloor = finalEvent && policeFinalWaveActive && finalEvent.type === 'ship' ? 1 : 0;
    health = Math.max(healthFloor, health - BULLET_DAMAGE);
    if (policeHurtFxCooldown <= 0) {
      const pp = playerPixel();
      addFloater(`SHOT!  −${BULLET_DAMAGE} health`, pp.x, pp.y - 36, '#b9d8ff', 16, 1.0);
      if (!reduceMotion) shake = Math.max(shake, 5);
      sfx.hurt();
      policeHurtFxCooldown = POLICE_HIT_FEEDBACK_COOLDOWN;
    }
    updateHUD();
    updateSidePanel();
    if (health <= 0) {
      state = 'gameover';
      clearInputs();
      dom.fuseBanner.hidden = true;
      dom.fuseBanner.classList.remove('is-safe');
      commitBest();
      updateHUD();
      updateSidePanel();
      refreshStanding();
      syncTouchControls();
      sfx.fail();
      openGameOverOverlay('police');
    }
  }

  function detonateCopCharge(cop) {
    const dir = cop.plantDir;
    const row = cop.y;
    let cleared = 0;
    for (let i = 1; i <= COP_CHARGE_REACH; i++) {
      const x = cop.x + dir * i;
      if (!isUnderground(x, row)) break;
      if (currentLevel.tiles[row][x] === 'pipe') break;
      currentLevel.dug[row][x] = true;
      if (currentLevel.tiles[row][x] === 'rock') {
        currentLevel.tiles[row][x] = 'dirt';
        if (currentLevel.rockHp) currentLevel.rockHp[row][x] = 0;
      }
      currentLevel.items[row][x] = null;
      invalidateTerrain(x, row);
      cleared++;
    }
    cop.plantTimer = 0;
    cop.plantDir = 0;
    cop.chargeCooldown = COP_CHARGE_COOLDOWN;
    cop.sight = false;
    cop.sightTime = 0;
    cop.firing = false;
    if (cleared > 0) {
      cop.blasts++;
      const centerX = cellPX(cop.x + dir * Math.ceil(cleared / 2));
      const centerY = cellPX(row);
      particles.push({
        type: 'ring',
        x: centerX,
        y: centerY,
        startR: 8,
        r: 8,
        maxR: 68,
        life: 0.34,
        maxLife: 0.34,
        rot: 0,
        vr: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
      });
      for (let i = 0; i < 3; i++) {
        particles.push({
          type: 'fire',
          x: centerX + (Math.random() - 0.5) * 28,
          y: centerY + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 40,
          vy: -18 - Math.random() * 55,
          gravity: -20,
          drag: 1.4,
          life: 0.26 + Math.random() * 0.18,
          maxLife: 0.44,
          size: 16 + Math.random() * 16,
          rot: 0,
          vr: 0,
        });
      }
      for (let i = 0; i < cleared; i += 3) {
        const bx = cop.x + dir * (i + 1);
        dirtBurst(cellPX(bx), centerY, 3);
      }
      smokeBurst(centerX, centerY, 6, true);
      sparkBurst(centerX, centerY, '#ffd166', 14);
      if (!reduceMotion) {
        shake = Math.max(shake, 8);
        flash = Math.max(flash, 0.08);
      }
      sfx.copBlast();
      addFloater('CHARGE BLAST', centerX, centerY - 28, '#ffd166', 13, 0.9);
    }
  }

  function officerSpeedBuff() {
    return heli ? HELI_OFFICER_SPEED_BUFF : 1;
  }

  function updateCops(dt) {
    for (const cop of policeUnits) {
      if (cop.stun > 0) cop.stun = Math.max(0, cop.stun - dt);
    }
    if (policeStunTimer > 0) {
      for (const cop of policeUnits) {
        cop.sight = false;
        cop.sightTime = 0;
        cop.firing = false;
      }
      return;
    }
    const speed = officerSpeedBuff();
    for (const cop of policeUnits) {
      if (cop.stun > 0) {
        cop.sight = false;
        cop.sightTime = 0;
        cop.firing = false;
        continue;
      }
      cop.chargeCooldown = Math.max(0, cop.chargeCooldown - dt);
      cop.shootTimer -= dt;
      if (cop.plantTimer > 0) {
        if (cop.shootTimer < 0) cop.shootTimer = 0;
        cop.plantTimer = Math.max(0, cop.plantTimer - dt);
        cop.sight = false;
        cop.sightTime = 0;
        cop.firing = false;
        if (cop.plantTimer <= 0) detonateCopCharge(cop);
        continue;
      }
      const sight = copHasSight(cop);
      cop.sight = sight;
      if (sight) {
        cop.sightTime += dt;
        cop.firing = true;
        const aimDelay = cop.aimDelay || COP_SHOT_DELAY;
        const fireInterval = cop.fireInterval || COP_SHOT_INTERVAL;
        if (cop.sightTime >= aimDelay) {
          // Carry the leftover timer so rapid SWAT fire stays at its intended
          // shots-per-second even when the frame time is not an exact multiple
          // of the 0.125-second interval.
          let shots = 0;
          while (cop.shootTimer <= 0 && shots < 4) {
            cop.shootTimer += fireInterval;
            cop.shotsFired++;
            firePoliceShot(cellPX(cop.x), cellPX(cop.y) - 4);
            shots++;
            if (state !== 'playing' && state !== 'fuse') break;
          }
        } else if (cop.shootTimer < 0) {
          cop.shootTimer = 0;
        }
      } else {
        cop.firing = false;
        cop.sightTime = 0;
        if (cop.shootTimer < 0) cop.shootTimer = 0;
        cop.moveTimer -= dt * speed;
        if (cop.moveTimer <= 0) {
          const next = copNextStep(cop);
          if (next && next.horizontal && !cop.swat && !currentLevel.dug[next.y][next.x] && cop.chargeCooldown <= 0) {
            cop.plantTimer = COP_CHARGE_FUSE;
            cop.plantDir = Math.sign(next.x - cop.x) || 1;
            cop.sight = false;
            continue;
          }
          if (!copStep(cop)) cop.moveTimer = 0.2;
        }
      }
    }
  }

  function heliHasSight(unit = heli) {
    if (!unit || !player || !currentLevel) return false;
    const pp = playerPixel();
    const targetX = pp.x;
    const targetY = pp.y - 4;
    const originX = unit.x;
    const originY = unit.y;
    const distance = Math.hypot(targetX - originX, targetY - originY);
    if (distance < 1) return true;
    // Sample the straight line at two-pixel intervals. Out-of-map sky cells are
    // open; any undug underground cell blocks the shot.
    const steps = Math.max(1, Math.ceil(distance / 2));
    const dx = (targetX - originX) / steps;
    const dy = (targetY - originY) / steps;
    const cols = mapCols();
    for (let i = 1; i <= steps; i++) {
      const x = Math.floor((originX + dx * i) / TILE);
      const y = Math.floor((originY + dy * i) / TILE);
      if (y < 0 || y >= ROWS || x < 0 || x >= cols) continue;
      if (y >= GROUND_ROW && !currentLevel.dug[y][x]) return false;
    }
    return true;
  }

  function heliGunAim(hover = 0, visible = true, unit = heli) {
    if (!unit || !player) {
      return { angle: HELI_GUN_REST_ANGLE, pivotX: 0, pivotY: 0, muzzleX: 0, muzzleY: 0 };
    }
    const pivotX = unit.x + HELI_GUN_PIVOT_X;
    const pivotY = unit.y + hover + HELI_GUN_PIVOT_Y;
    let angle = HELI_GUN_REST_ANGLE;
    if (visible) {
      const pp = playerPixel();
      const dx = pivotX - pp.x;
      const dy = (pp.y - 4) - pivotY;
      if (dx > 0.001) {
        angle = clamp(Math.atan2(Math.max(0, dy), dx), HELI_GUN_MIN_ANGLE, HELI_GUN_MAX_ANGLE);
      }
    }
    return {
      angle,
      pivotX,
      pivotY,
      muzzleX: pivotX - Math.cos(angle) * HELI_GUN_LENGTH,
      muzzleY: pivotY + Math.sin(angle) * HELI_GUN_LENGTH,
    };
  }

  function updateHeliUnit(unit, dt) {
    if (!unit || !player) return;
    const targetX = cellPX(player.cx) + HELI_OFFSET_X + (unit.offsetX || 0);
    unit.x += (targetX - unit.x) * (1 - Math.exp(-dt * HELI_FOLLOW_RATE));
    const hasSight = heliHasSight(unit);
    const aim = heliGunAim(0, hasSight, unit);
    unit.gunAngle = aim.angle;
    const armed = unit.armed !== undefined ? unit.armed : policeWave >= 2;
    if (armed) {
      unit.gunDeploy = Math.min(1, unit.gunDeploy + dt / HELI_GUN_DEPLOY_TIME);
    } else {
      unit.gunDeploy = 0;
    }
    const ready = armed && unit.gunDeploy >= 1;
    if (ready && hasSight) {
      unit.spinup = Math.min(1, unit.spinup + dt / HELI_GUN_SPINUP_TIME);
    } else {
      unit.spinup = 0;
    }
    const revved = ready && hasSight && unit.spinup >= 1;
    const idleSpin = armed ? HELI_GUN_IDLE_SPIN : 0;
    unit.spin = (unit.spin + dt * (idleSpin + (HELI_GUN_MAX_SPIN - idleSpin) * unit.spinup)) % (Math.PI * 2);
    unit.muzzleFlash = Math.max(0, unit.muzzleFlash - dt);
    if (revved) {
      unit.shotTimer -= dt;
      let fired = 0;
      while (unit.shotTimer <= 0 && fired < 8) {
        unit.shotTimer += HELI_SHOT_INTERVAL;
        fireHeliRound(unit, aim.muzzleX, aim.muzzleY);
        fired++;
      }
    } else {
      unit.shotTimer = Math.max(0, unit.shotTimer - dt);
    }
  }

  function updateHeli(dt) {
    if (heli) updateHeliUnit(heli, dt);
    for (const unit of extraHelis) updateHeliUnit(unit, dt);
  }

  function spawnExtraHeli() {
    if (!player) return null;
    const extra = {
      x: cellPX(player.cx) + HELI_OFFSET_X + 150,
      y: 50,
      offsetX: 150,
      shotTimer: 0,
      shotsFired: 0,
      hits: 0,
      misses: 0,
      gunAngle: HELI_GUN_REST_ANGLE,
      gunDeploy: 1,
      spinup: 0,
      spin: Math.random() * Math.PI * 2,
      muzzleFlash: 0,
      armed: true,
      phase: 1.7 + extraHelis.length * 1.3,
    };
    extraHelis.push(extra);
    return extra;
  }

  function explodePoliceCar(car) {
    if (car.exploded) return;
    car.exploded = true;
    const px = car.x;
    const py = car.y - 10;
    spawnExplosion(px, py, 0);
    smokeBurst(px, py, 5);
    sfx.carExplosion();
    if (!reduceMotion) {
      shake = Math.max(shake, 10);
      flash = Math.max(flash, 0.16);
    }
    policeStunTimer = Math.max(policeStunTimer, POLICE_CAR_STUN_TIME);
    if (car.kind === 'swat') {
      car.hp = 0;
      addFloater('S.W.E.T. VAN DOWN!', px, py - 38, '#d7e9ff', 16, 1.2);
      showToast('S.W.E.T. van destroyed — all officers stunned for 2 seconds!', 2500);
    } else {
      addFloater('CAR DOWN!', px, py - 38, '#ffe08a', 15, 1.1);
      showToast('Police car exploded — all officers stunned for 2 seconds!', 2300);
    }
  }

  function updatePoliceCars(dt) {
    if (!currentLevel || !policeCars.length) return;
    for (const car of policeCars) {
      if (car.exploded) continue;
      if (car.arriving) {
        // Keep the stop point at the player's current 10-block-ahead column,
        // even if the player moves or digs while the vehicle is on its way in.
        const col = chooseCarParkingColumn();
        car.col = col;
        car.targetX = cellPX(col);
        const dx = car.targetX - car.x;
        const step = car.speed * dt;
        if (Math.abs(dx) <= step) {
          car.x = car.targetX;
          car.arriving = false;
          if (car.kind === 'swat') summonSwatSquad(car);
        } else {
          car.x += Math.sign(dx) * step;
        }
        continue;
      }
      const supportRow = Math.floor((car.y + 0.0001) / TILE);
      const supported = supportRow < ROWS && !currentLevel.dug[supportRow][car.col];
      if (supported) {
        car.vy = 0;
        // The SWAT van deploys its four officers once on arrival; it does not
        // keep summoning regular patrol officers like a parked patrol car.
        if (car.kind !== 'swat') {
          car.summonTimer -= dt;
          if (car.summonTimer <= 0) {
            car.summonTimer += POLICE_CAR_SUMMON_INTERVAL;
            summonCopFromCar(car);
          }
        }
        continue;
      }
      car.vy += CAR_FALL_ACCEL * dt;
      car.y += car.vy * dt;
      const landingRow = Math.floor((car.y + 0.0001) / TILE);
      if (landingRow < ROWS && !currentLevel.dug[landingRow][car.col] && car.y >= landingRow * TILE) {
        car.y = landingRow * TILE;
        car.vy = 0;
      }
      if (car.y - car.baseY >= CAR_FALL_EXPLODE_DISTANCE) explodePoliceCar(car);
    }
    policeCars = policeCars.filter((car) => !car.exploded);
  }

  function updatePoliceShots(dt) {
    for (const shot of policeShots) shot.life -= dt;
    policeShots = policeShots.filter((shot) => shot.life > 0);
  }

  function policeResponseRate() {
    let rate = 1;
    if (currentLevel && currentLevel.cameras && currentLevel.cameras.some((cam) => !cam.destroyed)) {
      rate *= CAMERA_POLICE_TIMER_RATE;
    }
    return rate;
  }

  function updatePolice(dt) {
    if (policeHurtFxCooldown > 0) policeHurtFxCooldown = Math.max(0, policeHurtFxCooldown - dt);
    if (policeStunTimer > 0) policeStunTimer = Math.max(0, policeStunTimer - dt);
    if (!policeCalled) return;
    if (!policeArrived) {
      policeTimer = Math.max(0, policeTimer - dt * policeResponseRate());
      if (policeTimer <= 0) {
        policeTimer = 0;
        arrivePolice();
      }
    } else {
      if (!policeFinalWaveActive) {
        policeWaveTimer = Math.max(0, policeWaveTimer - dt);
        if (policeWaveTimer <= 0) startPoliceWave();
      }
      updatePoliceCars(dt);
      updateCops(dt);
      updateHeli(dt);
      updateMechaUnits(dt);
      if (policeFinalWaveActive) updateFinalEvent(dt);
      if (state !== 'playing' && state !== 'fuse') return;
    }
    updatePoliceShots(dt);
  }

  function drawCameraZones() {
    if (!currentLevel || !currentLevel.cameras || !currentLevel.cameras.length) return;
    const topRow = GROUND_ROW;
    const bottomRow = Math.min(ROWS - 1, GROUND_ROW + CAMERA_SCAN_DEPTH - 1);
    const viewLeft = camX - TILE;
    const viewRight = camX + VIEW_W + TILE;
    const viewTop = camY - TILE;
    const viewBottom = camY + VIEW_H + TILE;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 205, 64, 0.13)';
    ctx.strokeStyle = 'rgba(255, 225, 112, 0.27)';
    ctx.lineWidth = 1;
    for (const cam of currentLevel.cameras) {
      if (cam.destroyed) continue;
      const leftCol = Math.max(0, cam.col - CAMERA_SCAN_RADIUS);
      const rightCol = Math.min(mapCols() - 1, cam.col + CAMERA_SCAN_RADIUS);
      for (let row = topRow; row <= bottomRow; row++) {
        const y = row * TILE;
        if (y + TILE < viewTop || y > viewBottom) continue;
        for (let col = leftCol; col <= rightCol; col++) {
          const x = col * TILE;
          if (x + TILE < viewLeft || x > viewRight) continue;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        }
      }
    }
    ctx.restore();
  }

  function drawSensorZones() {
    if (!currentLevel || !currentLevel.sensors || !currentLevel.sensors.length) return;
    const viewLeft = camX - TILE;
    const viewRight = camX + VIEW_W + TILE;
    const viewTop = camY - TILE;
    const viewBottom = camY + VIEW_H + TILE;
    const drawBand = (sensor, radius, topRow, bottomRow) => {
      const leftCol = Math.max(0, sensor.col - radius);
      const rightCol = Math.min(mapCols() - 1, sensor.col + radius);
      for (let row = topRow; row <= bottomRow; row++) {
        const y = row * TILE;
        if (y + TILE < viewTop || y > viewBottom) continue;
        for (let col = leftCol; col <= rightCol; col++) {
          const x = col * TILE;
          if (x + TILE < viewLeft || x > viewRight) continue;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
        }
      }
    };
    ctx.save();
    ctx.lineWidth = 1;
    for (const sensor of currentLevel.sensors) {
      if (sensor.destroyed) continue;
      // Secondary suspicion halo (rows 9-17, radius 6).
      ctx.fillStyle = 'rgba(255, 205, 64, 0.085)';
      ctx.strokeStyle = 'rgba(255, 225, 112, 0.2)';
      drawBand(sensor, SENSOR_SUSPICION_RADIUS, SENSOR_START_ROW, SENSOR_SUSPICION_END_ROW);
      // Inner pulse lane (rows 20-33, radius 8): brighter and four small blocks smaller.
      ctx.fillStyle = 'rgba(255, 205, 64, 0.17)';
      ctx.strokeStyle = 'rgba(255, 225, 112, 0.42)';
      drawBand(sensor, SENSOR_PULSE_RADIUS, SENSOR_PULSE_START_ROW, SENSOR_PULSE_END_ROW);
    }
    ctx.restore();
  }

  function drawSensors(t) {
    if (!currentLevel || !currentLevel.sensors) return;
    const left = camX - 60;
    const right = camX + VIEW_W + 60;
    for (const sensor of currentLevel.sensors) {
      const px = cellPX(sensor.col);
      const py = cellPX(sensor.row);
      if (px < left || px > right || py < camY - 60 || py > camY + VIEW_H + 60) continue;
      ctx.save();
      if (sensor.destroyed) {
        // Broken plate and cracked lens: the lower-half watch zone is gone.
        fillRoundRect(ctx, px - 14, py - 14, 28, 28, 8, 'rgba(20, 30, 36, 0.92)');
        ctx.strokeStyle = 'rgba(88, 118, 126, 0.8)';
        ctx.lineWidth = 1.4;
        roundRectPath(ctx, px - 14, py - 14, 28, 28, 8);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(167, 204, 210, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px - 10, py - 8);
        ctx.lineTo(px - 2, py);
        ctx.lineTo(px - 8, py + 9);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + 8, py - 10);
        ctx.lineTo(px + 2, py - 2);
        ctx.lineTo(px + 10, py + 6);
        ctx.stroke();
        ctx.fillStyle = 'rgba(106, 140, 148, 0.6)';
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      const pulse = 0.5 + 0.5 * Math.sin(t * 3.8 + sensor.col * 0.4 + sensor.row * 0.7);
      const pulseSlow = sensorPulsesPlayer(sensor);
      const suspicion = clamp(sensor.suspicion || 0, 0, 1);

      // Expanding yellow pulses stay inside the inner pulse lane.
      const pulseW = (SENSOR_PULSE_RADIUS * 2 + 1) * TILE;
      const pulseH = (SENSOR_PULSE_END_ROW - SENSOR_PULSE_START_ROW + 1) * TILE;
      const maxPulseRadius = Math.hypot(pulseW / 2, pulseH / 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect((sensor.col - SENSOR_PULSE_RADIUS) * TILE, SENSOR_PULSE_START_ROW * TILE, pulseW, pulseH);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.55 + i / 3 + sensor.col * 0.07 + sensor.row * 0.11) % 1;
        const radius = 14 + phase * maxPulseRadius;
        ctx.strokeStyle = pulseSlow
          ? `rgba(255, 235, 150, ${0.38 * (1 - phase) + 0.08})`
          : `rgba(255, 205, 64, ${0.2 * (1 - phase)})`;
        ctx.lineWidth = pulseSlow ? 2.1 : 1.3;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(px, py, 2, px, py, 30 + pulse * 5);
      glow.addColorStop(0, `rgba(98, 226, 246, ${0.18 + pulse * 0.08})`);
      glow.addColorStop(0.55, 'rgba(66, 188, 214, 0.08)');
      glow.addColorStop(1, 'rgba(66, 188, 214, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Low profile plate set into the soil.
      fillRoundRect(ctx, px - 15, py - 15, 30, 30, 8, '#10232c');
      ctx.strokeStyle = 'rgba(8, 17, 22, 0.95)';
      ctx.lineWidth = 1.8;
      roundRectPath(ctx, px - 15, py - 15, 30, 30, 8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(141, 226, 239, 0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 10.5 + pulse * 1.6, 0, Math.PI * 2);
      ctx.stroke();
      // Four small sensor studs.
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + i * Math.PI / 2;
        ctx.fillStyle = 'rgba(189, 237, 247, 0.55)';
        ctx.beginPath();
        ctx.arc(px + Math.cos(a) * 10.5, py + Math.sin(a) * 10.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lens.
      ctx.fillStyle = '#071217';
      ctx.beginPath();
      ctx.arc(px, py, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(121, 239, 255, ${0.55 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(250, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(px - 1.2, py - 1.2, 1.05, 0, Math.PI * 2);
      ctx.fill();

      // Suspicion meter above the sensor: 2 seconds to fill, drains 10%/s.
      const barW = 36;
      const barH = 5;
      const bx = px - barW / 2;
      const by = py - 34;
      fillRoundRect(ctx, bx - 1, by - 1, barW + 2, barH + 2, 4, 'rgba(15, 10, 7, 0.78)');
      fillRoundRect(ctx, bx, by, barW, barH, 2.5, 'rgba(255, 255, 255, 0.14)');
      if (suspicion > 0) {
        fillRoundRect(ctx, bx, by, barW * suspicion, barH, 2.5, suspicion >= 1 ? '#ff5a3d' : '#ffb347');
      }
      if (suspicion >= 1) {
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 9);
        ctx.fillStyle = '#ffd9b8';
        ctx.beginPath();
        ctx.arc(px, by - 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  function drawCameras(t) {
    if (!currentLevel || !currentLevel.cameras) return;
    const left = camX - 60;
    const right = camX + VIEW_W + 60;
    const pp = playerPixel();
    for (const cam of currentLevel.cameras) {
      const px = cellPX(cam.col);
      if (px < left || px > right) continue;
      const baseY = SKY_H + 2;

      if (cam.destroyed) {
        // Snapped post and cracked housing: the watch zone is gone.
        ctx.save();
        ctx.fillStyle = '#7a6d5d';
        ctx.beginPath();
        ctx.ellipse(px, baseY, 8, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4f463c';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px + 7, baseY - 8);
        ctx.stroke();
        ctx.save();
        ctx.translate(px + 8, baseY - 10);
        ctx.rotate(0.8);
        fillRoundRect(ctx, -5, -4, 12, 8, 3, '#b9b1a4');
        ctx.strokeStyle = '#3a3027';
        ctx.lineWidth = 1.1;
        roundRectPath(ctx, -5, -4, 12, 8, 3);
        ctx.stroke();
        ctx.restore();
        ctx.restore();
        continue;
      }

      if (cam.scanning && (state === 'playing' || state === 'fuse')) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 152, 74, 0.3)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.moveTo(px, baseY - 21);
        ctx.lineTo(pp.x, pp.y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      // Post and base plate.
      ctx.fillStyle = '#4f463c';
      ctx.fillRect(px - 2.5, baseY - 15, 5, 15);
      ctx.fillStyle = '#7a6d5d';
      ctx.beginPath();
      ctx.ellipse(px, baseY, 8, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Camera housing and lens.
      fillRoundRect(ctx, px - 9, baseY - 29, 18, 12, 4, '#d9d1c4');
      ctx.strokeStyle = '#3a3027';
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, px - 9, baseY - 29, 18, 12, 4);
      ctx.stroke();
      ctx.fillStyle = '#3a3027';
      ctx.fillRect(px - 4, baseY - 19, 8, 3);
      ctx.fillStyle = cam.scanning ? '#ff9a5b' : '#f0b060';
      ctx.beginPath();
      ctx.arc(px, baseY - 16, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cam.scanning ? '#fff4d8' : 'rgba(255, 244, 216, 0.45)';
      ctx.beginPath();
      ctx.arc(px, baseY - 16, 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Detection bar above the camera.
      const barW = 36;
      const barH = 5;
      const bx = px - barW / 2;
      const by = baseY - 46;
      fillRoundRect(ctx, bx - 1, by - 1, barW + 2, barH + 2, 4, 'rgba(15, 10, 7, 0.78)');
      fillRoundRect(ctx, bx, by, barW, barH, 2.5, 'rgba(255, 255, 255, 0.14)');
      if (cam.progress > 0) {
        fillRoundRect(ctx, bx, by, barW * Math.min(1, cam.progress), barH, 2.5, cam.progress >= 1 || policeCalled ? '#ff5a3d' : '#ffb347');
      }
      // Alert blink on a full bar.
      if (cam.progress >= 1) {
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t * 9);
        ctx.fillStyle = '#ffd9b8';
        ctx.beginPath();
        ctx.arc(px, by - 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
  }

  function drawHeliMinigun(deploy, gun, unit = heli) {
    const d = clamp(deploy, 0, 1);
    const length = HELI_GUN_LENGTH * d;
    ctx.save();
    ctx.translate(HELI_GUN_PIVOT_X, HELI_GUN_PIVOT_Y);

    // The chin bay. At wave 1 it is closed; the gun assembly slides out from
    // this mount once the helicopter arms on wave 2.
    fillRoundRect(ctx, -4.8, -3.7, 11.6, 7.4, 2.6, '#142035');
    ctx.strokeStyle = '#0b1321';
    ctx.lineWidth = 1;
    roundRectPath(ctx, -4.8, -3.7, 11.6, 7.4, 2.6);
    ctx.stroke();
    if (d <= 0) {
      fillRoundRect(ctx, -3.4, -2.5, 8.8, 5, 1.8, '#1c2b45');
      ctx.fillStyle = 'rgba(190, 210, 240, 0.22)';
      ctx.fillRect(-2.4, -1.6, 6.8, 0.85);
      ctx.restore();
      return;
    }

    ctx.rotate(-gun.angle);
    const barrels = [];
    for (let i = 0; i < HELI_GUN_BARRELS; i++) {
      const phase = (unit ? unit.spin : 0) + i * (Math.PI * 2 / HELI_GUN_BARRELS);
      barrels.push({ y: Math.sin(phase) * 2.05, depth: Math.cos(phase) });
    }
    barrels.sort((a, b) => a.depth - b.depth);

    const barrelWidth = Math.max(0.6, length - 5.0);
    // Central shaft, visible between the revolving barrels.
    fillRoundRect(ctx, -length, -0.5, barrelWidth, 1.0, 0.5, '#4a5462');
    for (const barrel of barrels) {
      const shade = barrel.depth > 0.35
        ? '#b8c2cf'
        : barrel.depth > -0.35
          ? '#818c9c'
          : '#4e5968';
      fillRoundRect(ctx, -length, barrel.y - 0.65, barrelWidth, 1.3, 0.65, shade);
      if (barrel.depth > 0.2) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.fillRect(-length + 2, barrel.y - 0.48, Math.max(0, barrelWidth - 4), 0.32);
      }
    }

    if (length > 5) {
      // Two support clamps, then the muzzle bracket and its rotating muzzles.
      for (const rx of [-length * 0.82, -length * 0.5]) {
        fillRoundRect(ctx, rx - 0.9, -3.2, 1.8, 6.4, 0.9, '#303843');
        ctx.strokeStyle = '#111821';
        ctx.lineWidth = 0.8;
        roundRectPath(ctx, rx - 0.9, -3.2, 1.8, 6.4, 0.9);
        ctx.stroke();
        ctx.fillStyle = 'rgba(226, 235, 248, 0.28)';
        ctx.fillRect(rx - 0.35, -2.85, 0.55, 5.7);
      }
      fillRoundRect(ctx, -length - 1.5, -3.4, 2.2, 6.8, 0.9, '#3b444f');
      ctx.strokeStyle = '#121922';
      ctx.lineWidth = 0.9;
      roundRectPath(ctx, -length - 1.5, -3.4, 2.2, 6.8, 0.9);
      ctx.stroke();
      ctx.fillStyle = '#121922';
      for (const barrel of barrels) {
        ctx.beginPath();
        ctx.arc(-length - 0.9, barrel.y, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rotor housing / motor at the mounting end.
    fillRoundRect(ctx, -13.2, -4.8, 13.2, 9.6, 2.8, '#4b5461');
    ctx.strokeStyle = '#141b24';
    ctx.lineWidth = 1.15;
    roundRectPath(ctx, -13.2, -4.8, 13.2, 9.6, 2.8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(228, 237, 250, 0.2)';
    ctx.fillRect(-12.2, -4.1, 11.2, 1.1);
    ctx.fillStyle = 'rgba(7, 12, 20, 0.45)';
    ctx.fillRect(-9.6, -3.9, 1, 7.8);
    ctx.fillStyle = '#2c343f';
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#151c26';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(226, 235, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(-0.8, -1.2, 1.35, 0, Math.PI * 2);
    ctx.fill();

    if (unit && unit.muzzleFlash > 0) {
      const k = clamp(unit.muzzleFlash / 0.07, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(-length - 4.6, 0);
      ctx.fillStyle = `rgba(255, 219, 130, ${0.85 * k})`;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-2, -5.2 * k);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-2, 5.2 * k);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 2.8 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHelicopterUnit(t, unit, index = 0) {
    if (!unit || !player) return;
    const pp = playerPixel();
    const hover = Math.sin(t * 2.4 + (unit.phase || 0)) * 2.2;
    const hasSight = heliHasSight(unit);
    const gun = heliGunAim(hover, hasSight, unit);
    ctx.save();
    ctx.translate(unit.x, unit.y + hover);

    // Searchlight wash on the top row while the player is surfaced.
    if (player.cy <= GROUND_ROW) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beam = ctx.createLinearGradient(0, 10, 0, pp.y);
      beam.addColorStop(0, 'rgba(255, 238, 176, 0.16)');
      beam.addColorStop(1, 'rgba(255, 238, 176, 0.015)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(5, 10);
      ctx.lineTo(pp.x - unit.x + 26, pp.y);
      ctx.lineTo(pp.x - unit.x - 12, pp.y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Tail boom and fin.
    ctx.strokeStyle = '#222c42';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(17, 0);
    ctx.lineTo(41, -4);
    ctx.stroke();
    ctx.fillStyle = '#222c42';
    ctx.beginPath();
    ctx.moveTo(39, -4);
    ctx.lineTo(45, -16);
    ctx.lineTo(34, -7);
    ctx.closePath();
    ctx.fill();

    // Skids.
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 13);
    ctx.lineTo(14, 13);
    ctx.moveTo(-8, 8);
    ctx.lineTo(-8, 13);
    ctx.moveTo(9, 8);
    ctx.lineTo(9, 13);
    ctx.stroke();

    // Body.
    fillRoundRect(ctx, -19, -10, 36, 19, 10, '#3b4c6e');
    ctx.strokeStyle = '#141d31';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -19, -10, 36, 19, 10);
    ctx.stroke();
    ctx.fillStyle = '#f2f5fc';
    ctx.fillRect(-15, 2, 28, 3.6);
    ctx.fillStyle = '#263f76';
    ctx.fillRect(-15, 5.6, 28, 1.8);
    // Cockpit glass.
    ctx.fillStyle = '#9dcfff';
    ctx.beginPath();
    ctx.moveTo(9, -6);
    ctx.lineTo(17, -3);
    ctx.lineTo(15, 2);
    ctx.lineTo(6, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 30, 50, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Top mast and spinning blades.
    ctx.fillStyle = '#1b263c';
    ctx.fillRect(-2.5, -16, 5, 7);
    const blade = Math.cos(t * 24) * 23;
    ctx.strokeStyle = 'rgba(228, 238, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-blade, -17);
    ctx.lineTo(blade, -17);
    ctx.stroke();
    ctx.fillStyle = 'rgba(228, 238, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, -17, 23, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail rotor.
    const tailBlade = Math.sin(t * 21) * 5.5;
    ctx.strokeStyle = 'rgba(228, 238, 255, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(41, -5);
    ctx.lineTo(41 + tailBlade, -5 + tailBlade * 0.8);
    ctx.stroke();

    // Retractable chin gatling. The bay is closed on wave 1, then the
    // six-barrel assembly extends outward after the helicopter arms.
    drawHeliMinigun(unit.gunDeploy || 0, gun, unit);

    // Label.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = `800 6px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(index > 0 ? `POLICE ${index + 1}` : 'POLICE', -3, -3);
    ctx.restore();
  }

  function drawHelicopter(t) {
    if (heli) drawHelicopterUnit(t, heli, 0);
    for (let i = 0; i < extraHelis.length; i++) drawHelicopterUnit(t, extraHelis[i], i + 1);
  }

  function drawSwatCop(cop, t) {
    const px = cellPX(cop.x);
    const py = cellPX(cop.y) + 4;
    const face = player && player.cx < cop.x ? -1 : 1;
    const bob = Math.sin(t * 3 + cop.id * 1.7) * 0.4;
    ctx.save();
    ctx.translate(px, py);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 11.5, 11.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Armored legs and boots.
    ctx.fillStyle = '#111a27';
    ctx.fillRect(-5.8, 2.6, 4.7, 8.8);
    ctx.fillRect(1.1, 2.6, 4.7, 8.8);
    ctx.fillStyle = '#070c13';
    ctx.fillRect(-6.8, 10.4, 6.2, 2.8);
    ctx.fillRect(0.8, 10.4, 6.2, 2.8);
    ctx.fillStyle = '#32455d';
    ctx.fillRect(-5.6, 5.5, 4.3, 1.7);
    ctx.fillRect(1.3, 5.5, 4.3, 1.7);

    // Heavy vest and shoulder armor.
    const vest = ctx.createLinearGradient(-9, -9, 9, 7);
    vest.addColorStop(0, '#2d3d52');
    vest.addColorStop(0.55, '#172433');
    vest.addColorStop(1, '#0c131d');
    fillRoundRect(ctx, -8.5, -8.8 + bob, 17, 12.6, 4, vest);
    ctx.strokeStyle = '#060b12';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -8.5, -8.8 + bob, 17, 12.6, 4);
    ctx.stroke();
    fillRoundRect(ctx, -11.5, -6.6 + bob, 5.2, 8.3, 2.5, '#1b2a3c');
    fillRoundRect(ctx, 6.3, -6.6 + bob, 5.2, 8.3, 2.5, '#1b2a3c');
    ctx.fillStyle = '#0b131e';
    ctx.fillRect(-8.5, 1.9 + bob, 17, 2.4);
    ctx.fillStyle = '#e7bd5d';
    ctx.font = `900 3.7px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SWAT', 0, -3.2 + bob);
    ctx.fillStyle = 'rgba(183, 224, 255, 0.72)';
    ctx.fillRect(-5.5, -7.8 + bob, 3, 1.5);

    // Helmeted head with goggles.
    ctx.fillStyle = '#d9a07b';
    ctx.strokeStyle = '#2d1b12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -13.4 + bob, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const helm = ctx.createLinearGradient(-7, -21, 7, -12);
    helm.addColorStop(0, '#34485f');
    helm.addColorStop(1, '#0c141e');
    ctx.fillStyle = helm;
    ctx.beginPath();
    ctx.arc(0, -15.3 + bob, 6.4, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(6.4, -14.3 + bob);
    ctx.lineTo(-6.4, -14.3 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#050a10';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#0a1018';
    fillRoundRect(ctx, -5.2, -14.8 + bob, 10.4, 3.1, 1.4, '#0a1018');
    ctx.fillStyle = 'rgba(122, 206, 255, 0.78)';
    ctx.fillRect(-4.3, -14.3 + bob, 3.6, 1.2);
    ctx.fillRect(0.8, -14.3 + bob, 3.6, 1.2);
    ctx.fillStyle = '#182534';
    ctx.fillRect(-6.1, -17.2 + bob, 12.2, 2.1);
    ctx.fillStyle = '#a67c58';
    ctx.fillRect(-2.8, -11.4 + bob, 5.6, 2);
    ctx.fillStyle = '#4f2f27';
    ctx.fillRect(-2.2, -9.9 + bob, 4.4, 1.1);

    // Rifle when the officer has a firing line.
    if (cop.sight) {
      ctx.save();
      ctx.scale(face, 1);
      ctx.fillStyle = '#080d13';
      fillRoundRect(ctx, 3, -4.2 + bob, 21, 3.1, 1.2, '#080d13');
      ctx.strokeStyle = '#05090e';
      ctx.lineWidth = 1;
      roundRectPath(ctx, 3, -4.2 + bob, 21, 3.1, 1.2);
      ctx.stroke();
      ctx.fillStyle = '#33485f';
      ctx.fillRect(8.2, -5.7 + bob, 8.2, 1.5);
      ctx.fillStyle = '#0b1119';
      ctx.fillRect(3.5, -2.7 + bob, 4.2, 3.1);
      ctx.fillStyle = '#536c84';
      ctx.fillRect(21, -4.7 + bob, 4.4, 1.3);
      ctx.restore();
    }

    if (policeStunTimer > 0 || cop.stun > 0) {
      ctx.save();
      ctx.fillStyle = '#ffe36e';
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + cop.id + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 8, -27 + Math.sin(a) * 3, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (cop.hp < cop.maxHp) {
      const ratio = clamp(cop.hp / cop.maxHp, 0, 1);
      fillRoundRect(ctx, -13, -34, 26, 4.4, 2, 'rgba(7, 12, 20, 0.86)');
      fillRoundRect(ctx, -11.4, -32.6, 22.8 * ratio, 2, 1, '#ff5d45');
    }
    ctx.restore();
  }

  function drawCop(cop, t) {
    if (cop.swat) {
      drawSwatCop(cop, t);
      return;
    }
    const px = cellPX(cop.x);
    const py = cellPX(cop.y) + 4;
    const face = player && player.cx < cop.x ? -1 : 1;
    const bob = Math.sin(t * 3 + cop.id * 1.7) * 0.5;
    ctx.save();
    ctx.translate(px, py);

    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 11.5, 11, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs and boots.
    ctx.fillStyle = '#18243b';
    ctx.fillRect(-5.4, 3, 4.3, 8.3);
    ctx.fillRect(1.1, 3, 4.3, 8.3);
    ctx.fillStyle = '#0d1422';
    ctx.fillRect(-6.4, 10.4, 5.8, 2.6);
    ctx.fillRect(0.6, 10.4, 5.8, 2.6);

    // Torso.
    const torso = ctx.createLinearGradient(-8, -7, 8, 6);
    torso.addColorStop(0, '#3c63b7');
    torso.addColorStop(1, '#203f87');
    fillRoundRect(ctx, -7.6, -7.2 + bob, 15.2, 11, 4, torso);
    ctx.strokeStyle = '#0f1a32';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, -7.6, -7.2 + bob, 15.2, 11, 4);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(-7.6, -7.2 + bob, 15.2, 1.3);
    ctx.fillStyle = '#0f1a32';
    ctx.fillRect(-7.6, 1.4 + bob, 15.2, 2.1);
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath();
    ctx.arc(-3.3, -3.4 + bob, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Head and face.
    ctx.fillStyle = '#e5b18b';
    ctx.strokeStyle = '#2e1c12';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -11.4 + bob, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2b1a11';
    ctx.beginPath();
    ctx.arc(-2, -11.2 + bob, 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(2, -11.2 + bob, 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Cap.
    ctx.fillStyle = '#15294e';
    fillRoundRect(ctx, -6.3, -18.6 + bob, 12.6, 5.2, 2.2, '#15294e');
    ctx.beginPath();
    if (face > 0) {
      ctx.moveTo(4.2, -14.2 + bob);
      ctx.lineTo(10.2, -14.2 + bob);
      ctx.lineTo(8.2, -12.5 + bob);
      ctx.lineTo(4.2, -12.5 + bob);
    } else {
      ctx.moveTo(-4.2, -14.2 + bob);
      ctx.lineTo(-10.2, -14.2 + bob);
      ctx.lineTo(-8.2, -12.5 + bob);
      ctx.lineTo(-4.2, -12.5 + bob);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd36a';
    ctx.beginPath();
    ctx.arc(0, -15.8 + bob, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Dizzy stars while a car blast or shovel has the officer stunned.
    if (policeStunTimer > 0 || cop.stun > 0) {
      ctx.save();
      ctx.fillStyle = '#ffe36e';
      for (let i = 0; i < 3; i++) {
        const a = t * 6 + cop.id + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 8, -26 + Math.sin(a) * 3, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Service pistol when aiming.
    if (cop.sight) {
      ctx.strokeStyle = '#172033';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(face * 4.5, -3.6 + bob);
      ctx.lineTo(face * 12.5, -4.6 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#4d5f7f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(face * 4.5, -3.6 + bob);
      ctx.lineTo(face * 12.5, -4.6 + bob);
      ctx.stroke();
    }

    // Planted demolition charge, fuse sparking while it waits to blow.
    if (cop.plantTimer > 0) {
      const dir = cop.plantDir || face;
      const blink = Math.sin(t * 42 + cop.id) > 0;
      ctx.save();
      ctx.translate(dir * 16, 2);
      ctx.fillStyle = '#2a1608';
      ctx.fillRect(-6, -7, 12, 14);
      ctx.fillStyle = '#c3412d';
      ctx.fillRect(-5, -6, 10, 12);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(-5, -2.5, 10, 2.2);
      ctx.strokeStyle = blink ? '#ffe08a' : '#ff7a4a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(0, -13);
      ctx.stroke();
      ctx.fillStyle = blink ? '#fff2a8' : '#ff9a52';
      ctx.beginPath();
      ctx.arc(0, -14, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const copMaxHp = cop.maxHp || COP_MAX_HEALTH;
    if (cop.hp < copMaxHp) {
      const ratio = clamp(cop.hp / copMaxHp, 0, 1);
      fillRoundRect(ctx, -12, -32, 24, 4.2, 2, 'rgba(7, 12, 20, 0.82)');
      fillRoundRect(ctx, -10.6, -30.8, 21.2 * ratio, 1.9, 0.95, '#ff5d45');
    }
    ctx.restore();
  }

  function drawSwatVan(car, t) {
    if (!car || car.exploded) return;
    if (car.x < camX - 100 || car.x > camX + VIEW_W + 100) return;
    const blink = Math.floor(t * 7) % 2;
    const maxHp = car.maxHp || SWAT_VAN_HP;
    const hp = car.hp === null || car.hp === undefined ? maxHp : car.hp;
    const ratio = clamp(hp / maxHp, 0, 1);
    ctx.save();
    ctx.translate(car.x, car.y);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 42, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boxy armored van.
    const body = ctx.createLinearGradient(0, -44, 0, -3);
    body.addColorStop(0, '#34475f');
    body.addColorStop(0.42, '#1c2c3f');
    body.addColorStop(1, '#0e1825');
    fillRoundRect(ctx, -43, -40, 86, 37, 7, body);
    ctx.strokeStyle = '#060c14';
    ctx.lineWidth = 2;
    roundRectPath(ctx, -43, -40, 86, 37, 7);
    ctx.stroke();
    ctx.fillStyle = 'rgba(112, 160, 210, 0.18)';
    ctx.fillRect(-40, -37, 80, 3);

    // Sliding side door and armor seam.
    ctx.strokeStyle = 'rgba(6, 12, 20, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(17, -34);
    ctx.lineTo(17, -4);
    ctx.stroke();
    ctx.fillStyle = '#0a111b';
    ctx.beginPath();
    ctx.arc(13, -14, 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Big S.W.E.T. side marking.
    fillRoundRect(ctx, -38, -28, 68, 22, 4, '#e4edf6');
    ctx.strokeStyle = '#0a1421';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, -38, -28, 68, 22, 4);
    ctx.stroke();
    ctx.fillStyle = '#0a1728';
    ctx.font = `900 17px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S.W.E.T.', -4, -16.5);
    ctx.fillStyle = '#e2b54b';
    ctx.fillRect(-30, -9.5, 52, 1.8);
    ctx.fillStyle = 'rgba(127, 192, 255, 0.75)';
    ctx.fillRect(-39, -7, 78, 2.1);

    // Windshield and headlights.
    ctx.fillStyle = '#9cd4f4';
    ctx.beginPath();
    ctx.moveTo(33, -31);
    ctx.lineTo(41, -31);
    ctx.lineTo(45, -12);
    ctx.lineTo(31, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd77a';
    ctx.beginPath();
    ctx.arc(42, -7, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Roof lightbar.
    ctx.fillStyle = '#0b131e';
    ctx.fillRect(-15, -46, 30, 3.6);
    ctx.fillStyle = blink === 0 ? '#ff5544' : '#77201a';
    ctx.fillRect(-14, -45.4, 13, 2.6);
    ctx.fillStyle = blink === 0 ? '#1d4ea4' : '#74c8ff';
    ctx.fillRect(1, -45.4, 13, 2.6);

    // Wheels.
    for (const wx of [-27, 27]) {
      ctx.fillStyle = '#070c13';
      ctx.beginPath();
      ctx.arc(wx, -3, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4f5d70';
      ctx.beginPath();
      ctx.arc(wx, -3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 15-HP van bar above the lightbar.
    fillRoundRect(ctx, -30, -61, 60, 6.6, 3, 'rgba(5, 10, 17, 0.88)');
    fillRoundRect(ctx, -28.4, -59.6, 56.8 * ratio, 3.8, 1.9, ratio > 0.35 ? '#78d7ff' : '#ff6254');
    ctx.fillStyle = '#d5e7f8';
    ctx.font = `800 6px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`S.W.E.T. VAN ${Math.ceil(hp)}/${maxHp}`, 0, -68);
    ctx.restore();
  }

  function drawPoliceCar(car, t) {
    if (!car || car.exploded) return;
    if (car.kind === 'swat') {
      drawSwatVan(car, t);
      return;
    }
    if (car.x < camX - 80 || car.x > camX + VIEW_W + 80) return;
    const blink = Math.floor(t * 7) % 2;
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    const body = ctx.createLinearGradient(0, -22, 0, -4);
    body.addColorStop(0, '#4b7ee0');
    body.addColorStop(1, '#1f418f');
    fillRoundRect(ctx, -28, -21, 56, 17, 6, body);
    ctx.strokeStyle = '#12203d';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -28, -21, 56, 17, 6);
    ctx.stroke();
    ctx.fillStyle = '#f2f5fc';
    ctx.fillRect(-26, -13.5, 52, 3.2);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-25, -6.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(25, -6.5, 2.1, 0, Math.PI * 2);
    ctx.fill();

    fillRoundRect(ctx, -15, -31, 30, 13, 5, '#355ba8');
    ctx.strokeStyle = '#12203d';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, -15, -31, 30, 13, 5);
    ctx.stroke();
    ctx.fillStyle = '#9dcfff';
    ctx.beginPath();
    ctx.moveTo(-12, -20);
    ctx.lineTo(-9, -28);
    ctx.lineTo(-2, -28);
    ctx.lineTo(-2, -20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(3, -20);
    ctx.lineTo(3, -28);
    ctx.lineTo(9, -28);
    ctx.lineTo(12, -20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 26, 48, 0.85)';
    ctx.fillRect(-9, -20, 17, 2.4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.font = `800 6px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', 0, -9.5);

    // Siren bar.
    ctx.fillStyle = '#172033';
    ctx.fillRect(-10, -35.5, 20, 3.4);
    ctx.fillStyle = blink === 0 ? '#ff5544' : '#7c1d17';
    ctx.fillRect(-9, -35, 9, 2.4);
    ctx.fillStyle = blink === 0 ? '#1d3c8f' : '#6cc2ff';
    ctx.fillRect(0, -35, 9, 2.4);

    // Wheels.
    for (const wx of [-17, 17]) {
      ctx.fillStyle = '#0d1422';
      ctx.beginPath();
      ctx.arc(wx, -5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4b566b';
      ctx.beginPath();
      ctx.arc(wx, -5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayerShots() {
    for (const shot of playerShots) {
      const k = clamp(shot.life / shot.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = k;
      // Bright yellow hitscan beam: a soft outer glow, then a hot core.
      ctx.strokeStyle = 'rgba(255, 216, 64, 0.4)';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(shot.x1, shot.y1);
      ctx.lineTo(shot.x2, shot.y2);
      ctx.stroke();
      ctx.strokeStyle = SMG_TRACER_COLOR;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(shot.x1, shot.y1);
      ctx.lineTo(shot.x2, shot.y2);
      ctx.stroke();
      ctx.fillStyle = '#fffbd0';
      ctx.beginPath();
      ctx.arc(shot.x1, shot.y1, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWalkerMecha(mech, t) {
    if (!mech || !mech.alive) return;
    const cx = cellPX(mech.x + mech.size / 2);
    const cy = cellPX(mech.y + mech.size / 2);
    const face = player && player.cx < mech.x + mech.size / 2 ? -1 : 1;
    const bob = Math.sin(t * 4.2 + mech.id * 1.4) * 1.2;
    const second = mech.mark >= 2;
    const armor = second ? '#5c7fa7' : '#5bb6cf';
    const armorDark = second ? '#293f5d' : '#2d6b86';
    const armorLight = second ? '#b7d5ea' : '#b5e6ef';
    const glow = second ? '#ff9a7a' : '#9be9ff';

    ctx.save();
    ctx.translate(cx, cy + bob);

    // Ground shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 33, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(face, 1);

    // Legs and feet: two-block-tall walker (80 px = 2 tiles).
    for (const lx of [-20, 8]) {
      fillRoundRect(ctx, lx, 2, 18, 29, 5, armorDark);
      ctx.strokeStyle = '#0a1b29';
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, lx, 2, 18, 29, 5);
      ctx.stroke();
      fillRoundRect(ctx, lx - 2, 26, 23, 12, 4, armor);
      roundRectPath(ctx, lx - 2, 26, 23, 12, 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(lx + 2, 6, 4, 18);
      ctx.fillStyle = '#122a3a';
      ctx.fillRect(lx + 3, 18, 12, 4);
    }

    // Hips and central torso.
    fillRoundRect(ctx, -24, -14, 48, 20, 6, armorDark);
    ctx.strokeStyle = '#091927';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -24, -14, 48, 20, 6);
    ctx.stroke();
    fillRoundRect(ctx, -29, -28, 58, 22, 8, armor);
    ctx.strokeStyle = '#091927';
    roundRectPath(ctx, -29, -28, 58, 22, 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(-24, -25, 45, 3);

    // Shoulder pods.
    for (const sx of [-35, 21]) {
      fillRoundRect(ctx, sx, -32, 17, 23, 5, armor);
      ctx.strokeStyle = '#081724';
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, sx, -32, 17, 23, 5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(sx + 3, -27, 11, 13);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx + 8.5, -21, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cockpit and glass.
    fillRoundRect(ctx, -14, -42, 28, 18, 6, armorDark);
    ctx.strokeStyle = '#071523';
    ctx.lineWidth = 2.2;
    roundRectPath(ctx, -14, -42, 28, 18, 6);
    ctx.stroke();
    ctx.fillStyle = '#0b2230';
    ctx.beginPath();
    ctx.moveTo(-10, -38);
    ctx.lineTo(10, -38);
    ctx.lineTo(8, -28);
    ctx.lineTo(-8, -28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = glow;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(-8, -36);
    ctx.lineTo(8, -36);
    ctx.lineTo(6, -32);
    ctx.lineTo(-6, -32);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // Tiny pilot silhouette.
    ctx.fillStyle = '#0c1a20';
    ctx.beginPath();
    ctx.arc(0, -33.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-2.5, -31, 5, 4);
    // Antenna.
    ctx.strokeStyle = '#718996';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(10, -42);
    ctx.lineTo(13, -50);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(13, -50.5, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Forward gun arm.
    fillRoundRect(ctx, 22, -21, 15, 14, 4, armorDark);
    ctx.strokeStyle = '#071523';
    ctx.lineWidth = 2;
    roundRectPath(ctx, 22, -21, 15, 14, 4);
    ctx.stroke();
    fillRoundRect(ctx, 32, -18, 21, 7, 3, '#273540');
    ctx.strokeStyle = '#07131b';
    ctx.lineWidth = 1.8;
    roundRectPath(ctx, 32, -18, 21, 7, 3);
    ctx.stroke();
    ctx.fillStyle = glow;
    ctx.fillRect(50, -17, 3, 5);
    fillRoundRect(ctx, 32, -10, 7, 11, 2, '#1d2b35');
    ctx.strokeStyle = '#061118';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, 32, -10, 7, 11, 2);
    ctx.stroke();

    // Muzzle flash.
    if (mech.muzzleFlash > 0) {
      const k = clamp(mech.muzzleFlash / 0.12, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 224, 145, ${0.9 * k})`;
      ctx.beginPath();
      ctx.moveTo(53, -14.5);
      ctx.lineTo(63 + k * 5, -18);
      ctx.lineTo(63 + k * 5, -11);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(55, -14.5, 4.5 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Mark label on the chest.
    ctx.fillStyle = 'rgba(4, 14, 19, 0.7)';
    ctx.beginPath();
    ctx.arc(-4, -2, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glow;
    ctx.font = `900 10px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(second ? 'II' : 'I', -4, -2);

    if (mech.hp < mech.maxHp) {
      const ratio = clamp(mech.hp / mech.maxHp, 0, 1);
      fillRoundRect(ctx, -31, -55, 62, 5, 2.5, 'rgba(6, 12, 18, 0.85)');
      fillRoundRect(ctx, -29, -53.8, 58 * ratio, 2.5, 1.25, glow);
    }
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(255, 247, 221, 0.82)';
    ctx.font = `800 8px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(second ? 'MARK II' : 'MARK I', cx, cy - 58);
    ctx.restore();
  }

  function drawMechaUnits(t) {
    for (const mech of mechaUnits) drawWalkerMecha(mech, t);
  }

  function drawPolice(t) {
    if (!policeCalled) return;
    if (heli) drawHelicopter(t);
    for (const car of policeCars) drawPoliceCar(car, t);

    if (!policeArrived) return;

    for (const cop of policeUnits) {
      if (cop.sight && player) {
        const pp = playerPixel();
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 90, 80, 0.36)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(cellPX(cop.x), cellPX(cop.y) - 4);
        ctx.lineTo(pp.x, pp.y - 4);
        ctx.stroke();
        ctx.restore();
      }
    }
    for (const cop of policeUnits) drawCop(cop, t);

    for (const shot of policeShots) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, shot.life / shot.maxLife);
      ctx.strokeStyle = '#ffe9b0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(shot.x1, shot.y1);
      ctx.lineTo(shot.x2, shot.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Update loop
  // -------------------------------------------------------------------------

  function update(dt) {
    if (state === 'menu' || state === 'paused') return;
    if (state === 'ending') {
      updateEnding(dt);
      return;
    }
    if (state === 'dungeon') {
      updateDungeon(dt);
      return;
    }
    if (state === 'dungeongameover') return;
    updateCamera(dt);
    updateEffects(dt);

    if (state === 'playing' || state === 'fuse') {
      updateMovement(dt);
      updateSmg(dt);
      updateHouseShovel(dt);
      updateCameras(dt);
      updateGroundSensors(dt);
      updatePolice(dt);
      refreshStanding();
      syncTouchControls();
    }

    if (state === 'fuse') {
      fuseTimer -= dt;
      fuseBeepTimer -= dt;
      if (fuseBeepTimer <= 0) {
        const progress = clamp(1 - fuseTimer / FUSE_TIME, 0, 1);
        sfx.fuseBeep(progress);
        fuseBeepTimer = 0.13 + 0.42 * clamp(fuseTimer / FUSE_TIME, 0, 1);
      }

      const pp = playerPixel();
      const safeNow = !isInDangerAt(pp.x, pp.y);
      if (safeNow !== fuseSafe) {
        fuseSafe = safeNow;
        updateFuseChip();
        if (safeNow) {
          sfx.safe();
          addFloater('SAFE!', pp.x, pp.y - 36, '#a4f3b3', 16, 0.95);
        }
      }

      if (fuseTimer <= 0) {
        fuseTimer = 0;
        detonate();
        return;
      }
    } else if (state === 'exploding') {
      explosionTimer += dt;
      if (explosionTimer >= EXPLOSION_DELAY) finishLevel();
    }
    updatePoliceHud();
  }

  function loop(now) {
    if (!lastFrame) lastFrame = now;
    const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;
    if (state !== 'paused') visualTime += dt;
    update(dt);
    draw(visualTime);
    window.requestAnimationFrame(loop);
  }

  // -------------------------------------------------------------------------
  // Debug helpers (?debug=1) used by the automated smoke test
  // -------------------------------------------------------------------------

  function debugTeleport(x, y) {
    if (!currentLevel || !isUnderground(x, y) || currentLevel.tiles[y][x] === 'rock') return false;
    if (pipeAtCell(x, y)) return false;
    if (state !== 'playing' && state !== 'fuse') return false;
    clearInputs();
    if (player.moving) {
      player.moving = false;
      player.t = 0;
      player.digStep = false;
      player.pipeHit = null;
      player.rockHit = null;
    }
    if (!currentLevel.dug[y][x]) {
      currentLevel.dug[y][x] = true;
      dugCount++;
      const item = currentLevel.items[y][x];
      if (item) collectItem(x, y, item);
      invalidateTerrain(x, y);
    }
    player.cx = x;
    player.cy = y;
    player.from = { x, y };
    player.to = { x, y };
    player.t = 0;
    player.moving = false;
    player.digStep = false;
    player.pipeHit = null;
    player.rockHit = null;
    snapCamera();
    refreshStanding();
    updateHUD();
    updateSidePanel();
    syncTouchControls();
    return true;
  }

  function debugDig(x, y) {
    if (!currentLevel || !isUnderground(x, y)) return false;
    if (currentLevel.tiles[y][x] === 'rock') {
      hitRock(x, y);
      return true;
    }
    const pipe = pipeAtCell(x, y);
    if (pipe) {
      handlePipeHit(pipe);
      return true;
    }
    if (!currentLevel.dug[y][x]) {
      currentLevel.dug[y][x] = true;
      noteBlocksMined(1);
      invalidateTerrain(x, y);
    }
    breakGroundSensorAt(x, y);
    return true;
  }

  function createDebugApi() {
    return {
      snapshot() {
        return {
          state,
          level: currentLevel ? currentLevel.number : 0,
          levelProgress: {
            highestUnlocked: highestUnlockedLevel,
            selectable: LEVEL_SELECT_COUNT,
          },
          cols: mapCols(),
          rows: ROWS,
          worldW: mapWidth(),
          worldH: H,
          timings: {
            tileSize: TILE,
            gridCols: COLS,
            gridRows: ROWS,
            groundRow: GROUND_ROW,
            playerWidthBlocks: PLAYER_WIDTH_BLOCKS,
            playerHeightBlocks: PLAYER_HEIGHT_BLOCKS,
            playerSpriteWidthPx: 26.8 * PLAYER_SCALE_X,
            playerSpriteHeightPx: 36 * PLAYER_SCALE_Y,
            targetSize: TARGET_SIZE,
            walk: WALK_TIME,
            dig: DIG_TIME,
            copDig: COP_DIG_TIME,
            copWalk: COP_WALK_TIME,
            copShot: COP_SHOT_INTERVAL,
            heliShot: HELI_SHOT_INTERVAL,
            heliShotsPerSecond: HELI_SHOTS_PER_SECOND,
            heliHitChance: HELI_HIT_CHANCE,
            copChargeReach: COP_CHARGE_REACH,
            copChargeFuse: COP_CHARGE_FUSE,
            copChargeCooldown: COP_CHARGE_COOLDOWN,
            carSummonInterval: POLICE_CAR_SUMMON_INTERVAL,
            carStopDistance: CAR_STOP_DISTANCE,
            heliGunDeploy: HELI_GUN_DEPLOY_TIME,
            heliGunSpinup: HELI_GUN_SPINUP_TIME,
            goldCoinValue: GOLD_COIN_VALUE,
            diamondCoinValue: DIAMOND_COIN_VALUE,
            demolitionCoinBonus: DEMOLITION_COIN_BONUS,
            cameraPoliceTimerRate: CAMERA_POLICE_TIMER_RATE,
            policeDelay: POLICE_DELAY,
            policeWaveInterval: POLICE_WAVE_INTERVAL,
            copMaxHealth: COP_MAX_HEALTH,
            swatWave: SWAT_WAVE,
            swatOfficerCount: SWAT_OFFICER_COUNT,
            swatOfficerHp: SWAT_OFFICER_HP,
            swatOfficerDps: SWAT_OFFICER_DPS,
            swatShotInterval: SWAT_SHOT_INTERVAL,
            swatVanHp: SWAT_VAN_HP,
            smgCooldown: SMG_COOLDOWN,
            smgDamage: SMG_DAMAGE,
            smgMagSize: SMG_MAG_SIZE,
            smgReloadBlocks: SMG_RELOAD_BLOCKS,
            houseShovelRange: HOUSE_SHOVEL_RANGE,
            houseShovelDiagonalBlocks: HOUSE_SHOVEL_DIAGONAL_BLOCKS,
            houseShovelHalfAngleDeg: 10,
            houseShovelWedgeDeg: 20,
            houseShovelCooldown: HOUSE_SHOVEL_COOLDOWN,
            houseShovelDamage: HOUSE_SHOVEL_DAMAGE,
            houseShovelStun: HOUSE_SHOVEL_STUN,
            houseShovelDigDepth: HOUSE_SHOVEL_DIG_DEPTH,
            pipeHitsToBreak: PIPE_HITS_TO_BREAK,
            rockMiningTicks: ROCK_MINING_TICKS,
            dirtyWaterBlocks: DIRTY_WATER_BLOCKS,
            dirtyWaterSlowFactor: DIRTY_WATER_SLOW_FACTOR,
            cameraScanRadius: CAMERA_SCAN_RADIUS,
            cameraScanDepth: CAMERA_SCAN_DEPTH,
            cameraScanEndRow: GROUND_ROW + CAMERA_SCAN_DEPTH - 1,
            sensorScanStartRow: SENSOR_START_ROW,
            sensorScanRadius: CAMERA_SCAN_RADIUS,
            sensorSuspicionRadius: SENSOR_SUSPICION_RADIUS,
            sensorSuspicionEndRow: SENSOR_SUSPICION_END_ROW,
            sensorPulseRadius: SENSOR_PULSE_RADIUS,
            sensorPulseStartRow: SENSOR_PULSE_START_ROW,
            sensorPulseEndRow: SENSOR_PULSE_END_ROW,
            sensorPulseSlowFactor: SENSOR_PULSE_SLOW_FACTOR,
            sensorSuspicionSeconds: SENSOR_SUSPICION_SECONDS,
            sensorSuspicionDrainRate: SENSOR_SUSPICION_DRAIN_RATE,
            backwardBlocks: BACKWARD_BLOCKS,
            startCol: START_COL,
            backwardDoorX: BACKWARD_DOOR_X,
            backwardDoorY: BACKWARD_DOOR_Y,
            doorMinLevel: DOOR_MIN_LEVEL,
            doorSize: DOOR_SIZE,
            doorBottomLayers: DOOR_BOTTOM_LAYERS,
            doorHouseClearance: DOOR_HOUSE_CLEARANCE,
            dungeonHealth: DUNGEON_HEALTH,
            dungeonShovelRange: DUNGEON_SHOVEL_RANGE,
            dungeonShovelHalfAngleDeg: 7.5,
            dungeonShovelCooldown: DUNGEON_SHOVEL_COOLDOWN,
            dungeonShovelDamage: DUNGEON_SHOVEL_DAMAGE,
            dungeonShovelStun: DUNGEON_SHOVEL_STUN,
            dungeonSmgCooldown: DUNGEON_SMG_COOLDOWN,
            dungeonSmgDamage: DUNGEON_SMG_DAMAGE,
            dungeonSmgMag: DUNGEON_SMG_MAG,
            dungeonSmgReload: DUNGEON_SMG_RELOAD,
            dungeonCopCount: DUNGEON_COP_COUNT,
            dungeonCopHp: DUNGEON_COP_HP,
            dungeonRoomCount: DUNGEON_ROOM_DEFS.length,
            dungeonDoorY: DUNGEON_DOOR_Y,
            dungeonMechaHp: DUNGEON_MECHA_HP,
            dungeonMechaRadius: DUNGEON_MECHA_RADIUS,
            dungeonMechaHeight: DUNGEON_MECHA_HEIGHT,
            dungeonMechaFireInterval: DUNGEON_MECHA_FIRE_INTERVAL,
            dungeonMechaExplosionDamage: DUNGEON_MECHA_EXPLOSION_DAMAGE,
            dungeonMechaExplosionRadius: DUNGEON_MECHA_EXPLOSION_RADIUS,
            dungeonMechaExplosionDelay: DUNGEON_MECHA_EXPLOSION_DELAY,
            policeFinalLevel: POLICE_FINAL_LEVEL,
            policeWaveLimitDefault: POLICE_WAVE_LIMIT_DEFAULT,
            policeWaveLimitFinal: POLICE_WAVE_LIMIT_FINAL,
            planeBombDamage: PLANE_BOMB_DAMAGE,
            planeImpactAt: PLANE_IMPACT_AT,
            shipLaserSeconds: SHIP_LASER_SECONDS,
            shipLaserDps: SHIP_LASER_DPS,
            shipLaserSpeed: SHIP_LASER_SPEED,
            shipLaserHalfWidth: SHIP_LASER_HALF_WIDTH,
            shipMoveTimes: [SHIP_MOVE1_AT, SHIP_MOVE2_AT, SHIP_MOVE3_AT, SHIP_MOVE4_AT],
            walkerSize: WALKER_SIZE,
            walkerMark1Hp: WALKER_MARK1_HP,
            walkerMark2Hp: WALKER_MARK2_HP,
            walkerMark1FireInterval: WALKER_MARK1_FIRE_INTERVAL,
            walkerMark2FireInterval: WALKER_MARK2_FIRE_INTERVAL,
            walkerMoveInterval: WALKER_MOVE_INTERVAL,
            endingTimes: {
              explosion: ENDING_EXPLOSION_TIME,
              blackout: ENDING_BLACKOUT_TIME,
              jail: ENDING_JAIL_TIME,
              zoom: ENDING_ZOOM_TIME,
              blackout2: ENDING_BLACKOUT2_TIME,
              theEnd: ENDING_THE_END_TIME,
            },
            heliOfficerSpeedBuff: HELI_OFFICER_SPEED_BUFF,
          },
          houseCenterX: currentLevel && currentLevel.meta ? currentLevel.meta.midX : null,
          houseLeft: currentLevel ? currentLevel.houseLeft : null,
          houseRight: currentLevel ? currentLevel.houseRight : null,
          name: currentLevel ? currentLevel.name : '',
          player: player ? {
            cx: player.cx,
            cy: player.cy,
            moving: player.moving,
            facing: player.facing,
            pipeHit: !!player.pipeHit,
            rockHit: player.rockHit ? { x: player.rockHit.x, y: player.rockHit.y } : null,
          } : null,
          targets: currentLevel ? currentLevel.targets.map((t) => ({ x: t.x, y: t.y, size: t.size || 1, planted: t.planted })) : [],
          planted: plantedCount,
          score,
          best,
          health,
          coins,
          pendingCoins: pendingLootCoins(),
          goldCollected,
          gemsCollected,
          fuseTimer,
          fuseSafe,
          explosionTimer,
          itemsCollected,
          totalItems: currentLevel ? currentLevel.totalItems : 0,
          houseDestroyed: currentLevel ? currentLevel.houseDestroyed : false,
          housesDemolished,
          overlayOpen: !dom.overlay.hidden,
          overlayKind: dom.overlay.dataset.kind || null,
          ability: selectedAbilityId,
          arsenal: {
            smgUnlocked,
            selected: selectedAbilityId,
            items: ABILITIES.map((ability) => ({ id: ability.id, name: ability.name, unlocked: isAbilityUnlocked(ability) })),
          },
          smg: {
            unlocked: smgUnlocked,
            active: smgActive,
            cooldown: smgCooldown,
            held: smgHeld,
            aim: smgAim ? { x: smgAim.x, y: smgAim.y } : null,
            shots: smgShotsFired,
            tracers: playerShots.length,
            tracerColor: SMG_TRACER_COLOR,
            hitscan: true,
            ammo: smgAmmo,
            magSize: SMG_MAG_SIZE,
            minedSinceReload: smgMinedSinceReload,
            reloadBlocks: SMG_RELOAD_BLOCKS,
          },
          houseShovel: {
            held: houseShovelHeld,
            cooldown: houseShovelCooldown,
            swing: houseShovelSwing,
            aim: houseShovelAim ? { x: houseShovelAim.x, y: houseShovelAim.y } : null,
            angleDeg: houseShovelAngle * 180 / Math.PI,
            range: HOUSE_SHOVEL_RANGE,
            diagonalBlocks: HOUSE_SHOVEL_DIAGONAL_BLOCKS,
            wedgeDeg: 20,
            digDepth: HOUSE_SHOVEL_DIG_DEPTH,
            stun: HOUSE_SHOVEL_STUN,
          },
          dirtyWater: {
            blocks: dirtyWaterBlocks,
            maxBlocks: DIRTY_WATER_BLOCKS,
            slowFactor: DIRTY_WATER_SLOW_FACTOR,
          },
          pipes: currentLevel && currentLevel.pipes
            ? currentLevel.pipes.map((pipe) => ({
              id: pipe.id,
              x: pipe.x,
              y: pipe.y,
              size: pipe.size,
              hp: pipe.hp,
              hits: pipe.hits,
              broken: pipe.broken,
            }))
            : [],
          sensors: currentLevel && currentLevel.sensors
            ? currentLevel.sensors.map((sensor) => ({
              col: sensor.col,
              row: sensor.row,
              destroyed: sensor.destroyed,
              seesPlayer: sensorSeesPlayer(sensor),
              pulsesPlayer: sensorPulsesPlayer(sensor),
              suspicion: sensor.suspicion || 0,
              coverageStartRow: SENSOR_START_ROW,
              coverageRadius: SENSOR_SUSPICION_RADIUS,
              suspicionStartRow: SENSOR_START_ROW,
              suspicionEndRow: SENSOR_SUSPICION_END_ROW,
              suspicionRadius: SENSOR_SUSPICION_RADIUS,
              pulseStartRow: SENSOR_PULSE_START_ROW,
              pulseEndRow: SENSOR_PULSE_END_ROW,
              pulseRadius: SENSOR_PULSE_RADIUS,
            }))
            : [],
          doors: currentLevel && currentLevel.doors
            ? currentLevel.doors.map((door) => ({
              x: door.x,
              y: door.y,
              size: door.size,
              entered: door.entered,
              revealed: Array.from({ length: door.size }, (_, dy) =>
                Array.from({ length: door.size }, (_, dx) => !!currentLevel.dug[door.y + dy][door.x + dx])
              ),
              cells: Array.from({ length: door.size }, (_, dy) =>
                Array.from({ length: door.size }, (_, dx) => ({
                  x: door.x + dx,
                  y: door.y + dy,
                  dug: !!currentLevel.dug[door.y + dy][door.x + dx],
                }))
              ),
            }))
            : [],
          dungeon: dungeon ? {
            weapon: dungeon.weapon,
            health: dungeon.health,
            maxHealth: dungeon.maxHealth,
            roomIndex: dungeon.roomIndex,
            roomCount: dungeon.rooms.length,
            roomName: dungeon.rooms[dungeon.roomIndex].name,
            doorOpen: dungeon.doorOpen,
            doorY: DUNGEON_DOOR_Y,
            rooms: dungeon.rooms.map((room) => ({ name: room.name, boss: !!room.boss, copsAlive: room.cops.filter((cop) => cop.alive).length })),
            player: {
              x: dungeon.player.x,
              y: dungeon.player.y,
              radius: dungeon.player.radius,
            },
            aim: dungeon.aim ? { x: dungeon.aim.x, y: dungeon.aim.y } : null,
            pointerHeld: dungeon.pointerHeld,
            attackCooldown: dungeon.attackCooldown,
            swingTimer: dungeon.swingTimer,
            smgAmmo: dungeon.smgAmmo,
            smgReload: dungeon.smgReload,
            copsAlive: dungeon.cops.filter((cop) => cop.alive).length,
            copsDown: dungeon.stats.copsDown,
            cops: dungeon.cops.map((cop) => ({
              id: cop.id,
              x: cop.x,
              y: cop.y,
              hp: cop.hp,
              maxHp: cop.maxHp,
              stun: cop.stun,
              alive: cop.alive,
            })),
            bullets: dungeon.bullets.length,
            mecha: {
              name: dungeon.mecha.name,
              x: dungeon.mecha.x,
              y: dungeon.mecha.y,
              hp: dungeon.mecha.hp,
              maxHp: dungeon.mecha.maxHp,
              radius: dungeon.mecha.radius,
              height: dungeon.mecha.height,
              active: dungeon.mecha.active,
              alive: dungeon.mecha.alive,
              aim8: dungeon.mecha.aim8,
              move8: dungeon.mecha.move8,
              moving: dungeon.mecha.moving,
              exploded: dungeon.mecha.exploded,
              explosionTimer: dungeon.mecha.explosionTimer,
              explosionAge: dungeon.mecha.explosionAge,
              fireInterval: DUNGEON_MECHA_FIRE_INTERVAL,
            },
            stats: { ...dungeon.stats },
          } : null,
          cameraSlow: playerUnderCameraWatch(),
          movementSlow: movementSlowFactor(),
          sensorPulseSlow: playerUnderSensorPulse(),
          sensorSuspicionMax: currentLevel && currentLevel.sensors
            ? Math.max(0, ...currentLevel.sensors.map((sensor) => sensor.suspicion || 0))
            : 0,
          sound: { enabled: sfx.enabled, active: sfx.activeCount, context: sfx.contextState },
          levelStartScore,
          dugCount,
          particleCount: particles.length,
          pieceCount: housePieces.length,
          camera: { x: camX, y: camY, zoom: ZOOM, viewW: VIEW_W, viewH: VIEW_H },
          cameras: currentLevel && currentLevel.cameras
            ? currentLevel.cameras.map((cam) => ({ col: cam.col, progress: cam.progress, scanning: cam.scanning, destroyed: cam.destroyed }))
            : [],
          police: {
            called: policeCalled,
            timer: policeTimer,
            arrived: policeArrived,
            wave: policeWave,
            waveLimit: policeWaveLimit(),
            finalWaveActive: policeFinalWaveActive,
            waveTimer: policeWaveTimer,
            finalEvent: finalEvent ? {
              type: finalEvent.type,
              time: finalEvent.time,
              moveIndex: finalEvent.moveIndex,
              ship: finalEvent.ship ? { x: finalEvent.ship.x, y: finalEvent.ship.y } : null,
              laserActive: !!finalEvent.laserActive,
              laserTimer: finalEvent.laserTimer || 0,
              laserColumns: finalEvent.laserColumns ? finalEvent.laserColumns.size : 0,
              mechaSpawned: !!finalEvent.mechaSpawned,
              heliSpawned: !!finalEvent.heliSpawned,
              selfDestructed: !!finalEvent.selfDestructed,
              planeX: finalEvent.planeX,
              planeY: finalEvent.planeY,
              bomb: finalEvent.bomb ? { x: finalEvent.bomb.x, y: finalEvent.bomb.y } : null,
              impact: !!finalEvent.impact,
              done: !!finalEvent.done,
            } : null,
            stunTimer: policeStunTimer,
            timerRate: policeResponseRate(),
            waveTimerRate: 1,
            officerSpeedBuff: officerSpeedBuff(),
            cops: policeUnits.map((cop) => ({
              id: cop.id,
              x: cop.x,
              y: cop.y,
              hp: cop.hp,
              maxHp: cop.maxHp,
              swat: !!cop.swat,
              fireInterval: cop.fireInterval,
              aimDelay: cop.aimDelay,
              moveTimer: cop.moveTimer,
              sight: cop.sight,
              firing: cop.firing,
              shots: cop.shotsFired,
              plantTimer: cop.plantTimer,
              plantDir: cop.plantDir,
              stun: cop.stun || 0,
              chargeCooldown: cop.chargeCooldown,
              blasts: cop.blasts,
            })),
            cars: policeCars.map((car) => ({
              id: car.id,
              kind: car.kind,
              hp: car.hp,
              maxHp: car.maxHp,
              swatSpawned: !!car.swatSpawned,
              x: car.x,
              y: car.y,
              targetX: car.targetX,
              col: car.col,
              arriving: car.arriving,
              vy: car.vy,
              fall: car.y - car.baseY,
              support: carParkingSupportIntact(car.col),
              summonTimer: car.summonTimer,
              summoned: car.summoned,
            })),
            swatOfficers: policeUnits.filter((cop) => cop.swat).length,
            heli: heli ? {
              x: heli.x,
              y: heli.y,
              hasSight: heliHasSight(),
              shots: heli.shotsFired,
              hits: heli.hits,
              misses: heli.misses,
              gunAngleDeg: heli.gunAngle * 180 / Math.PI,
              gunDeploy: heli.gunDeploy,
              spinup: heli.spinup,
              armed: policeWave >= 2,
              ready: policeWave >= 2 && heli.gunDeploy >= 1,
              revved: policeWave >= 2 && heli.gunDeploy >= 1 && heli.spinup >= 1 && heliHasSight(),
              shotTimer: heli.shotTimer,
              spin: heli.spin,
              muzzleFlash: heli.muzzleFlash,
            } : null,
            extraHelis: extraHelis.map((unit) => ({
              x: unit.x,
              y: unit.y,
              shots: unit.shotsFired,
              gunDeploy: unit.gunDeploy,
              spinup: unit.spinup,
              revved: unit.armed && unit.gunDeploy >= 1 && unit.spinup >= 1 && heliHasSight(unit),
            })),
            mechas: mechaUnits.map((mech) => ({
              id: mech.id,
              mark: mech.mark,
              x: mech.x,
              y: mech.y,
              hp: mech.hp,
              maxHp: mech.maxHp,
              mined: mech.mined,
              fireTimer: mech.fireTimer,
              alive: mech.alive,
            })),
            hurtFxCooldown: policeHurtFxCooldown,
          },
          ending: ending ? { time: ending.time, phase: endingPhase() } : null,
        };
      },
      start() {
        if (state === 'menu' || state === 'gameover') startNewRun();
      },
      next() {
        if (state === 'levelclear') advanceLevel();
      },
      teleport(x, y) {
        return debugTeleport(x, y);
      },
      plant() {
        tryPlant();
      },
      setFuse(seconds) {
        if (state === 'fuse' && Number.isFinite(Number(seconds))) fuseTimer = Math.max(0, Number(seconds));
      },
      setPoliceTimer(seconds) {
        if (policeCalled && !policeArrived && Number.isFinite(Number(seconds))) policeTimer = Math.max(0, Number(seconds));
      },
      setPoliceWaveTimer(seconds) {
        if (policeArrived && Number.isFinite(Number(seconds))) policeWaveTimer = Math.max(0, Number(seconds));
      },
      setCarSummonTimer(seconds, index = 0) {
        const car = policeCars[index];
        if (car && Number.isFinite(Number(seconds))) car.summonTimer = Math.max(0, Number(seconds));
      },
      spawnSwatOfficer(col = null) {
        if (!currentLevel || !player) return null;
        const x = Number.isFinite(Number(col))
          ? Math.round(Number(col))
          : clamp(player.cx + 8, 0, mapCols() - 1);
        return makeCop(x, 0.25, true).id;
      },
      hitSwatVan(index = 0, amount = 1) {
        const vans = policeCars.filter((car) => car.kind === 'swat' && !car.exploded);
        const car = vans[index];
        if (!car) return null;
        const hits = Math.max(1, Math.round(Number(amount) || 1));
        for (let i = 0; i < hits && car.hp > 0; i++) damageSwatVan(car);
        return car.hp;
      },
      advanceFinalEvent(seconds) {
        if (!finalEvent || !Number.isFinite(Number(seconds))) return false;
        finalEvent.time += Math.max(0, Number(seconds));
        updateFinalEvent(0);
        return true;
      },
      advanceEnding(seconds) {
        if (!ending || !Number.isFinite(Number(seconds))) return false;
        ending.time += Math.max(0, Number(seconds));
        return true;
      },
      spawnWalkerMecha(mark = 2, col = null) {
        const mech = spawnWalkerMecha(mark, col);
        return mech ? mech.id : null;
      },
      dig(x, y) {
        return debugDig(x, y);
      },
      startDungeon() {
        if (!currentLevel || (state !== 'playing' && state !== 'fuse')) return false;
        startDungeon();
        return state === 'dungeon';
      },
      dungeonGotoRoom(index) {
        if (!dungeon || state !== 'dungeon') return false;
        const roomIndex = clamp(Math.round(Number(index) || 0), 0, dungeon.rooms.length - 1);
        return enterDungeonRoom(roomIndex);
      },
      dungeonClearCops() {
        if (!dungeon || state !== 'dungeon') return false;
        for (const cop of dungeon.cops) cop.alive = false;
        return true;
      },
      dungeonAttack() {
        return dungeonAttack();
      },
      dungeonTeleport(x, y) {
        if (!dungeon || state !== 'dungeon') return false;
        dungeon.player.x = clamp(Number(x), DUNGEON_LEFT + dungeon.player.radius, DUNGEON_RIGHT - dungeon.player.radius);
        dungeon.player.y = clamp(Number(y), DUNGEON_TOP + dungeon.player.radius, DUNGEON_BOTTOM - dungeon.player.radius);
        return true;
      },
      dungeonPlaceCop(id, x, y) {
        if (!dungeon || state !== 'dungeon') return false;
        const cop = dungeon.cops.find((c) => c.id === id && c.alive);
        if (!cop) return false;
        cop.x = clamp(Number(x), DUNGEON_LEFT + 14, DUNGEON_RIGHT - 14);
        cop.y = clamp(Number(y), DUNGEON_TOP + 14, DUNGEON_BOTTOM - 14);
        cop.stun = 0;
        return true;
      },
      dungeonAimAt(x, y) {
        if (!dungeon || state !== 'dungeon') return false;
        dungeon.aim = {
          x: clamp(Number(x), 0, SCREEN_W),
          y: clamp(Number(y), 0, SCREEN_H),
        };
        return true;
      },
      dungeonSetHealth(value) {
        if (!dungeon) return null;
        const next = Number(value);
        if (!Number.isFinite(next)) return dungeon.health;
        dungeon.health = clamp(Math.round(next), 0, dungeon.maxHealth);
        return dungeon.health;
      },
      dungeonSetMechaHealth(value) {
        if (!dungeon) return null;
        const next = Number(value);
        if (!Number.isFinite(next)) return dungeon.mecha.hp;
        const wasAlive = dungeon.mecha.alive;
        dungeon.mecha.hp = clamp(Math.round(next), 0, dungeon.mecha.maxHp);
        if (dungeon.mecha.hp <= 0 && wasAlive) beginDungeonMechaDeath(dungeon.mecha);
        return dungeon.mecha.hp;
      },
      setHealth(value) {
        const next = Number(value);
        if (!Number.isFinite(next)) return health;
        health = clamp(Math.floor(next), 0, MAX_HEALTH);
        updateHUD();
        return health;
      },
      startPolice() {
        if (!currentLevel || !player || (state !== 'playing' && state !== 'fuse')) return false;
        if (!policeCalled) policeCalled = true;
        if (!policeArrived) arrivePolice();
        updatePoliceHud();
        return true;
      },
      cell(x, y) {
        if (!currentLevel || !isUnderground(x, y)) return null;
        const pipe = pipeAtCell(x, y);
        return {
          x,
          y,
          dug: currentLevel.dug[y][x],
          rock: currentLevel.tiles[y][x] === 'rock',
          rockHp: currentLevel.tiles[y][x] === 'rock' && currentLevel.rockHp
            ? (currentLevel.rockHp[y][x] || 0)
            : 0,
          pipe: pipe ? pipe.id : null,
          item: currentLevel.items[y][x],
        };
      },
      pause() {
        pauseGame();
      },
      resume() {
        resumeGame();
      },
      items() {
        if (!currentLevel) return [];
        const out = [];
        for (let y = GROUND_ROW; y < ROWS; y++) {
          for (let x = 0; x < currentLevel.cols; x++) {
            if (currentLevel.items[y][x]) out.push({ x, y, item: currentLevel.items[y][x], dug: currentLevel.dug[y][x] });
          }
        }
        return out;
      },
      rocks() {
        if (!currentLevel) return [];
        const out = [];
        for (let y = GROUND_ROW; y < ROWS; y++) {
          for (let x = 0; x < currentLevel.cols; x++) {
            if (currentLevel.tiles[y][x] === 'rock') {
              out.push({ x, y, hp: currentLevel.rockHp ? (currentLevel.rockHp[y][x] || 0) : 0 });
            }
          }
        }
        return out;
      },
    };
  }

  // -------------------------------------------------------------------------
  // Boot
  // -------------------------------------------------------------------------

  function init() {
    cacheDom();
    ctx = dom.game.getContext('2d');
    dangerPattern = makeDangerPattern();

    best = Math.max(0, Math.floor(loadNumber(SAVE_BEST, 0)));
    coins = Math.max(0, Math.floor(loadNumber(SAVE_COINS, 0)));
    smgUnlocked = loadNumber(SAVE_SMG_UNLOCKED, 0) !== 0;
    highestUnlockedLevel = clamp(Math.floor(loadNumber(SAVE_LEVELS_UNLOCKED, 1)), 1, LEVEL_SELECT_COUNT);
    soundEnabled = loadNumber(SAVE_SOUND, 1) !== 0;
    sfx.setEnabled(soundEnabled);
    syncSoundUi();

    bindEvents();

    score = 0;
    health = MAX_HEALTH;
    housesDemolished = 0;
    state = 'menu';
    loadLevelData(1, false);
    updateHUD();
    updateSidePanel();
    refreshStanding();
    syncTouchControls();
    mountOverlay(menuHTML(), 'menu');

    if (new URLSearchParams(window.location.search).has('debug')) {
      debugApi = createDebugApi();
      window.__BTH__ = debugApi;
    }

    window.requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
