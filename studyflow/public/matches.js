const extractConvention=typeof module!=='undefined'?require('./context').courseConvention:courseConvention
// Search visible turns on the active conversation branch only.
function turns(chat){
  const nodes=chat.mapping||{}
  let chain=[]
  if(chat.current_node && Object.hasOwn(nodes,chat.current_node)){
    const seen=new Set()
    for(let id=chat.current_node;id && nodes[id] && !seen.has(id);id=nodes[id].parent){
      seen.add(id)
      chain.push(nodes[id].message)
    }
    chain.reverse()
  }else chain=chat.messages||Object.values(nodes).map(n=>n?.message)
  return chain.flatMap(m=>{
    const role=m?.author?.role||m?.role
    if(!['assistant','user'].includes(role)||m.metadata?.is_visually_hidden_from_conversation) return []
    const text=typeof m.content==='string'?m.content:m.content?.parts?.filter?.(p=>typeof p==='string').join(' ')
    return text?[{role,text:text.replace(/\s+/g,' ').trim()}]:[]
  })
}
function normalize(s){
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}
function findMatches(chats,query){
  const terms=query.split(',').map(normalize).filter(Boolean)
  if(!terms.length) return []
  function score(text){
    const words=' '+normalize(text)+' '
    return terms.reduce((n,t)=>n+(words.includes(' '+t+' ')?1:0),0)
  }
  const results=[]
  for(const chat of chats){
    if(!chat||typeof chat!=='object') continue
    const title=String(chat.title||'Untitled chat')
    const heading=score(title)
    const messages=turns(chat)
    let best=-1, rank=0, count=0
    messages.forEach(({text,role},i)=>{
      const hit=score(text)
      if(!heading&&!hit) return
      if(hit) count++
      const points=hit*4+(role==='user'?2:0)+Number(/stuck|confus|wrong|mistake|didn.t understand|exam|practice|struggl|couldn.t/i.test(text))
      if(points>=rank){best=i;rank=points}
    })
    if(best<0) continue
    const excerpt=m=>{
      let start=0
      if(m.text.length>320){
        const pos=terms.map(t=>m.text.toLowerCase().indexOf(t)).filter(n=>n>=0)
        if(pos.length) start=Math.max(0,Math.min(...pos)-90)
      }
      return (m.role==='user'?'You':'ChatGPT')+' · '+(start?'…':'')+m.text.slice(start,start+320)+(start+320<m.text.length?'…':'')
    }
    const pair=[messages[best]]
    if(pair[0].role==='user' && messages[best+1]?.role==='assistant') pair.push(messages[best+1])
    else if(pair[0].role==='assistant' && messages[best-1]?.role==='user') pair.unshift(messages[best-1])
    const snippets=pair.map(excerpt)
    let rule=''
    for(let i=messages.length-1;i>=0&&!rule;i--){
      if(messages[i].role==='user')rule=extractConvention(messages[i].text)
    }
    if(rule && !snippets.some(s=>s.includes(rule)))snippets.push('You · '+rule)
    results.push({title:title.slice(0,100),text:snippets.join('\n'),rank:heading*12+rank+Math.min(count,5),date:Number(chat.update_time)||0})
  }
  return results.sort((a,b)=>b.rank-a.rank||b.date-a.date).slice(0,12)
}
function readExport(bytes,zip){
  const max=100*1024*1024
  let total=0
  const files=zip?Object.values(fflate.unzipSync(bytes,{filter:file=>{
    if(!/(^|\/)conversations?([_-]?\d+)?\.json$/i.test(file.name))return false
    total+=file.originalSize
    if(total>max) throw Error('size')
    return true
  }})):[bytes]
  return files.flatMap(data=>{
    const json=JSON.parse(new TextDecoder().decode(data))
    if(Array.isArray(json)) return json
    if(Array.isArray(json?.conversations))return json.conversations
    return json?.mapping?[json]:[]
  })
}
if(typeof module!=='undefined')module.exports={findMatches,readExport}
