// Only this local worker sees the input pixels. Return coordinates, never a frame.
let tracker
self.onmessage=async({data:image})=>{
 try{
   if(!tracker){
     const {HandLandmarker,FilesetResolver}=await import('./hand-vision/vision_bundle.mjs?v=full-frame-1')
     const base=new URL('./hand-vision',self.location.href).href
     const files=await FilesetResolver.forVisionTasks(base)
     tracker=await HandLandmarker.createFromOptions(files,{
       baseOptions:{modelAssetPath:base+'/hand_landmarker.task',delegate:'CPU'},
       runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.45,minHandPresenceConfidence:.42
     })
   }
   const result=tracker.detectForVideo(image,performance.now())
   postMessage({hands:result.landmarks,labels:result.handedness?.map(h=>h[0]?.score>.75?h[0].categoryName:null)})
 }catch(error){
   postMessage({failed:true,reason:String(error.message).slice(0,120)})
 }finally{image.close()}
}
