const assert = require('node:assert/strict')
global.fflate = require('./studyflow/public/fflate.js')
const {readExport,findMatches}=require('./studyflow/public/matches')
const chats=[
  {title:'Calculus II review',current_node:'b',mapping:{
    a:{message:{author:{role:'user'},content:{parts:['I got stuck on integration by parts.']}}},
    b:{parent:'a',message:{author:{role:'assistant'},content:{parts:['Choose u first.']}}},
    c:{message:{author:{role:'user'},content:{parts:['Inactive branch']}}}
  }},
  {title:'Other',messages:[{role:'user',content:'Calculus II was yesterday.'}]},
  {title:'Unrelated',messages:[{role:'user',content:'No match'}]}
]
const bytes=new TextEncoder().encode(JSON.stringify(chats))
const zip=fflate.zipSync({'data/conversations-000.json':bytes,'other.json':bytes})
for(const parsed of [readExport(bytes,false),readExport(zip,true)]){
  const hits=findMatches(parsed,'Calculus II, MATH 102')
  assert.equal(hits.length,2)
  assert.equal(hits[0].title,chats[0].title)
  assert.match(hits[0].text,/stuck/)
  assert.match(hits[0].text,/Choose u/)
  assert.doesNotMatch(hits[0].text,/Inactive/)
  assert.equal(findMatches(parsed,'History').length,0)
}
if(process.argv[2])require('fs').writeFileSync(process.argv[2],zip)
console.log('Course matching passed')

const {chatSuggestion,coursePrompt}=require('./studyflow/public/context')
const plan=require('./studyflow/public/planner')
assert.ok(coursePrompt('Math').includes('Course: Math'))
const untouched=chatSuggestion('You said:\nHow do I solve integration by parts?\nChatGPT said:\nI failed to finish the problem.', 'Math')
assert.equal(untouched.result,null)
assert.match(untouched.exercise,/differentiating/)
const failed='I couldn’t complete the problem on integration by parts.'
const weak=chatSuggestion('You · '+failed+'\nChatGPT · Study hard.', 'Math')
assert.equal(weak.result,'weak')
assert.equal(weak.focus,'integration by parts')
const passed=chatSuggestion(failed+'\nI passed a timed quiz on integrals.', 'Math')
assert.equal(passed.result,'passing')
assert.equal(passed.focus,'integrals')
const summary='Course: Math\nFocus: Geometric series\nEvidence: “I could not start the problem.”\nExercise: Derive the sum of the first ten powers of 2.'
assert.ok(chatSuggestion(summary,'History').error)
assert.equal(chatSuggestion(summary,'Math').result,'weak')
assert.equal(chatSuggestion(summary,'Math').exercise,'Derive the sum of the first ten powers of 2.')
assert.equal(chatSuggestion('https://chatgpt.com/c/1234','Math'),null)
assert.equal(chatSuggestion('Assistant: I couldn’t start the problem.', 'Math'),null)
assert.equal(chatSuggestion('What if I could not start the problem?', 'Math').result,null)
assert.equal(chatSuggestion('I passed a quiz.', 'Math').result,null)
assert.equal(chatSuggestion('No matching conversations','Math'),null)
assert.equal(chatSuggestion('I passed an untimed quiz.', 'Math').result,null)
const calc={name:'Math',open_note:true,exam_date:'2030-05-04'}
const schedule=s=>plan({date:'2030-05-01',minutes:100,courses:[
  {name:'History',exam_date:'2030-05-03'},
  {...calc,readiness:s.result||'unknown',practice:s.exercise,chat_focus:s.focus}
]}).blocks
assert.equal(schedule(untouched)[0].course.name,'History')
assert.equal(schedule(weak)[0].course.name,'Math')
assert.equal(schedule(weak)[0].task,weak.exercise)
assert.equal(schedule(weak)[0].duration,50)
assert.equal(schedule(passed)[1].duration,15)
assert.match(schedule(passed)[1].task,/integrals/)
console.log('Evidence, exercise, session priority and timed checks passed')
const mixed='Course: Math\nYou: I passed a timed check on factoring.\nChatGPT: Practice problem: Factor x² − 2x + 1.\nCourse: Physics\nYou: I could not solve the problem on force.'
const filtered=chatSuggestion(mixed,'Math')
assert.equal(filtered.result,'passing')
assert.equal(filtered.exercise,'Factor x² − 2x + 1.')
assert.equal(chatSuggestion(mixed,'Physics').result,'weak')
assert.ok(chatSuggestion(mixed,'English').error)

const rule='My professor wants us to show how we chose u and dv.'
const example=chatSuggestion('You: I couldn’t finish the problem on integration by parts. '+rule,'Math')
assert.equal(example.convention,rule)
assert.equal(example.result,'weak')
assert.match(example.exercise,/u and dv/)
assert.equal(chatSuggestion('You: '+rule,'Math').result,null)
assert.equal(chatSuggestion('You: How do I integrate?\nChatGPT: Your professor probably wants a proof.','Math').convention,'')
assert.equal(chatSuggestion('You: My professor requires a proof?','Math').convention,'')
assert.equal(chatSuggestion(summary+'\nConvention: Use sigma notation.','Math').convention,'Use sigma notation.')
assert.equal(chatSuggestion(summary+'\nConvention: Unknown','Math').convention,'')
const archive=[
  {title:'Math',messages:[{role:'user',content:rule},{role:'assistant',content:'Try a problem.'},
    {role:'user',content:failed},{role:'assistant',content:'The instructor requires a calculator.'}]},
  {title:'Physics',messages:[{role:'user',content:'My professor requires SI units.'}]}
]
const mathMatch=findMatches(archive,'Math')[0]
assert.equal(chatSuggestion(mathMatch.text,'Math').convention,rule)
assert.doesNotMatch(mathMatch.text,/SI units/)
assert.equal(chatSuggestion(findMatches(archive,'Physics')[0].text,'Physics').convention,'My professor requires SI units.')
console.log('Course conventions from chats, summaries and separate export matches passed')
