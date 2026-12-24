'use strict'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const compact = window.matchMedia('(max-width: 760px)')

// Both galleries use the same horizontal gesture. Vertical movement belongs to the page.
function connectSlider(surface, controls, change) {
  controls.hidden = false
  controls.querySelector('.prev').onclick = () => change(-1)
  controls.querySelector('.next').onclick = () => change(1)
  let origin
  let swiped = false
  surface.addEventListener('pointerdown', event => {
    swiped = false
    if (!event.isPrimary || event.button !== 0 || event.target.closest('.arrows')) return
    origin = { id: event.pointerId, x: event.clientX, y: event.clientY }
    surface.setPointerCapture(event.pointerId)
  })
  surface.addEventListener('pointercancel', () => { origin = null })
  surface.addEventListener('pointerup', event => {
    if (!origin || origin.id !== event.pointerId) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    origin = null
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    swiped = true
    change(dx < 0 ? 1 : -1)
  })
  surface.addEventListener('click', event => {
    if (swiped && event.detail) event.stopImmediatePropagation()
    swiped = false
  }, true)
}

function recordSleeves() {
  const collection = document.querySelector('.collection')
  const record = collection.querySelector('.record')
  const dots = [...collection.querySelectorAll('.dots button')]
  const label = collection.querySelector('.sticker')
  const sleeve = collection.querySelector('.sleeve')
  const vinyl = collection.querySelector('.vinyl')
  const number = collection.querySelector('.press span')
  let index = 0

  function turn(step) {
    if (!step) return
    index = (index + step + dots.length) % dots.length
    collection.dataset.cover = index
    number.textContent = index + 1
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)))
    if (reducedMotion.matches) return
    const ease = 'cubic-bezier(.15,.7,.25,1)'
    vinyl.animate([
      { transform: 'translate(-18%, 5%)', offset: .28 },
      { transform: 'translate(2%, -1%)', offset: .74 }
    ], { duration: 840, easing: ease })
    sleeve.animate([
      { transform: 'translate(4%, -3%) rotate(-5deg)', offset: .32 },
      { transform: 'translate(-1%, 0) rotate(-11deg)', offset: .75 }
    ], { duration: 690, easing: ease })
    label.animate([{transform: 'rotate(' + Math.sign(step) * -270 + 'deg)'}, {transform: 'rotate(0)'}],
      {duration: 1550, easing: ease})
  }
  dots.forEach((dot, i) => dot.onclick = () => turn(i - index))
  connectSlider(record, collection.querySelector('.change-cover'), turn)
  record.disabled = false
  record.onclick = () => turn(1)
}

function screenshots() {
  const tour = document.querySelector('.tour')
  const features = [...tour.querySelectorAll('.feature')]
  const controls = tour.querySelector('.change-feature')
  const summaries = tour.querySelector('.features')
  const phone = tour.querySelector('.phone')
  const screen = phone.querySelector('img')
  const colors = [['#ff895b', 0], ['#c5a6ff', 240], ['#8fe1c2', 142], ['#ff96b8', 314], ['#94c3ff', 199]]
  let index = 0
  let request = 0

  async function showScreen(feature) {
    const current = ++request
    if (screen.src === new URL(feature.dataset.shot, document.baseURI).href) return
    const image = new Image()
    image.src = feature.dataset.shot
    try { await image.decode() } catch { return }
    // A previous tap may finish decoding after the most recent one.
    if (request !== current) return
    screen.src = image.src
    screen.alt = feature.dataset.alt
    if (!reducedMotion.matches) {
      screen.animate([{opacity: .34, transform: 'scale(.98)'}, {opacity: 1, transform: 'scale(1)'}],
        {duration: 330, easing: 'ease-out'})
    }
  }

  function select(next) {
    index = (next + features.length) % features.length
    features.forEach((feature, i) => {
      const button = feature.querySelector('button')
      button.setAttribute('aria-expanded', String(i === index))
      button.setAttribute('aria-disabled', String(compact.matches && i === index))
      button.tabIndex = compact.matches ? -1 : 0
      feature.querySelector('p').hidden = i !== index
    })
    tour.style.setProperty('--tint', colors[index][0])
    tour.style.setProperty('--shift', colors[index][1] + 'deg')
    showScreen(features[index])
  }
  function adapt() {
    summaries.setAttribute('aria-live', compact.matches ? 'polite' : 'off')
    select(index)
  }
  features.forEach((feature, i) => {
    const button = feature.querySelector('button')
    button.onclick = () => {
      if (!compact.matches && button.getAttribute('aria-expanded') === 'true') {
        button.setAttribute('aria-expanded', 'false')
        feature.querySelector('p').hidden = true
      } else {
        select(i)
      }
    }
  })
  connectSlider(tour.querySelector('.screen-stage'), controls, delta => select(index + delta))
  compact.addEventListener('change', adapt)
  adapt()
  tour.classList.add('ready')
}

// Factory curves in MusicCore/Equalizer.swift. The website never opens an audio session.
function equalizer() {
  const frequencies = [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
  const curves = [
    [3, 4, 3, 1, 0, 0, 0, 0, 0, 0],
    [-2, -2, -1, 0, 1, 2, 3, 1, 0, 0],
    [0, 0, 0, 0, 0, 0, -1, -2, -3, -3],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ]
  const choices = document.querySelector('.presets')
  const buttons = [...choices.querySelectorAll('button')]
  const panel = document.querySelector('.eq-panel')
  const readout = panel.querySelector('output')
  const bank = panel.querySelector('.bank')
  const decimal = new Intl.NumberFormat(document.documentElement.lang, {signDisplay: 'exceptZero'})

  const controls = frequencies.map(hz => {
    const band = document.createElement('label')
    band.className = 'band'
    const track = document.createElement('span')
    track.className = 'track'
    const input = document.createElement('input')
    input.type = 'range'
    input.min = -12
    input.max = 12
    input.step = .5
    input.setAttribute('aria-orientation', 'vertical')
    input.setAttribute('aria-label', hz + ' ' + panel.dataset.unit)
    const caption = hz < 1000 ? hz : hz / 1000 + 'k'
    band.append(track, input, String(caption))
    bank.append(band)

    function set(value) {
      input.value = value
      input.setAttribute('aria-valuetext', decimal.format(value) + ' ' + panel.dataset.db)
      band.style.setProperty('--level', (value + 12) / 24 * 100 + '%')
    }
    input.oninput = () => {
      set(input.valueAsNumber)
      updatePreset(curves.findIndex(curve => curve.every((gain, i) => gain === controls[i].input.valueAsNumber)))
      readout.value = caption + ' ' + panel.dataset.unit + '   ' + input.getAttribute('aria-valuetext')
    }
    input.onchange = () => { readout.value = panel.dataset.name }
    return {set, input}
  })

  function updatePreset(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)))
    panel.dataset.name = index < 0 ? panel.dataset.custom : buttons[index].textContent
    readout.value = panel.dataset.name
  }
  function apply(index) {
    curves[index].forEach((gain, i) => controls[i].set(gain))
    updatePreset(index)
  }
  buttons.forEach((button, i) => button.onclick = () => apply(i))
  apply(0)
  choices.hidden = false
  panel.parentElement.hidden = false
}

recordSleeves()
screenshots()
equalizer()
