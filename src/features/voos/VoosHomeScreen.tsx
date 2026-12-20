import React, { useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon, Toque, Vazio } from "@/src/components/ui";
import { EscalaScreen } from "@/src/features/voos/EscalaScreen";
import type { ShareUiState, Voo } from "@/src/features/voos/tipos";

type Props = {
  state: ShareUiState;
  aoAtualizar: () => void;
  aoSincronizar: () => void;
  aoAbrirNotificacoes: () => void;
  aoAbrirVoo: (voo: Voo) => void;
  aoIniciarHorarios: (voo: Voo) => void;
  aoAbrirChecklist: (voo: Voo) => void;
  aoAbrirBriefing: (voo: Voo) => void;
  aoAbrirPlnDoVoo: (voo: Voo) => void;
};

export function VoosHomeScreen({
  state,
  aoAtualizar,
  aoSincronizar,
  aoAbrirNotificacoes,
  aoAbrirVoo,
  aoIniciarHorarios,
  aoAbrirChecklist,
  aoAbrirBriefing,
  aoAbrirPlnDoVoo,
}: Props) {
  const [aba, setAba] = useState<"voos" | "historico" | "escala">("voos");

  const ativos = useMemo(
    () => state.voos.filter((v) => v.status !== "CONCLUIDO"),
    [state.voos],
  );

  const todosVoos = useMemo(
    () => [...state.voos, ...state.voosConcluidos],
    [state.voos, state.voosConcluidos],
  );

  const historicoSecoes = useMemo(() => {
    const porAno = new Map<number, Voo[]>();
    state.voosConcluidos.forEach((v) => {
      const lista = porAno.get(v.ano) ?? [];
      lista.push(v);
      porAno.set(v.ano, lista);
    });
    return Array.from(porAno.entries()).sort((a, b) => b[0] - a[0]);
  }, [state.voosConcluidos]);

  const mostrarSync =
    state.pendentesSync > 0 ||
    state.conflitosSync > 0 ||
    state.sincronizando ||
    !state.online;

  return (
    <SafeAreaView edges={["top"]} style={s.root}>
      <View style={s.header}>
        <View style={s.flex1}>
          <Text style={s.title}>Meus Voos</Text>
        </View>
        <View style={s.headerRight}>
          {mostrarSync ? (
            <Toque onPress={aoSincronizar} style={s.syncPill}>
              <Icon name="refresh-cw" size={14} color="#4FD1FF" />
              <Text style={s.syncText}>
                {state.sincronizando ? "Sync..." : `${state.pendentesSync} pend.`}
              </Text>
            </Toque>
          ) : null}
          <Toque onPress={aoAbrirNotificacoes} style={s.iconBtn}>
            <Icon name="bell" size={20} color="#FFFFFF" />
            {state.notificacoesNaoLidas > 0 ? <View style={s.dot} /> : null}
          </Toque>
        </View>
      </View>

      <View style={s.tabs}>
        <Toque
          onPress={() => setAba("voos")}
          style={[s.tab, aba === "voos" && s.tabActive]}
        >
          <Icon name="calendar" size={16} color={aba === "voos" ? "#F5C451" : "#7D93B0"} />
          <Text numberOfLines={1} style={[s.tabText, aba === "voos" && s.tabTextActive]}>
            Voos ({ativos.length})
          </Text>
        </Toque>
        <Toque
          onPress={() => setAba("historico")}
          style={[s.tab, aba === "historico" && s.tabActive]}
        >
          <Icon name="clock" size={16} color={aba === "historico" ? "#F5C451" : "#7D93B0"} />
          <Text numberOfLines={1} style={[s.tabText, aba === "historico" && s.tabTextActive]}>
            Histórico ({state.voosConcluidos.length})
          </Text>
        </Toque>
        <Toque
          onPress={() => setAba("escala")}
          style={[s.tab, aba === "escala" && s.tabActive]}
        >
          <Icon name="users" size={16} color={aba === "escala" ? "#F5C451" : "#7D93B0"} />
          <Text numberOfLines={1} style={[s.tabText, aba === "escala" && s.tabTextActive]}>
            Escala
          </Text>
        </Toque>
      </View>

      {aba === "escala" ? (
        <EscalaScreen
          voos={todosVoos}
          atualizando={state.atualizando}
          aoAtualizar={aoAtualizar}
          aoAbrirVoo={aoAbrirVoo}
        />
      ) : aba === "voos" ? (
        <FlatList
          data={ativos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl
              refreshing={state.atualizando}
              onRefresh={aoAtualizar}
              tintColor="#4FD1FF"
            />
          }
          ListEmptyComponent={
            <Vazio
              icone="calendar"
              titulo="Sem voos programados"
              texto="Novas jornadas de voo escaladas aparecerão aqui automaticamente."
            />
          }
          renderItem={({ item: voo }) => {
            const primeira = voo.pernas[0];
            const ultima = voo.pernas[voo.pernas.length - 1];
            const emRota = voo.status === "ATUAL" || voo.status === "EM_ANDAMENTO";

            return (
              <Toque onPress={() => aoAbrirVoo(voo)} style={[s.card, emRota && s.cardActive]}>
                <View style={s.rowBetween}>
                  <View style={s.rowGap}>
                    <Text style={s.flightCode}>{voo.numeroVoo}</Text>
                    <Text style={s.tail}>{voo.aeronave.matricula}</Text>
                  </View>
                  <Text style={s.badge}>{emRota ? "EM ROTA" : `${voo.pernas.length} perna(s)`}</Text>
                </View>

                <Text style={s.route}>
                  {primeira?.origemIcao ?? "—"} → {ultima?.destinoIcao ?? "—"}
                </Text>
                <Text style={s.meta}>
                  {voo.jornadaInicioPrevisto} · {voo.clienteCotista}
                </Text>

                <View style={s.actions}>
                  <Toque onPress={() => aoIniciarHorarios(voo)} style={s.actionBtn}>
                    <Text style={s.actionGold}>Iniciar</Text>
                  </Toque>
                  <Toque onPress={() => aoAbrirChecklist(voo)} style={s.actionBtn}>
                    <Text style={s.actionBlue}>Checklist</Text>
                  </Toque>
                  <Toque onPress={() => aoAbrirBriefing(voo)} style={s.actionBtn}>
                    <Text style={s.actionLight}>Briefing</Text>
                  </Toque>
                  <Toque onPress={() => aoAbrirPlnDoVoo(voo)} style={s.actionIcon}>
                    <Icon name="file-text" size={16} color="#4FD1FF" />
                  </Toque>
                </View>
              </Toque>
            );
          }}
        />
      ) : (
        <FlatList
          data={historicoSecoes}
          keyExtractor={([ano]) => String(ano)}
          contentContainerStyle={s.list}
          refreshControl={
            <RefreshControl
              refreshing={state.atualizando}
              onRefresh={aoAtualizar}
              tintColor="#4FD1FF"
            />
          }
          ListEmptyComponent={
            <Vazio
              icone="clock"
              titulo="Sem voos concluídos"
              texto="Seu histórico organizado por ano será exibido aqui."
            />
          }
          renderItem={({ item: [ano, voosAno] }) => (
            <View style={s.yearBlock}>
              <Text style={s.yearTitle}>Histórico · {ano}</Text>
              {voosAno.map((voo) => (
                <Toque key={voo.id} onPress={() => aoAbrirVoo(voo)} style={s.card}>
                  <View style={s.rowBetween}>
                    <Text style={s.flightCode}>{voo.numeroVoo}</Text>
                    <Text style={s.tail}>{voo.aeronave.matricula}</Text>
                  </View>
                  <Text style={s.route}>
                    {voo.pernas[0]?.origemIcao ?? "—"} → {voo.pernas[voo.pernas.length - 1]?.destinoIcao ?? "—"}
                  </Text>
                  <Text style={s.meta}>{voo.jornadaInicioPrevisto} · {voo.clienteCotista}</Text>
                </Toque>
              ))}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#051428" },
  flex1: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 28,
    paddingBottom: 12,
  },
  title: { color: "#FFFFFF", fontSize: 26, fontWeight: "700" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#0B2442",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  syncText: { color: "#4FD1FF", fontSize: 11, fontWeight: "700" },
  iconBtn: { padding: 8, position: "relative" },
  dot: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F87171",
  },
  tabs: {
    flexDirection: "row",
    marginHorizontal: 16,
    backgroundColor: "#0B2442",
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  tabActive: { backgroundColor: "#16355C" },
  tabText: { color: "#B4C7DF", fontSize: 12, fontWeight: "600" },
  tabTextActive: { color: "#FFFFFF" },
  list: { padding: 16, paddingBottom: 110, gap: 12 },
  card: {
    backgroundColor: "#0B2442",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(120,185,255,0.16)",
    gap: 8,
  },
  cardActive: { borderColor: "rgba(245,196,81,0.5)" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 8 },
  flightCode: { color: "#F5C451", fontWeight: "700", fontSize: 13 },
  tail: { color: "#4FD1FF", fontWeight: "700", fontSize: 12 },
  badge: { color: "#B4C7DF", fontSize: 11, fontWeight: "700" },
  route: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
  meta: { color: "#B4C7DF", fontSize: 12 },
  actions: { flexDirection: "row", gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#081C34",
    alignItems: "center",
    justifyContent: "center",
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#081C34",
    alignItems: "center",
    justifyContent: "center",
  },
  actionGold: { color: "#F5C451", fontSize: 12, fontWeight: "700" },
  actionBlue: { color: "#4FD1FF", fontSize: 12, fontWeight: "700" },
  actionLight: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  yearBlock: { gap: 10, marginBottom: 12 },
  yearTitle: { color: "#F5C451", fontSize: 16, fontWeight: "700" },
});
