"use client"
import {useState,useEffect} from "react"
import {Card,unpack} from "../Card"
import {Rankings} from "../Music"
export default function Shared(){
 const [data,set]=useState<ReturnType<typeof unpack>|null>(),[bad,fail]=useState(false)
 useEffect(()=>{function read(){try{set(unpack(location.hash.slice(1)));fail(false)}catch{fail(true);set(null)}}read();window.addEventListener("hashchange",read);return()=>window.removeEventListener("hashchange",read)},[])
 return <main className="mx-auto min-h-screen max-w-4xl bg-[#fff8eb] p-6 text-[#192f23]"><nav><a href="/journey">◉ in rotation · Plan a run ↗</a></nav>{data?<><Card shared {...data}/><h2 className="text-3xl">Shared rankings</h2><Rankings runs={data.runs}/></>:<p>{bad?"This profile link is incomplete.":"Loading profile…"}</p>}</main>
}