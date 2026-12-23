import {places} from './green-places.js?v=2'
import {wearables,itemPreview,Fitting} from './green-wear.js?v=2'
import {cast,change,frameValid} from './green-stage.mjs?v=2'

export function mount(root, context, modules) {
const {Cutouts}=modules
const $=id=>root.querySelector('#'+id)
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
  $('enable').hidden=true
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
  if(root.activeElement!==$('size'))$('size').value=me().width
  const n=me().items.length
  $('look').textContent=n?n+' on you':'No accessories'
  $('clear').disabled=!n
  $('pass').hidden=count<2||!me().items.some(prop)
  if(!$('pass').hidden)$('pass').textContent='Pass to '+(scene.people.indexOf(next())+1)+' →'
  root.querySelector('[data-act="swap"]').hidden=count===1
  $('help').textContent=mine?.mask==='fallback'?'Fixed crop':''
  for(const button of $('rack').querySelectorAll('button')){
    button.setAttribute('aria-pressed',button.dataset.place===place.id||me().items.includes(button.dataset.wear))
  }
}

function act(type,data={}){
  if(!active)return
  context.submitAction({actionId:crypto.randomUUID(),type,payload:data}).then(receipt=>{
    status(receipt.status==='rejected'?receipt.error?.message||'Action rejected':'')
  }).catch(error=>status(String(error)))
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
  if(room.host)publish()
  else render()
}

let active=false,closed=false,offSnapshot,offMedia
const cameras=new Map()
const cutouts=new Cutouts((id,phase)=>{
  const item=cameras.get(id)
  if(item)video(id,item.canvas,phase==='active'||phase==='fallback',phase)
})
room={id:context.participantId,ids:[],host:false,code:'',close(){},open(){},toggleCam(){},toggleMic(){}}
scene=cast([])
function syncMedia(){
  if(closed||!active)return
  const tracks=(context.media?.tracks()||[]).filter(item=>item.track.kind==='video'&&room.ids.includes(item.participantId))
  for(const [id,item] of cameras){
    if(!tracks.some(track=>track.participantId===id&&track.track===item.track)){
      cutouts.remove(id);item.video.pause();item.video.srcObject=null;cameras.delete(id)
      const actor=actors.get(id);if(actor){actor.active=false;actor.fit?.update([],false)}
    }
  }
  for(const item of tracks){
    if(cameras.has(item.participantId))continue
    const preview=document.createElement('video');preview.muted=preview.playsInline=true
    preview.srcObject=new MediaStream([item.track])
    const canvas=document.createElement('canvas')
    cameras.set(item.participantId,{track:item.track,video:preview,canvas})
    cutouts.bind(item.participantId,preview,canvas)
    preview.play().catch(()=>status('Tap the stage to resume video.'))
  }
  media.cam=tracks.some(item=>item.local)
  render()
}
function receive(snapshot){
  if(closed||snapshot.gameInstanceId!==context.gameInstanceId||!snapshot.state?.people)return
  scene=snapshot.state;room.ids=scene.people.map(person=>person.id)
  root.host.dataset.revision=String(snapshot.revision)
  roster(room.ids);syncMedia()
  const seated=!!me()
  $('platform-seat').hidden=seated||context.role==='observer'
  $('platform-leave').hidden=!seated
  for(const control of root.querySelectorAll('#tools input,.arrange button:not(#platform-seat),#rack button,#clear'))control.disabled=!seated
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
for(const button of root.querySelectorAll('[data-act]'))button.onclick=()=>act(button.dataset.act)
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
const join=document.createElement('button');join.id='platform-seat';join.className='acid';join.textContent='Join stage';join.onclick=()=>act('ready')
const leave=document.createElement('button');leave.id='platform-leave';leave.textContent='Leave stage';leave.hidden=true;leave.onclick=()=>act('leave')
root.querySelector('.arrange').prepend(join,leave)
for(const id of ['enable','cam','mic'])$(id).removeAttribute('class')
for(const id of ['enable','cam','mic','joinBox'])$(id).hidden=true
root.querySelector('header nav').hidden=true
root.querySelector('header>a').hidden=true
$('help').textContent=''
rack()
offSnapshot=context.onSnapshot(receive)
offMedia=context.media?.onChange(syncMedia)
context.getSnapshot().then(receive)
return {
  start(){active=true;syncMedia()},
  pause(){active=false;for(const [id,item] of cameras){cutouts.remove(id);item.video.pause();item.video.srcObject=null}cameras.clear()},
  resume(){active=true;syncMedia()},
  dispose(){
    if(closed)return
    closed=true;active=false;offSnapshot?.();offMedia?.();cutouts.close()
    for(const item of cameras.values()){item.video.pause();item.video.srcObject=null}
    cameras.clear();for(const id of actors.keys())remove(id)
  }
}
}
