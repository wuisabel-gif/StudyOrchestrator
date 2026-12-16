import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const worker=(await import('data:text/javascript;base64,'+readFileSync('dist/server/index.js','base64'))).default
async function html(path,user){
  const headers=user?{'oai-authenticated-user-id':user,'oai-authenticated-user-email':'student@example.org'}:{}
  const res=await worker.fetch(new Request('https://example.org'+path,{headers}))
  assert.equal(res.headers.get('Cache-Control'),'private, no-store')
  return res.text()
}
async function key(user){
  const planner=await html('/',user)
  assert.match(planner,/Today’s plan/)
  assert.doesNotMatch(planner,/Calculus II|Exploring a sample plan/)
  return planner.match(/data-account="([a-f0-9]{64})"/)[1]
}
for(const path of ['/','/index.html','/planner.html']){
  const welcome=await html(path)
  assert.match(welcome,/href="\/signin-with-chatgpt\?return_to=%2F"/)
  assert.match(welcome,/<dialog[^>]*>[\s\S]*Calculus II/)
  assert.doesNotMatch(welcome,/Today’s plan|src="app.js/)
  assert.doesNotMatch(welcome.split('<dialog')[0],/Calculus II/)
}
assert.match(await html('/guest'),/data-account="guest"/)
assert.notEqual(await key('a'),await key('b'))
assert.equal(await key('a'),await key('a'))
console.log('Welcome page, guest access and signed-in account separation passed')
for(const page of [await html('/'),await html('/','a')]){
  const scripts=Array.from(page.matchAll(/<script defer src="([^"]+)"/g), m=>m[1])
  assert.ok(scripts.length>0)
  for(const name of scripts){
    assert.match(name,/^[a-f0-9]{12}-/)
    const response=await worker.fetch(new Request('https://example.org/'+name))
    assert.equal(await response.text(),readFileSync('public/'+name.slice(13),'utf8'))
  }
}
