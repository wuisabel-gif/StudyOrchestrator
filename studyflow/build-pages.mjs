// Produce a standalone project site. Never copy the repo, Worker or local plan data.
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const base = fileURLToPath(new URL('.',import.meta.url))
const out = base+'dist/pages/'
const original = 'https://studyflow-daily-planner.actionintime.chatgpt.site/'
const files = [
  'promo.css','promo.js','studyflow.mp4','studyflow-cover.webp',
  'index.html','planner.html','welcome.css','welcome.js','campus.webp','style.css',
  'books.png','inter.woff2','app.js','planner.js','icons.js','matches.js','context.js',
  'import.js','fflate.js','icons-license.txt','inter-license.txt','fflate-license.txt'
]
const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'">`
mkdirSync(out,{recursive:true})
writeFileSync(out+'.nojekyll','')
for(const file of files){
  const src = base+'public/'+file
  if(!/\.(html|js)$/.test(file)){
    copyFileSync(src,out+file)
    continue
  }
  let content=readFileSync(src,'utf8')
  if(file.endsWith('.html')){
    content=content.replace('<head>', '<head>\n'+policy)
      .replaceAll('</svg></svg>', '</svg>')
      .replaceAll(' even after sign-out',' between visits')
  }
  if(file==='index.html'){
    content=content.replace(/<a class="signin".*?<\/a>/,
      `<div class="hero-actions">
        <a class="signin" href="planner.html">Open study planner</a>
        <button id="watch-promo" aria-haspopup="dialog" aria-controls="promo">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle cx="12" cy="12" r="10"/><path fill="currentColor" stroke="none" d="M9.5 7.5v9l7-4.5z"/>
          </svg> Watch video · 0:24
        </button>
      </div>`)
      .replace('</head>', '<link rel="stylesheet" href="promo.css">\n</head>')
      .replace('</body>', readFileSync(base+'public/promo.html','utf8')+'</body>')
      .replace('<a id="guest" href="/guest" hidden>Open my saved guest plan</a>', '')
      .replace('Sign-in does not share your chats.', 'This planner only uses the text you provide.')
      .replace('After signing in, choose Add course', 'Choose Add course')
      .replace('<summary>Where is my plan saved?</summary>',`<summary>Where is my plan saved?</summary>
          <p>Plans are separate on each site. For a plan created with ChatGPT sign-in, <a href="${original}" rel="noreferrer">open the original Studyflow site</a> in the same browser.</p>`)
    assert.match(content,/class="signin" href="planner.html"/)
    assert.match(content,/id="watch-promo"/)
    assert.match(content,/id="promo"/)
  }
  if(file==='planner.html'){
    content=content.replace(/<a id="auth".*?<\/a>/,'<a id="auth" href="index.html">Home</a>')
    assert.match(content,/id="auth" href="index.html"/)
  }
  if(file==='welcome.js'){
    content=content.replace(/try\{\s*const previous=[\s\S]*?catch \{\}/,
      "try { if(JSON.parse(localStorage.getItem('studyflow-pages-v1'))?.courses?.length) $('.signin').textContent='Resume study planner' } catch {}")
  }
  if(file==='app.js'){
    content=content.replace(/const account=document.body.dataset.account[\s\S]*?let state/, "const storageKey='studyflow-pages-v1'\nlet state")
      .replace('Sign-in alone can’t read chat history.', 'Only the text you provide is analyzed.')
    assert.match(content,/const storageKey='studyflow-pages-v1'/)
  }
  if(file==='import.js'){
    content=content.replace('ChatGPT sign-in doesn’t share your chats. ', '').replace(', even after sign-out',' between visits')
  }
  if(file.endsWith('.html') || ['app.js','welcome.js','import.js'].includes(file)){
    assert.doesNotMatch(content,/\/(sign(in|out)-with-chatgpt|guest)|(?:href|src)="\//)
    for(const [,link] of content.matchAll(/(?:href|src)="(?!https:)([^"?#]+)/g)){
      assert.ok(files.includes(link), 'Unknown asset '+link)
    }
  }
  writeFileSync(out+file,content)
}
assert.deepEqual(readdirSync(out).sort(),[...files,'.nojekyll'].sort())
console.log('Static Pages build verified at '+out)
