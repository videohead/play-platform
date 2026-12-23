import {ask,configured} from './ai.js?v=3'
import {freshLine} from './fresh.js'
import {games} from '../graphogram/games/signals.js?v=2'

// Never use a player's display name, private role or chat as a cue prompt.
const rate=document.querySelector('[data-rate]')
if(rate && configured()){
 const id=rate.dataset.rate
 const getPhase=()=>document.body.dataset.phase || document.querySelector('#studio')?.dataset.scene ||
   (document.getElementById('studio')?.hidden?'opening':'playing')
 const button=document.createElement('button')
 button.id='aiCue'
 button.type='button'
 button.textContent='AI cue'
 button.title='Ask the paired model for a direction using the game and public phase'
 const bubble=document.createElement('button')
 bubble.id='dismissCue'
 bubble.type='button'
 bubble.hidden=true
 bubble.setAttribute('role','status')
 bubble.title='Dismiss'
 bubble.style.cssText='position:fixed;z-index:9999;left:50%;bottom:6vh;transform:translateX(-50%);width:min(90vw,460px);padding:16px;border:1px solid #fff;color:#fff;background:#161616;border-radius:8px;text-align:left;font:16px/1.4 system-ui;white-space:normal;overflow-wrap:anywhere;cursor:pointer'
 document.body.append(bubble)
 rate.after(button)
 let timeout
 bubble.onclick=()=>{bubble.hidden=true}
 button.onclick=async()=>{
   const phase=getPhase()
   button.disabled=true
   button.textContent='…'
   const count=Number(document.querySelector('#studio [data-count]')?.dataset.count)
   const context=(count>=1&&count<=8?count+' seats. ':'')+
     (phase==='opening'||phase==='home'?'Help the room find a first move.':'Offer a change of tactic for this phase.')
   const text=await freshLine('cue.'+id,attempt=>phase===getPhase()?ask('cue',{
     game:games[id].title,phase,context:context+(attempt?' Use a different physical action and rhythm.':'')
   }):'')
   button.disabled=false
   button.textContent='AI cue'
   clearTimeout(timeout)
   bubble.textContent=phase!==getPhase()?'The scene changed. Try again.':text||'Cue unavailable. Keep playing.'
   bubble.hidden=false
   timeout=setTimeout(()=>bubble.hidden=true,10500)
 }
}
