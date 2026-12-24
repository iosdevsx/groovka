const choices = document.querySelectorAll('.tour button')
const shot = document.querySelector('#screen')
const display = document.querySelector('.display')
for (const choice of choices) {
  choice.addEventListener('click', () => {
    const expanded = choice.getAttribute('aria-expanded') === 'true'
    for (const button of choices) {
      const open = choice === button && !expanded
      button.setAttribute('aria-expanded', String(open))
      document.getElementById(button.getAttribute('aria-controls')).hidden = !open
    }
    if (expanded) return
    shot.src = choice.dataset.source
    shot.alt = choice.dataset.alt
    display.style.background = choice.dataset.color
  })
}
