// Keep scoring and block lengths aligned with planner.py.
function plan({date, minutes, courses}) {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) throw RangeError('Invalid budget')
  const queue = []
  for (const course of courses) {
    const {exam_date, readiness, open_note} = course
    const days = exam_date ? (Date.parse(exam_date) - Date.parse(date)) / 86400000 : null
    if (days !== null && days < 0) continue
    const check = open_note && readiness !== 'weak'
    const passing = readiness === 'passing'
    const priority = check ? Number(days !== null && days <= 2) * 2 :
      (readiness === 'weak' ? 3 : 1) + (days === null ? 0 : Math.max(0, 5 - days))
    const checkTask = passing ? 'Quick timed lookup check' : 'Index notes and attempt two timed questions'
    const task = check ? checkTask + (course.chat_focus ? ' · '+course.chat_focus : '') :
      course.practice || 'Attempt one timed problem and review errors'
    queue.push({course, days, priority, task, duration: check ? (passing ? 15 : 30) : 50})
  }
  queue.sort((a,b) => b.priority - a.priority || (a.days ?? Infinity) - (b.days ?? Infinity) ||
    (a.course.name < b.course.name ? -1 : a.course.name > b.course.name ? 1 : 0))
  const blocks = [], deferred = []
  for (const item of queue) {
    if (item.duration > minutes) deferred.push(item)
    else {
      blocks.push(item)
      minutes -= item.duration
    }
  }
  return {blocks, deferred, remaining: minutes}
}
if (typeof module !== 'undefined') module.exports = plan

// Only legacy demos have the demo flag. Preserve actual plans and time budgets.
function initialPlan(saved, date) {
  if (saved && !saved.demo && Array.isArray(saved.courses)) return saved
  return {date, minutes:saved?.minutes ?? 150, courses:[]}
}
if (typeof module !== 'undefined') module.exports.initialPlan = initialPlan
