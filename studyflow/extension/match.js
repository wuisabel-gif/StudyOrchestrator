function words(text){
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}
function courseTerms(name,topics){
  const clean=words(name)
  const code=clean.match(/\b[a-z]{2,8} ?\d{1,4}[a-z]?\b/)?.[0]
  const plain=code?clean.replace(code,'').trim():clean
  const terms=[clean,plain,...topics.split(',').map(words)]
  if(code) terms.push(code.replace(' ',''),code.replace(/([a-z]) *(\d)/,'$1 $2'))
  return [...new Set(terms.filter(t=>t.length>=2&&!/^\d+$/.test(t)))]
}
function titleMatches(history,course){
  const terms=courseTerms(course.name,course.topics)
  const byId=new Map()
  for(const item of history){
    if(!item.title)continue
    let url
    try{ url=new URL(item.url) }catch{continue}
    if(url.origin!=='https://chatgpt.com'||url.username||url.password) continue
    const id=url.pathname.match(/^\/(?:g\/[a-z0-9_-]+\/)?c\/([a-z0-9-]{8,})\/?$/i)?.[1]
    if(!id) continue
    const padded=' '+words(item.title)+' '
    const rank=terms.reduce((n,t)=>n+(padded.includes(' '+t+' ')?1:0),0)
    if(!rank) continue
    const time=item.lastVisitTime||0
    if(!byId.has(id)||byId.get(id).time<time){
      byId.set(id,{title:item.title.slice(0,150),href:url.origin+url.pathname,time,rank})
    }
  }
  return [...byId.values()].sort((a,b)=>b.rank-a.rank||b.time-a.time).slice(0,5)
    .map(({title,href})=>({title,href}))
}
if(typeof module!=='undefined') module.exports={titleMatches}
