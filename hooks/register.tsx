import type { Register, ThemeSetArgs } from 'claude-code'

// A winter night behind the chat. The moving picture is ./sky.ts, played on the
// GPU. STILL shows alone where the shader cannot play, or under reduced motion,
// so it is drawn as a finished scene of its own.

const SCENE = 'aurora-snow'
const W = 1600
const H = 1000

const LOOK: ThemeSetArgs = {
  backdrop: { scene: SCENE, glass: { blur: 2, tint: '#05080d', opacity: 0.16 } },
  overrideColorScheme: 'dark',
}

function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = seeded(20261215)
const n0 = (v: number) => v.toFixed(0)

// A curtain: a ribbon whose lower edge folds gently, filled green at the edge and
// fading up through violet to nothing.
function curtain(top: number, depth: number, phase: number): string {
  let lower = ''
  let upper = ''
  for (let i = 0; i <= 40; i++) {
    const x = -50 + (i * (W + 100)) / 40
    const y = top + 70 * Math.sin(x * 0.004 + phase) + 25 * Math.sin(x * 0.011 + phase * 2)
    lower += `${i ? 'L' : 'M'}${n0(x)},${n0(y)}`
    upper = `L${n0(x)},${n0(y - depth)}` + upper
  }
  return `<path d="${lower}${upper}Z" fill="url(#as-curtain)"/>`
}

const RAYS = Array.from({ length: 120 }, () => {
  const x = rnd() * W
  const y = 260 + rnd() * 240
  return `<line x1="${n0(x)}" y1="${n0(y)}" x2="${n0(x + 6)}" y2="${n0(y - 130 - rnd() * 150)}" stroke-width="${(2 + rnd() * 5).toFixed(1)}" opacity="${(0.05 + rnd() * 0.12).toFixed(2)}"/>`
}).join('')

function ridge(base: number, rise: number, f: number): string {
  let d = `M0,${H}`
  for (let x = 0; x <= W; x += 40) {
    d += `L${x},${n0(H - base - rise * (0.5 + 0.5 * Math.sin(x * f + base)))}`
  }
  return d + `L${W},${H}Z`
}

const PINES = Array.from({ length: 70 }, () => {
  const x = rnd() * W
  const h = 45 + rnd() * rnd() * 120
  const b = H - 68 - 14 * Math.sin(x * 0.006)
  const w = h * (rnd() < 0.35 ? 0.33 : 0.17)
  return `<path d="M${n0(x)},${n0(b - h)}L${n0(x + w)},${n0(b)}L${n0(x - w)},${n0(b)}Z"/>`
}).join('')

const FLAKES = Array.from({ length: 160 }, (_, i) => {
  const near = i % 16 === 0
  const r = near ? 6 + rnd() * 6 : 0.8 + rnd() * 1.8
  return `<circle cx="${n0(rnd() * W)}" cy="${n0(rnd() * H)}" r="${r.toFixed(1)}" opacity="${(near ? 0.12 : 0.3 + rnd() * 0.4).toFixed(2)}"/>`
}).join('')

const STILL =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">` +
  `<defs>` +
  `<linearGradient id="as-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040b"/><stop offset="1" stop-color="#0a1522"/></linearGradient>` +
  `<linearGradient id="as-curtain" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2cf08a" stop-opacity=".5"/>` +
  `<stop offset=".3" stop-color="#14b8a0" stop-opacity=".3"/><stop offset=".55" stop-color="#2f62ff" stop-opacity=".18"/><stop offset=".8" stop-color="#d42a5c" stop-opacity=".12"/>` +
  `<stop offset="1" stop-color="#d42a5c" stop-opacity="0"/></linearGradient>` +
  `</defs>` +
  `<rect width="${W}" height="${H}" fill="url(#as-sky)"/>` +
  curtain(470, 300, 0.4) +
  curtain(330, 240, 2.1) +
  `<g stroke="#5dffb0">${RAYS}</g>` +
  `<path d="${ridge(190, 90, 0.005)}" fill="#14202d"/>` +
  `<g fill="#03070b">${PINES}</g>` +
  `<path d="${ridge(55, 28, 0.003)}" fill="#1c2a39"/>` +
  `<g fill="#eef4ff">${FLAKES}</g>` +
  `</svg>`

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // Let the session finish starting before setting the backdrop: on newer
    // Claude Code versions a backdrop set before next() is not drawn.
    const result = await next(e)
    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) {
      $.ui.status(`aurora snow: ${set.reason}`)
    }
    return result
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.scene !== SCENE) {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    return (
      <Shader module="./sky.ts">
        <Svg source={STILL} alt="Green, blue and red aurora curtains over a snowy ridge of pines, with snow falling" />
      </Shader>
    )
  })
}
