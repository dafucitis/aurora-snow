// A winter night: aurora curtains over a snowy ridge of pines, with falling snow
// in five layers. The aurora is drawn small and smoothed up (it is soft anyway);
// the ridge, stars and snow stay sharp.
//
// Four aurora curtains, no fixed stars (the snow is the sparkle).
//
// Kept slow on purpose: the app stops a scene that flashes (a spot swinging
// lighter and darker more than 3 times a second), so the rays drift across a spot
// about once every 9 seconds, and each flake passes any spot only rarely.
import {
  abs, buffer, clamp, exp, floor, fract, int, length, max, min, mix, mod, picture, pow, tanh, range, shader,
  sin, size, smoothstep, time, unsigned, vec2, vec3, vec4,
} from 'claude-code/shader'

// A whole-number point to a steady random number from 0 up to 1.
const word = (x: number, y: number) => {
  let h = int(int(x) * 0x27d4eb2d + int(y) * 0x165667b1)
  h = int((h ^ (h >>> 15)) * 0x2c1b3c6d)
  return int((h ^ (h >>> 12)) * 0x297a2d39)
}
const hash = (x: number, y: number) => unsigned(int((word(x, y) >>> 8) & 65535)) / 65536

// Gradient noise: each grid corner is a slope in a random direction.
const slope = (ix: number, iy: number, fx: number, fy: number) => {
  const h = word(ix, iy)
  const gx = unsigned(int((h >>> 8) & 1023)) / 511.5 - 1
  const gy = unsigned(int((h >>> 20) & 1023)) / 511.5 - 1
  return gx * fx + gy * fy
}
const noise = (v: vec2) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * f * (f * (f * 6 - 15) + 10))
  const low = mix(slope(i.x, i.y, f.x, f.y), slope(i.x + 1, i.y, f.x - 1, f.y), u.x)
  const high = mix(slope(i.x, i.y + 1, f.x, f.y - 1), slope(i.x + 1, i.y + 1, f.x - 1, f.y - 1), u.x)
  return clamp(0.5 + 0.95 * mix(low, high, u.y), 0, 1)
}

// ---------- the sky and the aurora ----------

const aurora = buffer({ scale: 0.35, float: 16 }, p => {
  // x runs in screen heights, so the curtains keep their shape in any window.
  const x = p.uv.x * (size.x / size.y)
  const y = p.uv.y

  // Night sky: deep navy above, a little lighter and greener toward the horizon.
  let c = vec3(mix(vec3(0.03, 0.055, 0.085), vec3(0.006, 0.012, 0.035), smoothstep(0, 0.8, y)))
  let glow = 0

  // Four separate curtains spread across the sky, each lit along its own stretch
  // and hung at its own height: two low, just over the hills, two higher up. Each
  // hangs from a slowly folding lower edge, brightest and green at that edge,
  // striped with vertical rays.
  const span = size.x / size.y
  for (const k of range(4)) {
    // Where this curtain is: its middle wanders slowly, its length breathes.
    const middle = span * (0.14 + 0.24 * k) + 0.12 * sin(time * 0.007 + k * 1.9)
    const half = span * (0.135 + 0.035 * sin(time * 0.009 + k * 2.7))
    const stretch = smoothstep(half, half * 0.35, abs(x - middle))
    // Height, size and strength of each: low, high, low, middle.
    const hang = k < 0.5 ? 0.3 : k < 1.5 ? 0.5 : k < 2.5 ? 0.27 : 0.43
    const grow = k < 0.5 ? 0.75 : k < 1.5 ? 1.1 : k < 2.5 ? 0.7 : 1
    const strength = k < 0.5 ? 1 : k < 1.5 ? 0.8 : k < 2.5 ? 0.95 : 0.85
    // Only the pixels near this curtain do the work below. Toward its ends a
    // curtain lifts, shortens and fades, so it tapers off instead of stopping.
    if (stretch > 0.001) {
    const fold = noise(vec2(x * 1.8 + time * 0.012 + k * 7.1, k * 3.3 + time * 0.004))
    const ripple = sin(x * 9.5 - time * 0.06 + k * 3)
    const base = hang + 0.11 * (fold - 0.5) + 0.02 * ripple + 0.07 * (1 - stretch)
    const above = y - base
    // Where along its length the curtain is lit, and how tall it stands there.
    const patch = noise(vec2(x * 1.1 - time * 0.015 + k * 4, 1.7 + k))
    const lit = smoothstep(0.22, 0.6, patch)
    const tall = grow * (0.13 + 0.15 * patch) * (0.45 + 0.55 * stretch)

    // Rays lean with the folds. Coarse rays are about 25 points apart and drift
    // one ray-width every 9 seconds; fine ones are fainter.
    const bent = x + 0.35 * fold
    const coarse = noise(vec2(bent * 38 + time * 0.11 + k * 13, y * 1.2 - time * 0.03))
    const fine = noise(vec2(bent * 90 - time * 0.07, y * 0.8 + k * 9))
    const rays = 0.3 + 0.7 * coarse * coarse + 0.25 * fine


    const edge = smoothstep(-0.014, 0.012, above)
    const rise = exp(max(above, 0) / -tall)
    const a = edge * rise * rays * lit * stretch * strength

    const h = clamp(above / (tall * 2.4), 0, 1)
    // The tops change color slowly along the sky: blue in some stretches, violet
    // in others, deep red where it is highest and strongest.
    const tint = 0.5 + 0.45 * sin(x * 2.1 - time * 0.02 + k * 2.3)
    const green = vec3(0.16, 1, 0.48)
    const teal = vec3(0.05, 0.75, 0.7)
    const blue = vec3(0.16, 0.42, 1)
    const violet = vec3(0.62, 0.22, 0.95)
    const red = vec3(1, 0.16, 0.28)
    const top = vec3(mix(mix(blue, violet, smoothstep(0.32, 0.55, tint)), red, smoothstep(0.52, 0.75, tint)))
    const low = vec3(mix(green, teal, smoothstep(0, 0.3, h)))
    const col = vec3(mix(low, top, smoothstep(0.22, 0.7, h)))
    // Tops are lifted a little so their color still reads where the curtain thins.
    c = vec3(c + col * (a * (1.02 + 1.9 * smoothstep(0.3, 1, h))))
    glow += a
    }
  }
  return vec4(c, clamp(glow, 0, 1))
})

// ---------- the snow ----------

// Drawn in the picture itself, one possible flake in each square of a grid that
// falls and drifts with the wind. Each flake stays inside its own square, so a
// pixel looks at one square a layer. Columns start at random heights and fall at
// their own speeds, so the grid never shows. The clock wraps every half hour
// (one quiet jump) so flake positions stay exact after days of running.
const flakes = (
  pt: vec2, square: number, layer: number, chance: number, small: number, big: number,
  speed: number, wind: number, gust: number, sway: number, faint: number, bright: number, soft: number,
) => {
  const t = mod(time, 1800)
  // The wind: a steady push plus slow gusts that swing it, sometimes backwards for
  // a while. Each layer feels the gusts at its own moment, so depths cross.
  const blow = wind * t + gust * (sin(t * 0.045 + layer * 0.9) + 0.6 * sin(t * 0.11 + layer * 2.3))
  const across = pt.x - blow
  const column = floor(across / square)
  // One random number a column, one a square; the rest are spun off those.
  const hc = hash(column, layer + 5)
  const pace = speed * (0.8 + 0.4 * hc)
  const down = pt.y + pace * t + square * fract(hc * 13.7)
  const row = floor(down / square)
  const pick = hash(column + 1013 * layer, row)
  const r2 = fract(pick * 37.3 + 0.21)
  const r3 = fract(pick * 91.7 + 0.43)
  const radius = small + (big - small) * r2 * r2
  const drift = sway * sin(t * (0.3 + 0.5 * r3) + r2 * 6.3)
  const cx = (column + 0.35 + 0.3 * r3) * square + drift
  const cy = (row + 0.35 + 0.3 * r2) * square
  const away = length(vec2(across - cx, down - cy)) / radius
  const lit = exp(away * away * -soft) * clamp((1 - away) * 3, 0, 1)
  return pick < chance ? lit * (faint + (bright - faint) * r3) : 0
}

// 2 on snow lying on the conifer in this column, 1 inside it, 0 outside it. Each tree has its
// own height, lean and number of branch tiers; tiers sit closer toward the top,
// each branch reaches its own length on each side, outer tips droop, and the
// edges are ragged like needles. A thin leader runs up to the tip. Snow lies
// in a band along the top of most branches.
const COL = 56
const pine = (pt: vec2, col: number, ground: number) => {
  const tree = hash(col + 3, 59)
  const tall = hash(col, 67)
  const treeH = 60 + 150 * tall * tall
  const up = (pt.y - ground) / treeH
  const lean = (fract(tree * 3.7) - 0.5) * 0.08 * treeH * up * up
  const dx = pt.x - (col + 0.3 + 0.4 * fract(tree * 7.31)) * COL - lean
  const out = abs(dx)
  // About 60% of the trees are broad and bushy, the rest slim. Width eases off past 32 points so
  // the broadest still fit the two columns checked (at most 44 from the middle).
  const broad = hash(col, 83)
  const wide = treeH * 0.185 * (0.85 + 0.15 * broad + (broad > 0.4 ? 1.1 : 0))
  const base = wide < 32 ? wide : 32 + 12 * tanh((wide - 32) / 12)
  const cone = base * pow(max(1 - up, 0), 0.85)
  const tiers = 7 + floor(4 * fract(tree * 5.3))
  const level = pow(clamp(up, 0, 1), 0.8) * tiers + (0.45 * out) / max(cone, 1)
  const ti = floor(level)
  const tier = fract(level)
  const branch = 0.7 + 0.45 * hash(col * 13 + ti, dx > 0 ? 73 : 79)
  const needles = 0.92 + 0.08 * sin(pt.y * 1.9 + col * 3.1) * sin(pt.y * 0.7 + ti)
  const reach = cone * branch * needles * (0.35 + 0.65 * pow(1 - tier, 1.5))
  const trunk = up < 0.07 && out < 2.2 + treeH * 0.01
  const crown = up > -0.02 && up < 1 && out < max(reach, treeH * 0.012 * (1 - up))
  // Snow: where the branch a few points higher would not reach this far out,
  // this point is on the top surface. Some trees carry more snow than others,
  // and some branches are bare.
  const step = (9 * tiers) / treeH
  const reachUp = cone * branch * needles * (0.35 + 0.65 * pow(max(1 - tier - step, 0), 1.5))
  const snowy = up > 0.04 && out > reachUp && hash(col * 13 + ti, dx > 0 ? 91 : 97) > 0.1 + 0.55 * hash(col, 101)
  return tree > 0.2 && (trunk || crown) ? (crown && snowy ? 2 : 1) : 0
}

const night = picture(p => {
  const e = vec4(aurora.sample(p.uv))
  let c = vec3(e.rgb)
  const pt = vec2(p.uv.x * size.x, p.uv.y * size.y)

  // The aurora's light on the snow below it.
  const shine = vec3(e.rgb)
  // The color of the aurora overhead: four looks up the sky above this point,
  // spread to each side so the rays blur out, so the hills and trees pick up a
  // dim tint of whatever curtain is above them, moving as the curtains move.
  const sky1 = vec4(aurora.sample(vec2(p.uv.x - 0.06, 0.36)))
  const sky2 = vec4(aurora.sample(vec2(p.uv.x - 0.02, 0.48)))
  const sky3 = vec4(aurora.sample(vec2(p.uv.x + 0.02, 0.42)))
  const sky4 = vec4(aurora.sample(vec2(p.uv.x + 0.06, 0.58)))
  const above = vec3((sky1.rgb + sky2.rgb + sky3.rgb + sky4.rgb) / 4)

  // A far ridge of snowy hills, then a nearer one lined with pines.
  // (Sums of sines, not noise: this pass runs for every pixel, so it stays cheap.)
  const u = p.uv.x
  const farTop = size.y * (0.2 + 0.04 * sin(u * 9.1 + 1.3) + 0.022 * sin(u * 23 + 0.4) + 0.008 * sin(u * 61 + 2.2))
  if (pt.y < farTop) {
    const snowLit = smoothstep(farTop - 40, farTop, pt.y)
    c = vec3(vec3(0.05, 0.075, 0.11) + vec3(0.03, 0.04, 0.05) * snowLit + shine * 0.35 + above * (0.14 + 0.24 * snowLit))
  }
  const nearTop = size.y * (0.055 + 0.018 * sin(u * 6.3 + 4.1) + 0.01 * sin(u * 17 + 1.7))
  // Conifers: one possible tree in each column. A tree can reach into the next
  // column, so the nearer neighbour is checked too.
  const col = floor(pt.x / COL)
  const other = fract(pt.x / COL) < 0.5 ? col - 1 : col + 1
  const inTree = max(pine(pt, col, nearTop), pine(pt, other, nearTop))
  if (inTree > 0.5) {
    const needlesColor = vec3(vec3(0.008, 0.016, 0.022) + shine * 0.06 + above * 0.035)
    const snowColor = vec3(vec3(0.17, 0.195, 0.24) + shine * 0.2 + above * 0.3)
    c = vec3(mix(needlesColor, snowColor, inTree > 1.5 ? 1 : 0))
  }
  if (pt.y < nearTop) {
    const snowLit = smoothstep(nearTop - 34, nearTop, pt.y)
    c = vec3(vec3(0.1, 0.13, 0.18) + vec3(0.06, 0.07, 0.08) * snowLit + shine * 0.45 + above * (0.16 + 0.28 * snowLit))
  }

  // A touch calmer behind the chat column, full strength toward both sides.
  const side = smoothstep(0.12, 0.42, abs(p.uv.x - 0.5))
  c = vec3(c * mix(0.85, 1, side))
  // Roll the brightest parts off softly, and break up color banding.
  c = vec3(1 - exp(c * -1.3))

  // Snow in five layers, from a fine distant dust to big soft flakes close to the
  // camera and out of focus. Each flake stays inside its own square, sway and
  // size included (0.15 + sway + radius under half a square).
  //                       square layer chance small big speed wind gust sway faint bright soft
  const dust = flakes(pt, 22, 0, 0.45, 0.5, 1, 12, 3, 60, 3, 0.25, 0.5, 2.5)
  const far = flakes(pt, 30, 1, 0.5, 0.8, 1.6, 20, 5, 90, 5, 0.45, 0.8, 2.5)
  const mid = flakes(pt, 60, 2, 0.5, 1.8, 3.4, 44, 10, 160, 9, 0.6, 0.95, 2.2)
  const close = flakes(pt, 90, 4, 0.35, 4, 7, 70, 14, 230, 13, 0.35, 0.6, 1.6)
  const near = flakes(pt, 120, 3, 0.3, 8, 18, 105, 20, 320, 18, 0.14, 0.24, 1.2)
  const flake = min(max(max(dust, far), max(max(mid, close), near)) * mix(0.9, 1, side), 1)
  c = vec3(mix(c, vec3(0.93, 0.96, 1), flake))
  const grain = (hash(floor(p.pixel.x), floor(p.pixel.y)) - 0.5) / 255
  return vec4(vec3(clamp(c + grain, 0, 1)), 1)
})

export default shader({ fps: 30, passes: [aurora, night] })
