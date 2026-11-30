import React, { useState } from 'react';

const API_BASE=(import.meta as any).env?.VITE_API_URL||'http://127.0.0.1:8000';
type Company={symbol:string;latest_price:number;period_return_percent:number;annualized_volatility_percent:number|null;maximum_drawdown_percent:number|null;observations:number;history:{date:string;normalized_return_percent:number}[]};
const panel:React.CSSProperties={background:'#111b2a',border:'1px solid #26354a',borderRadius:14,padding:18,color:'#f2f5fb'};
const fmt=(n:number|null|undefined,suffix='')=>n===null||n===undefined?'—':`${n.toFixed(2)}${suffix}`;
export default function CompanyComparison(){
 const [symbols,setSymbols]=useState('RELIANCE.NS,TCS.NS,INFY.NS');
 const [period,setPeriod]=useState('6mo');
 const [companies,setCompanies]=useState<Company[]>([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const compare=async()=>{
  setBusy(true);setError('');
  try{
   const response=await fetch(`${API_BASE}/api/companies/compare`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbols:symbols.split(',').map(s=>s.trim()).filter(Boolean),period})});
   const body=await response.json();
   if(!response.ok)throw new Error(body.detail||'Comparison request failed.');
   setCompanies(body.companies||[]);
  }catch(e){setError(e instanceof Error?e.message:'Unable to compare companies.');}
  finally{setBusy(false);}
 };
 const maxAbs=Math.max(5,...companies.map(c=>Math.abs(c.period_return_percent||0)));
 return <main style={{display:'grid',gap:18,color:'#f2f5fb'}}>
  <header><h2 style={{margin:'0 0 6px'}}>Company Comparison</h2><p style={{margin:0,color:'#91a0b5'}}>Compare historical performance and risk across listed companies.</p></header>
  <section style={panel}>
   <label style={{display:'grid',gap:7,fontSize:12,color:'#aab7c8'}}>Company symbols (comma-separated; 2–6)
    <input value={symbols} onChange={e=>setSymbols(e.target.value)} placeholder="RELIANCE.NS,TCS.NS,INFY.NS" style={{padding:11,borderRadius:8,background:'#0b1320',color:'white',border:'1px solid #34445b'}}/>
   </label>
   <div style={{display:'flex',gap:12,alignItems:'end',flexWrap:'wrap',marginTop:12}}>
    <label style={{display:'grid',gap:7,fontSize:12,color:'#aab7c8'}}>Period
     <select value={period} onChange={e=>setPeriod(e.target.value)} style={{padding:10,borderRadius:8,background:'#0b1320',color:'white',border:'1px solid #34445b'}}>{[['1mo','1 Month'],['3mo','3 Months'],['6mo','6 Months'],['1y','1 Year'],['2y','2 Years'],['5y','5 Years']].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
    </label>
    <button onClick={()=>void compare()} disabled={busy} style={{padding:'11px 18px',border:0,borderRadius:8,background:'#20c997',color:'#07131a',fontWeight:700,cursor:'pointer'}}>{busy?'Comparing…':'Compare companies'}</button>
   </div>
  </section>
  {error&&<div style={{...panel,color:'#ff9b9b'}}>{error}</div>}
  {companies.length>0&&<>
   <section style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:12}}>
    {companies.map(c=><article key={c.symbol} style={panel}><strong style={{fontSize:17}}>{c.symbol}</strong><div style={{fontSize:24,fontWeight:750,marginTop:12}}>{fmt(c.period_return_percent,'%')}</div><div style={{fontSize:11,color:'#91a0b5'}}>Period return</div><div style={{height:7,background:'#26354a',borderRadius:9,marginTop:12,overflow:'hidden'}}><div style={{height:'100%',width:`${Math.min(100,Math.abs(c.period_return_percent)/maxAbs*100)}%`,background:c.period_return_percent>=0?'#20c997':'#ff8585'}}/></div></article>)}
   </section>
   <section style={{...panel,overflowX:'auto'}}><h3 style={{marginTop:0}}>Performance and risk comparison</h3><table style={{width:'100%',borderCollapse:'collapse',minWidth:620,fontSize:13}}><thead><tr>{['Company','Latest price','Period return','Annualized volatility','Maximum drawdown','Observations'].map(x=><th key={x} style={{textAlign:'left',padding:10,color:'#91a0b5',borderBottom:'1px solid #34445b'}}>{x}</th>)}</tr></thead><tbody>{companies.map(c=><tr key={c.symbol}>{[c.symbol,fmt(c.latest_price),fmt(c.period_return_percent,'%'),fmt(c.annualized_volatility_percent,'%'),fmt(c.maximum_drawdown_percent,'%'),String(c.observations)].map((x,i)=><td key={i} style={{padding:10,borderBottom:'1px solid #26354a'}}>{x}</td>)}</tr>)}</tbody></table></section>
   <p style={{fontSize:11,color:'#91a0b5'}}>Source: Yahoo Finance · Historical daily data. Period returns use each company's first available close; different listing calendars may produce slightly different date ranges. This is informational, not investment advice.</p>
  </>}
 </main>;
}
