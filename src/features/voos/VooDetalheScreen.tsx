import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Cabecalho, Icon, Toque } from "@/src/components/ui";
import { FotoAeronave } from "@/src/components/FotoAeronave";
import type { Voo } from "@/src/features/voos/tipos";

type Props = {
  voo: Voo;
  pernaSelecionadaId?: string | null;
  aoVoltar: () => void;
  aoSelecionarPerna: (pernaId: string) => void;
  aoAbrirHorarios: () => void;
  aoAbrirChecklist: () => void;
  aoAbrirBriefing: () => void;
  aoAbrirDespesas: () => void;
  aoAbrirAbastecimento: () => void;
  aoAbrirPln: () => void;
  aoAbrirMeteo: () => void;
  aoReportarOcorrencia: () => void;
};

export function VooDetalheScreen({
  voo,
  pernaSelecionadaId,
  aoVoltar,
  aoSelecionarPerna,
  aoAbrirHorarios,
  aoAbrirChecklist,
  aoAbrirBriefing,
  aoAbrirDespesas,
  aoAbrirAbastecimento,
  aoAbrirPln,
  aoAbrirMeteo,
  aoReportarOcorrencia,
}: Props) {
  const perna = voo.pernas.find((p) => p.id === pernaSelecionadaId) ?? voo.pernas[0];

  const acoes = [
    { label: "Iniciar op.", onPress: aoAbrirHorarios, cor: "#F5C451" },
    { label: "Checklist", onPress: aoAbrirChecklist, cor: "#34D399" },
    { label: "Briefing", onPress: aoAbrirBriefing, cor: "#4FD1FF" },
    { label: "Despesas", onPress: aoAbrirDespesas, cor: "#4FD1FF" },
    { label: "Abastecer", onPress: aoAbrirAbastecimento, cor: "#34D399" },
    { label: "PLN/SIGMA", onPress: aoAbrirPln, cor: "#4FD1FF" },
    { label: "Meteo/Radar", onPress: aoAbrirMeteo, cor: "#F5C451" },
    { label: "Ocorrência", onPress: aoReportarOcorrencia, cor: "#F87171" },
  ];

  return (
    <SafeAreaView edges={["top", "bottom"]} style={s.root}>
      <Cabecalho titulo="Detalhe do Voo" apoio={voo.numeroVoo} voltar={aoVoltar} />

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.card}>
          <FotoAeronave uri={voo.aeronave.imagemUrl} style={s.banner} />
          <View style={s.cardBody}>
            <Text style={s.model}>{voo.aeronave.modelo}</Text>
            <Text style={s.meta}>
              {voo.aeronave.matricula} · {voo.jornadaInicioPrevisto} · {voo.clienteCotista}
            </Text>
          </View>
        </View>

        {voo.pernas.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.legsBar}>
            {voo.pernas.map((p) => {
              const ativa = p.id === perna?.id;
              return (
                <Toque
                  key={p.id}
                  onPress={() => aoSelecionarPerna(p.id)}
                  style={[s.legChip, ativa && s.legChipActive]}
                >
                  <Text style={[s.legText, ativa && s.legTextActive]}>
                    Perna {p.ordem}: {p.origemIcao} → {p.destinoIcao}
                  </Text>
                </Toque>
              );
            })}
          </ScrollView>
        ) : null}

        {perna ? (
          <View style={s.card}>
            <View style={s.cardBody}>
              <Text style={s.section}>PERNA {perna.ordem} · ROTA PLANEJADA</Text>
              <Text style={s.route}>
                {perna.origemIcao} → {perna.destinoIcao}
              </Text>
              <Text style={s.meta}>
                EOBT {perna.eobtUtc}Z · Duração {perna.duracaoEstimada}
              </Text>
            </View>
          </View>
        ) : null}

        <Text style={s.section}>OPERAÇÕES DO VOO</Text>
        <View style={s.grid}>
          {acoes.map((a) => (
            <Toque key={a.label} onPress={a.onPress} style={s.gridBtn}>
              <Icon name="chevron-right" size={14} color={a.cor} />
              <Text style={[s.gridLabel, { color: a.cor }]}>{a.label}</Text>
            </Toque>
          ))}
        </View>

        <Text style={s.section}>TRIPULAÇÃO ESCALADA</Text>
        <View style={s.card}>
          <View style={s.cardBody}>
            {voo.tripulacao.length ? (
              voo.tripulacao.map((t, i) => (
                <Text key={`${t.nome}-${i}`} style={s.itemText}>
                  {t.nome} · {t.funcao} ({t.codigoAnac})
                </Text>
              ))
            ) : (
              <Text style={s.meta}>Tripulação não informada.</Text>
            )}
          </View>
        </View>

        <Text style={s.section}>PASSAGEIROS ({perna?.passageiros?.length ?? 0})</Text>
        <View style={s.card}>
          <View style={s.cardBody}>
            {perna?.passageiros?.length ? (
              perna.passageiros.map((pax, i) => (
                <Text key={`${pax.nome}-${i}`} style={s.itemText}>
                 {pax.nome}
{pax.documentoMascarado ? ` · ${pax.documentoMascarado}` : ""}
                </Text>
              ))
            ) : (
              <Text style={s.meta}>Nenhum passageiro cadastrado nesta perna.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#051428" },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: "#0B2442",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
  },
  banner: { width: "100%", height: 150 },
  cardBody: { padding: 14, gap: 6 },
  model: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  route: { color: "#FFFFFF", fontSize: 20, fontWeight: "700" },
  meta: { color: "#B4C7DF", fontSize: 12 },
  itemText: { color: "#FFFFFF", fontSize: 13 },
  legsBar: { gap: 8 },
  legChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#0B2442",
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
  },
  legChipActive: { borderColor: "#F5C451", backgroundColor: "#173152" },
  legText: { color: "#B4C7DF", fontSize: 12, fontWeight: "600" },
  legTextActive: { color: "#F5C451" },
  section: { color: "#7D93B0", fontSize: 11, fontWeight: "700", letterSpacing: 1.1, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  gridBtn: {
    width: "48.8%",
    backgroundColor: "#0B2442",
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
  },
  gridLabel: { fontSize: 13, fontWeight: "700" },
});