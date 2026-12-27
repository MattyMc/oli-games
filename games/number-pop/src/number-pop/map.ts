import { steps, totalStars, type LearningPath } from './path.ts'

const perPage = 5
const colors = ['red', 'purple', 'pink', 'gold', 'blue']
const lock = `<span class="lock"><svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M8 15V10a8 8 0 0 1 16 0v5" fill="none" stroke="currentColor" stroke-width="4"/>
  <rect x="3" y="12" width="26" height="19" rx="5"/><circle cx="16" cy="20" r="3" fill="white"/>
  <path d="M16 21v5" stroke="white" stroke-width="3"/>
</svg></span>`
const arrow = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m11 6 10 10-10 10"
  fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`

export function stars(score: number) {
  return `<span class="stars" role="img" aria-label="${score} of 3 stars">${
    [0,1,2].map(i => `<img class="${i < score ? 'earned' : 'empty'}" src="./art/star.webp" alt="">`).join('')
  }</span>`
}

export function showMap(root: HTMLElement, path: LearningPath, home: () => void, start: (index: number) => void) {
  const pages = Math.ceil(steps.length / perPage)
  let page = Math.floor(path.step / perPage)

  function draw() {
    const first = page * perPage
    const visible = steps.slice(first, first + perPage)
    const onPage = path.step >= first && path.step < first + visible.length
    const recommended = onPage || first > path.unlocked
      ? path.step : Math.min(first + visible.length - 1, path.unlocked)
    const balloons = visible.map((item, i) => {
      const index = first + i
      const locked = index > path.unlocked
      const current = index === recommended
      const rating = path.stars[index] ?? 0
      const label = locked ? 'locked' : item.label + ', ' + rating + ' of 3 stars'
      return `<button class="destination${current ? ' current' : ''}${index >= 9 ? ' double' : ''}" data-level="${index}" ${locked ? 'disabled' : ''}
        aria-label="Level ${index + 1}, ${label}" style="left:${14 + i * 18}%">
        <img class="orb" src="./art/${locked ? 'blue' : current ? 'green' : colors[i]}.webp" alt="">
        <span class="numeral">${index + 1}</span>
        ${locked ? lock : rating ? stars(rating) : ''}
        ${current ? '<i class="sparkle"></i>'.repeat(4) : ''}
      </button>`
    }).join('')

    root.innerHTML = `
      <button class="map-home round white" aria-label="Home"><svg aria-hidden="true"><use href="#house"/></svg></button>
      <div class="atlas">
        <h2 class="outline">My Levels</h2>
        <div class="outline star-sum"><img src="./art/star.webp" alt="Stars">${totalStars(path)} / ${steps.length * 3}</div>
        <svg class="route" aria-hidden="true" viewBox="0 0 1000 750" preserveAspectRatio="none">
          <path d="M140 385 C230 385 230 245 320 245 S410 385 500 385 S590 245 680 245 S770 385 860 385"
            stroke="white" stroke-width="7" fill="none" stroke-dasharray="12 15" stroke-linecap="round"/>
        </svg>
        ${balloons}
        <button class="round white prev" aria-label="Previous levels">${arrow}</button>
        <button class="round white next" aria-label="More levels">${arrow}</button>
        <button class="action go"><svg aria-hidden="true"><use href="#triangle"/></svg>Level ${recommended + 1}</button>
        <div class="map-pages" aria-label="Level pages">${Array.from({ length: pages }, (_, i) =>
          `<button aria-label="Levels ${i * perPage + 1} to ${Math.min((i + 1) * perPage, steps.length)}"
          aria-pressed="${i === page}"></button>`).join('')}</div>
      </div>`

    const button = (selector: string) => root.querySelector<HTMLButtonElement>(selector)!
    button('.map-home').onclick = home
    button('.prev').onclick = () => { page = (page + pages - 1) % pages; draw() }
    button('.next').onclick = () => { page = (page + 1) % pages; draw() }
    button('.go').onclick = () => start(recommended)
    root.querySelectorAll<HTMLButtonElement>('.destination:enabled').forEach(node => {
      node.onclick = () => start(Number(node.dataset.level))
    })
    root.querySelectorAll<HTMLButtonElement>('.map-pages button').forEach((node, i) => {
      node.onclick = () => { page = i; draw() }
    })
  }
  draw()
}
