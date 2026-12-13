import {NextRequest,NextResponse} from "next/server"
type Entry={artistName:string,collectionName:string,collectionId:number,artworkUrl100:string,trackName?:string,trackId?:number,trackTimeMillis?:number,wrapperType:string,collectionType?:string}
const clean=(s:string)=>s.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g,"")
export async function GET(req:NextRequest){
 const params=req.nextUrl.searchParams
 const id=params.get("id"), term=params.get("q")?.trim().slice(0,160), song=params.get("song"),artist=params.get("artist")
 if(id?!/^\d{1,15}$/.test(id):!term)return new Response(null,{status:400})
 const url=id?"lookup?id="+id+"&entity=song":"search?term="+encodeURIComponent(term!)+"&entity="+(song?"song":"album")+"&limit="+(song?12:100)
 try{
 const response=await fetch("https://itunes.apple.com/"+url+"&country=US",{next:{revalidate:86400},signal:AbortSignal.timeout(9000)})
 if(!response.ok)throw Error()
 const data:Entry[]=(await response.json()).results
 const headers={"Cache-Control":"public, s-maxage=86400, stale-while-revalidate=3600"}
 if(song){
 const entry=data.find(t=>clean(t.artistName||"").includes(clean(artist||""))&&clean(t.trackName||"").split("feat")[0]===clean(song))
 return NextResponse.json({id:entry?.collectionId,track:entry?.trackId},{headers})
 }
 const result=data.filter(t=>t.wrapperType==="collection"&&t.collectionType==="Album"&&t.collectionId&&t.artworkUrl100).map(t=>({title:t.collectionName,artist:t.artistName,id:t.collectionId,cover:t.artworkUrl100.replace("100x100bb","400x400bb"),minutes:id?Math.round(data.reduce((sum,v)=>sum+(v.trackTimeMillis||0),0)/60000):0}))
 return NextResponse.json(result,{headers})
 }catch{return NextResponse.json({error:"Apple Music search unavailable. Try again shortly."},{status:502})}
}