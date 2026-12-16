const {execFileSync} = require('node:child_process')
const assert = require('node:assert/strict')
const plan = require('./studyflow/public/planner')
const example = require('./example.json')
const courses = [...example.courses,
  {name:'Missing',exam_date:null},
  {name:'Past',exam_date:'2030-04-30'},
  {name:'Lookup',chat_focus:'Risk analysis',exam_date:'2030-05-01',open_note:true,readiness:'passing'},
  {name:'Practice',exam_date:null,open_note:true,readiness:'weak'}]
for (const minutes of [0,14,15,30,49,50,65,100,180,1440]) {
  const config = {...example, courses, minutes}
  const reference = JSON.parse(execFileSync('python3',['-c',
    'import json,sys,planner;print(json.dumps(planner.plan(json.load(sys.stdin))))'],
    {input:JSON.stringify(config), cwd:__dirname}))
  const {blocks,deferred,remaining}=plan(config)
  assert.deepEqual(blocks.map(b=>[b.course.name,b.task,b.duration]),
    reference.blocks.map(b=>[b.course,b.task,b.minutes]))
  assert.deepEqual(deferred.map(b=>b.course.name),reference.deferred)
  assert.equal(remaining,reference.minutes_unallocated)
}
console.log('10 browser schedules match planner.py')
const today='2030-05-01'
assert.deepEqual(plan.initialPlan(null,today),{date:today,minutes:150,courses:[]})
assert.deepEqual(plan.initialPlan({...example,demo:true},today),{date:today,minutes:180,courses:[]})
assert.deepEqual(plan.initialPlan(example,today),example)
console.log('Empty, previous demo and existing student plans passed')
