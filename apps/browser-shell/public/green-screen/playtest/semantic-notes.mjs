// Local rehearsal suggestions. An intent offers an objective, a story beat
// puts it at risk and a tone gives the actor a physical choice.
const objectives={
  tell:'Make a detail matter to someone else.',
  ask:'Test what the other person will give away.',
  invite:'Find out whether the other person will join in.',
  refuse:'Set a boundary and see whether it holds.',
  promise:'Ask for trust before there is any proof.',
  warn:'Get someone to act before they have time to doubt.',
  confess:'Test whether the relationship can survive the truth.',
  bargain:'Put a price on getting closer.',
  plead:'Ask for an exception to a rule.',
  challenge:'Make the other person show their hand.',
  comfort:'Offer company without asking for an explanation.',
  tease:'Use a joke to see how close is too close.',
  accuse:'Make silence feel like an admission.',
  apologize:'Ask for a way back into the relationship.',
  deflect:'Move the conversation away from a sore point.',
  command:'Take control of what happens next.',
  recall:'Check whether two people remember the same past.',
  reassure:'Get someone to set a fear aside.'
}
const risks={
  pause:'Who will break the silence?',
  arrival:'Who gets to decide who belongs?',
  conflict:'Which side will give ground first?',
  discovery:'Will they share the find or keep it secret?',
  loss:'What could still be saved?',
  reunion:'Can they pick up where they left off?',
  departure:'Can anyone change the goodbye?',
  reversal:'Which earlier certainty just fell apart?',
  choice:'Who pays for the option left behind?',
  pursuit:'Who wants to be found?',
  memory:'Whose version of the past will stand?',
  reveal:'Who can still be trusted?',
  repair:'What would make a second chance possible?',
  deal:'Who needs the agreement more?',
  deadline:'What will they sacrifice to buy time?',
  escape:'Who might get left behind?',
  waiting:'Who will lose patience first?',
  victory:'Is there room to share the credit?'
}
const directions={
  neutral:'Give one ordinary word a little more time.',
  calm:'Let the last three words ride a single exhale.',
  joy:'Lift your gaze just before the last word.',
  tension:'Cut the line short and listen for a sound.',
  wonder:'Track something moving just above the camera.',
  sorrow:'Reach out once, then let the hand drop.',
  anger:'Keep your hands still and land each consonant.',
  longing:'Move closer on the first word and stop halfway.',
  doubt:'Start twice, then let the sentence fall away.',
  relief:'Take one full breath before you finish.',
  dread:'Glance offscreen and keep speaking to that spot.',
  playful:'Hold a beat before letting the joke land.',
  tender:'Say it quietly, as if someone nearby is sleeping.',
  defiant:'Meet the lens and hold still after the line.',
  irony:'Smile on the setup and drop it on the last word.',
  resolve:'Step forward once as the sentence lands.',
  remorse:'Look away at first. Finish directly to the lens.'
}

export function notesFor(line){
  if(line.notes)return line.notes
  const {intent,story,tone}=line.model||line.cue
  return {subtext:objectives[intent],stakes:risks[story],direction:directions[tone]}
}

export function change(previous,current){
  if(!previous)return 'Opening beat'
  const moves=[]
  for(const key of ['tone','intent','story']){
    if(previous[key]!==current[key])moves.push(previous[key]+' → '+current[key])
  }
  return moves.join(' · ')||'Same beat'
}
