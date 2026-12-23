import {intents,stories,tones} from './semantic-scene.mjs?v=5'

// A line rosette instead of a photograph. Tone sets the ink, intent the
// orientation and the dramatic beat rotates the braid. No animation loop.
export function rosette(canvas,index,cue) {
  const {width:w,height:h}=canvas.getBoundingClientRect()
  if(!w || !h)return
  const scale=Math.min(2,devicePixelRatio||1)
  canvas.width=Math.round(w*scale)
  canvas.height=Math.round(h*scale)
  const c=canvas.getContext('2d')
  c.scale(scale,scale)
  c.translate(w/2,h/2)
  c.rotate(-.32+intents.indexOf(cue.intent)*.38+index*.24)
  c.lineWidth=Math.min(w,h)<220 ? .7 : 1.05
  c.strokeStyle=tones[cue.tone].line
  const radius=Math.min(w,h)*.395
  const petals=3+(stories.indexOf(cue.story)+index)%6
  const rings=Math.min(110,Math.max(42,Math.round(radius*.64)))
  for(let i=0;i<rings;i++){
    const t=i/rings*Math.PI*2
    const bend=.07*Math.sin(t*petals)
    const center=.33*radius
    c.beginPath()
    c.ellipse(center*Math.cos(t),center*Math.sin(t),radius*(.67+bend),radius*(.33+bend*.7),
      t*(1-petals/2)+.29,0,Math.PI*2)
    c.stroke()
  }
}

// One slowly moving four-voice chord per device. Never feed the tones
// into the outgoing call and never open a microphone to make music.
export class Atmosphere {
  enabled=false
  make(){
    const ctx=this.ctx=new AudioContext()
    this.master=ctx.createGain()
    this.master.gain.value=0
    this.master.connect(ctx.destination)
    this.voices=Array.from({length:4},(_,i)=>{
      const oscillator=ctx.createOscillator(),gain=ctx.createGain()
      oscillator.type=i===3?'triangle':'sine'
      gain.gain.value=0
      oscillator.connect(gain).connect(this.master)
      const breath=ctx.createOscillator(),depth=ctx.createGain()
      breath.frequency.value=.056+i*.024
      depth.gain.value=3.2
      breath.connect(depth).connect(oscillator.detune)
      oscillator.start()
      breath.start()
      return {oscillator,gain}
    })
  }
  async toggle(){
    if(!this.ctx)this.make()
    if(!this.enabled)await this.ctx.resume()
    this.enabled=this.ctx?.state==='running'&&!this.enabled
    return this.enabled
  }
  play(frame){
    if(!this.ctx)return
    const now=this.ctx.currentTime
    const {hz,notes}=tones[frame.cue.tone]
    const transpose=stories.indexOf(frame.cue.story)%3
    const sounding=this.enabled&&frame.mode!=='blackout'
    this.master.gain.setTargetAtTime(sounding ? .084 : 0,now,sounding ? .18 : .015)
    this.voices.forEach(({oscillator,gain},i)=>{
      const interval=notes[i]
      if(interval!==undefined){
        const root=hz*2**((interval+(i?transpose:0))/12)
        oscillator.frequency.setTargetAtTime(root,now,.15+i*.06)
      }
      gain.gain.setTargetAtTime(interval===undefined?0:1/(1.4+i),now,.19)
    })
  }
  close(){
    this.enabled=false
    this.ctx?.close()
    this.ctx=null
  }
}
