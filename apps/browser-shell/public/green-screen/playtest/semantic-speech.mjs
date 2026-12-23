// One consent covers one live session. Browser recognition can end after
// any pause, so each attempt has its own result cursor and stale-event guard.
export function speechSession(Speech, {live, preview, final, state, finish}) {
  let current, timer, closed=false, failures=0

  function stop(reason='') {
    if(closed)return
    closed=true
    clearTimeout(timer)
    const old=current
    current=null
    try{old?.abort()}catch{}
    finish(reason)
  }

  function start() {
    if(closed||current)return
    let speech
    try{speech=current=new Speech()}catch{return stop('Speech recognition unavailable. Type your line.')}
    speech.lang='en-US'
    speech.continuous=live
    speech.interimResults=true
    const began=performance.now()
    let next=0
    state('Starting microphone…')
    speech.onstart=()=>{if(speech===current)state(live?'Listening':'Dictating')}
    speech.onresult=event=>{
      if(speech!==current)return
      failures=0
      const {results}=event
      // Web Speech retains prior final results. A later result can also
      // replace or remove a provisional hypothesis. Commit each index once.
      while(next<results.length&&results[next].isFinal){
        const text=results[next++][0].transcript.trim()
        if(!text)continue
        final(text)
        if(!live)return stop()
      }
      const pending=[]
      for(let i=next;i<results.length;i++)pending.push(results[i][0].transcript.trim())
      preview(pending.join(' ').trim())
    }
    function ended(error=''){
      if(speech!==current)return
      if(error&&error!=='no-speech'&&error!=='network'){
        return stop(error==='not-allowed'||error==='service-not-allowed'?
          'Speech permission denied. Allow the microphone or type a line.':'Speech stopped. Check your microphone or type a line.')
      }
      if(!live)return stop(error?'No dictation received. Try again or type a line.':'')
      current=null
      if(error)try{speech.abort()}catch{}
      preview('')
      // Normal silence can last many seconds. Bound rapid failures and
      // network retries so an unavailable service cannot spin indefinitely.
      if(error==='network'||(!next&&performance.now()-began<1200))failures++
      else failures=0
      if(failures>3)return stop('Listening paused after repeated errors. Choose Speak to retry.')
      state(error==='network'?'Speech service interrupted · retrying':'Resuming microphone…')
      timer=setTimeout(start,failures?180*2**(failures-1):80)
    }
    speech.onend=()=>ended()
    speech.onerror=event=>ended(event.error)
    try{speech.start()}catch{stop('Speech could not start. Check microphone access or type a line.')}
  }
  return {start,stop}
}
