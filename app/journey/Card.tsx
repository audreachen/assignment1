"use client"
import {useState,useEffect} from "react"
import {paths,tracks,type Run} from "./mix"
export function encodeList(name:string,runs:Run[]){
 const items=runs.map(r=>[r.title.slice(0,60),r.route,r.minutes,r.rating,r.ids,r.apple?.id||0])
 return encodeURIComponent(JSON.stringify([name.slice(0,30),items]))
}
export function unpack(hash:string):{name:string,runs:Run[]}{
 const [name,entries]=JSON.parse(decodeURIComponent(hash))
 if(typeof name!=="string"||!Array.isArray(entries)||entries.length>10||!entries.length)throw Error()
 const runs=entries.map(([title,route,minutes,rating,ids,id],i)=>{
 if(typeof title!=="string"||title.length>60||!Number.isInteger(route)||!paths[route]||!Number.isInteger(minutes)||minutes<20||minutes>90||!Number.isInteger(rating)||rating<0||rating>5||!Array.isArray(ids)||ids.length>tracks.length||!ids.every(n=>Number.isInteger(n)&&tracks[n])||!Number.isSafeInteger(id)||id<0)throw Error()
 return {title,id:String(i),route,minutes,rating,ids,likes:[],note:"",mood:"",date:"",album:ids.length?"":title,apple:id?{id,title,minutes,artist:"",cover:""}:undefined}
 })
 return {name:name.slice(0,30),runs}
}
export function Card({name,runs,avatar,accountName=false,shared=false}:{name:string,runs:Run[],avatar?:string,accountName?:boolean,shared?:boolean}){
 const [alias,rename]=useState(""),[open,toggle]=useState(false),[selected,pick]=useState<string[]>([]),[msg,notify]=useState("")
 useEffect(()=>{if(!shared&&!accountName)try{rename(localStorage.getItem("rotation-alias")||"")}catch{}},[shared,accountName])
 const chosen=runs.filter(r=>selected.includes(r.id))
 const handle=alias.trim()||name||"NYC runner"
 async function share(){
 const url=location.origin+"/journey/list#"+encodeList(handle,chosen)
 try{await navigator.clipboard.writeText(url);notify("Profile link copied.")}catch{notify(url)}
 }
 return <header className="profile-card"><small>{shared?"SHARED LIST / IN ROTATION":"MY PROFILE / IN ROTATION"}</small>
 <div className="flex flex-wrap items-center gap-4 pt-3">{avatar?<img src={avatar} className="h-16 w-16 rounded-full" alt=""/>:<div className="pixel rounded-lg bg-[#ffcf55] px-4 py-3 text-3xl text-black">{handle.slice(0,2).toUpperCase()}</div>}<h1>{handle}</h1></div>
 <div className="stats pixel"><span><b>{runs.length}</b> runs</span><span><b>{new Set(runs.map(r=>r.route)).size}</b> routes</span><span><b>{runs.filter(r=>r.ids.length).length}</b> playlists</span><span><b>{runs.filter(r=>r.rating).length}</b> rated</span></div>
 {!shared&&<><button className="chip" onClick={()=>{toggle(!open);notify("")}}>{open?"Close":"Edit & share profile ↗"}</button>
 {open&&<div><label>{accountName?"Name on this link":"Profile name"}<br/><input value={alias} placeholder={name||"NYC runner"} maxLength={30} onChange={e=>{rename(e.target.value);notify("");if(!accountName)try{localStorage.setItem("rotation-alias",e.target.value)}catch{}}}/></label>
 <p>Choose up to 10 runs. Anyone with the link can see this name, the selected music, routes, durations and scores. The link is a fixed copy. Your notes, photos and Sketchbook stay private.</p>
 {!runs.length&&<a href="/journey#step0">Plan your first run →</a>}
 {runs.map(r=><label key={r.id}><input type="checkbox" checked={selected.includes(r.id)} disabled={selected.length>=10&&!selected.includes(r.id)} onChange={e=>{notify("");pick(e.target.checked?[...selected,r.id]:selected.filter(x=>x!==r.id))}}/> {r.title} · {paths[r.route][1]} · {r.minutes} min · {r.rating?r.rating*2+"/10":"unrated"}</label>)}
 <button className="chip" disabled={!chosen.length} onClick={share}>Copy profile link ({chosen.length})</button><p role="status">{msg}</p></div>}</>}
 </header>
}