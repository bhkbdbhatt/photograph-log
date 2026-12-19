import '@fontsource-variable/dm-sans'
import {get,set} from 'idb-keyval'
import {createIcons,Aperture,NotebookText,Bookmark,Timer,ChevronDown,Plus,Search,CalendarDays,
  SlidersHorizontal,ArrowDownWideNarrow,LayoutGrid,List,MapPin,Ellipsis,X} from 'lucide'
import {samples} from './data'

const $=s=>document.querySelector(s)
const icons=()=>createIcons({icons:{Aperture,NotebookText,Bookmark,Timer,ChevronDown,Plus,Search,
  CalendarDays,SlidersHorizontal,ArrowDownWideNarrow,LayoutGrid,List,MapPin,Ellipsis,X}})
const icon=name=>`<i data-lucide="${name}"></i>`
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const search=$('input[type=search]'), sort=$('select'), dialog=$('dialog'), results=$('#results')
let entries=await get('entries')??samples
let from='',to='',tag='',start=0
const route=()=>location.hash.slice(1)||'log'
const stamp=e=>{
  const date=new Date(e.date)
  return date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+' <b>·</b> '+date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})
}
const colors={'Golden hour':'gold','Direct sun':'gold',Forest:'green',Desert:'sand','Soft light':'purple',Meadow:'green',Urban:'purple'}
const chips=e=>e.tags.map(t=>`<span class="chip ${Object.hasOwn(colors,t)?colors[t]:''}">${esc(t)}</span>`).join('')

function render(){
  const saved=route()==='saved',pilot=route()==='pilot'
  $('#log').hidden=pilot
  $('#pilot').hidden=!pilot
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+route()))
  if(pilot) return showPilot()
  $('h1').textContent=saved?'Saved':'Scouting log'
  $('#dates').classList.toggle('active',!!(from||to))
  $('#filters').classList.toggle('active',!!tag)
  $('.sort span').textContent=sort.value
  const items=entries.filter(e=>{
    const day=e.date.slice(0,10)
    const text=[e.title,e.location,e.notes,...e.tags,e.date,stamp(e)].join(' ').toLowerCase()
    return (!saved||e.saved)&&day>=from&&(!to||day<=to)&&(!tag||e.tags.includes(tag))&&
      search.value.toLowerCase().trim().split(/\s+/).every(word=>text.includes(word))
  }).sort((a,b)=>sort.selectedIndex===2?a.title.localeCompare(b.title):
    a.date.localeCompare(b.date)*(sort.selectedIndex===0?-1:1))
  $('#count').textContent=`${items.length} ${items.length===1?'entry':'entries'}`
  results.innerHTML=items.map((e,i)=>`<article>
    <div class="photo"><img alt="" src="${e.photo}"><div class="stamp">${icon('calendar-days')}${stamp(e)}</div></div>
    <div class="info"><h2><button class="open">${esc(e.title)}</button></h2>
    <div class="place">${icon('map-pin')}${esc(e.location)}</div>
    <div class="tags">${chips(e)}</div></div>
    <button class="save" aria-label="Bookmark ${esc(e.title)}" aria-pressed="${e.saved}">${icon('bookmark')}</button>
    <button class="more" aria-label="Options for ${esc(e.title)}">${icon('ellipsis')}</button>
  </article>`).join('')
  results.querySelectorAll('article').forEach((el,i)=>{
    const e=items[i]
    el.querySelector('.open').onclick=()=>detail(e)
    el.querySelector('.save').onclick=()=>update({...e,saved:!e.saved})
    el.querySelector('.more').onclick=()=>options(e)
  })
  if(!items.length){
    const filtered=search.value||tag||from||to
    results.innerHTML=`<div class="empty">${filtered?'No matching entries':saved?'Bookmark an entry to save it here.':'Add your first scouting entry.'}
      ${filtered?'<button>Clear search and filters</button>':''}</div>`
    if(filtered) $('.empty button').onclick=reset
  }
  icons()
}
function reset(){
  search.value=tag=from=to=''
  render()
}
search.oninput=sort.onchange=render
window.onhashchange=()=>{dialog.close();reset()}
document.querySelectorAll('.views button').forEach((btn,i,buttons)=>btn.onclick=()=>{
  results.classList.toggle('list',!!i)
  buttons.forEach(b=>b.setAttribute('aria-pressed',b===btn))
})
function modal(title,body){
  dialog.innerHTML=`<div class="row"><h2 id="title">${esc(title)}</h2><button aria-label="Close" id="close">${icon('x')}</button></div>${body}`
  $('#close').onclick=()=>dialog.close()
  icons()
  dialog.showModal()
}
function filterForm(dates){
  const tags=[...new Set(entries.flatMap(e=>e.tags))].sort()
  modal(dates?'Date range':'Filter by tag',`<form>${dates?
    `<label>From<input type="date" name="from" value="${from}"></label><label>Through<input type="date" name="to" value="${to}"></label>`:
    `<label>Tag<select name="tag"><option value="">All tags</option>${tags.map(t=>`<option ${t===tag?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`}
    <div class="row"><button type="button" id="clear">Clear</button><button class="primary">Apply</button></div></form>`)
  $('#clear').onclick=()=>{if(dates)from=to='';else tag='';dialog.close();render()}
  $('dialog form').onsubmit=ev=>{
    ev.preventDefault()
    const data=new FormData(ev.target)
    if(dates){
      if(data.get('to')&&data.get('from')>data.get('to'))return alert('Choose an end date on or after the start date.')
      from=data.get('from');to=data.get('to')
    }else tag=data.get('tag')
    dialog.close();render()
  }
}
$('#dates').onclick=()=>filterForm(true)
$('#filters').onclick=()=>filterForm(false)

async function update(entry,remove=false){
  const rest=entries.filter(e=>e.id!==entry.id)
  const next=remove?rest:[entry,...rest]
  try{await set('entries',next)}
  catch{alert('Could not save. Check your browser storage and try again.');return false}
  entries=next
  dialog.close()
  render()
  return true
}
function options(e){
  modal(e.title,`<div class="stack"><button id="edit">Edit entry</button><button id="delete">Delete entry</button></div>`)
  $('#edit').onclick=()=>editor(e)
  $('#delete').onclick=()=>{if(confirm('Permanently delete this entry?')) update(e,true)}
}
function detail(e){
  const elapsed=start?((performance.now()-start)/1000).toFixed(2):null
  if(elapsed){
    stop()
    pilotData.times.unshift({title:e.title,elapsed,date:new Date().toLocaleDateString()})
    storePilot()
  }
  modal(e.title,`${elapsed?`<p>Retrieval recorded: ${elapsed} seconds</p>`:''}
    <img class="preview" alt="${esc(e.title)}" src="${e.photo}">
    <div class="place">${icon('map-pin')}${esc(e.location)}</div>
    <div class="place">${icon('calendar-days')}${stamp(e)}</div>
    <div class="tags">${chips(e)}</div><p>${esc(e.notes)}</p>
    <div class="row"><small>${e.sample?'Sample entry':'Recorded '+new Date(e.created).toLocaleString()}</small><button id="edit">Edit entry</button></div>`)
  $('#edit').onclick=()=>editor(e)
}
function editor(e){
  const now=new Date()
  const local=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
  modal(e?'Edit entry':'New entry',`<form>
    <label>Photo<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" ${e?'':'required'}></label>
    <label>Entry title<input required name="title" maxlength="90" pattern=".*\\S.*" value="${esc(e?.title)}"></label>
    <label>Location<input required name="location" maxlength="120" pattern=".*\\S.*" value="${esc(e?.location)}"></label>
    <label>Scouted on<input required name="date" type="datetime-local" value="${e?.date??local}"></label>
    <label>Tags, separated by commas<input name="tags" maxlength="160" value="${esc(e?.tags.join(', '))}"></label>
    <label>Notes<textarea name="notes" rows="3">${esc(e?.notes)}</textarea></label>
    <button class="primary">Save entry</button></form>`)
  $('dialog form').onsubmit=async ev=>{
    ev.preventDefault()
    const data=new FormData(ev.target),file=data.get('photo')
    const entry={id:Date.now(),created:Date.now(),saved:route()==='saved',...e,
      title:data.get('title').trim(),location:data.get('location').trim(),date:data.get('date'),
      tags:data.get('tags').split(',').map(t=>t.trim()).filter(Boolean),notes:data.get('notes')}
    if(file.size||!e){
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))return alert('Choose a JPEG, PNG or WebP photo.')
      const reader=new FileReader()
      reader.readAsDataURL(file)
      try{
        await new Promise((resolve,reject)=>{reader.onload=resolve;reader.onerror=reject})
        const image=new Image()
        image.src=reader.result
        await image.decode()
        entry.photo=reader.result
      }catch{return alert('Unable to read the photo. Choose another image.')}
    }
    if(await update(entry))reset()
  }
}
$('#add').onclick=()=>editor()
const nameField=$('#profile span')
nameField.textContent=localStorage.scoutName||'Alex Morgan'
$('#profile').onclick=()=>{
  modal('Profile',`<form><label>Display name<input required maxlength="30" value="${esc(nameField.textContent)}"></label>
    <small>Photos and entries are stored in this browser on this device.</small>
    <button class="primary">Save profile</button></form>`)
  $('dialog form').onsubmit=ev=>{
    ev.preventDefault()
    nameField.textContent=localStorage.scoutName=$('dialog input').value.trim()||'Alex Morgan'
    dialog.close()
  }
}
const pilotData=JSON.parse(localStorage.scoutPilot||'null')??{times:[],teams:['','',''],paper:''}
function storePilot(){localStorage.scoutPilot=JSON.stringify(pilotData)}
function stop(){start=0;$('#timing').hidden=true}
function showPilot(){
  stop()
  $('#pilot').innerHTML=`<div class="heading"><h1>One-week pilot</h1><small>VA-02208</small></div>
    <div class="panel"><h2>Record retrieval</h2>
    <p>Time a lookup on paper. For one week, use Scoutlog instead. Start the timer and open the matching entry to record your time.</p>
    <label>Paper time (seconds)<input id="paper" type="number" min="0" step="any" value="${esc(pilotData.paper)}"></label>
    <button class="primary" id="start">Start timed lookup</button>
    ${pilotData.times.map(t=>`<div class="row">${esc(t.date)} · ${esc(t.title)}<strong>${esc(t.elapsed)}s</strong></div>`).join('')}</div>
    <div class="panel"><h2>$24 paid pilot</h2>
    <p>Ask three photography teams: “Would you pay $24 to try Scoutlog for a week? What would hold you back?”</p>
    ${pilotData.teams.map((text,i)=>`<label>Team ${i+1}<textarea placeholder="Team name, decision and objections">${esc(text)}</textarea></label>`).join('')}
    <small>Responses save automatically on this device.</small></div>`
  $('#paper').oninput=ev=>{pilotData.paper=ev.target.value;storePilot()}
  document.querySelectorAll('#pilot textarea').forEach((field,i)=>field.oninput=()=>{
    pilotData.teams[i]=field.value;storePilot()
  })
  $('#start').onclick=()=>{
    $('#timing').hidden=false
    $('#timing').innerHTML='Timing lookup — open an entry to finish. <button>Cancel</button>'
    $('#timing button').onclick=stop
    start=performance.now()
    location.hash='log'
  }
  icons()
}
render()
