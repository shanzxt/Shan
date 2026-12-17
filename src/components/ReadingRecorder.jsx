import { useScroll, useMotionValueEvent } from "framer-motion"
import { useState } from "react"
export default function ReadingRecorder({targetRef}) {
 const {scrollYProgress}=useScroll({target:targetRef,offset:["start start","end end"]})
 const [progress,setProgress]=useState(0)
 useMotionValueEvent(scrollYProgress,"change",p=>setProgress(Math.min(1,Math.max(0,p))))
 const scale=Math.pow(2,(progress-1)*4)
 return <div className="reading-progress" role="progressbar" aria-label="Reading progress" aria-valuenow={Math.round(progress*100)}>
  <svg viewBox="0 0 90 90" aria-hidden="true"><circle cx="45" cy="45" r="43" fill="none" stroke="var(--color-line)"/><g transform={`translate(45 45) scale(${scale})`}><path d="M0 0 L38 -14 A41 41 0 1 0 38 14Z" fill="var(--color-teal)"/></g></svg>
  <span className="interface">{Math.round(progress*100)}%</span>
 </div>
}
