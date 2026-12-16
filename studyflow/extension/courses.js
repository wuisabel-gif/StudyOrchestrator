const account=document.body.dataset.account
const list=document.querySelector('#list')
if(list && /^[a-f0-9]{64}$/.test(account)){
  chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
    if(sender.id===chrome.runtime.id && msg==='studyflow-account')respond(account)
  })
  const panels=new WeakMap()
  let version=0
  function reset(host){
    if(!panels.has(host)) panels.set(host,host.attachShadow({mode:'closed'}))
    const root=panels.get(host)
    root.replaceChildren()
    return root
  }
  function display(host,hits){
    const root=reset(host)
    const style=document.createElement('style')
    style.textContent='details,p{margin:8px 0 0;color:#4b4660;font-size:14px}summary,a{color:#5c22ba;cursor:pointer;font-weight:600}a{display:block;margin-top:8px;overflow-wrap:anywhere}'
    const details=document.createElement('details')
    const summary=document.createElement('summary')
    summary.textContent=hits.length?'Related ChatGPT chats ('+hits.length+')':'No matching ChatGPT titles'
    details.append(summary)
    if(!hits.length){
      const hint=document.createElement('p')
      hint.textContent='Edit the course and add topics that appear in your chat titles.'
      details.append(hint)
    }
    for(const hit of hits){
      const link=document.createElement('a')
      link.textContent=hit.title
      link.href=hit.href
      link.target='_blank'
      link.rel='noopener noreferrer'
      details.append(link)
    }
    root.append(style,details)
  }
  async function refresh(){
    const run=++version
    const hosts=[...list.querySelectorAll('.chat-suggestions')]
    hosts.forEach(reset)
    const status=document.querySelector('#finder-state')
    if(!status) return
    status.hidden=true
    try{
      const courses=hosts.map(h=>({name:h.dataset.course,topics:h.dataset.topics}))
      const results=await chrome.runtime.sendMessage({type:'match-courses',account,courses})
      if(run!==version || !results)return
      status.hidden=false
      status.textContent=results.error?'Chat search unavailable. Check the Course Finder extension.':'Chat title matching is on in Chrome.'
      if(Array.isArray(results))results.forEach((hits,i)=>display(hosts[i],hits))
    }catch{
      if(run!==version)return
      status.hidden=false
      status.textContent='Refresh Studyflow to reconnect Course Finder.'
    }
  }
  new MutationObserver(refresh).observe(list,{childList:true})
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local' && changes.account) refresh()
  })
  refresh()
}
