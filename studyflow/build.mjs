import {createHash} from 'node:crypto'
import fflate from './public/fflate.js'
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs'
const assets = {}
for (const name of ['index.html','planner.html','welcome.css','welcome.js','campus.webp','style.css','books.png','inter.woff2','app.js','planner.js','icons.js','matches.js','context.js','import.js','fflate.js','icons-license.txt','inter-license.txt','fflate-license.txt']) {
  const mime = {js:'text/javascript',html:'text/html',css:'text/css',txt:'text/plain',png:'image/png',webp:'image/webp',woff2:'font/woff2'}[name.split('.').pop()]
  assets['/'+name] = [mime,readFileSync('public/'+name,'base64')]
}
// Some shared caches ignore query parameters. Fingerprint each JS and CSS path.
for(const page of ['/index.html','/planner.html']){
  const html=Buffer.from(assets[page][1],'base64').toString()
  const versioned=html.replace(/(src|href)="([\w-]+\.(?:css|js))(?:\?v=\d+)?"/g,(_,attr,name)=>{
    const file=assets['/'+name]
    const hash=createHash('sha256').update(file[1]).digest('hex').slice(0,12)
    const path=hash+'-'+name
    assets['/'+path]=file
    return attr+'="'+path+'"'
  })
  assets[page][1]=Buffer.from(versioned).toString('base64')
}
for(const path of Object.keys(assets)){
  if(/\.(css|js)$/.test(path)&&!/^\/[a-f0-9]{12}-/.test(path))delete assets[path]
}
const extension = {}
for (const name of ['manifest.json','courses.js','popup.html','popup.js','worker.js','match.js']) {
  extension[name] = readFileSync('extension/'+name)
}
const zip=fflate.zipSync(extension,{mtime:new Date(2025,0,1)})
assets['/studyflow-finder.zip']=['application/zip',Buffer.from(zip).toString('base64')]
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
writeFileSync('dist/server/index.js','const assets = '+JSON.stringify(assets)+';\n'+readFileSync('worker.mjs','utf8'))
