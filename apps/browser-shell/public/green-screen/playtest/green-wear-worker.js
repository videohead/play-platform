// A single image task is shared between all dressed seats. IMAGE mode
// prevents one player's tracking history from leaking into another's fit.
let detector
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
async function load(){
  const {FilesetResolver,FaceLandmarker}=await import('../sherlock-hums/hand-vision/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks(new URL('../sherlock-hums/hand-vision',self.location.href).href)
  return FaceLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:new URL('./green-wear-face.task',self.location.href).href,delegate:'CPU'},
    runningMode:'IMAGE',minFaceDetectionConfidence:.46,minFacePresenceConfidence:.46
  })
}

function measure(p){
  const distance=(a,b)=>Math.hypot(p[b].x-p[a].x,p[b].y-p[a].y)
  const width=Math.max(distance(234,454),distance(10,152)*.71)
  if(width<.1||width>.95)return null
  const roll=clamp(Math.atan2(p[263].y-p[33].y,p[263].x-p[33].x),-.86,.86)
  return {
    width,roll,chinX:p[152].x,chinY:p[152].y,
    browX:p[10].x-.08*width*Math.sin(roll),browY:p[10].y+.08*width*Math.cos(roll),
    eyesX:(p[33].x+p[133].x+p[362].x+p[263].x)/4,
    eyesY:(p[33].y+p[133].y+p[362].y+p[263].y)/4,
    eyesWidth:clamp(distance(33,263)/.68,.85*width,1.12*width),
    lipX:(p[2].x+p[0].x)/2,lipY:(p[2].y+p[0].y)/2,
    lipWidth:clamp(distance(61,291)/.45,.8*width,1.1*width),
    mouthX:p[291].x,mouthY:p[291].y
  }
}
self.onmessage=async ({data:frame})=>{
  try{
    detector??=await load()
    const face=detector.detect(frame).faceLandmarks[0]
    postMessage(face?measure(face):null)
  }catch{postMessage({failed:true})}
  finally{frame.close()}
}
