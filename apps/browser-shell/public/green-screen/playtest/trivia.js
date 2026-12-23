import {mount,$,text} from './party.js'
import {questions} from './trivia-deck.js?v=cast1'
import {freshLine} from './fresh.js'

import {ask,configured} from './ai.js?v=3'

let voice=false,spoken,reading='',phase,round,count,opening='',previous='',pending
function say(line) {
  reading=line
  if (!voice||!line||spoken===line) return
  spoken=line
  speechSynthesis.cancel()
  const call=new SpeechSynthesisUtterance(line)
  call.lang='en-US'
  call.pitch=.84
  call.rate=.97
  speechSynthesis.speak(call)
}
$('speak').disabled=!window.speechSynthesis
$('speak').onclick=()=>{
  voice=!voice
  $('speak').setAttribute('aria-pressed',voice)
  text('speak',voice?'Voice on':'Voice off')
  if(!voice){
    speechSynthesis.cancel()
    if(phase==='idle')pending?.abort()
  }else if(phase==='idle'&&!opening&&configured())welcome()
  else say(reading)
}
window.addEventListener('pagehide',()=>{pending?.abort();if(voice)speechSynthesis.cancel()})

// Only the public beat and earlier generated patter go to the model. Leave
// the mic clear on a miss. The room clock and verified answers never wait.
async function hostLine(task,input){
  pending?.abort()
  pending=new AbortController()
  const signal=AbortSignal.any([pending.signal,AbortSignal.timeout(4500)])
  return freshLine('dunno',attempt=>ask(task,{
    ...input,context:input.context+(attempt?' Change the first words and the predicament.':'')
  },{signal}),signal)
}
async function welcome(){
  const line=await hostLine('cue',{game:'Dunno',phase:'opening',
    context:'Act as the quiz host at sound check. '+count+' seats. Invite the first move with a new on-air predicament.'})
  if(!line||!voice||phase!=='idle')return
  opening=line
  text('aside',line);text('origin','AI host')
  say(line)
}
async function afterReveal(card,set){
  if(!configured())return
  const line=await hostLine('trivia',{question:card.prompt,answer:card.correct,
    context:'Round '+round+' of 5. '+count+' seats. '+(round===5?'End the broadcast.':'Give the room a breath before the next question.'),
    ...(previous?{memory:previous}:{})})
  if(line){previous=line;set(line)}
}

function render(state,{seat,send}) {
  const idle=state.phase==='idle',ended=state.phase==='reveal',final=ended&&state.round===5
  text('round',idle?'Trivia · 1–5 players':'Question '+state.round+' / 5')
  text('prompt',idle?'Five questions. One point each.':state.prompt)
  text('rule',idle?'Play alone or invite friends. Pick one answer in 30 seconds.':
    ended?'':(state.pick!==undefined?'Locked in · ':'Choose one · ')+state.locked+' / '+state.seats.length+' answered')
  const correct=ended?state.options[state.correct]:''
  if(phase!==state.phase||round!==state.round){
    pending?.abort()
    if(voice)speechSynthesis.cancel()
    if(idle){opening='';previous=''}
    if(!ended&&state.round===1)previous=''
    phase=state.phase;round=state.round
    reading='';spoken=null
  }
  count=state.seats.length
  const line=idle?opening:ended?state.aside:''
  text('aside',line||'')
  text('origin',line?'AI host':'')
  if(!idle&&!ended)say(state.prompt+' '+state.options.join('. ')+'.')
  else if(line)say(line)
  // Another player's pick updates the count. Preserve focus on unanswered options.
  const stamp=state.turn+'-'+state.pick+'-'+state.phase
  if ($('options').dataset.show!==stamp) {
    $('options').dataset.show=stamp
    paintOptions(state,ended,send)
  }
  let result=''
  if (ended) {
    result=state.correct===state.pick?'Correct. +1':(state.pick===undefined?'No answer. ':'Answer · ')+correct
    if (final) {
      const highest=Math.max(...state.seats.map(s=>s.points))
      const best=state.seats.filter(s=>s.points===highest).map(s=>seat(s.id))
      result+=state.seats.length===1?' · Score '+highest+'/5':
        ' · '+(best.length>1?'Tie · ':'Winner · ')+best.join(' + ')+' ('+highest+'/5)'
    }
  }
  text('result',result)
  const source=questions.find(q=>q.prompt===state.prompt)?.source
  $('source').hidden=!ended||!source
  if (ended&&source) $('source').href=source
}

function paintOptions(state,ended,send) {
  $('options').replaceChildren()
  for (const [i,value] of (state.options||[]).entries()) {
    const button=document.createElement('button')
    button.textContent=value
    button.dataset.letter='ABCD'[i]
    button.disabled=ended||state.pick!==undefined
    button.setAttribute('aria-pressed',state.pick===i)
    if (ended&&state.correct===i) button.classList.add('correct')
    button.onclick=()=>send('answer',i)
    $('options').append(button)
  }
}

mount({mode:'trivia',deck:questions,render,afterReveal})

