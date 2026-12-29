// Sheet geometry and tuning for the Lantern Rink.
// The whole sheet is always on screen, seen from above: hack on the left,
// house on the right, hog lines, tee line, back line and centre line drawn
// where the sport puts them. World units are canvas pixels.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 34, top: 96, width: 952, height: 512,
  get right() { return this.left + this.width; },
  get bottom() { return this.top + this.height; },
  get centreY() { return this.top + this.height / 2; },
};

export const ICE = {
  hackX: 118,            // delivery point
  hogNearX: 292,         // stone must be released before here (visual)
  hogFarX: 668,          // stone must cross here or be removed
  buttonX: 852,          // centre of the house
  teeX: 852,
  backX: 952,
  houseRadius: 98,       // 12-foot ring
  ringRadii: [98, 66, 34, 13],
  stoneRadius: 13.5,
  get centreY() { return SHEET.centreY; },
};

export const PHYSICS = {
  friction: 52,          // px/s^2 of ice drag on a sliding stone
  sweptFriction: 40,     // sweeping polishes the pebble: stone carries
  curlStrength: 6.4,     // lateral accel at full turn, grows as stone slows
  sweptCurlFactor: 0.42, // sweeping straightens the line visibly
  restitution: 0.92,     // granite on granite is lively
  stopSpeed: 4.5,
  drawSpeed: 274,        // weight that stops on the button, unswept
  guardSpeed: 252,
  takeoutSpeed: 428,
  minSpeed: 150,
  maxSpeed: 480,
};

export const TEAMS = [
  { id: 0, name: 'YOU', club: 'Lantern Rink', stone: '#c63b47', dark: '#7e1f2a', light: '#f2a7ad', text: '#ffd9dc' },
  { id: 1, name: 'RIVAL', club: 'Visiting Skip', stone: '#e8b33c', dark: '#8a6414', light: '#ffe3a1', text: '#ffedb8' },
];

export const AI_SKIPS = [
  { name: 'Maren Voss', title: 'Club Skip', skill: 0.55, aggression: 0.35, blurb: 'Draws first, asks questions later.' },
  { name: 'Tomas Reber', title: 'Regional Skip', skill: 0.74, aggression: 0.58, blurb: 'Peels guards. Punishes a loose house.' },
  { name: 'Ingrid Halvorsen', title: 'Cup Champion', skill: 0.9, aggression: 0.72, blurb: 'Freezes on your best stone. Then takes it out.' },
];

export const SHOT_CALLS = [
  { id: 'draw', label: 'DRAW', key: '1', hint: 'Finish in the house' },
  { id: 'guard', label: 'GUARD', key: '2', hint: 'Stop in the free-guard zone' },
  { id: 'takeout', label: 'TAKEOUT', key: '3', hint: 'Remove a rival stone' },
  { id: 'freeze', label: 'FREEZE', key: '4', hint: 'Stop touching a rival stone' },
];

export const MODES = [
  { id: 'quick', label: 'Quick Match', ends: 4 },
  { id: 'match', label: 'Full Match', ends: 8 },
  { id: 'cup', label: 'Lantern Cup', ends: 6 },
];

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Deterministic seeded random so staged demo ends replay identically.
export function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}
