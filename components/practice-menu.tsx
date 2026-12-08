"use client";
import {useState} from "react";
import {MODES,question,type State,type Mode} from "../lib/model";
import {INFO} from "./study-shared";
import {Panel} from "./ui-common";
export default function PracticeMenu({data,busy,start}:{data:State;busy:boolean;start:(m:Mode,n:number,due?:boolean,c?:string)=>void}){
 const [length,setLength]=useState(8),[collection,setCollection]=useState("");
 const pool=data.words.filter(w=>!collection||w.collection===collection);
 return <><Panel className="practice-config"><label>Session length<select value={length} onChange={e=>setLength(Number(e.target.value))}><option value={4}>Quick · about 2 minutes</option><option value={8}>Daily · about 5 minutes</option><option value={20}>Deep · about 15 minutes</option></select></label><label>Collection<select value={collection} onChange={e=>setCollection(e.target.value)}><option value="">All vocabulary</option>{data.collections.map(c=><option key={c}>{c}</option>)}</select></label></Panel><div className="mode-grid">{MODES.map(m=>{const eligible=m==="mixed"?pool.length:pool.filter(w=>question(w,m)).length;return <button className="mode-card" key={m} disabled={busy||!eligible} onClick={()=>start(m,length,false,collection)}><span className="eyebrow">{INFO[m][2]} / {eligible} AVAILABLE</span><h3>{INFO[m][0]}</h3><p>{INFO[m][1]}</p><span className="mode-link">{eligible?"Begin →":"Add eligible vocabulary"}</span></button>})}</div></>
}
