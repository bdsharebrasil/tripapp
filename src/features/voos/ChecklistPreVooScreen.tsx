import React, { useEffect, useMemo, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/src/components/ui";
import type {
  ChecklistPreVooVoo,
  EstadoItemChecklist,
  ItemChecklistAeronave,
  Voo,
} from "./tipos";

const CORES = {
  midnight: "#090F1A",
  surface: "#111B2B",
  surfaceElevated: "#172338",
  border: "rgba(255, 255, 255, 0.12)",
  borderSubtle: "rgba(255, 255, 255, 0.08)",
  gold: "#E0B45A",
  goldInk: "#141106",
  azure: "#38BDF8",
  success: "#34D399",
  successInk: "#06160D",
  warning: "#FBBF24",
  error: "#F87171",
  textPrimary: "#F4F6FA",
  textSecondary: "#A8B3C7",
  textMuted: "#738099",
};

const ETAPAS_AERONAVE = [
  { id: "despachante", titulo: "Check externo" },
  { id: "interno", titulo: "Check interno" },
  { id: "seguranca", titulo: "Segurança" },
] as const;

interface ChecklistPreVooScreenProps {
  voo: Voo;
  checklist: ChecklistPreVooVoo;
  aoVoltar: () => void;
  aoAtualizarItem: (
    itemId: string,
    estado: EstadoItemChecklist,
    observacao: string,
  ) => void;
  aoAtualizarNivelOleo: (valor: string) => void;
  aoAtualizarObsGeral: (valor: string) => void;
  aoMarcarTudoEtapa: (etapaId: string) => void;
  aoConcluirEtapa: (etapaId: string) => void;
  aoConcluirChecklist: () => void;
  aoReportarOcorrencia: () => void;
}

export function ChecklistPreVooScreen({
  voo,
  checklist,
  aoVoltar,
  aoAtualizarItem,
  aoAtualizarNivelOleo,
  aoAtualizarObsGeral,
  aoMarcarTudoEtapa,
  aoConcluirEtapa,
  aoConcluirChecklist,
  aoReportarOcorrencia,
}: ChecklistPreVooScreenProps) {
  const insets = useSafeAreaInsets();
  const [etapaIdx, setEtapaIdx] = useState(0);
  const etapaAtual = ETAPAS_AERONAVE[etapaIdx];
  const somenteLeitura = checklist.somenteLeitura;

  const itensEtapa = useMemo(
    () => checklist.itens.filter((i) => i.etapaId === etapaAtual.id),
    [checklist.itens, etapaAtual.id],
  );

  const [passoAtivoIdx, setPassoAtivoIdx] = useState(0);

  useEffect(() => {
    const pendente = itensEtapa.findIndex((i) => i.estado === "PENDENTE");
    setPassoAtivoIdx(pendente >= 0 ? pendente : 0);
  }, [etapaAtual.id, itensEtapa.length]);

  const etapasFeitasCount = ETAPAS_AERONAVE.filter((e) =>
    checklist.etapasConcluidas.includes(e.id),
  ).length;
  const etapaAtualConcluida = checklist.etapasConcluidas.includes(etapaAtual.id);
  const todasEtapasConcluidas = etapasFeitasCount >= ETAPAS_AERONAVE.length;
  const temNaoRealizado = checklist.itens.some(
    (i) => i.estado === "NAO_REALIZADO",
  );

  const respondidosNaEtapa = itensEtapa.filter(
    (i) => i.estado !== "PENDENTE",
  ).length;
  const progressoEtapas = etapasFeitasCount / ETAPAS_AERONAVE.length;
  const progressoNaEtapa =
    itensEtapa.length > 0 ? respondidosNaEtapa / itensEtapa.length : 0;

  const proximaEtapaIdx =
    etapaIdx < ETAPAS_AERONAVE.length - 1 ? etapaIdx + 1 : null;

  return (
    <KeyboardAvoidingView
      style={[s.root, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.topBar}>
        <Pressable onPress={aoVoltar} style={s.backBtn} hitSlop={8}>
          <Icon name="chevronLeft" size={20} color={CORES.textPrimary} />
        </Pressable>
        <View style={s.flex1}>
          <Text style={s.topTitle}>Checklist Pré-Voo · {voo.numeroVoo}</Text>
          <Text style={s.topSub}>
            {voo.aeronave.matricula} · {voo.aeronave.modelo}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* Progresso geral */}
        <View style={s.card}>
          <View style={s.rowBetween}>
            <View style={s.flex1}>
              <Text style={s.sectionTitle}>Inspeção da Aeronave</Text>
              <Text style={s.mutedSmall}>
                {etapasFeitasCount} de 3 etapas concluídas · marque conforme
                inspecionar
              </Text>
            </View>
            <Text
              style={[
                s.monoBold,
                {
                  color: todasEtapasConcluidas ? CORES.success : CORES.gold,
                },
              ]}
            >
              {etapasFeitasCount}/3
            </Text>
          </View>
          <View style={s.track}>
            <View
              style={[
                s.fill,
                {
                  width: `${Math.round(progressoEtapas * 100)}%`,
                  backgroundColor: todasEtapasConcluidas
                    ? CORES.success
                    : CORES.gold,
                },
              ]}
            />
          </View>
        </View>

        {/* Abas das 3 etapas */}
        <View style={s.rowGap8}>
          {ETAPAS_AERONAVE.map((meta, idx) => {
            const ativa = idx === etapaIdx;
            const concluida = checklist.etapasConcluidas.includes(meta.id);
            const daAba = checklist.itens.filter((i) => i.etapaId === meta.id);
            const feitos = daAba.filter((i) => i.estado !== "PENDENTE").length;

            return (
              <Pressable
                key={meta.id}
                onPress={() => setEtapaIdx(idx)}
                style={[
                  s.tabBtn,
                  ativa && s.tabBtnActive,
                  !ativa && concluida && s.tabBtnDone,
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    s.tabLabel,
                    {
                      color: ativa
                        ? CORES.gold
                        : concluida
                          ? CORES.success
                          : CORES.textPrimary,
                    },
                  ]}
                >
                  {meta.titulo}
                </Text>
                <Text style={s.monoTiny}>
                  {concluida ? `OK · ${feitos}/${daAba.length}` : `${feitos}/${daAba.length}`}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Cabeçalho do wizard */}
        <View style={s.rowBetween}>
          <View>
            <Text style={s.sectionTitle}>{etapaAtual.titulo}</Text>
            <Text style={s.monoGoldSmall}>
              Pergunta {String(Math.min(passoAtivoIdx + 1, itensEtapa.length)).padStart(2, "0")} /{" "}
              {String(itensEtapa.length).padStart(2, "0")}
            </Text>
          </View>
          {!somenteLeitura ? (
            <Pressable
              onPress={() => aoMarcarTudoEtapa(etapaAtual.id)}
              style={s.allOkBtn}
            >
              <Text style={s.allOkText}>Tudo OK</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={s.trackThin}>
          <View
            style={[
              s.fill,
              {
                width: `${Math.round(progressoNaEtapa * 100)}%`,
                backgroundColor: CORES.azure,
              },
            ]}
          />
        </View>

        {/* Perguntas */}
        <View style={s.gap8}>
          {itensEtapa.map((item, idx) => {
            if (idx === passoAtivoIdx && !somenteLeitura) {
              return (
                <CardPerguntaAtiva
                  key={item.id}
                  indice={idx}
                  total={itensEtapa.length}
                  item={item}
                  nivelOleo={checklist.nivelOleo}
                  aoAtualizarNivelOleo={aoAtualizarNivelOleo}
                  aoAtualizarObservacao={(obs) =>
                    aoAtualizarItem(item.id, item.estado, obs)
                  }
                  aoAtualizarEstado={(novoEstado) => {
                    Keyboard.dismiss();
                    void Haptics.selectionAsync();
                    aoAtualizarItem(item.id, novoEstado, item.observacao);
                    if (idx < itensEtapa.length - 1) {
                      setPassoAtivoIdx(idx + 1);
                    } else if (proximaEtapaIdx !== null) {
                      setEtapaIdx(proximaEtapaIdx);
                    }
                  }}
                  aoAnterior={
                    idx > 0 ? () => setPassoAtivoIdx(idx - 1) : undefined
                  }
                  aoProxima={
                    idx < itensEtapa.length - 1
                      ? () => setPassoAtivoIdx(idx + 1)
                      : proximaEtapaIdx !== null
                        ? () => {
                            Keyboard.dismiss();
                            setEtapaIdx(proximaEtapaIdx);
                          }
                        : undefined
                  }
                  rotuloProxima={
                    idx >= itensEtapa.length - 1 && proximaEtapaIdx !== null
                      ? "Próxima etapa"
                      : "Próxima"
                  }
                />
              );
            }
            return (
              <LinhaRecolhida
                key={item.id}
                indice={idx}
                item={item}
                nivelOleo={checklist.nivelOleo}
                somenteLeitura={somenteLeitura}
                onPress={() => {
                  if (!somenteLeitura) setPassoAtivoIdx(idx);
                }}
              />
            );
          })}
        </View>

        {/* Alerta CTM */}
        {temNaoRealizado ? (
          <View style={s.ctmBox}>
            <View style={s.flex1}>
              <Text style={s.ctmTitle}>Item não realizado detectado</Text>
              <Text style={s.secondarySmall}>
                Registre uma ocorrência técnica no CTM se houver discrepância.
              </Text>
            </View>
            <Pressable onPress={aoReportarOcorrencia} style={s.ctmBtn}>
              <Text style={s.ctmBtnText}>CTM</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Observações gerais */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Observações da Inspeção</Text>
          <TextInput
            value={checklist.observacoesGerais}
            editable={!somenteLeitura}
            onChangeText={aoAtualizarObsGeral}
            placeholder="Ex.: pátio molhado, GPU conectada..."
            placeholderTextColor={CORES.textMuted}
            multiline
            style={s.textArea}
          />
        </View>
      </ScrollView>

      {/* Rodapé fixo */}
      {!somenteLeitura ? (
        <View style={[s.footer, { paddingBottom: Math.max(12, insets.bottom) }]}>
          {!etapaAtualConcluida ? (
            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
                aoConcluirEtapa(etapaAtual.id);
                const prox = ETAPAS_AERONAVE.findIndex(
                  (e) =>
                    e.id !== etapaAtual.id &&
                    !checklist.etapasConcluidas.includes(e.id),
                );
                if (prox >= 0) setEtapaIdx(prox);
              }}
              style={s.primaryBtn}
            >
              <Text style={s.primaryBtnText}>
                Concluir etapa: {etapaAtual.titulo}
              </Text>
            </Pressable>
          ) : null}

          {todasEtapasConcluidas ? (
            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
                aoConcluirChecklist();
              }}
              style={s.successBtn}
            >
              <Text style={s.successBtnText}>
                Concluir Checklist Pré-Voo (3/3)
              </Text>
            </Pressable>
          ) : (
            <Text style={s.mutedSmall}>
              Não é obrigatório marcar todos os itens para concluir esta etapa.
            </Text>
          )}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

function CardPerguntaAtiva({
  indice,
  total,
  item,
  nivelOleo,
  aoAtualizarEstado,
  aoAtualizarObservacao,
  aoAtualizarNivelOleo,
  aoAnterior,
  aoProxima,
  rotuloProxima,
}: {
  indice: number;
  total: number;
  item: ItemChecklistAeronave;
  nivelOleo: string;
  aoAtualizarEstado: (estado: EstadoItemChecklist) => void;
  aoAtualizarObservacao: (obs: string) => void;
  aoAtualizarNivelOleo: (v: string) => void;
  aoAnterior?: () => void;
  aoProxima?: () => void;
  rotuloProxima: string;
}) {
  const opcoes: { estado: EstadoItemChecklist; label: string; cor: string }[] = [
    { estado: "CONCLUIDO", label: "OK", cor: CORES.success },
    { estado: "EM_ANDAMENTO", label: "Andam.", cor: CORES.warning },
    { estado: "NAO_REALIZADO", label: "Falha", cor: CORES.error },
    { estado: "NAO_APLICAVEL", label: "N/A", cor: CORES.textSecondary },
  ];

  return (
    <View style={s.activeCard}>
      <Text style={s.monoGoldSmall}>
        PASSO {indice + 1} DE {total}
      </Text>
      <Text style={s.activeTitle}>{item.rotulo}</Text>

      {item.tipoOleo ? (
        <TextInput
          value={nivelOleo}
          onChangeText={aoAtualizarNivelOleo}
          placeholder="Nível de óleo (ex.: LH: FULL / RH: -1 qt)"
          placeholderTextColor={CORES.textMuted}
          style={s.input}
        />
      ) : null}

      <View style={s.rowGap6}>
        {opcoes.map((op) => {
          const sel = item.estado === op.estado;
          return (
            <Pressable
              key={op.estado}
              onPress={() => aoAtualizarEstado(op.estado)}
              style={[
                s.optionBtn,
                {
                  borderColor: sel ? op.cor : CORES.borderSubtle,
                  backgroundColor: sel ? `${op.cor}33` : CORES.surface,
                },
              ]}
            >
              <Text style={[s.optionText, { color: sel ? op.cor : CORES.textPrimary }]}>
                {op.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        value={item.observacao}
        onChangeText={aoAtualizarObservacao}
        placeholder="Observação (opcional)"
        placeholderTextColor={CORES.textMuted}
        style={s.input}
      />

      <View style={s.rowBetween}>
        <Pressable
          disabled={!aoAnterior}
          onPress={aoAnterior}
          style={[s.navBtn, !aoAnterior && s.disabled]}
        >
          <Text style={s.secondarySmall}>Anterior</Text>
        </Pressable>
        <Pressable
          disabled={!aoProxima}
          onPress={aoProxima}
          style={[s.navBtnAzure, !aoProxima && s.disabled]}
        >
          <Text style={s.monoAzure}>{rotuloProxima}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function LinhaRecolhida({
  indice,
  item,
  nivelOleo,
  somenteLeitura,
  onPress,
}: {
  indice: number;
  item: ItemChecklistAeronave;
  nivelOleo: string;
  somenteLeitura: boolean;
  onPress: () => void;
}) {
  const map = {
    CONCLUIDO: { rotulo: "OK", cor: CORES.success },
    EM_ANDAMENTO: { rotulo: "ANDAM.", cor: CORES.warning },
    NAO_REALIZADO: { rotulo: "FALHA", cor: CORES.error },
    NAO_APLICAVEL: { rotulo: "N/A", cor: CORES.textSecondary },
    PENDENTE: { rotulo: "PEND.", cor: CORES.textMuted },
  }[item.estado];

  return (
    <Pressable
      disabled={somenteLeitura}
      onPress={onPress}
      style={[s.collapsedRow, { borderColor: `${map.cor}55` }]}
    >
      <View style={[s.idxBadge, { backgroundColor: `${map.cor}24` }]}>
        <Text style={[s.monoTiny, { color: map.cor }]}>
          {String(indice + 1).padStart(2, "0")}
        </Text>
      </View>
      <View style={s.flex1}>
        <Text numberOfLines={1} style={s.itemLabel}>
          {item.rotulo}
        </Text>
        {item.tipoOleo && nivelOleo ? (
          <Text style={s.monoGoldSmall}>Óleo: {nivelOleo}</Text>
        ) : item.observacao ? (
          <Text numberOfLines={1} style={s.mutedSmall}>
            {item.observacao}
          </Text>
        ) : null}
      </View>
      <Text style={[s.monoTiny, { color: map.cor }]}>{map.rotulo}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: CORES.midnight },
  flex1: { flex: 1 },
  gap8: { gap: 8 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: CORES.borderSubtle,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: CORES.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: { fontSize: 17, fontWeight: "700", color: CORES.textPrimary },
  topSub: { fontSize: 12, color: CORES.textSecondary },
  content: { padding: 16, gap: 12, paddingBottom: 32 },
  card: {
    backgroundColor: CORES.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    gap: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: CORES.textPrimary },
  mutedSmall: { fontSize: 11.5, color: CORES.textMuted },
  secondarySmall: { fontSize: 12.5, color: CORES.textSecondary },
  monoBold: { fontSize: 14, fontWeight: "700" },
  monoGoldSmall: { fontSize: 11, fontWeight: "700", color: CORES.gold },
  monoAzure: { fontSize: 12, fontWeight: "700", color: CORES.azure },
  monoTiny: { fontSize: 10, fontWeight: "700", color: CORES.textMuted },
  track: {
    height: 7,
    borderRadius: 999,
    backgroundColor: CORES.surfaceElevated,
    overflow: "hidden",
  },
  trackThin: {
    height: 4,
    borderRadius: 999,
    backgroundColor: CORES.surfaceElevated,
    overflow: "hidden",
  },
  fill: { height: "100%", borderRadius: 999 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  rowGap6: { flexDirection: "row", gap: 6 },
  rowGap8: { flexDirection: "row", gap: 8 },
  tabBtn: {
    flex: 1,
    height: 64,
    borderRadius: 14,
    backgroundColor: CORES.surface,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    gap: 2,
  },
  tabBtnActive: {
    backgroundColor: "rgba(224,180,90,0.14)",
    borderColor: CORES.gold,
  },
  tabBtnDone: {
    backgroundColor: "rgba(52,211,153,0.12)",
    borderColor: "rgba(52,211,153,0.5)",
  },
  tabLabel: { fontSize: 11.5, fontWeight: "700" },
  allOkBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#0E2236",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.45)",
    justifyContent: "center",
  },
  allOkText: { fontSize: 12, fontWeight: "700", color: CORES.azure },
  activeCard: {
    backgroundColor: CORES.surfaceElevated,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "rgba(224,180,90,0.72)",
    gap: 12,
  },
  activeTitle: { fontSize: 16, fontWeight: "700", color: CORES.textPrimary },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: CORES.border,
    backgroundColor: CORES.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: CORES.textPrimary,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 68,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    backgroundColor: CORES.surfaceElevated,
    padding: 12,
    color: CORES.textPrimary,
    textAlignVertical: "top",
  },
  optionBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  optionText: { fontSize: 12, fontWeight: "700" },
  navBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    justifyContent: "center",
  },
  navBtnAzure: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#142A40",
    justifyContent: "center",
  },
  disabled: { opacity: 0.4 },
  collapsedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: CORES.surface,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  idxBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  itemLabel: { fontSize: 13.5, color: CORES.textPrimary },
  ctmBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "rgba(248,113,113,0.14)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.5)",
  },
  ctmTitle: { fontSize: 13.5, fontWeight: "700", color: CORES.error },
  ctmBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CORES.error,
    justifyContent: "center",
  },
  ctmBtnText: { fontSize: 12, fontWeight: "700", color: CORES.error },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: CORES.surface,
    borderTopWidth: 1,
    borderTopColor: CORES.border,
    gap: 8,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: CORES.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { fontSize: 14, fontWeight: "700", color: CORES.goldInk },
  successBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: CORES.success,
    alignItems: "center",
    justifyContent: "center",
  },
  successBtnText: { fontSize: 14, fontWeight: "700", color: CORES.successInk },
});
