"use client"
import Link from "next/link"
import {useState} from "react"
import {createClient} from "@supabase/supabase-js"
import {albums,albumHref} from "./catalog"
import {art,listen,paths,tracks,sequence,curves,moods,shelf,type Run} from "./mix"
import RunnerPicks from "./RunnerPicks"
import "./rotation.css"


const journalSupabase = process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_URL && process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_KEY
  ? createClient(process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_URL, process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_KEY) : null;


type Generation={requestId:string,title:string,description:string,energy:number[]}
const steps=["Pick your music","Lace up","Hit the pavement","Cool down"]
function cover(i:number){
 const a=albums[i]
 return <img alt={a.title} src={art(a.artist,a.title)}/>
}
export default function Home(){
 const [crate,mode]=useState(true),[pick,choose]=useState(""),[minutes,time]=useState(40),[route,place]=useState(0),[mood,feel]=useState(0)
 const [taste,artists]=useState(""),[prompt,describe]=useState(""),[busy,loading]=useState(false)
 const [run,set]=useState<Run|null>(null),[ai,generated]=useState<Generation|null>(null)
 const [status,say]=useState(""),[saved,message]=useState("")
 function edit(change:Partial<Run>){if(run)set({...run,...change});message("")}
 async function plan(){
 loading(true);say("");message("")
 let result:Generation|null=null
 try{
 const session=(await journalSupabase?.auth.getSession())?.data.session
 if(session){
 const response=await fetch("/api/journey/run-vibe",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token},body:JSON.stringify({minutes,description:[crate?"Multi-artist crate":"Album run "+pick,paths[route][1],moods[mood],taste,prompt].join(" · ").slice(0,500)}),signal:AbortSignal.timeout(18000)})
 const data=await response.json()
 if(response.ok)result=data
 else say("Curated match · "+(data.error||"AI unavailable."))
 }else say("Curated match · Sign in through My Sketchbook for AI sequencing.")
 }catch{say("Curated match · AI unavailable.")}
 const curve=result?.energy||curves[mood]
 const mean=curve.reduce((a,b)=>a+b,0)/curve.length
 const ranked=albums.map(a=>{
 const powers=tracks.filter(t=>t.album===a.title).map(t=>t.power)
 const energy=powers.length?powers.reduce((a,b)=>a+b,0)/powers.length:60
 return {a,score:Math.abs(a.minutes-minutes)+Math.abs(energy-mean)*.35+Math.random()*5-(taste.split(",").some(k=>k.trim()&&a.artist.toLowerCase().includes(k.trim().toLowerCase()))?22:0)}
 }).sort((a,b)=>a.score-b.score)
 const album=crate?"":pick||ranked[0].a.title
 generated(result)
 set({id:crypto.randomUUID(),album,title:album||result?.title||moods[mood]+" · "+paths[route][1],minutes,route,mood:moods[mood],ids:crate?sequence(minutes,curve,taste):[],likes:[],rating:0,note:"",date:new Date().toLocaleDateString()})
 loading(false)
 requestAnimationFrame(()=>document.getElementById("step2")?.scrollIntoView())
 }
 async function save(r:Run){
 try{
 const prev:Run[]=JSON.parse(localStorage.getItem(shelf)||"[]")
 localStorage.setItem(shelf,JSON.stringify([r,...prev.filter(v=>v.id!==r.id)]))
 message("Saved to My Sketchbook on this device.")
 }catch{message("Device storage full or unavailable.");return}
 if(ai&&journalSupabase&&r.rating){
 try{
 const user=(await journalSupabase.auth.getUser()).data.user
 if(!user)throw Error()
 const {error}=await journalSupabase.from("journey_media_ratings").upsert({user_id:user.id,request_id:ai.requestId,map_title:ai.title,map_description:ai.description,energy:ai.energy,rating:r.rating,updated_at:new Date().toISOString()},{onConflict:"user_id,request_id"})
 if(error)throw error
 message("Run saved on this device. Rating synced to your account.")
 }catch{message("Saved on this device. Rating could not sync.")}
 }
 }
 const record=albums.find(a=>a.title===run?.album)
 const path=paths[run?.route??route]
 const total=run?.ids.reduce((sum,id)=>sum+tracks[id].seconds,0)||0
 const favorite=run?.likes.length?tracks[run.likes[0]]:null
 return <main className="rotation">
 <nav><Link href="/journey" className="brand">◉ in rotation</Link><Link href="/journey/crate">Record Crate</Link><Link href="/journey/profile">My Sketchbook ↗</Link></nav>
 <header><div><small>NEW YORK CITY &nbsp; / &nbsp; RUNNING CLUB</small><h1>Every run deserves<br/>a <em>soundtrack.</em></h1>
 <p>Pair an NYC route with a whole album or a mix of songs.</p><a className="action" href="#step0">Plan my run ↘</a></div>
 <aside>{[3,19,0].map(i=><div key={i}>{cover(i)}</div>)}<b>✳<br/>NYC</b></aside></header>
 <div className="steps">{steps.map((label,i)=><a key={label} href={"#step"+(i>1&&!run?1:i)}><b>{i+1}</b>{label}</a>)}</div>
 <section id="step0"><small>01 / PICK YOUR MUSIC</small><h2>What’s in your headphones?</h2>
 <div className="choices">{[true,false].map(c=><button key={String(c)} aria-pressed={crate===c} onClick={()=>mode(c)}><strong>{c?"Crate run":"Album run"}</strong>{c?"A mix of artists, sequenced for your run.":"One record from first track to last."}</button>)}</div>
 {!crate&&<label>Choose a record<select value={pick} onChange={e=>choose(e.target.value)}><option value="">Pick one for me</option>{albums.map(a=><option key={a.title} value={a.title}>{a.title} · {a.artist} · {a.minutes} min</option>)}</select></label>}
 <div className="sleeves">{[0,16,19,10,3,14].map(i=><button key={i} aria-pressed={!crate&&pick===albums[i].title} onClick={()=>{mode(false);choose(albums[i].title);time(albums[i].minutes)}}>{cover(i)}<b>{albums[i].title}</b>{albums[i].minutes} min</button>)}</div>
 <Link href="/journey/crate">Browse all records ↗</Link></section>
 <section id="step1" className="split"><div><small>02 / LACE UP</small><h2>Today’s run</h2><p>{crate?"Multi-artist crate":pick||"Album pick"} · {minutes} min</p></div>
 <fieldset disabled={busy}><label>Starting area<select value={route} onChange={e=>place(+e.target.value)}>{paths.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select></label>
 <label>Run time · {minutes} min<input type="range" min="20" max="90" value={minutes} onChange={e=>time(+e.target.value)}/></label>
 <div>{moods.map((m,i)=><button key={m} aria-pressed={i===mood} onClick={()=>feel(i)}>{m}</button>)}</div>
 <label>Favorite artists (optional)<input value={taste} maxLength={90} placeholder="Lorde, Japanese Breakfast" onChange={e=>artists(e.target.value)}/></label>
 <label>Notes for AI (optional)<input value={prompt} maxLength={220} placeholder="A slow start and a big lift halfway through" onChange={e=>describe(e.target.value)}/></label>
 <button className="action" onClick={plan}>{busy?"Finding a match…":"Find my route & "+(crate?"crate":"album")+" →"}</button></fieldset></section>
 {run&&<><section id="step2" className="split dark"><div><small>03 / HIT THE PAVEMENT</small><h2>{path[1]}</h2><p>{path[2]} {run.route!==1&&"Turn back after "+run.minutes/2+" minutes, or sooner if the path ends."}</p>
 <a target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(path[3])}>Map the start ↗</a><p>{status||"AI energy match"} · {run.mood}</p>
 <a href="#step3" className="action">Finish & rate ↓</a></div>
 <div className="panel"><h3>{run.title}</h3>
 {record?<><img width="145" src={art(record.artist,record.title)} alt={record.title}/><p>{record.artist} · {record.minutes} min · {record.arc}</p><a href={listen(record.artist+" "+record.title)} target="_blank" rel="noreferrer">Find on Spotify ↗</a></>:<>
 <p>{run.ids.length} tracks · about {Math.round(total/60)} min · Tap a song to find it on Spotify.</p>
 {run.ids.map((id,i)=>{const t=tracks[id],liked=run.likes.includes(id)
 return <div className="song" key={id}><span>{i+1}</span><a target="_blank" rel="noreferrer" href={listen(t.artist+" "+t.name)}>{t.name}<br/><span>{t.artist}</span></a>
 <button aria-label={"Like "+t.name} aria-pressed={liked} onClick={()=>edit({likes:liked?run.likes.filter(k=>k!==id):[...run.likes,id]})}>{liked?"♥":"♡"}</button>
 <button aria-label={"Replace "+t.name} onClick={()=>{
 const options=tracks.filter(s=>!run.ids.includes(s.id)).sort((a,b)=>Math.abs(a.seconds-t.seconds)-Math.abs(b.seconds-t.seconds))
 const next=options[Math.floor(Math.random()*Math.min(4,options.length))]
 edit({ids:run.ids.map(k=>k===id?next.id:k),likes:run.likes.filter(k=>k!==id)})
 }}>↻</button></div>})}</>}</div></section>
 <section id="step3" className="split"><div><small>04 / COOL DOWN</small><h2>How did it feel?</h2>
 {favorite&&<p>Liked {favorite.name}?<br/><Link href={albumHref(favorite.album)}>Explore {favorite.album} ↗</Link></p>}</div>
 <div><div className="stars">{[1,2,3,4,5].map(n=><button aria-label={n+" out of 5"} key={n} aria-pressed={n===run.rating} onClick={()=>edit({rating:n})}>{run.rating>=n?"★":"☆"}</button>)}</div>
 {!record&&<label>Crate name<input maxLength={60} value={run.title} onChange={e=>edit({title:e.target.value})}/></label>}
 <label>Run journal<textarea value={run.note} maxLength={500} onChange={e=>edit({note:e.target.value})} placeholder="Which song carried you up the hill?"/></label>
 <button className="action" disabled={!run.title.trim()} onClick={()=>save(run)}>Save run & rating</button> <Link href="/journey/profile">My Sketchbook ↗</Link><p role="status">{saved}</p></div></section></>}
 <details><summary>Runners’ recommendations</summary><RunnerPicks/></details></main>
}
