const $ = selector => document.querySelector(selector)
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
const esc = s => String(s ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const dateKey = (offset=0) => {
  const d = new Date()
  return new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()+offset)).toISOString().slice(0,10)
}
const duration = m => [m>=60 && Math.floor(m/60)+'h', (m%60 || !m) && m%60+'m'].filter(Boolean).join(' ')
const subjects = ['sigma','leaf','landmark','flask-conical','book','music','globe','code']
const account=document.body.dataset.account
const signedIn=account!=='guest'
const storageKey='studyflow-v1'+(signedIn?'-'+account:'')
if(signedIn){
  $('#auth').href='/signout-with-chatgpt?return_to=%2F'
  $('#auth').textContent='Sign out'
}
let state
try { state = JSON.parse(localStorage.getItem(storageKey)) } catch {}
state = initialPlan(state, dateKey())
let editing = false
const modal = $('dialog'), form = $('form')
for (const [id,name] of Object.entries({brand:'layers',planner:'calendar',courses:'book-open',help:'circle-question-mark',settings:'graduation-cap',add:'plus',close:'x'}))
  $('#'+id).insertAdjacentHTML('afterbegin',icon(name))
$('.tip').insertAdjacentHTML('afterbegin',icon('lightbulb'))

function render(){
  if(state.date !== dateKey()){
    state.date=dateKey()
    for(const c of state.courses){ delete c.done; delete c.left; delete c.end }
  }
  try { localStorage.setItem(storageKey,JSON.stringify(state)) }
  catch { $('#warning').hidden=false }
  const {blocks,deferred,remaining}=plan(state)
  const total=blocks.length, done=blocks.filter(b=>b.course.done).length
  const percent=(total?Math.round(done/total*100):0)+'%'
  $('#ring').style.setProperty('--p',percent)
  $('#ring').textContent=percent
  $('#complete').textContent=`${done} of ${total} session${total===1?'':'s'} complete`
  $('#planned').innerHTML=icon('clock')+'<span><b>'+duration(state.minutes-remaining)+'</b> planned</span>'
  $('#date').innerHTML=icon('calendar')+new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})
  $('#time').innerHTML=icon('clock')+'<span><b>'+duration(state.minutes)+'</b> available</span>'+icon('pencil')
  $('#planner').toggleAttribute('aria-current',!editing)
  $('#courses').toggleAttribute('aria-current',editing)
  $('h2').textContent=editing?'Courses':'Study sessions'
  $('#count').textContent=editing?'':total+' session'+(total===1?'':'s')
  $('#advice').textContent=blocks.some(b=>b.course.open_note && b.course.readiness!=='weak')?
    'For open-note exams, stop after the timed check unless it reveals a gap.':'Break big topics into smaller, focused sessions for better retention.'
  const list=$('#list')
  list.replaceChildren()
  function row(c,block){
    const el=document.createElement('article')
    el.className='row'
    const exam=!c.exam_date?'Confirm exam date':!block?'Exam · '+c.exam_date:block.days===0?'Exam today':block.days===1?'Exam tomorrow':'Exam in '+block.days+' days'
    const action= !block?'Edit':c.done?'Reopen':c.left!=null?'Resume':'Start'
    el.innerHTML=`<div class="subject c${c.symbol%4}">${icon(subjects[c.symbol])}</div>
      <div><button class="name">${esc(c.name)}</button>${esc(block?block.task:c.open_note?'Open notes':'Closed notes')}
      <div class="meta">${block?icon('clock')+'<strong>'+block.duration+' min</strong><i></i>':''}${esc(exam)}</div></div>
      <button class="play ${block&&c.done?'done':''}" aria-label="${action} ${esc(c.name)}">${icon(!block?'pencil':c.done?'check':'play')}</button>`
    el.querySelector('.name').onclick=()=>courseForm(c)
    el.querySelector('.play').onclick=()=>block?focusSession(block):courseForm(c)
    const suggestions=document.createElement('div')
    suggestions.className='chat-suggestions'
    suggestions.dataset.course=c.name
    suggestions.dataset.topics=c.topics||''
    el.querySelector('.name').parentNode.append(suggestions)
    const useChat=document.createElement('button')
    useChat.className='use-chat'
    useChat.textContent='Use chat text'
    useChat.setAttribute('aria-label','Use chat text for '+c.name)
    useChat.onclick=()=>courseForm(c,true)
    suggestions.before(useChat)
    if(c.convention){
      const guidance=document.createElement('div')
      guidance.className='guidance'
      guidance.innerHTML='<b>Course rule</b> '+esc(c.convention)
      suggestions.before(guidance)
    }
    if(c.context){
      const details=document.createElement('details')
      details.innerHTML='<summary>Chat context</summary><p>'+esc(c.context)+'</p>'
      el.querySelector('.name').parentNode.append(details)
    }
    list.append(el)
  }
  if(editing) state.courses.forEach(c=>row(c))
  else blocks.forEach(b=>row(b.course,b))
  if(!state.courses.length){
    list.innerHTML='<div class="empty welcome"><h3>Add your first course</h3><p>Add a course on its own, or paste chat text to suggest a practice task and see how it fits your day.</p><button class="primary">Add a course</button></div>'
    list.querySelector('button').onclick=()=>courseForm()
  }else if(!list.children.length) list.innerHTML='<div class="empty">'+(deferred.length?'Increase your available time to fit a full session.':'Add a course with an upcoming or unconfirmed exam to get started.')+'</div>'
  if(!editing && deferred.length){
    list.insertAdjacentHTML('beforeend','<p>Outside today’s budget · '+duration(remaining)+' left</p>')
    deferred.forEach(b=>row(b.course))
  }
}
function show(title,html,save){
  $('#title').textContent=title
  form.innerHTML=html
  form.onsubmit=e=>{e.preventDefault(); if(save && save()===false)return; modal.close(); render()}
  modal.showModal()
}
function courseForm(c,fromChats=false,excerpts=''){
  const field=name=>form.elements.namedItem(name)
  const adding=!c
  show(adding?'Add course':'Edit course',`
    <label>Course name<input name="subject" required maxlength="65" pattern=".*\\S.*" value="${esc(c?.name)}"></label>
    <details class="context-fields" id="chat-panel" ${fromChats?'open':''}>
      <summary>Plan from chat text</summary>
      <p>Paste a conversation with the newest attempt last. To skip copying, save the course and choose Plan from chats → Search an export.</p>
      <details class="summary-guide">
        <summary>Have several chats?</summary>
        <p>Copy this prompt into a relevant <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">ChatGPT conversation</a>. It asks for a summary using available history, which may be incomplete. Paste the reply below.</p>
        <textarea id="prompt" aria-label="Course prompt" rows="4" readonly></textarea>
        <button type="button" id="copy-prompt">Copy prompt</button>
      </details>
      <label>Chat text or summary<textarea id="source" rows="5" placeholder="Paste the messages or ChatGPT’s reply here"></textarea></label>
      <p class="fine">Studyflow processes this text locally. It saves only the fields you review below.</p>
      <button type="button" id="analyze">Suggest a study task</button>
      <div role="status" id="chat-notice"></div>
    </details>
    <section id="draft" hidden><strong>Review your plan</strong><p id="reason"></p><div id="projection"></div></section>
    <label id="evidence-label" hidden>Evidence to keep<textarea name="context" rows="3" maxlength="1800"></textarea></label>
    <label id="focus-label" hidden>Study focus<input name="skill" maxlength="80"></label>
    <label>Professor’s conventions (optional)<textarea name="convention" maxlength="220" rows="2" placeholder="Show every step and round to three significant figures.">${esc(c?.convention)}</textarea></label>
    <label>Last practice result<select name="result"><option value="unknown">Not checked yet</option><option value="weak">Couldn’t start or finish a task</option><option value="passing">Passed a timed check</option></select></label>
    <label>Practice task (optional)<textarea rows="3" name="task" maxlength="180" placeholder="Try a past exam question">${esc(c?.practice)}</textarea></label>
    <label>Exam date (optional)<input name="exam" type="date" max="9999-12-31" value="${esc(c?.exam_date)}"></label>
    <label>Exam format<select name="format"><option>Closed notes</option><option>Open notes</option></select></label>
    <label>Course icon<select name="symbol">${['Math','Nature','History','Science','Reading','Music','World','Coding'].map(n=>'<option>'+n+'</option>').join('')}</select></label>
    <div class="actions"><button class="primary" id="save-course">Save course</button>${adding?'':'<button type="button" class="danger">Delete course</button>'}</div>`,()=>{
      if(source.value.trim() && source.value!==reviewed){
        analyze()
        return false
      }
      const next=readCourse()
      if(adding) state.courses.push(next)
      else {
        if(c.open_note!==next.open_note || c.readiness!==next.readiness || c.practice!==next.practice || (c.chat_focus||'')!==next.chat_focus){
          delete c.done;delete c.left;delete c.end
        }
        Object.assign(c,next)
      }
    })
  modal.scrollTop=0
  field('format').selectedIndex=c?.open_note?1:0
  field('result').value=c?.readiness||'unknown'
  field('symbol').selectedIndex=c?.symbol??(state.courses.length%subjects.length)
  field('context').value=c?.context||''
  $('#evidence-label').hidden=!c?.context
  const source=$('#source')
  field('skill').value=c?.chat_focus||''
  $('#focus-label').hidden=!c?.chat_focus
  let reviewed=''
  let suggestedRule=''
  function readCourse(){
    return {name:field('subject').value.trim(),exam_date:field('exam').value||null,
      open_note:field('format').selectedIndex===1, readiness:field('result').value,
      practice:field('task').value.trim(),symbol:field('symbol').selectedIndex,
      convention:field('convention').value.trim(),topics:c?.topics||'',context:field('context').value.trim(),chat_focus:field('skill').value.trim()}
  }
  function preview(){
    if($('#draft').hidden)return
    const next=readCourse()
    const courses=adding?[...state.courses,next]:state.courses.map(item=>item===c?next:item)
    const {blocks,deferred}=plan({...state,courses})
    const i=blocks.findIndex(b=>b.course===next)
    const slot=blocks[i]
    $('#projection').textContent=slot?
      'Session '+(i+1)+' of '+blocks.length+' · '+slot.duration+' min'+(slot.task!==next.practice?' · '+slot.task:''):
      deferred.some(b=>b.course===next)?'Outside today’s time budget. Increase available minutes to fit this session.':'Past exam · no session scheduled.'
  }
  let originalResult=field('result').value
  field('result').onchange=()=>{originalResult=field('result').value}
  function analyze(){
    const name=field('subject').value.trim()
    if(!name){field('subject').focus();field('subject').reportValidity();return}
    const suggestion=chatSuggestion(source.value,name,c?.topics)
    if(!suggestion || suggestion.error){
      $('#chat-notice').textContent=suggestion?.error||'Paste your own messages about a course task or a summary with evidence and an exercise. Links alone can’t be read.'
      $('#chat-panel').open=true
      source.focus()
      return
    }
    reviewed=source.value
    if(field('convention').value===suggestedRule){
      suggestedRule=suggestion.convention
      field('convention').value=suggestedRule
    }
    field('skill').value=suggestion.focus
    $('#focus-label').hidden=false
    field('context').value=suggestion.evidence
    field('task').value=suggestion.exercise
    field('result').value=suggestion.result||originalResult
    $('#evidence-label').hidden=false
    $('#reason').textContent=(suggestion.result==='weak'?'The text suggests an unfinished task. This raises practice priority.':
      suggestion.result==='passing'?'The text suggests a timed pass. Open-note checks can be shorter.':
      'No clear result found. The previous practice result still applies.')+' Verify the evidence and edit the task before saving.'
    $('#chat-notice').textContent=''
    $('#chat-panel').open=false
    $('#draft').hidden=false
    $('#save-course').textContent='Save and update plan'
    preview()
    $('#draft').scrollIntoView({block:'nearest'})
  }
  function updatePrompt(){
    const name=field('subject').value.trim()
    $('#prompt').value=name?coursePrompt(name):'Enter a course name above to create a prompt.'
    $('#copy-prompt').disabled=!name
    $('#copy-prompt').textContent='Copy prompt'
  }
  updatePrompt()
  field('subject').oninput=()=>{updatePrompt();if(source.value.trim())reviewed=''}
  $('#copy-prompt').onclick=async e=>{
    const button=e.currentTarget
    try{await navigator.clipboard.writeText($('#prompt').value);button.textContent='Copied'}
    catch{$('#prompt').select();button.textContent='Select and copy the prompt above'}
  }
  $('#analyze').onclick=analyze
  source.value=excerpts||(fromChats&&!c?.chat_focus?c?.context:'')||''
  reviewed=excerpts?'':source.value
  form.oninput=preview
  modal.onclose=()=>{form.oninput=null;form.replaceChildren();modal.onclose=null}
  if(excerpts)analyze()
  if(c) $('.danger').onclick=()=>{
    form.oninput=null
    show('Delete course?',`<p>Remove ${esc(c.name)} and its progress?</p><button class="primary">Delete</button>`,()=>{
      state.courses.splice(state.courses.indexOf(c),1)
    })
  }
}
function focusSession({course:c,task,duration}){
  if(c.done) return show(c.name,'<p>Session complete.</p><button class="primary">Mark incomplete</button>',()=>{c.done=false})
  let left=c.left??duration*60
  let end=c.end??Date.now()+left*1000
  let finished=false
  const drill=c.open_note && c.readiness!=='weak' && c.chat_focus && c.practice
    ? '<p><b>Practice question</b><br>'+esc(c.practice)+'</p><p>Stop after the check unless it reveals a gap.</p>':''
  const guidance=c.convention?'<p class="guidance"><b>Course rule</b> '+esc(c.convention)+'</p>':''
  show(c.name,`<p>${esc(task)}</p>${guidance}${drill}${c.context?'<details open><summary>Chat context</summary><p>'+esc(c.context)+'</p></details>':''}<div id="timer"></div><div class="actions"><button type="button" id="pause">Pause</button><button class="primary">Complete session</button></div>`,()=>{
    finished=true
    c.done=true
    delete c.left;delete c.end
  })
  function tick(){
    if(end) left=Math.max(0,Math.ceil((end-Date.now())/1000))
    $('#timer').textContent=left?[Math.floor(left/60),left%60].map(n=>String(n).padStart(2,'0')).join(':'):'Time’s up'
    $('#pause').hidden=!left
  }
  function persist(){c.left=left;c.end=end;render()}
  $('#pause').onclick=()=>{
    tick()
    end=end?null:Date.now()+left*1000
    $('#pause').textContent=end?'Pause':'Resume'
    persist()
  }
  tick(); persist()
  const interval=setInterval(tick,250)
  modal.onclose=()=>{
    clearInterval(interval)
    modal.onclose=null
    if(!finished){tick();end=null;persist()}
  }
}
function clearPlan(){
  show('Start fresh?', '<p>Remove all courses and progress from this browser?</p><button class="primary">Clear plan</button>',()=>{
    state.courses=[]
  })
}
$('#settings').onclick=$('#time').onclick=()=>{
  show('Plan settings',`<label>Available minutes today<input name="minutes" type="number" required min="0" max="1440" value="${state.minutes}"></label><p>Your courses are stored only in this browser. Progress resets each day.</p><div class="actions"><button class="primary">Save time</button><button class="danger" type="button">Start fresh</button></div>`,()=>state.minutes=Number(form.elements.minutes.value))
  $('.danger').onclick=clearPlan
}
$('#help').onclick=()=>show('Using Studyflow','<p>Set your available minutes, then add your courses. Leave unconfirmed dates blank. Earlier exams and unfinished practice get priority.</p><p>Choose a course name to edit it. Play starts a timer. Closing it pauses the session. Mark it complete to update your progress.</p><p>Practice takes 50 minutes. For open notes, stop after a 30-minute check, or 15 minutes after a timed pass. If you couldn’t finish a representative question, update your result for a full practice session.</p><button class="primary">Got it</button>')
$('#close').onclick=()=>modal.close()
$('#add').onclick=()=>courseForm()
$('#planner').onclick=()=>{editing=false;render()}
$('#courses').onclick=()=>{editing=true;render()}
setInterval(()=>{if(!modal.open && state.date!==dateKey())render()},30000)
render()
