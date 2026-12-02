// Real anchors expose both programmes when JavaScript is unavailable.
const nav = document.querySelector('.stage-nav')
const stageLinks = Array.from(nav.querySelectorAll('[data-stage]'))
const panels = stageLinks.map(link => document.getElementById(link.dataset.stage))
nav.setAttribute('role','tablist')
stageLinks.forEach(link => link.setAttribute('role','tab'))
panels.forEach((panel,index) => {
  panel.setAttribute('role','tabpanel')
  panel.setAttribute('aria-labelledby',stageLinks[index].id)
  stageLinks[index].setAttribute('aria-controls',panel.id)
})

function chooseStage(id) {
  stageLinks.forEach((link,index) => {
    const chosen = link.dataset.stage === id
    link.setAttribute('aria-selected',String(chosen))
    link.tabIndex = chosen ? 0 : -1
    panels[index].hidden = !chosen
  })
}
function setFromHash() {
  const target = location.hash.slice(1)
  if (panels.some(panel => panel.id === target)) chooseStage(target)
}
chooseStage(location.hash === '#leadership' ? 'leadership' : 'stage360')
window.addEventListener('hashchange',setFromHash)
stageLinks.forEach((link,index) => {
  function activate(selected) {
    const id = selected.dataset.stage
    chooseStage(id)
    history.replaceState(null,'','#' + id)
  }
  link.addEventListener('click',event => {
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    activate(link)
  })
  link.addEventListener('keydown',event => {
    const next = {ArrowLeft:(index-1+stageLinks.length)%stageLinks.length,
      ArrowRight:(index+1)%stageLinks.length, Home:0, End:stageLinks.length-1}[event.key]
    if(next === undefined) return
    event.preventDefault()
    activate(stageLinks[next])
    stageLinks[next].focus()
  })
})

const menu=document.querySelector('.mobile-menu')
document.addEventListener('click',event => {
  if(menu.open && (!menu.contains(event.target) || event.target.closest('nav a'))) menu.open=false
})
menu.addEventListener('keydown',event => {
  if(event.key==='Escape' && menu.open) { menu.open=false; menu.querySelector('summary').focus() }
})

const picker=document.querySelector('#flow')
const months=Array.from(document.querySelectorAll('[data-flow]'))
const moscowDay = new Intl.DateTimeFormat('sv-SE',{
  year:'numeric', month:'2-digit', day:'2-digit', timeZone:'Europe/Moscow'
}).format(new Date())
const current=months.find(month => month.dataset.last >= moscowDay)
picker.value=current ? current.dataset.flow : 'all'
function showFlow() {
  const all=picker.value==='all'
  document.querySelector('.months').classList.toggle('filtered',!all)
  months.forEach(month=>{month.hidden=!all && month.dataset.flow!==picker.value})
  const includesDecember = all || picker.value === '2026-12'
  const discounted = includesDecember && moscowDay < '2026-12-04'
  const confirmPrice = includesDecember && moscowDay === '2026-12-04'
  document.querySelector('#current-fee').textContent = discounted ? '75 000 ₽' : '80 000 ₽'
  document.querySelector('#usual-fee').hidden = !discounted
  const terms = document.querySelector('#fee-terms')
  terms.hidden = !(discounted || confirmPrice)
  terms.textContent = confirmPrice ? 'Стоимость декабрьского потока на сегодня уточните в офисе' :
    'Для декабрьского потока при регистрации до 4 декабря 2026 года'
}
picker.closest('label').hidden=false
picker.addEventListener('change',showFlow)
showFlow()
