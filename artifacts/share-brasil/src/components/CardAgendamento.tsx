import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Icon, Toque } from "@/src/components/ui";

export type VooAgendado = {
  id: string; numero_voo?: string; origem?: string; destino?: string;
  origem_cidade?: string; destino_cidade?: string; data_agendada?: string;
  horario_previsto_agendamento?: string; matricula_registro?: string;
  modelo?: string; aeronave_modelo?: string; status?: string;
  numero_passageiros?: number | null;
  url_imagem?: string | null; aeronave_url_imagem?: string | null;
  foto_aeronave?: string | null; aeronave_foto_url?: string | null;
  imagem_aeronave?: string | null;
  aeronave?: {
    matricula?: string; modelo?: string;
    url_imagem?: string | null; image_url?: string | null;
    foto_url?: string | null; imagem_url?: string | null;
  } | null;
};
const norm = (v?: string) => (v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase().replace(/[\s-]+/g, "_");
const ativos = new Set(["EM_SOLO","EM_ROTA","EM_VOO","DECOLADO","ACIONADO","POUSADO","EM_OPERACAO","JORNADA_ENCERRADA"]);
const encerrados = new Set(["ENCERRADO","ENCERRADA","CONCLUIDO","CONCLUIDA","FINALIZADO","FINALIZADA","CLOSED","CANCELADO","CANCELADA","RECUSADO","RECUSADA","REJEITADO","REJEITADA","REPROVADO","REPROVADA"]);
const previstos = new Set(["APROVADO","APROVADA","CONFIRMADO","CONFIRMADA","ESCALADO","ESCALADA","PROGRAMADO","PROGRAMADA","AGENDADO","AGENDADA","PENDENTE","A_APROVAR","AGUARDANDO_APROVACAO"]);
export const dataVoo = (v: VooAgendado) => (v.data_agendada || "").slice(0,10);
const hora = (v: VooAgendado) => v.horario_previsto_agendamento?.match(/\d{2}:\d{2}/)?.[0] || "";
export const vooEncerrado = (v: VooAgendado) => encerrados.has(norm(v.status));
export function selecionarAgendamentos<T extends VooAgendado>(voos: readonly T[], hoje: string): T[] {
  return voos.filter(v => ativos.has(norm(v.status)) || (dataVoo(v) >= hoje && previstos.has(norm(v.status))))
    .sort((a,b) => Number(ativos.has(norm(b.status))) - Number(ativos.has(norm(a.status))) || (dataVoo(a)+" "+hora(a)).localeCompare(dataVoo(b)+" "+hora(b)));
}
export function ultimosVoosMes<T extends VooAgendado>(voos: readonly T[], mes: string, hoje: string): T[] {
  return voos.filter(v => dataVoo(v).startsWith(mes) && dataVoo(v) <= hoje && !/^(CANCEL|RECUS|REJEIT|REPROV)/.test(norm(v.status)) && (vooEncerrado(v) || (dataVoo(v) < hoje && ativos.has(norm(v.status)))))
    .sort((a,b) => (dataVoo(b)+" "+hora(b)).localeCompare(dataVoo(a)+" "+hora(a))).slice(0,3);
}
const labels: Record<string,string> = { APROVADA:"Confirmado", APROVADO:"Confirmado", CONFIRMADA:"Confirmado", CONFIRMADO:"Confirmado", EM_ROTA:"Em voo", EM_VOO:"Em voo", EM_SOLO:"Em solo", DECOLADO:"Em voo", ACIONADO:"Acionado", POUSADO:"Em solo", JORNADA_ENCERRADA:"Jornada encerrada", ESCALADO:"Escalado", ESCALADA:"Escalado", PENDENTE:"A aprovar", AGUARDANDO_APROVACAO:"A aprovar", A_APROVAR:"A aprovar" };
export function CardAgendamento({voo,onPress}: {voo:VooAgendado;onPress:()=>void}) {
  const status=norm(voo.status);
  const cor=ativos.has(status) || /^(APROVAD|CONFIRMAD)/.test(status) ? "#64DCAA" : "#A8D3FF";
  return (
    <LinearGradient colors={["#14365B","#0B203A","#07182D"]} style={s.card}>
      <View style={s.row}>
        <View style={s.icon}><Icon name="airplane" size={21} color="#CDE8FF"/></View>
        <View style={{flex:1,minWidth:0}}>
          <Text style={s.label}>{ativos.has(status) ? "VOO EM OPERAÇÃO" : "PRÓXIMO AGENDAMENTO"}</Text>
          <Text style={s.title} numberOfLines={1}>{voo.numero_voo ? "Voo "+voo.numero_voo : "Voo programado"} · {voo.matricula_registro || voo.aeronave?.matricula || "Aeronave a definir"}</Text>
        </View>
        <View style={s.badge}><Text style={[s.badgeText,{color:cor}]}>{labels[status] || voo.status?.replace(/_/g," ") || "Agendado"}</Text></View>
      </View>
      <View style={s.route}>
        <View style={s.airport}><Text style={s.code}>{voo.origem || "—"}</Text><Text style={s.label} numberOfLines={1}>{voo.origem_cidade || "Origem"}</Text></View>
        <View style={s.track}><View style={s.dot}/><View style={s.line}/><Icon name="airplane" size={20} color="#86C6FF"/><View style={s.line}/><View style={s.dot}/></View>
        <View style={[s.airport,{alignItems:"flex-end"}]}><Text style={s.code}>{voo.destino || "—"}</Text><Text style={s.label} numberOfLines={1}>{voo.destino_cidade || "Destino"}</Text></View>
      </View>
      <View style={s.row}>
        <View style={{flex:1}}><Text style={s.label}>DATA</Text><Text style={s.value}>{dataVoo(voo) ? dataVoo(voo).split("-").reverse().join("/") : "A definir"}</Text></View>
        <View style={{flex:1}}><Text style={s.label}>PREVISTO · UTC</Text><Text style={s.value}>{hora(voo) || "—"}</Text></View>
        <View><Text style={s.label}>PAX</Text><Text style={s.value}>{voo.numero_passageiros ?? "—"}</Text></View>
      </View>
      <Toque accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.buttonText}>Ver agendamento</Text><Icon name="chevron-right" size={18} color="#FFFFFF"/></Toque>
    </LinearGradient>
  );
}
const s=StyleSheet.create({
 card:{borderRadius:23,borderWidth:1,borderColor:"#294D72",padding:16,gap:17,marginBottom:14},
 row:{flexDirection:"row",alignItems:"center",gap:10},icon:{width:40,height:40,borderRadius:13,backgroundColor:"#245281",alignItems:"center",justifyContent:"center"},
 label:{color:"#ABC4DF",fontSize:11,fontFamily:"Inter_600SemiBold"},title:{color:"#FFFFFF",fontSize:13,fontFamily:"Inter_700Bold",marginTop:3},
 badge:{maxWidth:"32%",borderRadius:12,paddingHorizontal:8,paddingVertical:6,backgroundColor:"#FFFFFF10"},badgeText:{fontSize:10,fontFamily:"Inter_600SemiBold",textAlign:"center"},
 route:{flexDirection:"row",alignItems:"center",gap:8},airport:{flex:1,minWidth:0},code:{color:"#FFFFFF",fontSize:30,fontFamily:"Inter_700Bold",letterSpacing:-1},
 track:{flex:1,flexDirection:"row",alignItems:"center",gap:4},dot:{width:5,height:5,borderRadius:3,backgroundColor:"#86C6FF"},line:{flex:1,height:1,backgroundColor:"#527BA5"},
 value:{color:"#FFFFFF",fontSize:15,fontFamily:"Inter_700Bold",marginTop:4,fontVariant:["tabular-nums"]},
 button:{minHeight:45,backgroundColor:"#215B96",borderRadius:13,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},
 buttonText:{color:"#FFFFFF",fontSize:13,fontFamily:"Inter_700Bold"}
});
