"use client"
import {useState,useEffect,useRef} from "react"
import {createClient} from "@supabase/supabase-js"
import {type Run,shelf} from "./mix"
export const client=process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_URL && process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_KEY?createClient(process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_URL,process.env.NEXT_PUBLIC_ALBUM_JOURNEYS_SUPABASE_KEY):null
function local():Run[]{const a=JSON.parse(localStorage.getItem(shelf)||"[]");if(!Array.isArray(a))throw Error();return a}
export function useRuns(){
 const [runs,set]=useState<Run[]>([]),[owner,assign]=useState<string|null>(),[notice,notify]=useState(""),[guests,guest]=useState<Run[]>([])
 const current=useRef<string|null|undefined>(undefined)
 const version=useRef(0)
 useEffect(()=>{
 function change(id:string|null){
 if(current.current===id)return
 current.current=id;assign(id);set([]);guest([]);notify("")
 const v=++version.current
 if(!id){try{set(local())}catch{notify("Browser storage unavailable.")}return}
 void client!.from("rotation_runs").select("entry").eq("user_id",id).order("updated_at",{ascending:false}).then(({data,error})=>{
 if(v!==version.current)return
 if(error){notify("Could not load your runs. Refresh to retry.");return}
 const rows=(data||[]).map(row=>row.entry as Run)
 set(rows)
 try{guest(local().filter(g=>!rows.some(row=>row.id===g.id)))}catch{}
 })
 }
 if(!client){change(null);return}
 const {data}=client.auth.onAuthStateChange((_,s)=>change(s?.user.id||null))
 return ()=>{data.subscription.unsubscribe();current.current=undefined;version.current++}
 },[])
 async function saveRuns(entries:Run[],importing=false){
 if(owner===undefined||current.current!==owner)throw Error("Wait for your profile to load.")
 if(!owner){
 const next=[...entries,...local().filter(r=>!entries.some(e=>e.id===r.id))]
 localStorage.setItem(shelf,JSON.stringify(next));set(next);return
 }
 const {error}=await client!.from("rotation_runs").upsert(entries.map(entry=>({user_id:owner,run_id:entry.id,entry,updated_at:new Date().toISOString()})),{onConflict:"user_id,run_id",ignoreDuplicates:importing})
 if(error||current.current!==owner)throw Error("Could not sync your runs.")
 set(old=>[...entries,...old.filter(r=>!entries.some(e=>e.id===r.id))])
 if(importing)guest([])
 }
 return {runs,owner,saveRuns,notice,guests}
}