import React,{createContext,useEffect,useRef,useState} from 'react'
import {AppState,Linking,Modal,Platform,ScrollView,Text,View} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Notifications from 'expo-notifications'
import {PrimaryButton as Button} from './components/UI'
import {S} from './theme'

type Action={title:string;run:()=>void}
type Notice={title:string;message:string;actions:Action[]}
type Clock={end:number;rest:number;paused?:number;notify:boolean;taskId?:string}
const key='ue.focus.v1',channel='focus-breaks',notificationId='unienabler-focus'
export const Focus=createContext<{start:(minutes:number,rest:number,id:string)=>void;alert:(n:Notice)=>void}>({start(){},alert(){}})
export const close={title:'Close',run:()=>{}}
const native=Platform.OS!=='web'
if(native)Notifications.setNotificationHandler({handleNotification:async()=>({
  shouldShowBanner:AppState.currentState!=='active',shouldShowList:AppState.currentState!=='active',
  shouldPlaySound:false,shouldSetBadge:false
})})
async function schedule(c:Clock){
  if(!native)return false
  if(Platform.OS==='android'){
    const config=await Notifications.setNotificationChannelAsync(channel,{name:'Focus and rest',importance:Notifications.AndroidImportance.DEFAULT,enableVibrate:false,sound:null})
    if(config?.importance===Notifications.AndroidImportance.NONE)return false
  }
  let perm=await Notifications.getPermissionsAsync()
  if(!perm.granted&&perm.canAskAgain)perm=await Notifications.requestPermissionsAsync({ios:{allowAlert:true,allowBadge:false,allowSound:false}})
  if(!perm.granted)return false
  if(c.end<=Date.now())return false
  await Notifications.scheduleNotificationAsync({identifier:notificationId,
    content:{title:c.rest?'Time for a break':'Break complete',body:c.rest?'Take '+c.rest+' minutes to rest.':'Continue when you are ready.',sound:false},
    trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(c.end),channelId:channel}})
  return true
}
export function FocusProvider({children}:{children:React.ReactNode}){
  const [clock,setClock]=useState<Clock|null>(null),[now,setNow]=useState(Date.now)
  const [notice,setNotice]=useState<Notice|null>(null)
  const busy=useRef(true),latest=useRef<Clock|null>(null)
  const alert=(n:Notice)=>setNotice(n)
  async function change(next:Clock|null){
    if(busy.current)return
    busy.current=true
    try{
      if(latest.current?.notify&&native){
        try{await Notifications.cancelScheduledNotificationAsync(notificationId)}
        catch{alert({title:'Could not cancel reminder',message:'Your old reminder may still appear. Try again.',actions:[close]});return}
      }
      if(next?.notify&&!next.paused){
        next.notify=await schedule(next).catch(()=>false)
        if(!next.notify)alert({title:'Lock-screen reminders unavailable',message:'The timer is running. Keep the app open or enable notifications in Settings and restart the timer.',actions:[close,{title:'Open settings',run:()=>{void Linking.openSettings().catch(()=>alert({title:'Settings unavailable',message:'Open device settings and select Notifications.',actions:[close]}))}}]})
      }
      latest.current=next;setClock(next);setNow(Date.now())
      if(next)await AsyncStorage.setItem(key,JSON.stringify(next))
      else await AsyncStorage.removeItem(key)
    }catch{alert({title:'Timer storage unavailable',message:'The timer may not recover after the app closes.',actions:[close]})}
    finally{busy.current=false}
  }
  useEffect(()=>{
    let live=true
    AsyncStorage.getItem(key).then(raw=>{
      if(!live||!raw)return
      const c=JSON.parse(raw)
      if(!Number.isFinite(c.end)||![0,5,15].includes(c.rest))throw Error()
      latest.current=c;setClock(c)
    }).catch(()=>alert({title:'Could not restore timer',message:'Check your device reminders before starting a new timer.',actions:[close]})).finally(()=>{busy.current=false})
    const sub=AppState.addEventListener('change',()=>setNow(Date.now()))
    return ()=>{live=false;sub.remove()}
  },[])
  useEffect(()=>{
    if(!clock||clock.paused)return
    const id=setInterval(()=>setNow(Date.now()),500)
    return ()=>clearInterval(id)
  },[clock])
  useEffect(()=>{
    if(!clock||clock.paused||now<clock.end||busy.current||AppState.currentState==='background')return
    const rest=clock.rest
    latest.current=null
    void change(null)
    alert({title:rest?'Time for a break':'Break complete',message:rest?'Rest for '+rest+' minutes.':'Continue when you are ready.',actions:rest?[{title:'Start break',run:()=>void change({end:Date.now()+rest*60000,rest:0,notify:clock.notify})},{title:'Skip break',run:()=>{}}]:[close]})
  },[clock,now])
  function start(minutes:number,rest:number,id:string){
    if(latest.current||busy.current){alert({title:'Timer unavailable',message:'Stop the active timer or wait for it to finish loading.',actions:[close]});return}
    const begin=(notify:boolean)=>void change({end:Date.now()+minutes*60000,rest,notify,taskId:id})
    alert({title:'Start '+minutes+' minutes of focus?',message:native?'Optional silent alerts use no task names. Device settings may delay or hide them.':'Browser reminders work only while this page is active.',actions:[
      ...(native?[{title:'Start with reminders',run:()=>begin(true)}]:[]),{title:'Start in app only',run:()=>begin(false)},close]})
  }
  const left=clock?Math.max(0,Math.ceil((clock.paused??(clock.end-now))/1000)):0
  return <Focus.Provider value={{start,alert}}>
    {clock&&<View style={S.card}><Text style={S.h3}>{clock.rest?'Focus':'Break'} · {Math.floor(left/60)}:{String(left%60).padStart(2,'0')} · {clock.notify?'Device alerts':'In app only'}</Text>
      <View style={S.wrap}><Button title={clock.paused?'Resume':'Pause'} onPress={()=>void change(clock.paused?{...clock,end:Date.now()+clock.paused,paused:undefined}:{...clock,paused:Math.max(1,clock.end-Date.now())})}/>
      <Button title="Stop timer" variant="outline" onPress={()=>void change(null)}/></View></View>}
    {children}
    <Modal transparent visible={!!notice} onRequestClose={()=>setNotice(null)}>
      <View style={{flex:1,backgroundColor:'#10233f88',padding:20,justifyContent:'center'}}>
      <ScrollView style={{flexGrow:0,maxHeight:'90%',borderRadius:22,backgroundColor:'white'}} contentContainerStyle={{gap:16,padding:22}}>
        <Text accessibilityRole="header" style={S.h2}>{notice?.title}</Text>
        <Text accessibilityRole="alert" style={S.muted}>{notice?.message}</Text>
        {notice?.actions.map((a,i)=><Button key={a.title} variant={i?'outline':'primary'} title={a.title} onPress={()=>{setNotice(null);a.run()}}/>)}
      </ScrollView></View>
    </Modal>
  </Focus.Provider>
}
