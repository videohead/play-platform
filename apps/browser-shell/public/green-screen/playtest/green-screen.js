import {GreenRoom} from './green-room.js'
import {places} from './green-places.js?v=2'
import {wearables,itemPreview,Fitting} from './green-wear.js?v=2'
import {cast,change,frameValid} from './green-stage.mjs?v=2'

const $=id=>document.getElementById(id)
const actors=new Map()
const stage=$('stage')
let room,scene,media={},drag,tab='Sets'
const status=text=>$('status').textContent=text
const me=()=>scene.people.find(p=>p.id===room.id)
const prop=id=>wearables.find(w=>w.id===id)?.group==='Props'
const next=()=>scene.people[(scene.people.indexOf(me())+1)%scene.people.length]

function remove(id){
  const actor=actors.get(id)
  if(!actor)return
  actor.fit?.close()
  actor.el.remove()
  actors.delete(id)
}

function video(id,canvas,active,mask){
  const actor=actors.get(id)
  if(!actor)return
  if(canvas!==actor.canvas){
    actor.fit?.close()
    actor.el.replaceChildren(canvas)
    actor.canvas=canvas
    actor.fit=new Fitting(actor.el,canvas)
  }
  actor.active=active
  actor.mask=mask
  render()
}

function mount(id){
  const el=document.createElement('div')
  el.className='actor'
  el.hidden=true
  stage.append(el)
  actors.set(id,{el})
  if(id!==room.id)return
  el.classList.add('mine')
  el.tabIndex=0
  el.setAttribute('aria-label','Your position. Drag or use the arrow keys.')
  el.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    el.setPointerCapture(e.pointerId)
    const {x,bottom}=me()
    drag={x,bottom,u:e.clientX,v:e.clientY,id:e.pointerId,at:0}
  }
  el.onpointermove=el.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.id)return
    if(e.type==='pointermove'&&performance.now()-drag.at<32)return
    drag.at=performance.now()
    const r=stage.getBoundingClientRect()
    act('move',{x:drag.x+100*(e.clientX-drag.u)/r.width,bottom:drag.bottom-100*(e.clientY-drag.v)/r.height})
    if(e.type==='pointerup')drag=null
  }
  el.onlostpointercapture=el.onpointercancel=()=>{drag=null}
  el.onkeydown=e=>{
    const d={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,2],ArrowDown:[0,-2]}[e.key]
    if(!d)return
    e.preventDefault()
    act('move',{x:me().x+d[0],bottom:me().bottom+d[1]})
  }
}
function render(){
  if(!me())return
  const place=places.find(p=>p.id===scene.place)
  if(stage.dataset.place!==place.id){
    stage.dataset.place=place.id
    stage.style.setProperty('--set','url("'+place.url+'")')
    stage.style.setProperty('--zoom',place.zoom||1)
    stage.classList.toggle('desk',!!place.desk)
    $('location').textContent=place.label
  }
  const count=scene.people.length
  const mine=actors.get(room.id)
  stage.classList.toggle('group',count>1)
  $('enable').hidden=!!media.cam
  $('count').textContent=count===1?'Solo':'You · '+(scene.people.indexOf(me())+1)+' / '+count
  for(const person of scene.people){
    const actor=actors.get(person.id)
    if(!actor)continue
    const {el,active,fit}=actor
    el.hidden=!active
    el.style.left=person.x+'%'
    el.style.width=person.width+'%'
    el.style.bottom=(person.bottom+(place.desk?14:0))+'%'
    el.style.zIndex=person.id===scene.spot?98:Math.round(66-person.bottom)
    fit?.update(person.items,!!active)
  }
  if(document.activeElement!==$('size'))$('size').value=me().width
  const n=me().items.length
  $('look').textContent=n?n+' on you':'No accessories'
  $('clear').disabled=!n
  $('pass').hidden=count<2||!me().items.some(prop)
  if(!$('pass').hidden)$('pass').textContent='Pass to '+(scene.people.indexOf(next())+1)+' →'
  document.querySelector('[data-act="swap"]').hidden=count===1
  $('help').textContent=mine?.mask==='fallback'?'Fixed crop. Some of your background may show.':
    !media.cam?'Your background is cut out on this device. Some of it may show.':
    mine?.active?'Drag yourself on the set. Tap an accessory again to take it off.':'Cutting out your background…'
  for(const button of $('rack').querySelectorAll('button')){
    button.setAttribute('aria-pressed',button.dataset.place===place.id||me().items.includes(button.dataset.wear))
  }
}

function act(type,data={}){
  const action={type,...data}
  if(room.host)apply(room.id,action)
  else room.emit('action',action)
}
function publish(){
  render()
  if(room.ids.length>1)room.emit('frame',scene)
}
function apply(id,action){
  if(change(scene,id,action))publish()
}
function roster(ids){
  drag=null
  for(const id of actors.keys())if(!ids.includes(id))remove(id)
  for(const id of ids)if(!actors.has(id))mount(id)
  scene=cast(ids,scene)
  if(room.host)publish()
  else render()
}
function start(){
  media={}
  scene=undefined
  room=new GreenRoom({
    roster,video,status,
    admit:()=>confirm('Admit a player? They’ll see the set and any camera or mic you have on.'),
    ready(code){
      $('link').hidden=false
      $('link').textContent=code+' · Copy link'
      status('')
    },
    receive(type,data,from){
      if(room.host&&type==='action')apply(from,data)
      if(!room.host&&type==='frame'&&frameValid(data,room.ids)){
        scene=data
        render()
      }
    },
    end(reason){
      for(const id of actors.keys())remove(id)
      history.replaceState(null,'',location.pathname+location.search)
      start()
      status(reason)
    },
    media(current){
      media=current
      for(const [id,label] of [['cam','Camera'],['mic','Mic']]){
        const text=label+(media[id]?' on':' off')
        $(id).disabled=media.busy
        $(id).setAttribute('aria-pressed',!!media[id])
        $(id).setAttribute('aria-label',text)
        $(id).querySelector('span').textContent=text
      }
      $('enable').disabled=media.busy
      if(media.error)status(media.error)
      else if(media.busy)status('')
      render()
    }
  })
  $('join').hidden=$('invite').hidden=false
  $('link').hidden=$('leave').hidden=true
  roster(room.ids)
}

for(const group of new Set(places.map(p=>p.group)))$('section').add(new Option(group,group))
$('section').options[0].textContent='All '+places.length
$('section').onchange=$('findSet').oninput=()=>rack()
function rack(){
  const sets=tab==='Sets'
  $('filters').hidden=!sets
  const term=$('findSet').value.trim().toLowerCase()
  const choices=sets?places.filter(p=>(!$('section').value||$('section').value===p.group)&&
    [p.label,p.group,p.artist,p.id].join(' ').toLowerCase().includes(term)):wearables.filter(w=>(w.group==='Props')===(tab==='Props'))
  $('rack').replaceChildren()
  if(!choices.length){
    const reset=document.createElement('button')
    reset.textContent='No matches · Reset search'
    reset.onclick=()=>{$('findSet').value=$('section').value='';rack()}
    $('rack').append(reset)
  }
  for(const group of new Set(choices.map(c=>c.group))){
    const heading=document.createElement('h3')
    heading.textContent=group
    const tray=document.createElement('div')
    tray.className=sets?'tray':'tray items'
    $('rack').append(heading,tray)
    for(const choice of choices.filter(p=>p.group===group)){
      const button=document.createElement('button')
      button.innerHTML='<figure></figure><span></span>'
      button.lastChild.textContent=choice.label
      if(sets){
        const img=new Image()
        img.loading='lazy'
        img.alt=''
        if(choice.artist)button.title=choice.artist
        img.decoding='async'
        img.src=choice.url
        img.style.transform='scale('+(choice.zoom||1)+')'
        button.firstChild.append(img)
        button.dataset.place=choice.id
      }else{
        button.firstChild.innerHTML=itemPreview(choice.id)
        button.dataset.wear=choice.id
      }
      button.onclick=()=>act(sets?'place':'wear',{id:choice.id})
      tray.append(button)
    }
  }
  $('rack').scrollTop=0
  render()
}
for(const button of $('tabs').children)button.onclick=()=>{
  tab=button.textContent
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b===button)
  rack()
}
for(const button of document.querySelectorAll('[data-act]'))button.onclick=()=>act(button.dataset.act)
$('clear').onclick=()=>act('clear')
$('pass').onclick=()=>act('pass',{to:next().id})
$('size').oninput=e=>act('size',{width:e.target.valueAsNumber})
$('size').onblur=()=>render()
$('enable').onclick=$('cam').onclick=()=>room.toggleCam()
$('mic').onclick=()=>room.toggleMic()
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
  try{await stage.requestFullscreen()}catch{status('Full screen unavailable.')}
}
function openRoom(code){
  $('invite').hidden=$('join').hidden=true
  $('leave').hidden=false
  room.open(code)
}
$('invite').onclick=()=>openRoom()
$('link').onclick=async()=>{
  const url=new URL(location.pathname+'#join='+room.code,location.origin)
  try{await navigator.clipboard.writeText(url.href);status('Room link copied.')}
  catch{status('Share room code '+room.code+'.')}
}
$('leave').onclick=()=>room.close('Left room.')
$('join').onclick=()=>$('joinBox').showModal()
$('cancel').onclick=()=>$('joinBox').close()
$('joinForm').onsubmit=e=>{
  e.preventDefault()
  $('joinBox').close()
  openRoom($('code').value.toUpperCase())
}
start()
rack()
const code=location.hash.match(/^#join=([a-z]{3})$/i)?.[1]
if(code){
  $('code').value=code.toUpperCase()
  $('join').click()
}
window.addEventListener('pagehide',()=>{
  room.close()
  for(const id of actors.keys())remove(id)
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
