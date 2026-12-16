const statusText=document.querySelector('#status')
const enable=document.querySelector('#enable')
const disable=document.querySelector('#disable')
const permission={permissions:['history']}
async function getAccount(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  if(!tab || tab.incognito) return null
  const key=await chrome.tabs.sendMessage(tab.id,'studyflow-account').catch(()=>null)
  return /^[a-f0-9]{64}$/.test(key)?key:null
}
async function initialize(){
  const key=await getAccount()
  const {account}=await chrome.storage.local.get('account')
  const granted=await chrome.permissions.contains(permission)
  disable.hidden=!granted&&!account
  enable.hidden=!key || !disable.hidden
  statusText.textContent=granted && account ?
    (account===key?'Enabled for this planner.':'Enabled for a saved Studyflow account.') :
    !disable.hidden?'Revoke access before reconnecting.':
    key?'Ready for this planner.':'Open Studyflow, sign in and refresh the planner, then reopen this popup.'
}
enable.onclick=async()=>{
  try{
    if(!await chrome.permissions.request(permission)){
      statusText.textContent='Permission declined. Matching is off.'
      return
    }
    const account=await getAccount()
    if(!account) throw Error('No account')
    await chrome.storage.local.set({account})
    await initialize()
  }catch{
    await chrome.permissions.remove(permission)
    statusText.textContent='Could not enable matching. Refresh Studyflow and try again.'
  }
}
disable.onclick=async()=>{
  await chrome.storage.local.remove('account')
  await chrome.permissions.remove(permission)
  await initialize()
}
initialize()
