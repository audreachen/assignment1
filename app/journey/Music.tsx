"use client"
import {useEffect,useState} from "react"
import {paths,tracks,shelf,type Run} from "./mix"
export type RecordInfo={title:string,artist:string,id:number,cover:string,minutes:number}
export async function lookup(query:string){
 const r=await fetch("/api/journey/music?"+query)
 if(!r.ok)throw Error()
 return r.json()
}
export function Player({id,artist,title,song=false}:{id?:number,artist:string,title:string,song?:boolean}){
 const [src,show]=useState(""),[error,fail]=useState(false)
 useEffect(()=>{
 let active=true
 async function open(){
 const q="q="+encodeURIComponent(artist+" "+title)
 const data=id?{id}:await lookup(q+(song?"&song="+encodeURIComponent(title)+"&artist="+encodeURIComponent(artist):""))
 const album=song||id?data:data.find((a:RecordInfo)=>a.artist.toLowerCase()===artist.toLowerCase()&&a.title.toLowerCase().startsWith(title.toLowerCase()))
 if(!album?.id)throw Error()
 if(active)show("https://embed.music.apple.com/us/album/"+album.id+(album.track?"?i="+album.track:""))
 }
 open().catch(()=>{if(active)fail(true)})
 return ()=>{active=false}
 },[id,artist,title,song])
 return error?<p role="status">Preview unavailable. Try the Spotify link.</p>:src?<iframe style={{width:"100%",borderRadius:12,marginBlock:12}} height={song?175:340} title={"Apple Music · "+title} allow="autoplay; encrypted-media" src={src}/>:<p>Loading player…</p>
}
export function Browse({onPick}:{onPick?:(album:RecordInfo)=>void}){
 const inline=!!onPick
 const [pending,wait]=useState(false),[problem,report]=useState("")
 async function useAlbum(a:RecordInfo){
 wait(true);report("")
 try{
 const [record]=await lookup("id="+a.id)
 if(!record)throw Error()
 onPick?.(record)
 }catch{report("Couldn’t load this album. Please try again.")}
 finally{wait(false)}
 }
 const [q,type]=useState(""),[results,list]=useState<RecordInfo[]>([]),[message,say]=useState("")
 const [chart,setChart]=useState<(RecordInfo & {rank:number})[]>([]),[stamp,updated]=useState(""),[failed,fail]=useState(false)
 useEffect(()=>{
 if(inline)return
 fetch("/api/journey/charts").then(r=>r.json()).then(data=>{
 if(!data.items?.length)throw Error()
 setChart(data.items)
 if(data.updated&&Number.isFinite(Date.parse(data.updated)))updated(new Date(data.updated).toLocaleString("en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZone:"America/New_York"})+" ET")
 }).catch(()=>fail(true))
 },[inline])
 const [chosen,select]=useState<RecordInfo>()
 async function search(){
 say("Searching…");list([]);select(undefined)
 try{const items=await lookup("q="+encodeURIComponent(q.trim()));list(items);say(items.length?items.length+" results":"No albums found. Try another artist.")}
 catch{say("Search unavailable. Try again or browse the shelf below.")}
 }
 return <div className={inline?"inline-catalog my-5":"my-7 rounded-3xl bg-[#f8f4e9] p-5"}><h2 className="mb-3 text-2xl font-bold">Search the full Apple Music catalog</h2><form className="flex gap-2" onSubmit={e=>{e.preventDefault();void search()}}><input className="min-w-0 flex-1 rounded-xl bg-white p-3" aria-label="Search Apple Music albums" placeholder="Any album or artist" value={q} onChange={e=>type(e.target.value)} maxLength={120}/><button disabled={pending||!q.trim()||message==="Searching…"} className="rounded-full bg-[#192f23] px-5 text-white">Search</button></form>
 <p role="status" className="my-2">{message}</p>{message&&<button className="underline" onClick={()=>{list([]);say("");select(undefined);type("")}}>{inline?"Clear search":"Back to charts"}</button>}
 {chosen&&<div id="preview">{onPick?<button disabled={pending} className="action" onClick={()=>useAlbum(chosen)}>{pending?"Loading album…":"Run with "+chosen.title+" →"}</button>:<a className="font-bold underline" href={"/journey?record="+chosen.id+"#step1"}>Run with {chosen.title} →</a>}{problem&&<p role="alert">{problem}</p>}<Player key={chosen.id} {...chosen}/></div>}
 {!inline&&!message&&<div className="mb-4 mt-7"><h2 className="text-3xl font-bold">Popular right now</h2><p className="text-sm">U.S. iTunes Top Albums {stamp&&" · Updated "+stamp}</p>{!chart.length&&<p role="status">{failed?"Chart temporarily unavailable.":"Loading chart…"}</p>}</div>}
 <div className="grid max-h-[620px] grid-cols-2 gap-4 overflow-auto md:grid-cols-5">{(message?results:chart).map(a=><button disabled={pending} key={a.id} className="text-left text-sm" onClick={()=>{report("");select(a);requestAnimationFrame(()=>document.getElementById("preview")?.scrollIntoView({block:"center"}))}}><img alt="" src={a.cover} className="aspect-square w-full rounded-xl" loading="lazy"/>{"rank" in a&&<span className="mr-1 inline-block rounded bg-[#192f23] px-2 text-white">#{String(a.rank)}</span>}<strong>{a.title}</strong><br/>{a.artist}</button>)}</div></div>
}
export function RunMap({route}:{route:number}){
 return <iframe className="routeMap" title={"Starting area · "+paths[route][1]} loading="lazy" src={"https://maps.google.com/maps?q="+encodeURIComponent(paths[route][3])+"&z=14&output=embed"}/>
}
export function shareLink(r:Run){
 const p=new URLSearchParams({route:String(r.route),time:String(r.minutes)})
 if(r.ids.length){p.set("mix",r.ids.join(","));p.set("name",r.title)}
 else if(r.apple)p.set("record",String(r.apple.id))
 else p.set("album",r.album)
 return "/journey?"+p.toString()+(r.ids.length?"#step2":"#step1")
}
export function Rankings({runs}:{runs:Run[]}){
 const [routes,toggle]=useState(false)
 const groups=new Map<string,Run[]>()
 for(const r of runs){
 const key=routes?paths[r.route][1]:r.ids.length?"mix-"+r.ids.join("-"):"album-"+(r.apple?.id||r.album)
 groups.set(key,[...(groups.get(key)||[]),r])
 }
 const ranked=Array.from(groups,([name,items])=>{
 const rated=items.filter(r=>r.rating)
 return {key:name,name:routes?name:items[0].title,items,score:rated.length?rated.reduce((n,r)=>n+r.rating,0)*2/rated.length:0}
 }).sort((a,b)=>b.score-a.score)
 return <div className="my-5"><p className="text-sm">Scores out of 10</p><div className="flex flex-wrap gap-2">{["Playlists & albums","Routes"].map((v,i)=><button key={v} aria-pressed={routes===!!i} onClick={()=>toggle(!!i)} className={"rounded-full border px-4 py-2 font-bold "+(routes===!!i?"bg-[#192f23] text-white":"bg-white text-black")}>{v}</button>)}</div>
 {!runs.length&&<p>Save and rate your first run to start your list.</p>}
 {ranked.map(({key,name,items,score},i)=><div className="flex items-center gap-4 border-b border-[#dedace] py-4" key={key}><strong>{i+1}.</strong><div className="min-w-0 flex-1 break-words"><a className="font-bold" href={shareLink(items[0])}>{name} ↗</a><div className="text-sm">{routes?Array.from(new Set(items.map(r=>r.title))).join(" · "):paths[items[0].route][1]+" · "+items[0].minutes+" min"+(items[0].ids.length?" · "+tracks[items[0].ids[0]].name:"")}</div></div><b className="rounded-full bg-[#ddf4da] p-3 text-[#155532]">{score?score.toFixed(1):"—"}</b></div>)}</div>
}
export function readRuns():Run[]{try{return JSON.parse(localStorage.getItem(shelf)||"[]")}catch{return []}}
