import {mount,$,text} from './party.js'
import {prompts,customDeck} from './charades-deck.js'
import {publicLine} from './interaction.js'

const storage='gamebrain.charades.deck.v1'
let own=[],mix=true
try {
  const saved=JSON.parse(localStorage.getItem(storage))
  if (typeof saved?.list==='string') {
    own=customDeck(saved.list)
    mix=!own.length||saved.mix!==false
  }
} catch {}
const cards=()=>[...new Set([...(mix?prompts:[]),...own])]
let previousTurn=0

function render(state,{me,seat,send,host}) {
  const playing=state.phase==='playing',actor=state.actor===me,solo=state.seats.length===1
  const guessing=playing&&!actor
  $('pass').hidden=!playing||!actor
  $('pass').onclick=()=>send('pass')
  $('guesser').hidden=!guessing
  if (state.turn!==previousTurn) $('guesser').reset()
  previousTurn=state.turn
  $('guesser').onsubmit=e=>{
    e.preventDefault()
    const guess=$('guess').value.trim()
    if (guess) {
      send('guess',guess)
      if (guessing) publicLine('charades',guess)
    }
    e.target.reset()
  }
  $('edit').hidden=!host||playing
  text('edit','Edit prompts ('+cards().length+')')
  text('round',state.phase==='idle'?'1–5 players':'Turn '+state.round)
  const title=state.phase==='idle'?'Act without words.':state.prompt||seat(state.actor)+' is acting.'
  text('prompt',title)
  let rule
  if (state.phase==='idle') rule=solo?'Rehearse alone or invite friends to guess.':'Take turns acting. The actor and the first correct guesser each earn a point.'
  else if (!playing) {
    if (!state.winner) rule=state.reason+'.'
    else if (state.winner===state.actor) rule='Finished · +1'
    else rule='Guessed by '+seat(state.winner).toLowerCase()+'. One point each.'
  } else if (actor) rule=solo?'Act it out. Mark it done when you finish.':'Act silently. Tap the first person to guess it.'
  else rule='Guess aloud or type below. Exact matches score automatically.'
  text('rule',rule)
  $('guesses').replaceChildren()
  if (!playing) return
  for (const {id} of state.seats) {
    const line=state.guesses.find(g=>g.id===id)
    if (id===state.actor&&!solo) continue
    if (!actor&&!line) continue
    const item=document.createElement(actor?'button':'p')
    item.textContent=solo?'Done · +1':seat(id)+(line?' · '+line.guess:'')
    if (actor) item.onclick=()=>send('award',id)
    $('guesses').append(item)
  }
}

const session=mount({mode:'charades',deck:cards(),render})
$('edit').onclick=()=>{
  $('deck').value=own.join('\n')
  $('mix').checked=mix
  text('problem','')
  $('editor').showModal()
  $('deck').focus()
}
$('discard').onclick=()=>$('editor').close()
$('custom').onsubmit=e=>{
  e.preventDefault()
  let list
  try { list=customDeck($('deck').value) }
  catch (err) { return text('problem',err.message) }
  if (!list.length&&!$('mix').checked) return text('problem','Add a prompt or include built-in prompts.')
  own=list
  mix=$('mix').checked
  if (!session.replaceDeck(cards())) return text('problem','Only the host can edit between turns.')
  text('edit','Edit prompts ('+cards().length+')')
  try { localStorage.setItem(storage,JSON.stringify({list:own.join('\n'),mix})) }
  catch { text('notice','Storage unavailable. This deck lasts until reload.') }
  $('editor').close()
}

