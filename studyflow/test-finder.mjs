import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import fflate from './public/fflate.js'

const worker=(await import('data:text/javascript;base64,'+readFileSync('dist/server/index.js','base64'))).default
const response=await worker.fetch(new Request('https://example.org/studyflow-finder.zip'))
assert.equal(response.headers.get('Content-Type'),'application/zip')
const files=fflate.unzipSync(new Uint8Array(await response.arrayBuffer()))
for(const [path,data] of Object.entries(files)){
  assert.deepEqual(Buffer.from(data),readFileSync('extension/'+path))
}
const manifest=JSON.parse(fflate.strFromU8(files['manifest.json']))
assert.deepEqual(manifest.permissions,['storage'])
assert.deepEqual(manifest.optional_permissions,['history'])
const url='https://chatgpt.com/c/12345678'
const visits=[
  {url:url+'?private=discard',title:'CS 50 exam review',lastVisitTime:3},
  {url,title:'CS50 exam',lastVisitTime:1},
  {url:'https://chatgpt.com/g/g-class/c/abcdefab-cdef',title:'Hash tables'},
  {url:'https://chatgpt.com/c/aaaabbbb',title:'CS501 notes'},
  {url:'https://chatgpt.com.example.org/c/aaaacccc',title:'CS50'},
  {url:'https://chatgpt.com/share/abcdef01',title:'CS50'},
  {url:'https://example.org/other',title:'CS50 chatgpt.com'}
]
let receive,granted=false,requests=0
const account='a'.repeat(64)
const chrome={
  runtime:{id:'test',onMessage:{addListener(fn){receive=fn}}},
  storage:{local:{async get(){return {account}}}},
  permissions:{async contains(){return granted},onRemoved:{addListener(){}}},
  history:{async search({text,maxResults,startTime}){
    assert.equal(text,'chatgpt.com')
    assert.equal(maxResults,5000)
    assert.ok(startTime>0)
    requests++
    return visits
  }}
}
runInNewContext(fflate.strFromU8(files['match.js'])+'\n'+fflate.strFromU8(files['worker.js']),{chrome,URL,importScripts(){}})
const sender={origin:'https://studyflow-daily-planner.actionintime.chatgpt.site',frameId:0,id:'test',tab:{}}
const message={type:'match-courses',account,courses:[{name:'CS50',topics:'hash tables, recursion'}]}
const send=msg=>new Promise(resolve=>receive(msg,sender,resolve))
assert.equal(receive(message,{...sender,origin:'https://example.org'},assert.fail),undefined)
assert.equal(await send(message),null)
granted=true
assert.equal(await send({...message,account:'guest'}),null)
assert.equal(await send({...message,account:'b'.repeat(64)}),null)
assert.equal(requests,0)
const results=await send(message)
assert.deepEqual(JSON.parse(JSON.stringify(results)),[[{title:'CS 50 exam review',href:url},{title:'Hash tables',href:visits[2].url}]])
assert.equal(requests,1)
console.log('Extension package, permission checks and synthetic title matches passed')
