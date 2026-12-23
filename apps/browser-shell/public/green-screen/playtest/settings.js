import {games, summarize} from '../graphogram/games/signals.js?v=2'
import {loadRows} from '../graphogram/games/responses.js?v=3'
import {guides} from './guide.js?v=9'
import {pair, connection, disconnect} from './ai.js?v=3'

const make=(tag,text,cls)=>{
 const el=document.createElement(tag)
 if(text) el.textContent=text
 if(cls) el.className=cls
 return el
}
const dialog=make('dialog',null,'settings')
document.body.append(dialog)
dialog.setAttribute('aria-labelledby','gameLabel')
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
function open(title){
 const shell=make('section'), top=make('div',null,'top'), heading=make('h2',title), close=make('button','×','close')
 heading.id='gameLabel'
 close.setAttribute('aria-label','Close')
 close.onclick=()=>dialog.close()
 top.append(heading,close)
 shell.append(top)
 dialog.replaceChildren(shell)
 dialog.showModal()
 return shell
}

const cueGames=['hmm','film','bots','radio','eye','patch','trail','mafia','shape']
function results(panel,id) {
 let rows
 try { rows=loadRows().map(x=>x.record).filter(r=>r.game===id) }catch{panel.append(make('p','Turn on browser storage to see results.'));return}
 const stat=summarize(rows).games[0]
 if(stat){
   panel.append(make('strong',stat.average+' / 5 · '+stat.count+(stat.count===1?' response':' responses')))
   if(stat.replayCount) panel.append(make('p',stat.replayYes+' of '+stat.replayCount+' would play again. '+stat.replayMaybe+' maybe, '+stat.replayNo+' no.'))
   for(const [label,group] of [['Keep',stat.keep],['Got in the way',stat.snag],['Try',stat.wish]]) {
     if(!group.length) continue
     panel.append(make('h3',label))
     for(const r of group) panel.append(make('div',r.label+' · '+r.count+'/'+r.answered))
   }
   if(stat.builds.length>1) {
     panel.append(make('h3','By version'))
     for(const v of stat.builds)panel.append(make('div',v.build+' · '+v.average+'/5 (n='+v.count+')'))
   }
   const notes=rows.filter(r=>r.note)
   if(notes.length){
     panel.append(make('h3','Thoughts & improvements'))
     for(const r of notes)panel.append(make('blockquote',r.note))
   }
 } else panel.append(make('strong','No responses here yet.'))
 panel.append(make('p','Includes ratings saved here, imported answers and feedback collected as a playtest host.','muted'))
 const report=make('a','Host a playtest or review all results →')
 report.href='./results.html'
 panel.append(report)
 const checks=make('a','Browser checks ↗')
 checks.href='https://github.com/kggalvin/gamebrain/blob/main/docs/checks.md'
 panel.append(make('br'),checks)
}
function details(rate){
 const id=rate.dataset.rate, guide=guides[id], row=rate.closest('li, tr')
 const shell=open(games[id].title), tabs=make('div',null,'tabs'), panel=make('div',null,'panel')
 const footer=make('div',null,'bottom'), play=make('a',id==='brew'?'Open Witches Brew ↗':'Play →'), review=make('button','☆  Rate')
 review.onclick=()=>{dialog.close();rate.click()}
 play.href=row.querySelector('a').href
 footer.append(review,play)
 tabs.setAttribute('role','tablist')
 tabs.setAttribute('aria-label','Game details')
 panel.setAttribute('role','tabpanel')
 panel.tabIndex=0
 panel.id='gamePanel'
 shell.append(tabs,panel,footer)
 function show(i){
   Array.from(tabs.children).forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1})
   panel.replaceChildren()
   panel.setAttribute('aria-labelledby','tab'+i)
   if(i===3) return results(panel,id)
   const items=guide[['steps','tech','ideas'][i]]
   for(const text of items) panel.append(make('p',text,i===0?'step':''))
   if(i===1){
     const device=row.querySelector('.devices')?.textContent.trim()
     if(device) panel.prepend(make('strong',device))
     if(cueGames.includes(id))panel.append(make('p','When paired, AI cue requests one short performance direction from the public game and phase. It has no access to roles, chat or votes.'))
     if(cueGames.includes(id)||['graph','improv','class','semantic','trivia','assemblage'].includes(id)){
       const c=connection()
       panel.append(make('div',c?'AI gateway connected. The server chooses a chat model.':'AI gateway disconnected. Pair in the lobby under AI.','muted'))
       const link=make('a','Read the model prompts ↗')
       link.href='https://github.com/kggalvin/gamebrain/blob/main/docs/prompts.md'
       panel.append(link)
     }
   }
   if(i===2){
     const a=make('a','Playtest rubric ↗')
     a.href='https://github.com/kggalvin/gamebrain/blob/main/docs/rubric.md'
     panel.append(a)
   }
 }
 ;['How to play','Tech','Try next','Results'].forEach((label,i)=>{
   const button=make('button',label)
   button.id='tab'+i
   button.setAttribute('role','tab')
   button.setAttribute('aria-controls',panel.id)
   button.onclick=()=>show(i)
   button.onkeydown=e=>{
     const next={ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3}[e.key]
     if(!Number.isInteger(next))return
     e.preventDefault();show(next);tabs.children[next].focus()
   }
   tabs.append(button)
 })
 show(0)
 tabs.firstChild.focus()
}
for(const rate of document.querySelectorAll('button[data-rate]')){
 const title=games[rate.dataset.rate].title
 const gear=make('button',null,'gear'), group=make('div',null,'entryControls')
 gear.title=title+' settings'
 gear.setAttribute('aria-label',gear.title)
 gear.setAttribute('aria-haspopup','dialog')
 gear.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linejoin="round" d="m10 2-.6 2.4-1.8.8-2.2-1.3L2.8 7l1.4 2-.6 1.6-2 .6V14l2.3.6.7 1.7-1.3 2 2.6 2.5 2-1.4 1.9.7.6 2h3.4l.7-2.3 1.8-.7 2.1 1.2 2.4-2.7-1.3-2.1.7-1.8 2.3-.6V10l-2.4-.7-.7-1.6 1.2-2-2.6-2.5-2.2 1.4-1.6-.5-.6-2.1Z"/><circle cx="12" cy="12" r="3.8"/></svg>'
 gear.onclick=()=>details(rate)
 rate.before(group)
 group.append(rate,gear)
}

const gateway=document.getElementById('gateway')
const update=()=>gateway.classList.toggle('paired',!!connection())
window.addEventListener('pageshow',update)
update()
gateway.onclick=()=>{
 const shell=open('AI settings'), link=connection()
 const form=make('form'), info=make('div',null,'panel'), submit=make('button',link?'Disconnect':'Pair this tab')
 const status=make('p')
 status.setAttribute('role','status')
 if(link){
   info.append(make('strong','Paired until '+new Date(link.until).toLocaleTimeString()),make('p',link.url),make('p','Chat models are selected on the server.'))
 }else{
   info.append(make('p','Pair with a trusted Game Deck server. LiteLLM can use any chat model available to the key. Requests may go to another provider. The model key stays on the server. Local servers may need browser permission for local network access.'))
   info.append(make('p','Paired games can start a scene automatically. They send the current line or transcript, public game details and recent generated dialogue. Remember can include earlier turns you choose to share. Semantic Systems has a separate switch for live speech.','muted'))
   for(const [name,label,value] of [['url','Server','http://127.0.0.1:8954'],['password','One-time pairing code','']]){
     const field=make('label',label), input=make('input')
     input.type=name;input.name=name;input.required=true;input.autocomplete='off';input.value=value
     field.append(input);info.append(field)
   }
 }
 const foot=make('div',null,'bottom'), docs=make('a','Setup ↗')
 docs.href='https://github.com/kggalvin/gamebrain/tree/main/server'
 const book=make('a','Read prompts ↗')
 book.href='https://github.com/kggalvin/gamebrain/blob/main/docs/prompts.md'
 book.target='_blank';book.rel='noopener'
 info.append(book)
 foot.append(docs,submit);info.append(status);form.append(info,foot);shell.append(form)
 form.onsubmit=async e=>{
   e.preventDefault()
   if(link){disconnect();update();dialog.close();return}
   submit.disabled=true;status.textContent='Connecting…'
   try{
     await pair(form.elements.url.value.trim(),form.elements.password.value.trim())
     update()
     if(dialog.contains(form))dialog.close()
   }catch{status.textContent='Pairing failed. Check the server address and use a fresh code.'}
   finally{submit.disabled=false}
 }
}
