import {Room} from '../sherlock-hums/lab/room.js?v=3'
import {Portraits,portraitFeed} from '../graphogram/portrait-feed.js?v=995bac9b348a'

// The same packed track feeds the local preview and every remote screen.
// Only transparent 320px canvases reach the stage. The fixed portrait crop
// can include background within its silhouette if segmentation loses a person.
export class GreenRoom extends Room {
  cameras=new Map()
  speakers=new Map()
  blocked=new Set()

  constructor(ui){
    super({...ui,stream:(id,stream)=>this.attach(id,stream)},'gamebrain-green-v1')
    this.mesh.setMask(portraitFeed)
    this.portraits=new Portraits((id,state)=>{
      const {canvas}=this.cameras.get(id)
      const active=state==='active'||state==='fallback'
      if(!active)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
      ui.video(id,canvas,active,state)
    })
  }

  toggleCam(){return this.mesh.toggleCam()}
  toggleMic(){return this.mesh.toggleMic()}

  // The mesh mutates its MediaStream in place. Rebind only the track that
  // changed, so toggling a mic never interrupts an actor's video (or vice versa).
  attach(id,stream){
    const camera=stream?.getVideoTracks()[0]
    const mic=id===this.id?undefined:stream?.getAudioTracks()[0]
    if(this.cameras.get(id)?.track!==camera){
      this.portraits.remove(id)
      this.detach(this.cameras,id)
      if(camera){
        const video=document.createElement('video')
        video.muted=video.playsInline=true
        video.srcObject=new MediaStream([camera])
        const canvas=document.createElement('canvas')
        this.cameras.set(id,{track:camera,element:video,canvas})
        this.portraits.bind(id,video,canvas)
        this.play(video)
      }
    }
    if(this.speakers.get(id)?.track!==mic){
      this.detach(this.speakers,id)
      if(mic){
        const audio=document.createElement('audio')
        audio.srcObject=new MediaStream([mic])
        this.speakers.set(id,{track:mic,element:audio})
        this.play(audio)
      }
    }
  }

  detach(map,id){
    const item=map.get(id)
    if(!item)return
    if(this.blocked.delete(item.element)&&!this.blocked.size)this.clearPrompt()
    item.element.pause()
    item.element.srcObject=null
    map.delete(id)
  }

  play(element){
    element.play().catch(()=>{
      if(this.closed||!element.srcObject)return
      this.blocked.add(element)
      this.ui.status('Tap to resume media.')
      document.addEventListener('click',this.unlock,{once:true})
      document.addEventListener('keydown',this.unlock,{once:true})
    })
  }

  clearPrompt(){
    document.removeEventListener('click',this.unlock)
    document.removeEventListener('keydown',this.unlock)
    if(!this.closed)this.ui.status('')
  }

  unlock=()=>{
    if(!this.blocked.size)return
    this.clearPrompt()
    for(const item of this.blocked)this.play(item)
    this.blocked.clear()
  }

  close(reason){
    if(this.closed)return
    super.close(reason)
    this.portraits.close()
    this.blocked.clear()
    this.clearPrompt()
  }
}
