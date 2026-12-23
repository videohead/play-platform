import {Room} from '../sherlock-hums/lab/room.js?v=3'
import {newShow,view,roster,apply,expire,changeDeck} from './party-rounds.js'

export const $ = id => document.getElementById(id)
export function text(id,value) {
  if ($(id).textContent!==value) $(id).textContent=value
}
const notice = value => text('notice',value)
const clock=()=>performance.now()

// The stage supplies its own deck, controls and artwork. Transport uses no
// camera, mic or network until the player asks for them.
export function mount({mode,deck,render,afterReveal}) {
  let room,game,state,deadline,connecting,connected,previousReveal=0,mediaError
  const tiles=new Map()
  function person(id) {
    if (tiles.has(id)) return tiles.get(id)
    const figure=document.createElement('figure')
    const video=document.createElement('video')
    const caption=document.createElement('figcaption')
    video.autoplay=video.playsInline=true
    video.muted=id===room.id
    figure.append(video,caption)
    tiles.set(id,{figure,video,caption})
    return tiles.get(id)
  }
  function arrange(ids) {
    for (const [id,{figure,video}] of tiles) if (!ids.includes(id)) {
      video.srcObject=null
      figure.remove()
      tiles.delete(id)
    }
    for (const id of ids) {
      const {figure}=person(id)
      if (!figure.isConnected) $('people').append(figure)
    }
    $('people').dataset.count=ids.length
    text('count',ids.length===1?'Solo':ids.length+' / 5')
  }
  function stream(id,source) {
    const {figure,video}=person(id)
    video.srcObject=source
    figure.classList.toggle('live',!!source?.getVideoTracks().length)
    if (source) video.play().catch(()=>{ if (!video.muted&&video.srcObject) $('listen').hidden=false })
  }
  function timer() {
    const left=state.phase==='playing'?Math.ceil(Math.max(0,deadline-clock())/1000):0
    text('timer',state.phase==='playing'?left+'s':state.phase==='idle'?state.seconds+'s':'End')
    $('timer').classList.toggle('last',state.phase==='playing'&&left<=5)
  }
  function send(type,value) {
    const action={turn:state.turn,type,value}
    if (!room.host) room.emit('action',action)
    else if (apply(game,room.id,action,clock())) broadcast()
  }
  function show(frame) {
    state=frame
    document.body.dataset.phase=state.phase
    const me=room.id
    const seat=id=>id===me?'You':'Player '+(room.ids.indexOf(id)+1)
    for (const {id,points} of state.seats) {
      const tile=tiles.get(id)
      if (!tile) continue
      tile.figure.dataset.seat=room.ids.indexOf(id)+1
      tile.caption.textContent=seat(id)+' · '+points+(points===1?' pt':' pts')
      tile.figure.classList.toggle('actor',state.actor===id)
      tile.figure.style.order=state.actor===id?'-1':'0'
    }
    deadline=clock()+state.remaining
    timer()
    const between=state.phase!=='playing'
    $('next').hidden=!between||!room.host
    $('waiting').hidden=!between||room.host
    $('next').disabled=connecting
    const next=state.phase==='idle'?(mode==='trivia'?'Start quiz':'Draw prompt'):
      mode==='charades'?'Next actor':state.round===5?'Play again':'Next question'
    text('next',mode==='charades'&&state.seats.length===1&&state.phase==='reveal'?'Next prompt':next)
    render(state,{me,seat,send,host:room.host})
  }
  function broadcast() {
    const now=clock()
    for (const id of room.ids.slice(1)) room.emit('frame',view(game,id,now),id)
    show(view(game,room.id,now))
    if (afterReveal&&game.phase==='reveal'&&previousReveal!==game.turn) {
      const session=game,turn=game.turn
      previousReveal=turn
      afterReveal(game.card,line=>{
        if (!room.host||session!==game||turn!==game.turn) return
        game.aside=line
        broadcast()
      })
    }
  }
  function controls() {
    $('join').hidden=$('host').hidden=connecting||connected
    $('leave').hidden=!connecting&&!connected
    $('copy').hidden=!connected
    $('next').disabled=connecting
    if (connected) text('copy',room.code+' · Copy link')
  }
  function setup() {
    connecting=connected=false
    previousReveal=0
    room=new Room({
      stream,
      roster(ids) {
        arrange(ids)
        if (room.host) { roster(game,ids); broadcast() }
      },
      media({mic,cam,busy,error}) {
        for (const [id,on,title] of [['cam',cam,'Camera'],['mic',mic,'Mic']]) {
          text(id,title+(on?' on':' off'))
          $(id).setAttribute('aria-pressed',on)
          $(id).disabled=busy
        }
        if (error||mediaError) notice(error)
        mediaError=error
      },
      admit:()=>confirm('Admit this player? Any enabled camera and mic are shared with the room.'),
      status:notice,
      ready() {
        connecting=false
        connected=true
        controls()
        notice('')
      },
      receive(type,data,from) {
        if (room.host&&type==='action'&&apply(game,from,data,clock())) broadcast()
        if (!room.host&&type==='frame'&&from===room.ids[0]&&data?.seats?.length===room.ids.length&&
            room.ids.every((id,i)=>id===data.seats[i].id)) show(data)
      },
      end(reason) {
        $('listen').hidden=true
        setup()
        notice(reason)
      }
    },'gamebrain-'+mode+'-v1')
    game=newShow(mode,room.id,deck)
    arrange(room.ids)
    controls()
    broadcast()
  }
  function open(code) {
    if (code) room.close('Joining…')
    connecting=true
    controls()
    room.open(code)
    if (code) show(state)
  }
  $('host').onclick=()=>open()
  $('join').onclick=()=>$('door').showModal()
  $('cancel').onclick=()=>$('door').close()
  $('enter').onsubmit=e=>{
    e.preventDefault()
    const code=$('code').value.toUpperCase()
    $('door').close()
    open(code)
  }
  $('copy').onclick=async()=>{
    const url=new URL(location.pathname,location.origin)
    url.searchParams.set('join',room.code)
    try { await navigator.clipboard.writeText(url.href); notice('Link copied.') }
    catch { notice('Share code '+room.code) }
  }
  $('leave').onclick=()=>room.close('Left the room. Camera and mic off.')
  $('cam').onclick=()=>room.mesh.toggleCam()
  $('mic').onclick=()=>room.mesh.toggleMic()
  $('color').onclick=()=>{
    const mono=$('people').classList.toggle('mono')
    $('color').setAttribute('aria-pressed',!mono)
    text('color',mono?'B&W':'Color')
  }
  $('listen').onclick=()=>{
    $('listen').hidden=true
    for (const {video} of tiles.values()) if (video.srcObject) video.play().catch(()=>$('listen').hidden=false)
  }
  $('next').onclick=()=>send('next')
  setup()
  const code=new URLSearchParams(location.search).get('join')
  if (/^[A-Z]{3}$/.test(code||'')) {
    $('code').value=code
    $('door').showModal()
    history.replaceState(null,'',location.pathname)
  }
  setInterval(()=>{
    if (room.host&&expire(game,clock())) broadcast()
    else if (state.phase==='playing') timer()
  },150)
  window.addEventListener('pagehide',()=>room.close())
  window.addEventListener('pageshow',e=>{if (e.persisted) location.reload()})
  return {
    replaceDeck(list) {
      if (!room.host||!changeDeck(game,list)) return false
      deck=list
      return true
    }
  }
}

