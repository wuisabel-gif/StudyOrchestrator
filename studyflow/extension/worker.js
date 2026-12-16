importScripts('match.js')
const origin='https://studyflow-daily-planner.actionintime.chatgpt.site'
async function findCourses(message){
  const {account}=await chrome.storage.local.get('account')
  if(!account || account!==message.account || !await chrome.permissions.contains({permissions:['history']}))return null
  const courses=message.courses
  if(!Array.isArray(courses)||courses.length>100||!courses.every(c=>
    typeof c?.name==='string' && c.name.length<=65 && typeof c.topics==='string' && c.topics.length<=180)) return null
  if(!courses.length) return []
  // The query is fixed. Never send course names to Chrome's history search.
  const visits=await chrome.history.search({text:'chatgpt.com',startTime:Date.now()-365*86400000,maxResults:5000})
  return courses.map(c=>titleMatches(visits,c))
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id || sender.frameId!==0 || !sender.tab || sender.tab.incognito ||
    sender.origin!==origin || message?.type!=='match-courses') return
  findCourses(message).then(respond,()=>respond({error:true}))
  return true
})
chrome.permissions.onRemoved.addListener(event=>{
  if(event.permissions?.includes('history'))chrome.storage.local.remove('account')
})
