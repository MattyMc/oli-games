const colors = ['#fff127', '#ff3f80', '#08e4f4', '#9a54ff', '#ff8533', '#8bfa19', '#ff96e9', '#ffe367']
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
export const motion = () => !reduced.matches
const rand = (min: number, max: number) => min + Math.random() * (max - min)

interface Scrap {
  x: number, y: number, vx: number, vy: number,
  delay: number, age: number, life: number,
  size: number, color: string, star: boolean, spin: number, angle: number,
}
interface Trail {
  x: number, y: number, tx: number, ty: number, age: number, delay: number,
  size: number, bend: number, color: string
}

export function center(element: Element) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

// All particles share one transparent surface. The loop sleeps between taps.
export class Effects {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private star = new Image()
  private pieces: Scrap[] = []
  private stream: Trail[] = []
  private frame = 0
  private last = 0
  private width = 0
  private height = 0
  private unit = 1

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.star.src = './art/star.webp'
    this.resize()
    window.addEventListener('resize', this.resize)
  }

  private resize = () => {
    const scale = Math.min(2, devicePixelRatio)
    this.width = this.canvas.clientWidth
    this.height = this.canvas.clientHeight
    this.unit = Math.min(this.width / 1080, this.height / 720)
    this.canvas.width = this.width * scale
    this.canvas.height = this.height * scale
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0)
  }

  clear() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.pieces = []
    this.stream = []
    this.ctx.clearRect(0, 0, this.width, this.height)
  }

  burst(x: number, y: number, count: number, rain = false) {
    const full = motion()
    count = full ? count : Math.min(count, 12)
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2)
      const speed = this.unit * (full ? rand(200, rain ? 1150 : 720) : 90)
      const falling = rain && full && i % 2
      this.pieces.push({
        x: falling ? rand(0, this.width) : x, y: falling ? -30 : y,
        vx: falling ? rand(-120,120) : Math.cos(a) * speed,
        vy: falling ? 0 : Math.sin(a) * speed - speed * .54,
        delay: falling ? rand(0, 1.9) : rand(0, .055), age: 0,
        life: full ? (rain ? 3.9 : rand(.55, 1.25)) : .28,
        color: colors[i % colors.length], star: i % 9 === 0,
        size: rand(9, 22) * this.unit, spin: rand(-10, 10), angle: a,
      })
    }
    this.run()
  }

  collect(x: number, y: number, jar: Element) {
    if (!motion()) return
    const to = center(jar)
    for (let i = 0; i < 27; i++) {
      this.stream.push({
        x: x + rand(-35, 35), y: y + rand(-35, 35), tx: to.x + rand(-28, 28) * this.unit,
        ty: to.y, delay: i * .011, size: rand(11, 21) * this.unit,
        bend: this.height * rand(.16, .34), color: colors[i % colors.length], age: 0,
      })
    }
    this.run()
  }

  private run() {
    if (this.frame) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.paint)
  }

  private paint = (time: number) => {
    const ctx = this.ctx
    ctx.clearRect(0, 0, this.width, this.height)
    const dt = Math.max(0, Math.min(.05, (time - this.last) / 1000))
    this.last = time
    const drag = Math.exp(-1.64 * dt)
    this.pieces = this.pieces.filter(p => {
      p.delay -= dt
      if (p.delay > 0) return true
      p.age += dt
      if (p.age > p.life || p.y > this.height + 40) return false
      p.vx *= drag
      p.vy = p.vy * drag + this.unit * 865 * dt
      p.angle += p.spin * dt
      p.x += (p.vx + this.unit * 38 * Math.cos(p.angle)) * dt
      p.y += p.vy * dt
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.globalAlpha = Math.min(1, (p.life - p.age) * 5)
      if (p.star && this.star.naturalWidth) {
        ctx.drawImage(this.star, -p.size, -p.size, p.size * 2, p.size * 2)
      } else {
        ctx.scale(.16 + Math.abs(Math.sin(p.angle)), 1)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size * .5, -p.size * .32, p.size, p.size * .64)
        ctx.fillStyle = '#ffffff52'
        ctx.fillRect(-p.size * .5, -p.size * .32, p.size, p.size * .13)
      }
      ctx.restore()
      return true
    })
    this.stream = this.stream.filter((p, index) => {
      p.delay -= dt
      if (p.delay > 0) return true
      p.age += dt
      const t = p.age / .62
      if (t >= 1) return false
      ctx.save()
      ctx.translate(p.x + (p.tx - p.x) * t, p.y + (p.ty - p.y) * t - 4 * t * (1 - t) * p.bend)
      ctx.rotate(t * 8)
      const s = p.size
      if (index % 4 === 0 && this.star.naturalWidth) ctx.drawImage(this.star, -s, -s, 2*s, 2*s)
      else {
        ctx.fillStyle = p.color
        ctx.fillRect(-s / 2, -s / 2, s, s)
      }
      ctx.restore()
      return true
    })
    this.frame = this.pieces.length || this.stream.length ? requestAnimationFrame(this.paint) : 0
  }
}
