import React,{useContext,useState} from 'react'
import {Text,View} from 'react-native'
import {Focus,close} from './FocusTimer'
import {defaults,minute,optimizeDay,time} from './scheduler'
import {Chip,PrimaryButton as Button} from './components/UI'
import {S} from './theme'
import type {Activity} from './types'
const day=(offset:number)=>{
 const d=new Date();d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const now=()=>new Date().getHours()*60+new Date().getMinutes()+1
export function Planner({activities}:{activities:Activity[]}){
 const {alert,start}=useContext(Focus)
 const [span,setSpan]=useState(0),[cap,setCap]=useState(15)
 const [plan,setPlan]=useState<{stamp:string;days:{date:string;data:ReturnType<typeof optimizeDay>}[];accepted:boolean}|null>(null)
 const stamp=JSON.stringify([day(0),span,cap,activities])
 function propose(){
   const days=Array.from({length:span===2?7:1},(_,i)=>{
     const date=day(span===2?i:span)
     const tasks=activities.filter(a=>a.date===date).map(a=>({...a,start:minute(a.startTime),end:minute(a.endTime),fixed:!a.durationMin,duration:a.durationMin,done:a.completed}))
     return {date,data:optimizeDay(tasks,date===day(0)?now():0,{...defaults,cap})}
   })
   if(!days.some(d=>d.data.rounds.length||d.data.missed.length)){
     alert({title:'Nothing to schedule',message:'Add a flexible activity or select another day. Fixed events keep their times.',actions:[close]});return
   }
   setPlan({days,stamp,accepted:false})
   if(days.some(d=>d.data.close||d.data.energy>cap||d.data.missed.length))
     alert({title:'Review your plan',message:'Check the energy, sensory and time notes below before using this plan. Nothing has changed.',actions:[close]})
 }
 function stale(){alert({title:'Plan needs updating',message:'Your schedule, time or preferences changed.',actions:[{title:'Optimize again',run:propose},close]})}
 return <View style={S.card}>
 <View style={S.wrap}>{['Today','Tomorrow','7 days'].map((title,i)=><Chip key={title} title={title} selected={span===i} onPress={()=>setSpan(i)}/>)}</View>
 <Text style={S.label}>Daily energy budget</Text><View style={S.wrap}>{[10,15,20].map(n=><Chip key={n} title={String(n)} label={'Energy budget '+n} selected={cap===n} onPress={()=>setCap(n)}/>)}</View>
 <Text style={S.small}>Unrated factors use 3 for planning. Allow 15 minutes between tasks. Peak hours 09:00–12:00.</Text>
 <Button title="🍅 Optimize my plan" onPress={propose}/>
 <Button title="Start a 25-minute timer" variant="outline" onPress={()=>start(25,5,'manual')}/>
 {plan&&(plan.stamp!==stamp?<Text accessibilityRole="alert">Plan changed. Optimize again.</Text>:<>
 {plan.days.map(({date,data})=><View key={date} style={{gap:8}}>
 <Text style={S.h3}>{date} · Energy {data.energy}/{cap}</Text>
 {data.energy>cap&&<Text>Above your energy budget. Consider moving a demanding task.</Text>}
 {data.close&&<Text>High sensory loads are less than 30 minutes apart.</Text>}
 {data.slots.map(s=><Text key={s.task.id}>{s.task.name} · {time(s.start)}–{time(s.end)} · {s.reason}</Text>)}
 {data.missed.map(s=><Text key={s.task.id}>{s.task.name} · {s.reason}</Text>)}
 {plan.accepted&&data.rounds.map(r=><Button key={r.start} title={time(r.start)+' · '+r.task.name+' · '+r.len+' min'} onPress={()=>{
   if(date!==day(0)||now()-1>r.start)return stale()
   if(now()-1<r.start)return alert({title:'Not time yet',message:'Start this round at '+time(r.start)+'.',actions:[close]})
   start(r.len,r.pause,r.task.id)
 }}/>)}
 </View>)}
 {!plan.accepted&&plan.days.some(d=>d.data.rounds.length>0)&&<Button title="Use this plan" onPress={()=>{
   if(plan.days.some(d=>d.date===day(0)&&d.data.rounds.some(r=>r.start<now())))return stale()
   setPlan({...plan,accepted:true})
 }}/>}
 <Button title="Discard plan" variant="outline" onPress={()=>setPlan(null)}/>
 </>)}
 </View>
}
