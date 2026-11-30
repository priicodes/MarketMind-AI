import React,{useEffect,useState} from 'react';
const API_BASE=(import.meta as any).env?.VITE_API_URL||'http://127.0.0.1:8000';
type Sector={sector:string;symbol:string;description:string;latest_value:number;period_return_percent:number;data_points:number;data_status:string};
const panel:React.CSSProperties={background:'#111b2a',border:'1px solid #26354a',borderRadius:14,padding:18,color:'#f2f5fb'};
export default function SectorAnalysis(){
 const [period,setPeriod]=useState('6mo'),[sectors,setSectors]=useState<Sector[]>([]),[unavailable,setUnavailable]=useState<any[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=async()=>{setBusy(true);setError('');try{const r=await fetch(`${API_BASE}/api/sectors/?period=${period}`);const j=await r.json();if(!r.ok)throw new Error(j.detail||'Sector request failed');setSectors(j.sectors||[]);setUnavailable(j.unavailable||[]);}catch(e){setError(e instanceof Error?e.message:'Unable to load sectors.');}finally{setBusy(false);}};
 useEffect(()=>{void load();},[period]);
 return <main style={{display:'grid',gap:18,color:'#f2f5fb'}}>
  <header><h2 style={{margin:'0 0 6px'}}>Sector Analysis</h2><p style={{margin:0,color:'#91a0b5'}}>Compare historical performance across major Indian market sectors.</p></header>
  <section style={{...panel,display:'flex',gap:12,alignItems:'end',flexWrap:'wrap'}}>
   <label style={{display:'grid',gap:6,fontSize:12,color:'#aab7c8'}}>Period<select value={period} onChange={e=>setPeriod(e.target.value)} style={{padding:10,borderRadius:8,background:'#0b1320',color:'white',border:'1px solid #34445b'}}>{[['1mo','1 Month'],['3mo','3 Months'],['6mo','6 Months'],['1y','1 Year'],['2y','2 Years'],['5y','5 Years']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
   <button onClick={()=>void load()} disabled={busy} style={{padding:'11px 18px',border:0,borderRadius:8,background:'#20c997',color:'#07131a',fontWeight:700}}>{busy?'Loading…':'Refresh sectors'}</button>
   <span style={{fontSize:11,color:'#91a0b5'}}>Yahoo Finance · Historical index data</span>
  </section>
  {error&&<div style={{...panel,color:'#ff9b9b'}}>{error}</div>}
  <section style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:12}}>
   {sectors.map(s=><article key={s.sector} style={panel}><div style={{display:'flex',justifyContent:'space-between',gap:8}}><strong>{s.sector}</strong><span style={{fontSize:10,color:'#91a0b5'}}>HISTORICAL</span></div><div style={{fontSize:25,fontWeight:750,marginTop:14}}>{s.period_return_percent>=0?'+':''}{s.period_return_percent.toFixed(2)}%</div><div style={{fontSize:11,color:s.period_return_percent>=0?'#20c997':'#ff8585'}}>Period return</div><div style={{fontSize:11,color:'#91a0b5',marginTop:10}}>{s.symbol} · Latest index: {s.latest_value.toFixed(2)}</div><div style={{fontSize:10,color:'#91a0b5',marginTop:4}}>{s.data_points} observations</div></article>)}
  </section>
  {!busy&&!sectors.length&&!error&&<div style={panel}>No sector data was returned by the provider.</div>}
  {unavailable.length>0&&<details style={panel}><summary>Unavailable sector data ({unavailable.length})</summary><ul>{unavailable.map(x=><li key={x.sector}>{x.sector}: {x.reason}</li>)}</ul></details>}
  <p style={{fontSize:11,color:'#91a0b5',lineHeight:1.6}}>Sector index performance is a proxy for sector performance. This does not measure every constituent stock, market breadth, or provide a forecast or investment recommendation.</p>
 </main>;
}
