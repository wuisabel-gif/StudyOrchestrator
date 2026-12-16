$('#finder').insertAdjacentHTML('afterbegin',icon('book-open'))
$('#finder').onclick=()=>{
  if(!state.courses.length)return courseForm(null,true)
  show('Plan from chats',`
    <p>Search your ChatGPT export to find relevant messages, or use text from a single chat. Review the suggested task before saving.</p>
    <label>Course<select id="pick">${state.courses.map(c=>'<option>'+esc(c.name)+'</option>').join('')}</select></label>
    <div class="actions"><button type="button" class="primary" id="use-export">Search an export</button><button type="button" id="new-chat-course">New course</button></div>
    <button type="button" id="paste-chat">Use chat text</button>`)
  $('#paste-chat').onclick=()=>courseForm(state.courses[$('#pick').selectedIndex],true)
  $('#new-chat-course').onclick=()=>courseForm(null,true)
  $('#use-export').onclick=()=>searchExport($('#pick').selectedIndex)
}
function searchExport(index=0){
  if(!state.courses.length) return show('Add a course first','<p>Save a course, then choose Plan from chats.</p><button class="primary">Got it</button>')
  show('Search an export',`
    <p>ChatGPT sign-in doesn’t share your chats. Choose a <a href="https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data" target="_blank" rel="noreferrer">ChatGPT export</a> to search it in this browser. No files are uploaded. Saved excerpts stay in this browser profile, even after sign-out.</p>
    <label>Course<select id="target">${state.courses.map(c=>'<option>'+esc(c.name)+'</option>').join('')}</select></label>
    <label>Course name, code or topics<input id="terms" required maxlength="180"></label>
    <small>Separate alternative search phrases with commas.</small>
    <label>Export ZIP or conversation JSON files<input id="files" type="file" accept=".zip,.json" multiple></label>
    <div id="notice" role="status"></div><div id="results"></div>
    <div id="review" hidden>
      <label>Text to analyze<textarea id="excerpt" rows="5" maxlength="1800"></textarea></label>
      <p>Review the selection. You’ll see a suggested exercise and practice result before saving.</p>
      <button class="primary">Review study task</button>
    </div>`,()=>{
      const selected=target()
      const text=$('#excerpt').value.trim().slice(0,1800)
      cleanup()
      courseForm(selected,true,text)
      return false
    })
  const target=()=>state.courses[$('#target').selectedIndex]
  const files=$('#files'), terms=$('#terms'), results=$('#results'), notice=$('#notice'), review=$('#review')
  let chats=[], version=0, debounce
  function search(){
    results.replaceChildren()
    review.hidden=true
    if(!chats.length) return
    const hits=findMatches(chats,terms.value)
    notice.textContent=hits.length?'Best matches · Review the selection below.':'No matches. Try a course code or a specific topic.'
    function update(){
      const selected=hits.filter((_,i)=>results.children[i].querySelector('input').checked).sort((a,b)=>a.date-b.date)
      const text=selected.map(h=>h.title+'\n'+h.text).join('\n\n')
      review.hidden=!selected.length
      $('#excerpt').value=text.slice(-1800)
      notice.textContent=text.length>1800?'Preview shortened to 1,800 characters.':hits.length?'Best matches · Review the selection below.':notice.textContent
    }
    hits.forEach((h,i)=>{
      const label=document.createElement('label')
      label.className='match'
      label.innerHTML='<input type="checkbox" '+(i===0?'checked':'')+'><b>'+esc(h.title)+'</b><div style="white-space:pre-wrap">'+esc(h.text)+'</div>'
      label.onchange=update
      results.append(label)
    })
    update()
  }
  $('#target').onchange=()=>{clearTimeout(debounce);terms.value=[target().name,target().topics].filter(Boolean).join(', ');search()}
  $('#target').selectedIndex=index
  $('#target').onchange()
  terms.oninput=()=>{clearTimeout(debounce);review.hidden=true;results.replaceChildren();debounce=setTimeout(search,250)}
  files.onchange=async()=>{
    const run=++version
    chats=[]
    search()
    notice.textContent='Searching locally…'
    try{
      const selected=[...files.files]
      if(selected.reduce((n,f)=>n+f.size,0)>100*1024*1024 || (selected.length>1&&selected.some(f=>/\.zip$/i.test(f.name))))throw Error('size')
      const loaded=[]
      for(const file of selected){
        const bytes=new Uint8Array(await file.arrayBuffer())
        if(run!==version)return
        for(const chat of readExport(bytes,/\.zip$/i.test(file.name)))loaded.push(chat)
      }
      chats=loaded
      if(!chats.length)throw Error('format')
      search()
    }catch(e){
      chats=[]
      notice.textContent=e.message==='size'?'Extract the ZIP and select conversation JSON files in batches under 100 MB.':'No readable chats found. Try the conversation JSON files inside the export.'
    }
  }
  form.addEventListener('submit',guard,true)
  function guard(e){
    if(review.hidden||!$('#excerpt').value.trim()){
      e.preventDefault();e.stopImmediatePropagation()
      notice.textContent='Select a match and review its context first.'
    }
  }
  modal.onclose=cleanup
  function cleanup(){
    version++;clearTimeout(debounce);chats=[]
    form.removeEventListener('submit',guard,true)
    form.replaceChildren()
    modal.onclose=null
  }
}
