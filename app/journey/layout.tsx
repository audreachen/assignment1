import {Pixelify_Sans,Space_Grotesk} from "next/font/google"
import "./arcade.css"
const pixel=Pixelify_Sans({subsets:["latin"],variable:"--pixel",display:"swap"})
const body=Space_Grotesk({subsets:["latin"],variable:"--ui",display:"swap"})
export const metadata={title:"In Rotation · Music in motion"}
export default function JourneyLayout({children}:{children:React.ReactNode}){
 return <div className={pixel.variable+" "+body.variable+" arcade"}>{children}</div>
}