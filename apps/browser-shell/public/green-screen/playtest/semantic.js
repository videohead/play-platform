import {Room} from '../sherlock-hums/lab/room.js?v=3'
import {ask,configured} from './ai.js?v=3'
import {publicLine} from './interaction.js'
import {tones,tags,localReading,aiReading,startScore,apply,conduct,stageCue,validFrame} from './semantic-scene.mjs?v=5'
import {speechSession} from './semantic-speech.mjs'
import {Atmosphere,rosette} from './semantic-instruments.js?v=5'
import {change,notesFor} from './semantic-notes.mjs'

const $=id=>document.getElementById(id)
const notice=msg=>$('notice').textContent=msg
const music=new Atmosphere()
const people=new Map()
const recent=[]
let preview=null
let room,score,frame,recognition,connected=false,revision=0,mediaIssue=''

function emit(){
  const payload=stageCue(frame)
  $('monitor').textContent=[payload.mode,payload.tone,payload.intent,payload.story,payload.hex,payload.hz+' Hz'].join(' · ')
  if($('output').checked)window.dispatchEvent(new CustomEvent('playtest:cue',{detail:payload}))
}
function render(next){
  const previous=frame
  frame=next
  const tone=tones[frame.cue.tone]
  const root=document.body
  root.dataset.mode=frame.mode
  for (const [name,value] of [['ink',tone.ink],['wash',tone.hex],['line',tone.line]])root.style.setProperty('--'+name,value)
  showCaption()
  $('mode').textContent=frame.mode+' · '+String(frame.seq).padStart(2,'0')
  for (const key of ['hold','blackout'])$(key).setAttribute('aria-pressed',frame.mode===key)
  if(frame.mode==='live'||frame.mode!==previous?.mode){
    for (const tile of people.values())draw(tile)
    music.play(frame)
    emit()
  }
}
$('output').onchange=()=>{
  $('monitor').hidden=!$('output').checked
  emit()
}
// Only a committed frame drives the room, stage output and sound. Partial
// speech temporarily replaces the score readout on this device alone.
function showCaption(){
  const line=preview||recent[0]
  const held=!preview&&frame.mode!=='live'
  const cue=preview?.cue||frame.cue
  $('score').toggleAttribute('data-preview',!!preview)
  $('cueTitle').textContent=preview?'Preview · only you':'Scene cues'
  for(const key of ['tone','intent','story']){
    $(key).textContent=cue[key]
    $(key+'Clue').textContent=held||!line?'':line.model?'Local · '+line.cue[key]:line.clues[key]
  }
  $('mark').textContent=tones[cue.tone].mark
  $('speaker').textContent=line?[line.speaker,preview?'Interim':line.model?'AI':'Local',held?'Queued':''].filter(Boolean).join(' · '):'Last line'
  $('quote').setAttribute('aria-live',preview?'off':'polite')
  $('quote').textContent=line?.text||'Type a line or speak to change the light and sound.'
  $('quote').scrollTop=preview?$('quote').scrollHeight:0
}
function reading(line){
  const notes=notesFor(line)
  const panel=document.createElement('div')
  panel.className='notes'
  for(const [key,title] of [['subtext','Possible subtext'],['stakes','At stake'],['direction','Try this']]){
    const item=document.createElement('p'),label=document.createElement('strong')
    label.textContent=title
    item.append(label,notes[key])
    panel.append(item)
  }
  return panel
}
function showHistory(){
  $('recent').hidden=!recent.length
  $('toNotes').hidden=$('reading').hidden=!recent.length
  $('reading').replaceChildren()
  $('history').replaceChildren(...recent.map((line,index)=>{
    const li=document.createElement('li')
    const label=document.createElement('b'),words=document.createElement('span'),summary=document.createElement('small')
    label.textContent=line.speaker+(line.model?' · AI':' · Local')
    words.textContent=line.text
    const cue=line.model||line.cue
    summary.textContent=[cue.tone,cue.intent,cue.story].join(' · ')
    li.append(label,words,summary)
    const source=line.notes?'AI reading · “'+line.notes.evidence+'”':'Local rehearsal notes'
    if(!index){
      const title=document.createElement('h2'),move=document.createElement('small')
      title.textContent=source
      move.textContent=change(line.previous,cue)
      $('reading').append(title,move,reading(line))
    }else{
      const details=document.createElement('details'),title=document.createElement('summary')
      title.textContent=source
      details.open=!!line.expanded
      details.ontoggle=()=>{line.expanded=details.open}
      details.append(title,reading(line))
      li.append(details)
    }
    return li
  }))
}
function clearLines(){
  consent++
  recent.length=0
  showHistory()
}
$('clear').onclick=()=>{invalidate();clearLines();showCaption();analysisStatus()}
function remember(line){
  if(!Number.isInteger(line?.seat)||line.seat<1||line.seat>room.ids.length)return
  if(typeof line.turn!=='string'||!/^[0-9a-f-]{1,40}$/.test(line.turn))return
  const {seat,turn,text}=line
  if(typeof text==='string'&&text.trim()&&text.length<=360){
    const mine=room.ids[seat-1]===room.id
    if(!mine){invalidate();analysisStatus()}
    const speaker=(mine?'You · ':'')+'Player '+seat
    const previous=recent[0]?.model||recent[0]?.cue
    recent.unshift({turn,seat,speaker,text,previous,...localReading(text)})
    recent.length=Math.min(recent.length,5)
  }else if(recent[0]?.turn===turn&&recent[0].seat===seat){
    recent[0].model=tags(line.model)
  }else return
  showHistory()
}
function publish(line){
  const view=validFrame(score)
  if(line)remember(line)
  render(view)
  if(room.ids.length>1)room.emit('frame',line?{...view,line}:view)
}
function accept(who,action){
  if(!apply(score,who,action))return
  const seat=room.ids.indexOf(who)+1,turn=action.turn
  publish(action.kind==='line'?{seat,turn,text:action.text}:{seat,turn,model:score.next})
}
function receive(type,data,from){
  if(room.host&&type==='action')accept(from,data)
  if(!room.host&&type==='frame'&&from===room.ids[0]){
    const next=validFrame(data)
    if(!next||next.seq<=frame.seq)return
    if(data.line)remember(data.line)
    render(next)
  }
}
function send(action){
  if(room.host)accept(room.id,action)
  else if(connected)room.emit('action',action)
}
for (const key of ['hold','blackout'])$(key).onclick=()=>{
  if(!room.host)return
  conduct(score,score.mode===key?'live':key)
  publish()
}

function analysisStatus(message){
  $('analysis').textContent=message||((recognition?liveModel:$('ai').checked)?'AI + local tags':'Local tags')
}
function settings(){
  const enabled=configured()
  if(!enabled)$('ai').checked=false
  $('ai').disabled=!enabled
  $('aiHelp').textContent=enabled?
    'Send + cue sends just that line to the paired AI server. Only you see its notes. The room gets your line and tags. Leave out private details.':
    'Set up the AI gateway in Game Deck for a reading of your words. Local notes use English word patterns.'
  analysisStatus()
}
$('ai').onchange=()=>{consent++;invalidate();analysisStatus()}
$('settings').onclick=()=>{settings();$('options').showModal()}
$('mono').onchange=()=>$('people').classList.toggle('mono',$('mono').checked)
$('sound').onclick=async()=>{
  $('sound').disabled=true
  try{
    const on=await music.toggle()
    music.play(frame)
    $('sound').textContent='Tones '+(on?'on':'off')
    $('sound').setAttribute('aria-pressed',on)
  }catch{notice('Could not play tones here.')}
  finally{$('sound').disabled=false}
}

let consent=0,liveModel=false, lastRequest=-Infinity, dictated=false, pendingModel
function invalidate(){
  clearTimeout(pendingModel)
  return ++revision
}
function speakLine(line,automatic=false){
  const text=line.trim().slice(0,360)
  if(!text||(!room.host&&!connected))return
  const token=invalidate(),session=consent,turn=crypto.randomUUID()
  send({kind:'line',turn,text})
  if(!automatic&&!dictated)publicLine('semantic',text)
  if(automatic ? !liveModel || !configured() : !$('ai').checked){
    analysisStatus(automatic?'Local tags':'')
    return
  }
  // Keep the existing live request rate, but let the last line in a
  // burst get a reading instead of silently dropping it during cooldown.
  async function refine(){
    if(revision!==token)return
    if(automatic)lastRequest=performance.now()
    analysisStatus('Local tags · Asking AI…')
    let result
    try{result=aiReading(await ask('semantic',{text}),text)}catch{}
    if(consent!==session || (automatic ? !liveModel : !$('ai').checked))return
    // A delayed reading can annotate its own line on this device. It
    // cannot overwrite a newer beat or put prose in the room channel.
    const own=recent.find(row=>row.turn===turn&&row.text===text&&room.ids[row.seat-1]===room.id)
    if(own&&result?.evidence){
      own.notes=result
      showHistory()
    }
    if(revision!==token)return
    const cue=tags(result)
    if(cue)send({kind:'refine',turn,cue})
    analysisStatus(cue?'AI tags':'Local tags · AI unavailable')
  }
  const delay=3200-(performance.now()-lastRequest)
  if(automatic&&delay>0){
    analysisStatus('Local tags · AI queued')
    pendingModel=setTimeout(refine,delay)
  }else refine()
}
$('lines').onsubmit=e=>{
  e.preventDefault()
  if(!$('words').value.trim())return
  speakLine($('words').value)
  $('words').value=''
  dictated=false
}

const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
function stopSpeech(){
  recognition?.stop()
}
function startSpeech(handsfree){
  $('speechDialog').close()
  stopSpeech()
  liveModel=handsfree && configured() && $('liveModel').checked
  $('liveModel').checked=false
  lastRequest=-Infinity
  recognition=speechSession(Speech,{
    live:handsfree,
    state:message=>$('speechState').textContent=message,
    preview(words){
      const text=words.slice(0,360)
      preview=text?{speaker:'You',text,...localReading(text)}:null
      showCaption()
    },
    final(text){
      preview=null
      if(handsfree)speakLine(text,true)
      else{
        dictated=true
        $('words').value=[$('words').value,text].join(' ').trim().slice(0,360)
        $('words').focus()
      }
    },
    finish(reason){
      if(liveModel){consent++;invalidate()}
      liveModel=false
      recognition=null
      preview=null
      $('speechState').textContent=''
      $('speak').textContent='Speak'
      $('speak').classList.remove('listening')
      if(reason)notice(reason)
      showCaption()
      analysisStatus()
    }
  })
  $('speak').textContent=liveModel?'Stop live AI':handsfree?'Stop live mic':'Stop dictation'
  $('speak').classList.add('listening')
  notice('')
  analysisStatus()
  recognition.start()
}
$('speak').onclick=()=>{
  if(recognition)stopSpeech()
  else if(!Speech)notice('Speech recognition is unavailable here. Type a line instead.')
  else {
    $('liveOptIn').hidden=!configured()
    $('liveModel').checked=false
    $('speechDialog').showModal()
  }
}
$('once').onclick=()=>startSpeech(false)
$('live').onclick=()=>startSpeech(true)

function draw(tile){
  if(tile&&!tile.el.classList.contains('live')&&frame)rosette(tile.canvas,tile.index,frame.cue)
}
const resize=new ResizeObserver(list=>{
  for(const entry of list)draw(people.get(entry.target.dataset.id))
})
function person(id){
  if(people.has(id))return people.get(id)
  const el=document.createElement('figure'),video=document.createElement('video')
  const canvas=document.createElement('canvas'),caption=document.createElement('figcaption')
  video.autoplay=video.playsInline=true
  video.muted=id===room.id
  el.classList.toggle('self',video.muted)
  el.dataset.id=id
  el.append(canvas,video,caption)
  const tile={el,video,canvas,caption,index:0}
  people.set(id,tile)
  resize.observe(el)
  return tile
}
function stream(id,source){
  const tile=person(id)
  tile.video.srcObject=source
  tile.el.classList.toggle('live',!!source?.getVideoTracks().length)
  draw(tile)
  if(source)tile.video.play().catch(()=>{if(tile.video.srcObject)$('listen').hidden=false})
}
function roster(ids){
  for(const [id,tile] of people){
    if(ids.includes(id))continue
    resize.unobserve(tile.el)
    tile.video.srcObject=null
    tile.el.remove()
    people.delete(id)
  }
  ids.forEach((id,i)=>{
    const tile=person(id)
    tile.index=i
    tile.caption.textContent=(i+1)+(id===room.id?' · You':'')
    $('people').append(tile.el)
    draw(tile)
  })
  $('people').dataset.count=ids.length
  $('network').textContent=room.code?ids.length+' / 5':'Solo · 1–5'
  if(room.host&&ids.length>1)room.emit('frame',validFrame(score))
}
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
$('listen').onclick=()=>{
  $('listen').hidden=true
  for(const {video} of people.values())if(video.srcObject)video.play().catch(()=>{$('listen').hidden=false})
}
function roomControls(busy=false){
  $('copy').hidden=!connected
  $('leave').hidden=!connected&&!busy
  $('invite').hidden=$('join').hidden=connected||busy
  $('guest').hidden=room.host
  $('hold').hidden=$('blackout').hidden=!room.host
  $('words').disabled=$('send').disabled=$('speak').disabled=busy
}
function setup(){
  connected=false
  clearLines()
  dictated=false
  score=startScore()
  invalidate()
  room=new Room({
    roster,stream,receive,status:notice,
    media({mic,cam,busy,error}){
      for(const [id,active,label] of [['cam',cam,'Camera'],['mic',mic,'Mic']]){
        $(id).textContent=label+(active?' on':' off')
        $(id).setAttribute('aria-pressed',active)
        $(id).disabled=busy
      }
      if(error||mediaIssue)notice(error)
      mediaIssue=error
    },
    admit:()=>confirm('Admit a player? They will see new lines and any active cameras or microphones.'),
    ready(code){
      connected=true
      roomControls()
      $('copy').textContent=code+' · Copy'
      notice('')
    },
    end(reason){
      stopSpeech()
      $('listen').hidden=true
      $('words').value=''
      $('ai').checked=false
      settings()
      setup()
      notice(reason)
    }
  },'gamebrain-semantic-v1')
  roster(room.ids)
  render(validFrame(score))
  roomControls()
}
function openRoom(code){
  stopSpeech()
  if(code)room.close('Joining…')
  else{ clearLines();score=startScore();render(validFrame(score));invalidate() }
  room.open(code)
  roomControls(true)
}
for(const button of document.querySelectorAll('[data-close]'))button.onclick=()=>button.closest('dialog').close()
$('invite').onclick=()=>openRoom()
$('leave').onclick=()=>room.close('Left room. Devices off.')
$('join').onclick=()=>$('door').showModal()
$('door').querySelector('form').onsubmit=e=>{
  e.preventDefault()
  $('door').close()
  openRoom($('code').value.toUpperCase())
}
$('copy').onclick=async()=>{
  const url=new URL(location.pathname,location.origin)
  url.searchParams.set('join',room.code)
  try{await navigator.clipboard.writeText(url.href);notice('Invite copied.')}
  catch{notice('Share code '+room.code)}
}
setup()
settings()
const code=new URLSearchParams(location.search).get('join')
if(/^[A-Z]{3}$/.test(code||'')){
  $('code').value=code
  $('door').showModal()
  history.replaceState(null,'',location.pathname)
}
window.onpagehide=()=>{stopSpeech();invalidate();room.close();resize.disconnect();music.close()}
window.onpageshow=e=>{if(e.persisted)location.reload()}
