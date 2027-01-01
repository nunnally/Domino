export const FIREWORKS_DURATION = 7000

type Palette = readonly [string, string, string]
type Burst = {
  at: number
  x: number
  y: number
  palette: Palette
  count: number
  willow?: boolean
}

type Rocket = { burst: Burst; started: number; flight: number; drift: number }
type Halo = { x: number; y: number; age: number; color: string; radius: number }
type Spark = {
  x: number
  y: number
  tailX: number
  tailY: number
  vx: number
  vy: number
  age: number
  life: number
  size: number
  color: string
  core: string
  phase: number
  willow: boolean
}

const gold: Palette = ['#c0790b', '#f4b42d', '#fff3be']
const violet: Palette = ['#7040b8', '#ad70ed', '#f3d9ff']
const rose: Palette = ['#c12f64', '#f86b91', '#ffe4ed']
const blue: Palette = ['#224eb1', '#4d92f2', '#dceeff']
const emerald: Palette = ['#087f69', '#31caa0', '#d6ffdf']

// Sequência em ondas, terminando com uma salva de grandes explosões simultâneas.
const sequence: Burst[] = [
  { at: 0, x: .18, y: .26, palette: gold, count: 148 },
  { at: .04, x: .82, y: .23, palette: blue, count: 140 },
  { at: .18, x: .50, y: .40, palette: rose, count: 138 },
  { at: .42, x: .16, y: .60, palette: violet, count: 115 },
  { at: .48, x: .84, y: .57, palette: emerald, count: 118 },
  { at: .63, x: .48, y: .73, palette: blue, count: 112 },
  { at: .83, x: .50, y: .17, palette: gold, count: 150, willow: true },
  { at: 1.08, x: .30, y: .45, palette: blue, count: 105 },
  { at: 1.12, x: .71, y: .46, palette: rose, count: 105 },
  { at: 1.47, x: .12, y: .30, palette: emerald, count: 122 },
  { at: 1.50, x: .88, y: .29, palette: violet, count: 122 },
  { at: 1.61, x: .83, y: .76, palette: rose, count: 118 },
  { at: 1.77, x: .42, y: .18, palette: rose, count: 120 },
  { at: 1.85, x: .60, y: .61, palette: gold, count: 140, willow: true },
  { at: 2.10, x: .22, y: .54, palette: gold, count: 145, willow: true },
  { at: 2.16, x: .78, y: .44, palette: blue, count: 125 },
  { at: 2.42, x: .50, y: .28, palette: emerald, count: 128 },
  { at: 2.63, x: .10, y: .20, palette: rose, count: 120 },
  { at: 2.69, x: .90, y: .17, palette: violet, count: 120 },
  { at: 2.76, x: .19, y: .76, palette: violet, count: 120 },
  { at: 2.95, x: .30, y: .34, palette: gold, count: 154, willow: true },
  { at: 3.03, x: .70, y: .35, palette: blue, count: 144 },
  { at: 3.12, x: .50, y: .60, palette: violet, count: 145 },
  { at: 3.48, x: .13, y: .45, palette: gold, count: 178, willow: true },
  { at: 3.52, x: .87, y: .44, palette: gold, count: 178, willow: true },
  { at: 3.55, x: .50, y: .18, palette: gold, count: 188, willow: true },
  { at: 3.68, x: .31, y: .29, palette: rose, count: 150 },
  { at: 3.70, x: .69, y: .29, palette: blue, count: 150 },
  { at: 3.96, x: .50, y: .73, palette: gold, count: 154, willow: true },
  { at: 4.04, x: .28, y: .59, palette: emerald, count: 154 },
  { at: 4.07, x: .72, y: .58, palette: violet, count: 154 },
  { at: 4.20, x: .50, y: .34, palette: gold, count: 200, willow: true },
]

const random = (min: number, max: number) => min + Math.random() * (max - min)

export function startFireworks(canvas: HTMLCanvasElement, onFinish: () => void): (() => void) | null {
  if (typeof CanvasRenderingContext2D === 'undefined') return null
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  let width = 0
  let height = 0
  let scale = 1
  let frameId = 0
  let stopped = false
  let startTime: number | undefined
  let lastTime: number | undefined
  let nextBurst = 0
  const rockets: Rocket[] = []
  let sparks: Spark[] = []
  let halos: Halo[] = []

  function resize() {
    const previousWidth = width
    const previousHeight = height
    width = window.innerWidth
    height = window.innerHeight
    scale = Math.max(.78, Math.min(1.45, Math.min(width, height) / 420))
    const dpr = Math.min(window.devicePixelRatio || 1, 1.7)
    canvas.width = Math.max(1, Math.round(width * dpr))
    canvas.height = Math.max(1, Math.round(height * dpr))
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (previousWidth && previousHeight) {
      for (const spark of sparks) {
        spark.x *= width / previousWidth
        spark.tailX *= width / previousWidth
        spark.y *= height / previousHeight
        spark.tailY *= height / previousHeight
      }
    }
  }

  function explode(burst: Burst) {
    const x = burst.x * width
    const y = burst.y * height
    const phase = random(0, Math.PI * 2)
    const count = Math.round(burst.count * (width < 500 ? .73 : 1))
    const coreCount = 22
    // Limita o trabalho no celular sem sacrificar as explosões novas da salva final.
    const budget = width < 500 ? 1150 : 1800
    const extra = sparks.length + count + coreCount - budget
    if (extra > 0) sparks.splice(0, extra)
    halos.push({ x, y, age: 0, color: burst.palette[1], radius: random(60, 100) * scale })
    for (let i = 0; i < count; i++) {
      const angle = phase + (i / count) * Math.PI * 2 + random(-.045, .045)
      const speed = (burst.willow ? random(155, 350) : random(130, 365)) * scale * (burst.count >= 178 ? 1.13 : 1)
      const colorIndex = Math.random() < .52 ? 0 : 1
      sparks.push({
        x, y, tailX: x, tailY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: burst.willow ? random(1.75, 2.5) : random(1.3, 2.25),
        size: random(.85, 1.65) * scale,
        color: burst.palette[colorIndex],
        core: burst.palette[2],
        phase: random(0, Math.PI * 2),
        willow: !!burst.willow,
      })
    }

    // Um miolo de estrelas menores acrescenta profundidade à explosão.
    for (let i = 0; i < coreCount; i++) {
      const angle = random(0, Math.PI * 2)
      const speed = random(45, 145) * scale
      sparks.push({
        x, y, tailX: x, tailY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: random(.7, 1.4),
        size: random(.7, 1.25) * scale,
        color: burst.palette[0],
        core: burst.palette[2],
        phase: random(0, Math.PI * 2),
        willow: false,
      })
    }
  }

  function updateHalo(halo: Halo, dt: number) {
    halo.age += dt
    if (halo.age >= .30) return false
    const fade = 1 - halo.age / .30
    const radius = halo.radius * (.45 + halo.age * 1.8)
    const glow = ctx!.createRadialGradient(halo.x, halo.y, 0, halo.x, halo.y, radius)
    glow.addColorStop(0, halo.color)
    glow.addColorStop(1, 'transparent')
    ctx!.globalAlpha = fade * .16
    ctx!.fillStyle = glow
    ctx!.fillRect(halo.x - radius, halo.y - radius, radius * 2, radius * 2)
    return true
  }

  function rocketPosition(rocket: Rocket, progress: number) {
    const eased = 1 - Math.pow(1 - Math.max(0, Math.min(progress, 1)), 1.65)
    const targetX = rocket.burst.x * width
    const targetY = rocket.burst.y * height
    const originX = (rocket.burst.x + rocket.drift) * width
    return {
      x: originX + (targetX - originX) * eased,
      y: height + 12 + (targetY - height - 12) * eased,
    }
  }

  function drawRocket(rocket: Rocket, elapsed: number) {
    const progress = (elapsed - rocket.started) / rocket.flight
    const current = rocketPosition(rocket, progress)
    const tail = rocketPosition(rocket, progress - .16)
    const trail = ctx!.createLinearGradient(tail.x, tail.y, current.x, current.y)
    trail.addColorStop(0, 'transparent')
    trail.addColorStop(.65, rocket.burst.palette[1])
    trail.addColorStop(1, rocket.burst.palette[0])

    ctx!.globalAlpha = .9
    ctx!.strokeStyle = trail
    ctx!.lineWidth = 3.2 * scale
    ctx!.beginPath()
    ctx!.moveTo(tail.x, tail.y)
    ctx!.lineTo(current.x, current.y)
    ctx!.stroke()
    ctx!.fillStyle = rocket.burst.palette[0]
    ctx!.beginPath()
    ctx!.arc(current.x, current.y, 2.7 * scale, 0, Math.PI * 2)
    ctx!.fill()
    ctx!.fillStyle = rocket.burst.palette[2]
    ctx!.beginPath()
    ctx!.arc(current.x, current.y, 1.2 * scale, 0, Math.PI * 2)
    ctx!.fill()
  }

  function updateSpark(spark: Spark, dt: number) {
    spark.age += dt
    if (spark.age >= spark.life) return false
    const drag = Math.exp(-dt * (spark.willow ? 1.22 : 1.48))
    spark.vx *= drag
    spark.vy = spark.vy * drag + dt * (spark.willow ? 64 : 48) * scale
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt

    const tailFollow = 1 - Math.exp(-dt * (spark.willow ? 5.8 : 10))
    spark.tailX += (spark.x - spark.tailX) * tailFollow
    spark.tailY += (spark.y - spark.tailY) * tailFollow

    const fade = Math.pow(1 - spark.age / spark.life, .8)
    const twinkle = .70 + .30 * Math.sin(spark.age * 18 + spark.phase)
    const alpha = fade * twinkle

    // Rastro largo e suave com núcleo saturado, legível sobre o fundo claro.
    ctx!.beginPath()
    ctx!.moveTo(spark.tailX, spark.tailY)
    ctx!.lineTo(spark.x, spark.y)
    ctx!.globalAlpha = alpha * .23
    ctx!.strokeStyle = spark.color
    ctx!.lineWidth = spark.size * 3.9
    ctx!.stroke()
    ctx!.globalAlpha = alpha
    ctx!.lineWidth = Math.max(.75, spark.size * 1.15)
    ctx!.stroke()

    // Pequenas centelhas brilhantes, sem flashes de tela ou confete.
    ctx!.globalAlpha = Math.min(1, alpha * 1.3)
    ctx!.fillStyle = spark.color
    ctx!.beginPath()
    ctx!.arc(spark.x, spark.y, spark.size * 1.15, 0, Math.PI * 2)
    ctx!.fill()
    if (twinkle > .84 && spark.age < spark.life * .86) {
      ctx!.fillStyle = spark.core
      ctx!.beginPath()
      ctx!.arc(spark.x, spark.y, spark.size * .60, 0, Math.PI * 2)
      ctx!.fill()
    }

    return true
  }

  function stop() {
    if (stopped) return
    stopped = true
    window.cancelAnimationFrame(frameId)
    window.removeEventListener('resize', resize)
    ctx!.clearRect(0, 0, width, height)
    sparks = []
    halos = []
    rockets.length = 0
  }

  function animate(now: number) {
    if (stopped) return
    if (startTime === undefined) startTime = now
    if (lastTime === undefined) lastTime = now
    const elapsed = (now - startTime) / 1000
    const dt = Math.min((now - lastTime) / 1000, .05)
    lastTime = now

    if (elapsed >= FIREWORKS_DURATION / 1000) {
      stop()
      onFinish()
      return
    }

    // Dissolve naturalmente as últimas centelhas em vez de cortar a cena.
    canvas.style.opacity = String(Math.min(1, Math.max(0, (FIREWORKS_DURATION / 1000 - elapsed) / .65)))

    ctx!.clearRect(0, 0, width, height)
    ctx!.lineCap = 'round'

    while (nextBurst < sequence.length && sequence[nextBurst].at <= elapsed) {
      rockets.push({
        burst: sequence[nextBurst],
        started: elapsed,
        flight: random(.37, .64),
        drift: random(-.09, .09),
      })
      nextBurst++
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i]
      if (elapsed - rocket.started >= rocket.flight) {
        explode(rocket.burst)
        rockets.splice(i, 1)
      } else {
        drawRocket(rocket, elapsed)
      }
    }

    halos = halos.filter(halo => updateHalo(halo, dt))
    sparks = sparks.filter(spark => updateSpark(spark, dt))
    ctx!.globalAlpha = 1
    frameId = window.requestAnimationFrame(animate)
  }

  resize()
  window.addEventListener('resize', resize)
  frameId = window.requestAnimationFrame(animate)
  return stop
}
