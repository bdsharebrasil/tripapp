import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Icon, Toque, Vazio } from "@/src/components/ui";
import type { Voo } from "@/src/features/voos/tipos";

type Modo = "Mês" | "Semana" | "Dia" | "Lista";

const MODOS: Modo[] = ["Mês", "Semana", "Dia", "Lista"];
const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const CABECALHO_CALENDARIO = ["D", "S", "T", "Q", "Q", "S", "S"];
const DIAS_SEMANA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

type EventoEscala = { voo: Voo; data: Date };

function inicioDoDia(data: Date) {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate());
}

function dataDoVoo(voo: Voo): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(voo.jornadaInicioPrevisto);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

type Props = {
  voos: Voo[];
  atualizando: boolean;
  aoAtualizar: () => void;
  aoAbrirVoo: (voo: Voo) => void;
};

export function EscalaScreen({ voos, atualizando, aoAtualizar, aoAbrirVoo }: Props) {
  const [hoje] = useState(() => inicioDoDia(new Date()));
  const [modo, setModo] = useState<Modo>("Mês");
  const [diaSelecionado, setDiaSelecionado] = useState(hoje);

  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();

  const eventos: EventoEscala[] = voos
    .flatMap((voo) => {
      const data = dataDoVoo(voo);
      return data ? [{ voo, data }] : [];
    })
    .sort((a, b) => a.data.getTime() - b.data.getTime());

  const eventosDoMes = eventos.filter(
    (e) => e.data.getFullYear() === ano && e.data.getMonth() === mes,
  );
  const diasComVoo = new Set(eventosDoMes.map((e) => e.data.getDate()));

  const diaDaSemana = diaSelecionado.getDay();
  const inicioSemana = new Date(ano, mes, diaSelecionado.getDate() - diaDaSemana);
  const fimSemana = new Date(ano, mes, diaSelecionado.getDate() - diaDaSemana + 6);

  const filtrados = (() => {
    switch (modo) {
      case "Mês":
        return eventosDoMes;
      case "Semana":
        return eventos.filter((e) => e.data >= inicioSemana && e.data <= fimSemana);
      case "Dia":
        return eventos.filter((e) => e.data.getTime() === diaSelecionado.getTime());
      case "Lista":
        return eventos;
    }
  })();

  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const offset = new Date(ano, mes, 1).getDay();
  const linhas = Math.ceil((offset + diasNoMes) / 7);
  const diaRotulo = `${diaSelecionado.getDate()}/${mes + 1}`;

  const cabecalho = (
    <View style={s.cabecalho}>
      <View style={s.regra}>
        <Icon name="alert-circle" size={18} color="#4FD1FF" />
        <Text style={s.regraTexto}>
          O tripulante fica indisponível somente durante o voo e volta a aparecer disponível
          automaticamente após o pouso.
        </Text>
      </View>

      <View style={s.seletor}>
        {MODOS.map((item) => {
          const ativo = item === modo;
          return (
            <Toque
              key={item}
              testID={`escala_modo_${item}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: ativo }}
              onPress={() => setModo(item)}
              style={[s.modo, ativo && s.modoAtivo]}
            >
              <Text
                numberOfLines={1}
                style={[s.modoTexto, ativo && s.modoTextoAtivo]}
              >
                {item}
              </Text>
            </Toque>
          );
        })}
      </View>

      {modo === "Mês" ? (
        <View style={s.calendario}>
          <Text style={s.mesRotulo}>
            {MESES[mes]} · {ano}
          </Text>
          <View style={s.linha}>
            {CABECALHO_CALENDARIO.map((letra, i) => (
              <Text key={i} style={s.diaSemanaCabecalho}>
                {letra}
              </Text>
            ))}
          </View>
          {Array.from({ length: linhas }, (_, linha) => (
            <View key={linha} style={s.linha}>
              {Array.from({ length: 7 }, (_, col) => {
                const dia = linha * 7 + col - offset + 1;
                if (dia < 1 || dia > diasNoMes) {
                  return <View key={col} style={s.celulaVazia} />;
                }
                const temVoo = diasComVoo.has(dia);
                const selecionado = dia === diaSelecionado.getDate();
                return (
                  <Toque
                    key={col}
                    onPress={() => setDiaSelecionado(new Date(ano, mes, dia))}
                    style={[
                      s.celula,
                      temVoo && s.celulaComVoo,
                      selecionado && s.celulaSelecionada,
                    ]}
                  >
                    <Text
                      style={[
                        s.diaNumero,
                        temVoo && s.diaNumeroNegrito,
                        selecionado && s.diaNumeroSelecionado,
                      ]}
                    >
                      {dia}
                    </Text>
                    {temVoo ? (
                      <View style={[s.ponto, selecionado && s.pontoSelecionado]} />
                    ) : null}
                  </Toque>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={filtrados}
      keyExtractor={({ voo }) => voo.id}
      contentContainerStyle={s.lista}
      ListHeaderComponent={cabecalho}
      refreshControl={
        <RefreshControl refreshing={atualizando} onRefresh={aoAtualizar} tintColor="#4FD1FF" />
      }
      ListEmptyComponent={
        modo === "Dia" ? (
          <Vazio
            icone="calendar"
            titulo="Disponível o dia inteiro"
            texto={`Nenhum voo escalado para ${diaRotulo}.`}
          />
        ) : (
          <Vazio
            icone="calendar"
            titulo="Sem voos escalados"
            texto="Nenhum voo escalado neste período."
          />
        )
      }
      renderItem={({ item: { voo, data } }) => (
        <Toque onPress={() => aoAbrirVoo(voo)} style={s.card}>
          <View style={s.dataBloco}>
            <Text style={s.diaSemana}>{DIAS_SEMANA[data.getDay()]}</Text>
            <Text style={s.diaMes}>{data.getDate()}</Text>
          </View>
          <View style={s.cardCorpo}>
            <View style={s.linhaTopo}>
              <Text style={s.titulo} numberOfLines={1}>
                {voo.clienteCotista}
              </Text>
              <View style={s.pill}>
                <Icon name="airplane" size={12} color="#F5C451" />
                <Text style={s.pillTexto}>EM VOO</Text>
              </View>
            </View>
            <View style={s.linha}>
              <Icon name="clock" size={14} color="#7D93B0" />
              <Text style={s.hora}>
                {voo.pernas[0]?.eobtUtc ?? "—"} UTC · {voo.aeronave.matricula}
              </Text>
            </View>
            <Text style={s.retorno}>
              {voo.numeroVoo} · Retorna disponível após o pouso
            </Text>
          </View>
        </Toque>
      )}
    />
  );
}

const s = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 110, gap: 12 },
  cabecalho: { gap: 12 },
  regra: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(79,209,255,0.35)",
    backgroundColor: "rgba(79,209,255,0.10)",
  },
  regraTexto: { flex: 1, color: "#FFFFFF", fontSize: 12, lineHeight: 17 },
  seletor: {
    flexDirection: "row",
    backgroundColor: "#0B2442",
    borderRadius: 14,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
  },
  modo: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  modoAtivo: { backgroundColor: "#F5C451" },
  modoTexto: { color: "#B4C7DF", fontSize: 12, fontWeight: "600" },
  modoTextoAtivo: { color: "#141106" },
  calendario: {
    backgroundColor: "#0B2442",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
    gap: 10,
  },
  mesRotulo: { color: "#F5C451", fontSize: 14, fontWeight: "700" },
  linha: { flexDirection: "row", alignItems: "center", gap: 4 },
  diaSemanaCabecalho: {
    flex: 1,
    textAlign: "center",
    color: "#7D93B0",
    fontSize: 11,
    fontWeight: "700",
  },
  celula: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(22,53,92,0.55)",
  },
  celulaComVoo: { backgroundColor: "rgba(245,196,81,0.16)" },
  celulaSelecionada: { backgroundColor: "#F5C451" },
  celulaVazia: { flex: 1, height: 48 },
  diaNumero: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "400",
    fontVariant: ["tabular-nums"],
  },
  diaNumeroNegrito: { fontWeight: "700" },
  diaNumeroSelecionado: { color: "#141106", fontWeight: "700" },
  ponto: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 3,
    backgroundColor: "#F5C451",
  },
  pontoSelecionado: { backgroundColor: "#141106" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#0B2442",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(245,196,81,0.4)",
  },
  dataBloco: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "rgba(245,196,81,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  diaSemana: { color: "#F5C451", fontSize: 10, fontWeight: "700" },
  diaMes: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  cardCorpo: { flex: 1, gap: 4 },
  linhaTopo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titulo: { flex: 1, color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(245,196,81,0.16)",
  },
  pillTexto: { color: "#F5C451", fontSize: 10, fontWeight: "700" },
  hora: { color: "#B4C7DF", fontSize: 12, fontVariant: ["tabular-nums"] },
  retorno: { color: "#4FD1FF", fontSize: 12 },
});
