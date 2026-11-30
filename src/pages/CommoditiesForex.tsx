import React, { useEffect, useState } from 'react';

type Instrument = {
  symbol:string; name:string; category:string; unit:string; latest_price:number;
  previous_close:number|null; change:number|null; change_percent:number|null;
  history:{date:string;close:number}[]; source:string; data_status:string; note:string;
};
const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000';
const panel:React.CSSProperties={background:'#111b2a',border:'1px solid #26354a',borderRadius:14,padding:18,color:'#f2f5fb'};
const periods=[['5d','5 Days'],['1mo','1 Month'],['3mo','3 Months'],['6mo','6 Months'],['1y','1 Year'],['2y','2 Years'],['5y','5 Years']];
export default function CommoditiesForex(){
 const [period,setPeriod]=useState('1mo');
 const [items,setItems]=useState<Instrument[]>([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [filter,setFilter]=useState('All');
 const load=async()=>{
  setBusy(true);setError('');
  try{
   const response=await fetch(`${API_BASE}/api/commodities/?period=${period}`);
   const body=await response.json();
   if(!response.ok)throw new Error(body.detail||'Unable to load commodities and forex data.');
   setItems(body.instruments||[]);
   if(!(body.instruments||[]).length) setError('The data provider did not return any instruments. Try again later.');
  }catch(e){setError(e instanceof Error?e.message:'Could not connect to the backend.');}
  finally{setBusy(false);}
 };
 useEffect(()=>{void load();},[period]);
 const shown=items.filter(x=>filter==='All'||x.category===filter);
 const fmt=(n:number|null)=>n===null||n===undefined?'—':n.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:4});
 return <main style={{display:'grid',gap:18,color:'#f2f5fb'}}>
  <header><h2 style={{margin:'0 0 6px'}}>Commodities & Forex</h2><p style={{margin:0,color:'#91a0b5'}}>Track precious metals, energy commodities and currency pairs.</p></header>
  <section style={{...panel,display:'flex',gap:12,alignItems:'end',flexWrap:'wrap'}}>
   <label style={{display:'grid',gap:6,fontSize:12,color:'#aab7c8'}}>Historical period
    <select value={period} onChange={e=>setPeriod(e.target.value)} style={{padding:10,borderRadius:8,background:'#0b1320',color:'white',border:'1px solid #34445b'}}>
     {periods.map(([v,l])=><option key={v} value={v}>{l}</option>)}
    </select>
   </label>
   <label style={{display:'grid',gap:6,fontSize:12,color:'#aab7c8'}}>Category
    <select value={filter} onChange={e=>setFilter(e.target.value)} style={{padding:10,borderRadius:8,background:'#0b1320',color:'white',border:'1px solid #34445b'}}>
     {['All','Precious Metals','Energy','Forex'].map(x=><option key={x}>{x}</option>)}
    </select>
   </label>
   <button onClick={()=>void load()} disabled={busy} style={{padding:'11px 18px',border:0,borderRadius:8,background:'#20c997',color:'#07131a',fontWeight:700,cursor:'pointer'}}>{busy?'Refreshing…':'Refresh data'}</button>
   <span style={{fontSize:11,color:'#91a0b5'}}>Provider: Yahoo Finance · Historical daily data</span>
  </section>
  {error&&<div style={{...panel,color:'#ff9b9b'}}>{error}</div>}
  {busy&&<div style={{color:'#91a0b5'}}>Loading market instruments…</div>}
  <section style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))',gap:12}}>
   {shown.map(item=><article key={item.symbol} style={panel}>
    <div style={{display:'flex',justifyContent:'space-between',gap:8}}><strong>{item.name}</strong><span style={{fontSize:10,color:'#91a0b5'}}>{item.data_status}</span></div>
    <div style={{fontSize:11,color:'#91a0b5',marginTop:5}}>{item.symbol} · {item.category}</div>
    <div style={{fontSize:27,fontWeight:750,marginTop:16}}>{fmt(item.latest_price)}</div>
    <div style={{fontSize:12,color:item.change_percent===null?'#91a0b5':item.change_percent>=0?'#20c997':'#ff8585',marginTop:5}}>{item.change===null?'Change unavailable':`${item.change>=0?'+':''}${fmt(item.change)} (${item.change_percent?.toFixed(2)}%)`}</div>
    <div style={{fontSize:10,color:'#91a0b5',marginTop:12}}>{item.unit}</div>
    <div style={{fontSize:10,color:'#91a0b5',marginTop:4}}>Latest available daily close</div>
   </article>)}
  </section>
  {!busy&&shown.length===0&&!error&&<div style={panel}>No instruments are available for this category at the moment.</div>}
  <p style={{fontSize:11,color:'#91a0b5',lineHeight:1.6}}>Prices are historical daily quotes and may be delayed or unavailable. Futures and forex symbols may have provider-specific conventions. This dashboard is informational and does not execute trades or provide personalized investment advice.</p>
 </main>;
}
