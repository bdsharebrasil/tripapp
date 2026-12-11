import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown, LinearTransition } from "react-native-reanimated";
import { Icon, Toque } from "@/src/components/ui";

export function BouncyChecklistAccordion({title,subtitle,completed,total,open,onToggle,children,onLayout}: {
 title:string;subtitle?:string;completed:number;total:number;open:boolean;onToggle:()=>void;children:ReactNode;onLayout?:(y:number)=>void;
}) {
 const done=total>0 && completed===total;
 return (
  <Animated.View layout={LinearTransition.springify().damping(20).stiffness(180)} style={s.card} onLayout={e=>onLayout?.(e.nativeEvent.layout.y)}>
   <Toque accessibilityRole="button" accessibilityState={{expanded:open}} accessibilityLabel={title+", "+completed+" de "+total+" resolvidos"} onPress={onToggle} style={s.header}>
    <View style={[s.counter,done && s.done]}>{done?<Icon name="check" color="#71E4B4" size={19}/>:<Text style={s.count}>{completed}/{total}</Text>}</View>
    <View style={{flex:1,minWidth:0}}><Text style={s.title}>{title}</Text>{!!subtitle && <Text style={s.subtitle}>{subtitle}</Text>}<Text style={[s.progress,done && {color:"#71E4B4"}]}>{done?"Etapa concluída":total-completed+" pendências"}</Text>
    <View style={s.track}><View style={[s.fill,{width:`${total?Math.round(completed/total*100):0}%`,backgroundColor:done?"#48C997":"#78B9FF"}]}/></View></View>
    <Icon name={open?"chevron-up":"chevron-down"} size={19} color="#B6CCE4"/>
   </Toque>
   {open && <Animated.View entering={FadeInDown.duration(180)}>{children}</Animated.View>}
  </Animated.View>
 );
}
const s=StyleSheet.create({
 card:{backgroundColor:"#102B49",borderWidth:1,borderColor:"#2B4A6C",borderRadius:17,marginBottom:10,overflow:"hidden"},
 header:{flexDirection:"row",alignItems:"center",gap:12,padding:14,minHeight:76},
 counter:{width:44,height:44,borderRadius:13,backgroundColor:"#1D446B",alignItems:"center",justifyContent:"center"},
 done:{backgroundColor:"#174C40"},count:{color:"#E4F1FF",fontSize:12,fontFamily:"Inter_700Bold"},
 title:{color:"#FFFFFF",fontSize:15,fontFamily:"Inter_700Bold"},subtitle:{color:"#BCD0E7",fontSize:11,lineHeight:16,marginTop:3},progress:{color:"#95C9FF",fontSize:11,fontFamily:"Inter_600SemiBold",marginTop:5},
 track:{height:3,backgroundColor:"#294761",borderRadius:3,marginTop:7,overflow:"hidden"},fill:{height:3,borderRadius:3}
});
