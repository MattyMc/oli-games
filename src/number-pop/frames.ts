// Each frame always has two rows of five. Empty places stay visible in the last frame.
export function frames(number: number) {
  const tens = Math.floor(number / 10)
  const ones = number % 10
  const count = Math.ceil(number / 10)
  const columns = count <= 3 ? count : Math.ceil(count / 2)
  const full = '<i></i>'.repeat(10)
  const row = '<span class="ten">' + full + '</span>'
  const rest = ones ? '<span class="ten ones">' + '<i></i>'.repeat(ones)
    + '<i class="empty"></i>'.repeat(10 - ones) + '</span>' : ''
  const description = tens + (tens === 1 ? ' ten' : ' tens') + (ones ? ' and ' + ones + ' more' : '')
  return `<button type="button" id="number-model" aria-label="${number}, ${description}. Continue">
    <span class="model-value">${tens}<span class="${ones ? 'extra' : ''}">${ones}</span></span>
    <span class="frames" style="--columns:${columns}">${row.repeat(tens)}${rest}</span>
    <svg aria-hidden="true"><use href="#triangle"/></svg>
  </button>`
}
