// Sites supplies verified identity headers. No chat data is sent to this Worker.
export default {
  async fetch(request) {
    const {pathname}=new URL(request.url)
    const id=request.headers.get('oai-authenticated-user-id')
    const signedIn=Boolean(id && request.headers.get('oai-authenticated-user-email'))
    const home=['/','/index.html','/planner.html'].includes(pathname)
    // Preserve access to existing browser-only plans via the guest link.
    const path=home ? (signedIn?'/planner.html':'/index.html') :
      pathname==='/guest'?'/planner.html':pathname
    const entry=assets[path]
    if(!entry || !['GET','HEAD'].includes(request.method)) return new Response('Not found',{status:404})
    const [type,data]=entry
    let body=Uint8Array.from(atob(data), c=>c.charCodeAt(0))
    const headers={'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=300'}
    if(type==='application/zip') headers['Content-Disposition']='attachment; filename="studyflow-finder.zip"'
    if(type==='text/html'){
      headers['Cache-Control']='private, no-store'
      headers['Content-Security-Policy']="default-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'"
      if(signedIn && home){
        const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))
        const key=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
        body=new TextDecoder().decode(body).replace('data-account="guest"','data-account="'+key+'"')
      }
    }
    return new Response(request.method==='HEAD'?null:body,{headers})
  }
}
