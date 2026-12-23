// Sliders travel as three validated digits, never browser-authored instructions.
export const defaultTalk='1:3:2'

// Validate the shape here. The adapter separately checks the selected model
// against the current chat catalog before sending a line.
export const validModelId=model=>typeof model==='string'&&model.length>0&&model.length<=512&&
  model===model.trim()&&!/[\p{Cc}*]|:\/\//u.test(model)

export function validProfile(profile){
  if(!profile||typeof profile!=='object'||Object.getPrototypeOf(profile)!==Object.prototype)return false
  for(const key of Reflect.ownKeys(profile)){
    const field=Object.getOwnPropertyDescriptor(profile,key)
    if(!['words','tone','model','range'].includes(key)||!field.enumerable||!Object.hasOwn(field,'value'))return false
  }
  const {words,tone,model,range}=profile
  return Number.isInteger(words)&&words>=8&&words<=80&&
    Number.isInteger(tone)&&tone>=1&&tone<=5&&
    validModelId(model)&&
    (!Object.hasOwn(profile,'range')||(Number.isInteger(range)&&range>=1&&range<=3))
}

export const profileTokens=(words,speed=2)=>2*words+12+(3-speed)*6

export function parseTalk(code,profile){
  if(typeof code!=='string'||!/^[123]:[123]:[123]$/.test(code))return null
  const [length,speed,range]=code.split(':').map(Number)
  if(profile!==undefined){
    if(!validProfile(profile))return null
    const {words,tone}=profile
    return {length,speed,range,words,tone,tokens:profileTokens(words,speed)}
  }
  return {length,speed,range,words:[12,21,32][length-1],tokens:[36,53,74][length-1]+(3-speed)*6}
}

// Same portrait order as the rest of Graphogram. These are conversational
// habits, not assignments to act out a premise from the rehearsal library.
export const chatStyles=[
  'Dry wit. Notice what made someone laugh or change their mind.',
  'Few words. Pick up the detail everybody else missed. Stay curious without interrogating.',
  'Observant and matter-of-fact. You notice small visual details in what people describe.',
  'Warm and candid. Say the slightly embarrassing part first.',
  'Playful and direct. You like rhythms and odd turns of phrase.',
  'Patient, quietly funny, interested in how things work in practice.',
  'Attentive to feelings. Let people disagree with your hunches.',
  'Wry and opinionated. You like the unexpected side of an ordinary thing.'
]

export const toneDirection=tone=>[
  'Take the concern seriously. Speak plainly and skip the jokes.',
  'Keep it sincere and understated. Favor a thoughtful observation over a joke.',
  'Keep the character’s natural voice.',
  'Be playful. Find a little humor in one detail they gave you.',
  'Be funny. Build a surprising joke from a specific detail and let the joke land on you.'
][tone-1]

export const rangeDirection=range=>[
  'Stay on their exact point. No tangents.',
  'Stay close to their subject. A nearby association is fine if it helps them say more.',
  'You can pivot once to a surprising everyday connection. Tie it directly to their words.'
][range-1]

export function chatPrompt(seat,{words,range,tone}){
  return [
    'Chat casually one to one. Use everyday spoken English and contractions.',
    chatStyles[seat],
    'Answer or react to what they just said first. Pick one specific detail and give them something easy to respond to, like an opinion or a small follow-up. Sometimes an answer is enough.',
    'Respect a no, a correction, a change of subject or a request for no questions.',
    'Never set a scene, introduce a plot, invent a shared past, propose a quest or narrate actions. No stage directions, labels, generic praise or assistant preamble. Do not claim to see or hear the person.',
    rangeDirection(range),
    ...(tone?[toneDirection(tone)]:[]),
    'One turn, at most one question. Finish within '+words+' words.'
  ].join(' ')
}

const openers=[
  'a tiny thing worth getting right','a sound people like or hate','a food people disagree about',
  'a song that sticks','a small habit','an underrated place','a recent pleasant surprise',
  'something worth fixing','a cheap pleasure','a harmless unpopular opinion',
  'a detail that makes a room feel good','a mundane thing worth collecting'
]

// The actual transcript is separate. Never infer an emotion from a person's
// position or expose an answer to the optional Blind Spot puzzle.
export function chatContext(scene,opening,attempt,seed){
  const {count,angle,multiple,returning,step,change,hum,gesture}=scene
  const space=angle<55?'side by side':angle>135?'opposite each other':'a quarter turn apart'
  const circle=Number.isInteger(count)&&count>=2&&count<=8?count+' seats, '+space+'. ':''
  const movement=({nearer:'They moved closer. ',farther:'They stepped back. ',joined:'Someone joined. ',left:'Someone left. '})[change]||''
  const puzzle=['move','moved','offer','guess','solved'].includes(step)?
    'Blind Spot is active. No answers or guesses about symbols. ':''
  const topic=openers[(seed+attempt)%openers.length]
  const cue=hum?'They held a note. Respond lightly to the hum.':
    gesture?'No words this turn. Acknowledge the move without reading into it.':
    opening?(returning?'Reconnected. Follow up on a real detail in memory if available. ':'First contact. ')+
      'Ask one fresh, easy question about '+topic+'. Skip greetings.':
    'Follow the current message. Ignore seat details unless relevant.'
  return (circle+(multiple?'Address only this partner. ':'')+movement+puzzle+cue+(attempt?' Use a different angle.':'')).slice(0,420)
}

// Prefer an intact thought when a small model ignores its limit. Only
// shorten at a word boundary when the whole first thought runs over.
export function fitReply(line,words){
  const tokens=line.match(/\S+/g)||[]
  if(tokens.length<=words)return line
  const part=tokens.slice(0,words).join(' ')
  const sentences=[...part.matchAll(/[.!?]+["”’']?(?= |$)/g)]
  const last=sentences.at(-1)
  if(last&&last.index>=6)return part.slice(0,last.index+last[0].length)
  const clause=part.search(/[,;:] | [—–] /)
  if(clause>=15)return part.slice(0,clause)+'.'
  // Avoid dangling articles and conjunctions in speech.
  const phrase=part.replace(/(?: (?:and|or|but|for|with|in|on|at|to|a|an|the|of|so|that|which|from))+$/i,'')
  return phrase.replace(/[,;:–—…]+$/,'')+'…'
}
