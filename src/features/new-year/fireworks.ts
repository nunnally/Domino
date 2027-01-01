export const FIREWORKS_DURATION = 6800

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

// Pares, intervalos e um final dourado, como uma pequena queima de fogos.
const sequence: Burst[] = [
  { at: 0, x: .22, y: .28, palette: gold, count: 88 },
  { at: .14, x: .78, y: .25, palette: blue, count: 80 },
  { at: .58, x: .50, y: .15, palette: rose, count: 68 },
  { at: 1.05, x: .15, y: .52, palette: emerald, count: 66 },
  { at: 1.2, x: .85, y: .50, palette: violet, count: 70 },
  { at: 1.65, x: .34, y: .30, palette: gold, count: 78, willow: true },
  { at: 1.88, x: .66, y: .28, palette: blue, count: 68 },
  { at: 2.47, x: .18, y: .27, palette: rose, count: 76 },
  { at: 2.58, x: .82, y: .29, palette: violet, count: 76 },
  { at: 2.78, x: .50, y: .23, palette: gold, count: 106, willow: true },
  { at: 3.13, x: .39, y: .40, palette: emerald, count: 54 },
  { at: 3.26, x: .62, y: .39, palette: gold, count: 70, willow: true },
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

  function resize() {
    const previousWidth = width
    const previousHeight = height
    width = window.innerWidth
    height = window.innerHeight
    scale = Math.max(.66, Math.min(1.2, Math.min(width, height) / 580))
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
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
    const count = Math.round(burst.count * (width < 500 ? .82 : 1))
    for (let i = 0; i < count; i++) {
      const angle = phase + (i / count) * Math.PI * 2 + random(-.053, .053)
      const speed = (burst.willow ? random(105, 220) : random(85, 225)) * scale
      const colorIndex = Math.random() < .52 ? 0 : 1
      sparks.push({
        x, y, tailX: x, tailY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: burst.willow ? random(1.7, 2.4) : random(1.2, 2.05),
        size: random(.65, 1.45) * scale,
        color: burst.palette[colorIndex],
        core: burst.palette[2],
        phase: random(0, Math.PI * 2),
        willow: !!burst.willow,
      })
    }

    // Um miolo de estrelas menores acrescenta profundidade à explosão.
    for (let i = 0; i < 12; i++) {
      const angle = random(0, Math.PI * 2)
      const speed = random(35, 95) * scale
      sparks.push({
        x, y, tailX: x, tailY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: random(.7, 1.4),
        size: random(.55, 1.15) * scale,
        color: burst.palette[0],
        core: burst.palette[2],
        phase: random(0, Math.PI * 2),
        willow: false,
      })
    }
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
    const tail = rocketPosition(rocket, progress - .11)
    const trail = ctx!.createLinearGradient(tail.x, tail.y, current.x, current.y)
    trail.addColorStop(0, 'transparent')
    trail.addColorStop(.65, rocket.burst.palette[1])
    trail.addColorStop(1, rocket.burst.palette[0])

    ctx!.globalAlpha = .9
    ctx!.strokeStyle = trail
    ctx!.lineWidth = 2.4 * scale
    ctx!.beginPath()
    ctx!.moveTo(tail.x, tail.y)
    ctx!.lineTo(current.x, current.y)
    ctx!.stroke()
    ctx!.fillStyle = rocket.burst.palette[0]
    ctx!.beginPath()
    ctx!.arc(current.x, current.y, 2.2 * scale, 0, Math.PI * 2)
    ctx!.fill()
    ctx!.fillStyle = rocket.burst.palette[2]
    ctx!.beginPath()
    ctx!.arc(current.x, current.y, 1.2 * scale, 0, Math.PI * 2)
    ctx!.fill()
  }

  function updateSpark(spark: Spark, dt: number) {
    spark.age += dt
    if (spark.age >= spark.life) return false
    const drag = Math.exp(-dt * (spark.willow ? 1.28 : 1.65))
    spark.vx *= drag
    spark.vy = spark.vy * drag + dt * (spark.willow ? 64 : 48) * scale
    spark.x += spark.vx * dt
    spark.y += spark.vy * dt

    const tailFollow = 1 - Math.exp(-dt * (spark.willow ? 8 : 15))
    spark.tailX += (spark.x - spark.tailX) * tailFollow
    spark.tailY += (spark.y - spark.tailY) * tailFollow

    const fade = Math.pow(1 - spark.age / spark.life, .8)
    const twinkle = .70 + .30 * Math.sin(spark.age * 18 + spark.phase)
    const alpha = fade * twinkle

    // Rastro largo e suave com núcleo saturado, legível sobre o fundo claro.
    ctx!.beginPath()
    ctx!.moveTo(spark.tailX, spark.tailY)
    ctx!.lineTo(spark.x, spark.y)
    ctx!.globalAlpha = alpha * .28
    ctx!.strokeStyle = spark.color
    ctx!.lineWidth = spark.size * 3.2
    ctx!.stroke()
    ctx!.globalAlpha = alpha
    ctx!.lineWidth = Math.max(.65, spark.size)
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

    ctx!.clearRect(0, 0, width, height)
    ctx!.lineCap = 'round'

    while (nextBurst < sequence.length && sequence[nextBurst].at <= elapsed) {
      rockets.push({
        burst: sequence[nextBurst],
        started: elapsed,
        flight: random(.48, .76),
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

    sparks = sparks.filter(spark => updateSpark(spark, dt))
    ctx!.globalAlpha = 1
    frameId = window.requestAnimationFrame(animate)
  }

  resize()
  window.addEventListener('resize', resize)
  frameId = window.requestAnimationFrame(animate)
  return stop
}
