import { Feather } from "@expo/vector-icons";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { FolderCard } from "@/src/components/FolderCard";
import { apiFetch } from "@/src/lib/api";
import { abrirArquivoPrivado } from "@/src/lib/arquivo-privado";
import {
  PagamentoFolha,
  RelatorioReembolso,
  Recebimento,
  agruparPorCompetencia,
  deFolha,
  deReembolso,
  Comprovante,
  mesDaCompetencia,
  moedaCentavos,
  nomeCompetencia,
} from "./modelo";

const LOGO = require("@/assets/images/share-icon.png");

const FILTERS = ["Todos", "Pagos", "Previsto"] as const;
type Filtro = (typeof FILTERS)[number];

const competenciaAtual = () => {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

const TIPO_CONFIG = {
  folha: { label: "Pagamento", icon: "briefcase" as const, color: "#2563EB", bg: "#DBEAFE" },
  reembolso: { label: "Reembolso", icon: "file-text" as const, color: "#D97706", bg: "#FEF3C7" },
};

function FinancialCard({ item, colors }: { item: Recebimento; colors: ReturnType<typeof useColors> }) {
  const cfg = TIPO_CONFIG[item.origem];
  const [anexosAbertos, setAnexosAbertos] = useState(false);
  const comprovantes = item.comprovantes;
  const abrirComprovante = async (comprovante: Comprovante) => {
    try {
      await abrirArquivoPrivado(comprovante.caminho, comprovante.nome, comprovante.mime);
    } catch (e) {
      Alert.alert("Arquivo indisponível", e instanceof Error ? e.message : "Não foi possível abrir.");
    }
  };
  const acaoComprovante = () => {
    if (comprovantes.length === 1) void abrirComprovante(comprovantes[0]);
    else setAnexosAbertos((aberto) => !aberto);
  };
  return (
    <View style={fStyles.item}>
      <View style={[fStyles.card, { backgroundColor: colors.card }]}>
        <View style={[fStyles.icon, { backgroundColor: cfg.bg }]}>
          <Feather name={cfg.icon} size={18} color={cfg.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[fStyles.desc, { color: colors.foreground }]} numberOfLines={1}>{item.titulo}</Text>
          <Text style={[fStyles.date, { color: colors.mutedForeground }]}>{item.detalhe} · {formatDate(item.data)}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={[fStyles.valor, { color: item.situacao === "previsto" ? colors.gold : item.situacao === "cancelado" ? colors.mutedForeground : colors.success }]}>
            {moedaCentavos(item.valorCentavos)}
          </Text>
          <View style={[fStyles.badge, { backgroundColor: item.situacao === "previsto" ? "#FEF9C3" : item.situacao === "cancelado" ? colors.muted : "#DCFCE7" }]}>
            <Text style={[fStyles.badgeText, { color: item.situacao === "previsto" ? "#CA8A04" : item.situacao === "cancelado" ? colors.mutedForeground : "#16A34A" }]}>
              {item.situacao === "previsto" ? "Previsto" : item.situacao === "cancelado" ? "Cancelado" : "Recebido"}
            </Text>
          </View>
          {!!comprovantes.length && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={comprovantes.length > 1 ? `Ver comprovantes de ${item.titulo}` : `Ver comprovante de ${item.titulo}`}
              accessibilityState={{ expanded: anexosAbertos }}
              onPress={acaoComprovante}
              style={fStyles.verComprovante}
            >
              <Feather name="eye" size={16} color={colors.primary} />
            </Pressable>
          )}
        </View>
      </View>
      {anexosAbertos && (
        <View style={[fStyles.anexos, { backgroundColor: colors.card }]}>
          {comprovantes.map((comprovante) => (
            <Pressable
              key={comprovante.id}
              accessibilityRole="button"
              accessibilityLabel={`Ver ${comprovante.nome}`}
              onPress={() => void abrirComprovante(comprovante)}
              style={fStyles.anexo}
            >
              <Text style={[fStyles.anexoNome, { color: colors.foreground }]} numberOfLines={1}>{comprovante.nome}</Text>
              <Feather name="eye" size={16} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const fStyles = StyleSheet.create({
  item: { marginBottom: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  desc: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  date: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  valor: { fontSize: 16, fontFamily: "Inter_700Bold" },
  badge: { borderRadius: 100, paddingHorizontal: 8, paddingVertical: 3, marginTop: 4 },
  badgeText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  verComprovante: { marginTop: 8, padding: 4 },
  anexos: { marginTop: 6, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 4 },
  anexo: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  anexoNome: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
});

export default function FinanceiroScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [itens, setItens] = useState<Recebimento[]>([]);
  const [activeFilter, setActiveFilter] = useState<Filtro>("Todos");
  const [anoSelecionado, setAnoSelecionado] = useState(() => new Date().getFullYear());
  const [anoAberto, setAnoAberto] = useState(false);
  const [mesAberto, setMesAberto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [erro, setErro] = useState("");

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const carregar = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setErro("");
    try {
      const resultados = await Promise.allSettled([
        apiFetch<{ pagamentos: PagamentoFolha[] }>("/api/colaborador/folha-pagamento"),
        apiFetch<{ relatorios: RelatorioReembolso[] }>("/api/financeiro/relatorios-despesa-viagem/minhas"),
      ]);
      const unidos: Recebimento[] = [];
      if (resultados[0].status === "fulfilled") {
        unidos.push(...(resultados[0].value.pagamentos || []).map(deFolha));
      }
      if (resultados[1].status === "fulfilled") {
        for (const relatorio of resultados[1].value.relatorios || []) {
          unidos.push(...deReembolso(relatorio));
        }
      }
      if (resultados.some((x) => x.status === "rejected")) {
        setErro("Alguns dados financeiros não puderam ser atualizados.");
      }
      setItens(unidos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível consultar o financeiro.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void carregar(); }, [carregar]));

  const escolherFiltro = useCallback((filtro: Filtro) => {
    setActiveFilter(filtro);
    setMesAberto(null);
  }, []);

  const anos = useMemo(() => {
    const conjunto = new Set<number>([new Date().getFullYear()]);
    for (const x of itens) {
      if (x.competencia) conjunto.add(Number(x.competencia.slice(0, 4)));
    }
    return [...conjunto].sort((a, b) => b - a);
  }, [itens]);

  const pastas = useMemo(
    () =>
      agruparPorCompetencia(
        itens.filter((x) => x.situacao === "recebido" && x.competencia.startsWith(String(anoSelecionado))),
      ),
    [itens, anoSelecionado],
  );

  const secoes = useMemo(() => {
    if (activeFilter === "Pagos" && mesAberto) {
      return [
        {
          title: nomeCompetencia(mesAberto),
          data: itens.filter((x) => x.situacao === "recebido" && x.competencia === mesAberto),
        },
      ];
    }
    const filtrados = itens.filter((x) => {
      if (activeFilter === "Pagos") return x.situacao === "recebido";
      if (activeFilter === "Previsto") return x.situacao === "previsto";
      return x.competencia === competenciaAtual();
    });
    return agruparPorCompetencia(filtrados).map(([competencia, data]) => ({
      title: nomeCompetencia(competencia),
      data,
    }));
  }, [itens, activeFilter, mesAberto]);

  const mostrandoPastas = activeFilter === "Pagos" && mesAberto === null;
  const mostrandoMes = activeFilter === "Pagos" && mesAberto !== null;

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={() => void carregar(true)} tintColor={colors.primary} />
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Image
        source={LOGO}
        resizeMode="contain"
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.marcaDagua}
      />
      <View style={[styles.header, { paddingTop: topPadding + 16, backgroundColor: "rgba(20, 28, 47, 0.02)", borderBottomColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.foreground }]}>Financeiro</Text>
        {!!erro && (
          <View style={[styles.relAlert, { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" }]}>
            <Feather name="info" size={14} color="#D97706" />
            <Text style={[styles.relAlertText, { color: "#92400E" }]}>{erro}</Text>
          </View>
        )}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[...FILTERS]}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.filterChip, activeFilter === item ? { backgroundColor: colors.primary } : { backgroundColor: colors.muted }]}
              onPress={() => escolherFiltro(item)}
            >
              <Text style={[styles.filterText, { color: activeFilter === item ? "#FFFFFF" : colors.mutedForeground }]}>{item}</Text>
            </Pressable>
          )}
          contentContainerStyle={{ paddingTop: 12, gap: 8 }}
        />
        {mostrandoPastas && (
          <View style={styles.seletorAno}>
            <Pressable
              style={[styles.seletorAnoBotao, { backgroundColor: colors.muted }]}
              onPress={() => setAnoAberto((aberto) => !aberto)}
              accessibilityRole="button"
              accessibilityLabel={`Ano ${anoSelecionado}`}
              accessibilityState={{ expanded: anoAberto }}
            >
              <Feather name="calendar" size={15} color={colors.primary} />
              <Text style={[styles.seletorAnoTexto, { color: colors.foreground }]}>{anoSelecionado}</Text>
              <Feather name={anoAberto ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
            </Pressable>
            {anoAberto && (
              <View style={[styles.opcoesAno, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {anos.map((ano) => (
                  <Pressable
                    key={ano}
                    style={[styles.opcaoAno, ano === anoSelecionado && { backgroundColor: colors.primary }]}
                    onPress={() => {
                      setAnoSelecionado(ano);
                      setAnoAberto(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ano === anoSelecionado }}
                  >
                    <Text style={[styles.opcaoAnoTexto, { color: ano === anoSelecionado ? "#FFFFFF" : colors.foreground }]}>{ano}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : mostrandoPastas ? (
        <ScrollView
          refreshControl={refreshControl}
          contentContainerStyle={[styles.grade, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 80 }]}
          showsVerticalScrollIndicator={false}
        >
          {pastas.map(([competencia, lancamentos]) => (
            <FolderCard
              key={competencia}
              name={mesDaCompetencia(competencia)}
              description={competencia.slice(0, 4)}
              count={lancamentos.length}
              style={styles.pasta}
              onPress={() => setMesAberto(competencia)}
            />
          ))}
          {!pastas.length && (
            <View style={styles.empty}>
              <Feather name="folder" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nenhum recebimento em {anoSelecionado}</Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <>
          {mostrandoMes && (
            <Pressable
              style={styles.voltar}
              onPress={() => setMesAberto(null)}
              accessibilityRole="button"
            >
              <Feather name="chevron-left" size={18} color={colors.primary} />
              <Text style={[styles.voltarTexto, { color: colors.primary }]}>Voltar às pastas</Text>
            </Pressable>
          )}
          <SectionList
            style={{ flex: 1 }}
            sections={secoes}
            keyExtractor={(item) => item.id}
            refreshControl={refreshControl}
            renderItem={({ item }) => <FinancialCard item={item} colors={colors} />}
            renderSectionHeader={({ section }) => (
              <Text style={[styles.mesCabecalho, { color: colors.foreground, backgroundColor: colors.background }]}>
                {section.title}
              </Text>
            )}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 80 }]}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Feather name="dollar-sign" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Nenhum lançamento</Text>
              </View>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: "hidden" },
  marcaDagua: {
    position: "absolute",
    top: -30,
    right: -70,
    width: 300,
    height: 260,
    opacity: 0.06,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", marginBottom: 14 },
  relAlert: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    marginBottom: 4,
  },
  relAlertText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  filterChip: { borderRadius: 100, paddingHorizontal: 14, paddingVertical: 7 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  grade: { flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 16 },
  pasta: { width: "47%" },
  seletorAno: { paddingTop: 8, paddingBottom: 4, alignItems: "flex-end", justifyContent: "center" },
  seletorAnoBotao: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 100,
  },
  seletorAnoTexto: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  opcoesAno: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  opcaoAno: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 100 },
  opcaoAnoTexto: { fontSize: 14, fontFamily: "Inter_500Medium" },
  voltar: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingTop: 14 },
  voltarTexto: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  mesCabecalho: { fontSize: 14, fontFamily: "Inter_600SemiBold", paddingVertical: 8 },
  list: { padding: 16 },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
