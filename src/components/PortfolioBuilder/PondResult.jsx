// The rounded number of roots is an illustration of effective N, not a factor assignment.
export default function PondResult({stats}) {
 const count=stats.n_funds_selected
 const roots=Math.max(1,Math.min(count,Math.round(stats.effective_n)))
 const cols=Math.min(10,Math.ceil(Math.sqrt(count*2)))
 const rows=Math.ceil(count/cols)
 const leaves=Array.from({length:count},(_,i)=>({x:20+((i%cols+.5)*360/cols),y:20+Math.floor(i/cols)*Math.min(20,76/rows)}))
 const rootX=i=>20+(i+.5)*360/roots
 return <figure className="pond-result" aria-label={`${count} leaves, approximately ${roots} roots. Effective number of bets ${stats.effective_n.toFixed(2)}`}>
 <svg viewBox="0 0 400 180" role="img" aria-label="Illustration of funds and effective bets">
 <path d="M8 110 Q100 106 200 110 T392 110" fill="none" stroke="var(--color-line)" />
 {leaves.map(({x,y},i)=><g key={i}><path d={`M${x} ${y} Q${x} 112 ${rootX(i%roots)} 148`} fill="none" stroke="var(--color-teal)" strokeOpacity=".42" strokeWidth="1.5"/><path d="M0 0 L10 -4 A12 8 0 1 0 10 4 Z" transform={`translate(${x} ${y})`} fill="var(--color-teal)" /></g>)}
 {Array.from({length:roots},(_,i)=><path key={i} d={`M${rootX(i)} 148 q-3 11 -7 19 m7 -19 q4 11 7 19`} stroke="var(--color-accent)" fill="none" strokeWidth="1.7"/>)}
 </svg><figcaption className="interface">{count} funds · {roots} illustrative {roots===1?"root":"roots"} (rounded effective N)</figcaption>
 </figure>
}
