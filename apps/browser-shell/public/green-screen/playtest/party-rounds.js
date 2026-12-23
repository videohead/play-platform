// One host clock. Send a view to its intended seat, never the game object.
const shuffled = (deck,random) => {
  const list = [...deck]
  for (let i=list.length-1;i>0;i--) {
    const j = Math.floor(random()*(i+1))
    ;[list[i],list[j]] = [list[j],list[i]]
  }
  return list
}

export function newShow(mode,id,deck,random=Math.random) {
  if (!deck.length || !['trivia','charades'].includes(mode)) throw Error('Invalid deck')
  return {
    mode,deck,random,bag:[],phase:'idle',turn:0,round:0,
    seconds:mode==='charades'?60:30,
    ids:[id],points:new Map([[id,0]]),picks:new Map(),guesses:new Map(),
    aside:'',winner:null,actor:null,reason:''
  }
}

export function changeDeck(game,deck) {
  if (game.phase==='playing' || !deck.length) return false
  game.deck=deck
  game.bag=[]
  return true
}

export function roster(game,ids) {
  game.ids=[...ids]
  for (const id of game.points.keys()) {
    if (!ids.includes(id)) {
      game.points.delete(id)
      game.guesses.delete(id)
      game.picks.delete(id)
    }
  }
  for (const id of ids) if (!game.points.has(id)) game.points.set(id,0)
  if (game.phase!=='playing') return
  if (game.mode==='charades'&&!ids.includes(game.actor)) finish(game,'Actor left')
  if (game.mode==='trivia'&&ids.every(id=>game.picks.has(id))) finish(game,'All in')
}

function deal(game,now) {
  if (!game.bag.length) game.bag=shuffled(game.deck,game.random)
  if (game.mode==='trivia'&&game.round===5) {
    game.round=0
    for (const id of game.ids) game.points.set(id,0)
  }
  game.turn++
  game.round++
  game.actor=game.mode==='charades'?game.ids[(game.round-1)%game.ids.length]:null
  game.card=game.bag.pop()
  if (game.mode==='trivia') game.options=shuffled(game.card.options,game.random)
  game.phase='playing'
  game.expires=now+1000*game.seconds
  game.reason=game.aside=''
  game.winner=null
  game.guesses.clear()
  game.picks.clear()
}

function finish(game,reason,winner=null) {
  game.phase='reveal'
  game.reason=reason
  game.winner=winner
  for (const id of game.ids) {
    const scored=game.mode==='trivia'?
      game.options[game.picks.get(id)]===game.card.correct:
      winner!==null&&(id===winner||id===game.actor)
    if (scored) game.points.set(id,game.points.get(id)+1)
  }
}

export function expire(game,now) {
  if (game.phase!=='playing'||now<game.expires) return false
  finish(game,'Time’s up')
  return true
}

const normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
export function apply(game,id,action,now) {
  if (!game.ids.includes(id)||!action||action.turn!==game.turn) return false
  if (expire(game,now)) return true
  if (game.phase!=='playing') {
    if (id!==game.ids[0]||action.type!=='next') return false
    deal(game,now)
    return true
  }
  if (game.mode==='trivia') {
    if (action.type!=='answer'||game.picks.has(id)||!Number.isInteger(action.value)||
      action.value<0||action.value>=game.options.length) return false
    game.picks.set(id,action.value)
    if (game.picks.size===game.ids.length) finish(game,'All in')
    return true
  }
  if (id===game.actor) {
    if (action.type==='pass') finish(game,'Passed')
    else if (action.type==='award'&&game.ids.includes(action.value)&&
      (game.ids.length===1||action.value!==id)) finish(game,'Got it',action.value)
    else return false
  } else {
    if (action.type!=='guess'||typeof action.value!=='string'||action.value.length>100) return false
    const guess=action.value.replace(/[\p{Cc}\p{Cf}]/gu,' ').trim()
    if (!guess) return false
    game.guesses.set(id,guess)
    if (normalize(guess)&&normalize(guess)===normalize(game.card)) finish(game,'Got it',id)
  }
  return true
}

export function view(game,me,now) {
  if (!game.ids.includes(me)) return null
  const {turn,phase,round,mode,seconds,actor,aside,reason,winner,ids,card}=game
  const reveal=phase==='reveal'
  const state={
    turn,phase,round,seconds,actor,reason,winner,
    remaining:phase==='playing'?Math.max(0,game.expires-now):0,
    seats:ids.map(id=>({id,points:game.points.get(id)}))
  }
  if (mode==='charades') {
    if (reveal||actor===me) state.prompt=card
    state.guesses=[...game.guesses].map(([id,guess])=>({id,guess}))
  } else if (card) {
    state.prompt=card.prompt
    state.options=game.options.slice()
    state.locked=game.picks.size
    state.pick=game.picks.get(me)
    if (reveal) {
      state.correct=game.options.indexOf(card.correct)
      state.aside=aside
    }
  }
  return state
}

