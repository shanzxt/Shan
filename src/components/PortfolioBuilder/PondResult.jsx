import { useId } from "react"
import { pondLayout } from "./pondLayout"

const WIDTH = 600, HEIGHT = 305
const SUN = [244,174,69], MINT = [191,233,214]
function rootColor(i, count) {
  const t = i === 0 ? 0 : i === 1 ? 1 : (i - 1) / Math.max(2,count)
  return `rgb(${SUN.map((v,k)=>Math.round(v+(MINT[k]-v)*t)).join(",")})`
}

function Lily({x, radius, color, gradient, title, fid}) {
  return <g data-leaf={fid} transform={`translate(${x} 37) scale(${radius})`}>
    <title>{title}</title>
    <g className="pond-lily-shape"><path d="M0 0 L.92 -.18 C1 -.6 .53 -.88 -.02 -.85 C-.65 -.82 -1 -.49 -1 -.02 C-1 .48 -.53 .75 .05 .73 C.61 .72 1 .42 .93 .13 Z" fill={`url(#${gradient})`} stroke={color} strokeWidth=".045"/>
    <path d="M0 0 Q-.3 -.3 -.7 -.57 M0 0 Q-.1 -.4 .03 -.72 M0 0 Q.35 -.24 .73 -.48 M0 0 Q-.45 .03 -.92 .05 M0 0 Q-.35 .29 -.55 .53 M0 0 Q.1 .37 .32 .62 M0 0 Q.38 .27 .8 .34" fill="none" stroke="#d7e4b5" strokeWidth=".025" opacity=".64"/></g>
  </g>
}

function Root({x,y,fraction,color,index,size}) {
  return <g data-root={index} data-fraction={fraction} transform={`translate(${x} ${y}) scale(${size * fraction})`}>
    <path d="M-14 5 Q-13 -2 -7 -3 Q-4 -8 2 -5 Q9 -7 12 -1 Q17 2 15 7 Q8 10 -2 8 Q-10 10 -14 5 Z" fill={color} opacity=".86"/>
    <path d="M-7 5 Q-6 12 -13 16 T-20 19 M-2 4 Q-6 12 -3 17 T-6 24 M2 4 Q8 11 5 18 T10 24 M7 3 Q10 10 17 13 T19 20 M-10 5 Q-13 10 -19 11 M11 5 Q17 6 21 12" stroke={color} strokeWidth="1.1" strokeLinecap="round" fill="none"/>
    <path d="M-8 0 Q-4 4 -1 0 T8 1 M-10 5 Q0 8 10 4" stroke="#12443a" strokeWidth=".8" opacity=".55" fill="none"/>
  </g>
}

export default function PondResult({stats, fundsById, selectedCount=0}) {
  const id=useId()
  const { roots, leaves, effective } = pondLayout(stats)
  const count=leaves.length
  const slot=(WIDTH-36)/Math.max(count,1)
  const maxWeight=Math.max(0,...leaves.map(l=>l.weight))
  const rootSlot=(WIDTH-50)/Math.max(roots.length,1)
  const rootX=i=>25+(i+.5)*rootSlot
  const rootY=HEIGHT-33
  const junctionY=rootY-46
  const rootSize=Math.min(1.6,rootSlot/38)
  const waterId=`${id}-water`, leafId=`${id}-leaf`
  return <figure className="pond-result" aria-label={stats ? `${effective.toFixed(2)} effective bets, out of ${count} funds` : "Portfolio pond, no result yet"}>
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" role="img" aria-label="Pond drawing: fund leaves connect to leading factor roots">
      <defs>
        <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#bfe9d6" stopOpacity=".16"/><stop offset="1" stopColor="#bfe9d6" stopOpacity="0"/></linearGradient>
        <radialGradient id={leafId}><stop stopColor="#98b77e"/><stop offset=".68" stopColor="#759c64"/><stop offset="1" stopColor="#456f45"/></radialGradient>
      </defs>
      <path d="M0 0 H600 V102 Q410 92 270 105 T0 98 Z" fill={`url(#${waterId})`}/>
      {[0,1,2,3,4].map(i=><path key={i} d={`M-20 ${24+i*14} Q120 ${18+i*14} 260 ${25+i*14} T620 ${23+i*14}`} fill="none" stroke="#bfe9d6" strokeOpacity={.09-i*.012} strokeWidth="1"/>)}
      <path d="M0 290 Q100 268 215 290 T600 281 V305 H0Z" fill="#0f2a26" opacity=".55"/>
      {roots.map((root,i)=>{
        if (!leaves.some(l=>l.root===i)) return null
        const x=rootX(i),color=rootColor(i,roots.length)
        return <path key={root.factor} d={`M${x} ${junctionY} Q${x-3} ${rootY-18} ${x} ${rootY-5*rootSize*root.fraction}`} stroke={color} strokeWidth={Math.max(1,2.8*rootSize*root.fraction)} strokeLinecap="round" fill="none" opacity=".85"/>
      })}
      {leaves.map((l,i)=>{
        const x=18+(i+.5)*slot, target=rootX(l.root), color=rootColor(l.root,roots.length)
        const radius=Math.min(33,slot*.46)*(.22+.78*Math.sqrt(l.weight/(maxWeight||1)))
        return <g key={l.id}>
          <path data-stem={l.id} data-factor={roots[l.root].factor} className="pond-stem" pathLength="1" d={`M${x} 38 C${x} 123 ${target} 126 ${target} ${junctionY}`} fill="none" stroke={color} strokeOpacity=".83" strokeWidth={Math.max(.9,Math.min(3,1+2*Math.sqrt(l.weight)))} strokeLinecap="round"/>
          <Lily fid={l.id} x={x} radius={radius} color={color} gradient={leafId} title={`${fundsById?.get(l.id)?.name ?? l.id}: ${(l.weight*100).toFixed(1)}%, root ${l.root+1}`}/>
        </g>
      })}
      {roots.map((root,i)=><Root key={root.factor} index={i} x={rootX(i)} y={rootY} size={rootSize} fraction={root.fraction} color={rootColor(i,roots.length)}/>)}
    </svg>
    {stats ? <figcaption className="pond-number" aria-live="polite"><span className="pond-value">{effective.toFixed(2)}</span><span><strong>Effective bets</strong><br/>out of {count} {count===1?"fund":"funds"}</span></figcaption>
      : <figcaption className="pond-empty">{selectedCount ? "Set a nonzero weight to see your roots." : "Choose funds. Each one gets a leaf."}</figcaption>}
  </figure>
}
