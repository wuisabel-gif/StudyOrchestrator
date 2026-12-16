const $=s=>document.querySelector(s)
const faq=$('#faq'), questions=$('#questions'), tour=$('dialog')
function toggleFAQ(open){
  questions.hidden=!open
  faq.setAttribute('aria-expanded',String(open))
}
faq.onclick=()=>toggleFAQ(questions.hidden)
document.addEventListener('click',e=>{
  if(!faq.contains(e.target) && !questions.contains(e.target)) toggleFAQ(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !questions.hidden){toggleFAQ(false);faq.focus()}
})
document.addEventListener('focusin',e=>{
  if(!questions.contains(e.target) && !faq.contains(e.target)) toggleFAQ(false)
})
try{
  const previous=JSON.parse(localStorage.getItem('studyflow-v1'))
  if(!previous?.demo && previous?.courses?.length) $('#guest').hidden=false
}catch {}

// The tour uses only presentation elements. It never touches a student's plan.
const steps=[...document.querySelectorAll('.steps section')]
let current=0, elapsed=0, interval
function advance(step){
  current=(step+steps.length)%steps.length
  steps.forEach((el,i)=>el.hidden=i!==current)
  $('#step').textContent='Step '+(current+1)+' of '+steps.length
  elapsed=0
  $('.counter').textContent='50:00'
}
function play(active){
  clearInterval(interval)
  tour.classList.toggle('paused',!active)
  $('#pause').textContent=active?'Pause':'Play'
  if(active) interval=setInterval(()=>{
    elapsed++
    if(elapsed>=7) advance(current+1)
    else if(current===2) $('.counter').textContent='49:'+(60-elapsed)
  },1000)
}
$('#how').onclick=()=>{
  advance(0)
  tour.showModal()
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
$('#close').onclick=()=>tour.close()
tour.onclose=()=>play(false)
$('#previous').onclick=()=>advance(current-1)
$('#next').onclick=()=>advance(current+1)
$('#pause').onclick=()=>play(tour.classList.contains('paused'))
