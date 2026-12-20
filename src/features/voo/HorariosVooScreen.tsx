import React, { useEffect, useState } from "react";
import {
  Modal,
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
import type { HorariosRegistro, Voo } from "./tipos";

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
  warning: "#FBBF24",
  textPrimary: "#F4F6FA",
  textSecondary: "#A8B3C7",
  textMuted: "#738099",
};

function formatarUtcAgora(): string {
  const now = new Date();
  return `${String(now.getUTCHours()).padStart(2, "0")}:${String(
    now.getUTCMinutes(),
  ).padStart(2, "0")}Z`;
}

function formatarLocalAgora(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
}

function ajustarMinuto(
  horaTexto: string,
  deltaMin: number,
  comSufixoZ: boolean,
): string {
  const limpo = horaTexto.trim().replace(/[zZ]$/, "");
  const [hStr, mStr] = limpo.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return horaTexto;
  const total = (((h * 60 + m + deltaMin) % 1440) + 1440) % 1440;
  const fmt = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(
    total % 60,
  ).padStart(2, "0")}`;
  return comSufixoZ ? `${fmt}Z` : fmt;
}

interface HorariosVooScreenProps {
  voo: Voo;
  pernaId: string;
  registro?: HorariosRegistro | null;
  aoVoltar: () => void;
  aoAjustarManual: (chave: string, horaUtc: string, horaLocal: string) => void;
}

export function HorariosVooScreen({
  voo,
  pernaId,
  registro,
  aoVoltar,
  aoAjustarManual,
}: HorariosVooScreenProps) {
  const insets = useSafeAreaInsets();
  const perna = voo.pernas.find((p) => p.id === pernaId) ?? voo.pernas[0];

  const [utcAgora, setUtcAgora] = useState(formatarUtcAgora);
  const [localAgora, setLocalAgora] = useState(formatarLocalAgora);

  useEffect(() => {
    const id = setInterval(() => {
      setUtcAgora(formatarUtcAgora());
      setLocalAgora(formatarLocalAgora());
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const etapas = [
    {
      chave: "inicio",
      titulo: "Iniciar voo",
      descricao: "Abertura operacional da perna",
      horaUtc: registro?.inicioVooUtc ?? "",
      horaLocal: registro?.inicioVooLocal ?? "",
    },
    {
      chave: "acionamento",
      titulo: "Acionamento",
      descricao: "Início do giro dos motores (off-block)",
      horaUtc: registro?.acionamentoUtc ?? "",
      horaLocal: registro?.acionamentoLocal ?? "",
    },
    {
      chave: "decolagem",
      titulo: "Decolagem",
      descricao: "Saída do solo — piloto indisponível na escala",
      horaUtc: registro?.decolagemUtc ?? "",
      horaLocal: registro?.decolagemLocal ?? "",
    },
    {
      chave: "pouso",
      titulo: "Pouso",
      descricao: "Toque na pista — retorna disponível após pouso",
      horaUtc: registro?.pousoUtc ?? "",
      horaLocal: registro?.pousoLocal ?? "",
    },
    {
      chave: "corte",
      titulo: "Corte",
      descricao: "Corte de motores (on-block)",
      horaUtc: registro?.corteUtc ?? "",
      horaLocal: registro?.corteLocal ?? "",
    },
  ];

  const proximaEtapa = etapas.find((e) => !e.horaUtc);

  const [modalEtapa, setModalEtapa] = useState<{
    chave: string;
    titulo: string;
    utc: string;
    local: string;
  } | null>(null);

  const statusSync = registro?.statusSync ?? "SINCRONIZADO";

  return (
    <View
      style={[
        s.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <View style={s.topBar}>
        <Pressable onPress={aoVoltar} style={s.backBtn} hitSlop={8}>
          <Icon name="chevronLeft" size={20} color={CORES.textPrimary} />
        </Pressable>
        <View style={s.flex1}>
          <Text style={s.topTitle}>Horários do Voo · {voo.numeroVoo}</Text>
          <Text style={s.topSub}>
            Perna {perna?.ordem}: {perna?.origemIcao} → {perna?.destinoIcao}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.clockCard}>
          <View>
            <Text style={s.mutedTiny}>UTC AGORA</Text>
            <Text style={s.clockUtc}>{utcAgora}</Text>
          </View>
          <View style={s.center}>
            <Text style={s.mutedTiny}>LOCAL AGORA</Text>
            <Text style={s.clockLocal}>{localAgora}</Text>
          </View>
          <View
            style={[
              s.syncBadge,
              {
                backgroundColor:
                  statusSync === "PENDENTE"
                    ? "rgba(251,191,36,0.16)"
                    : "rgba(52,211,153,0.16)",
              },
            ]}
          >
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: "700",
                color: statusSync === "PENDENTE" ? CORES.warning : CORES.success,
              }}
            >
              {statusSync === "PENDENTE" ? "FILA OFFLINE" : "SINCRONIZADO"}
            </Text>
          </View>
        </View>

        {proximaEtapa ? (
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              setModalEtapa({
                chave: proximaEtapa.chave,
                titulo: proximaEtapa.titulo,
                utc: utcAgora,
                local: localAgora,
              });
            }}
            style={s.heroBtn}
          >
            <Icon name="airplane" size={24} color={CORES.goldInk} />
            <View style={s.flex1}>
              <Text style={s.heroBtnTitle}>
                Registrar: {proximaEtapa.titulo}
              </Text>
              <Text style={s.heroBtnSub}>
                Mostra a hora e pede confirmação antes de salvar
              </Text>
            </View>
          </Pressable>
        ) : (
          <View style={s.doneCard}>
            <Text style={s.doneTitle}>Todos os horários registrados!</Text>
            <Text style={s.secondarySmall}>
              Perna encerrada com gravação local e pronta para sincronizar.
            </Text>
          </View>
        )}

        {etapas.map((etapa) => {
          const concluida = Boolean(etapa.horaUtc);
          const ehProxima = proximaEtapa?.chave === etapa.chave;
          return (
            <View
              key={etapa.chave}
              style={[
                s.stepCard,
                ehProxima && s.stepCardNext,
                concluida && s.stepCardDone,
              ]}
            >
              <View style={s.flex1}>
                <Text style={s.stepTitle}>{etapa.titulo}</Text>
                <Text style={s.secondarySmall}>{etapa.descricao}</Text>
                {concluida ? (
                  <Text style={s.stepTime}>
                    UTC {etapa.horaUtc} · Local {etapa.horaLocal}
                  </Text>
                ) : null}
              </View>
              <Pressable
                onPress={() =>
                  setModalEtapa({
                    chave: etapa.chave,
                    titulo: etapa.titulo,
                    utc: etapa.horaUtc || utcAgora,
                    local: etapa.horaLocal || localAgora,
                  })
                }
                style={s.editBtn}
              >
                <Icon name="edit" size={18} color={CORES.azure} />
              </Pressable>
            </View>
          );
        })}
      </ScrollView>

      <Modal
        visible={modalEtapa != null}
        transparent
        animationType="fade"
        onRequestClose={() => setModalEtapa(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Confirmar {modalEtapa?.titulo}</Text>
            <View style={s.confirmBox}>
              <Text style={s.confirmText}>
                Confirma {modalEtapa?.local} (local) / {modalEtapa?.utc}?
              </Text>
              <Text style={s.secondarySmall}>
                Ajuste ±1 min ou edite antes de salvar.
              </Text>
            </View>

            <View style={s.rowGap8}>
              <Pressable
                onPress={() =>
                  setModalEtapa((prev) =>
                    prev
                      ? {
                          ...prev,
                          utc: ajustarMinuto(prev.utc, -1, true),
                          local: ajustarMinuto(prev.local, -1, false),
                        }
                      : null,
                  )
                }
                style={s.deltaBtn}
              >
                <Text style={s.deltaText}>-1 min</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  setModalEtapa((prev) =>
                    prev
                      ? {
                          ...prev,
                          utc: ajustarMinuto(prev.utc, 1, true),
                          local: ajustarMinuto(prev.local, 1, false),
                        }
                      : null,
                  )
                }
                style={s.deltaBtn}
              >
                <Text style={s.deltaText}>+1 min</Text>
              </Pressable>
            </View>

            <TextInput
              value={modalEtapa?.utc ?? ""}
              onChangeText={(v) =>
                setModalEtapa((prev) => (prev ? { ...prev, utc: v } : null))
              }
              placeholder="UTC (ex.: 14:35Z)"
              placeholderTextColor={CORES.textMuted}
              style={s.input}
            />
            <TextInput
              value={modalEtapa?.local ?? ""}
              onChangeText={(v) =>
                setModalEtapa((prev) => (prev ? { ...prev, local: v } : null))
              }
              placeholder="Local (ex.: 11:35)"
              placeholderTextColor={CORES.textMuted}
              style={s.input}
            />

            <View style={s.modalActions}>
              <Pressable
                onPress={() => setModalEtapa(null)}
                style={s.cancelBtn}
              >
                <Text style={s.secondarySmall}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (!modalEtapa) return;
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  );
                  aoAjustarManual(
                    modalEtapa.chave,
                    modalEtapa.utc.trim(),
                    modalEtapa.local.trim(),
                  );
                  setModalEtapa(null);
                }}
                style={s.saveBtn}
              >
                <Text style={s.saveBtnText}>Confirmar e salvar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: CORES.midnight },
  flex1: { flex: 1 },
  center: { alignItems: "center" },
  rowGap8: { flexDirection: "row", gap: 8 },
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
  clockCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: CORES.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CORES.border,
    padding: 14,
  },
  mutedTiny: { fontSize: 10, color: CORES.textMuted },
  clockUtc: { fontSize: 19, fontWeight: "700", color: CORES.gold },
  clockLocal: { fontSize: 19, fontWeight: "700", color: CORES.textPrimary },
  syncBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  heroBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: CORES.gold,
    borderRadius: 20,
    paddingHorizontal: 18,
    height: 76,
  },
  heroBtnTitle: { fontSize: 17, fontWeight: "700", color: CORES.goldInk },
  heroBtnSub: { fontSize: 11.5, color: "#2B240C" },
  doneCard: {
    backgroundColor: "rgba(52,211,153,0.14)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.45)",
    padding: 16,
    gap: 4,
  },
  doneTitle: { fontSize: 16, fontWeight: "700", color: CORES.success },
  secondarySmall: { fontSize: 12.5, color: CORES.textSecondary },
  stepCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: CORES.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    padding: 14,
  },
  stepCardNext: {
    backgroundColor: CORES.surfaceElevated,
    borderColor: "rgba(224,180,90,0.6)",
  },
  stepCardDone: { borderColor: "rgba(52,211,153,0.4)" },
  stepTitle: { fontSize: 15, fontWeight: "700", color: CORES.textPrimary },
  stepTime: { marginTop: 4, fontSize: 12, fontWeight: "700", color: CORES.gold },
  editBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: CORES.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: CORES.border,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: CORES.textPrimary },
  confirmBox: {
    backgroundColor: "rgba(224,180,90,0.14)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(224,180,90,0.45)",
    padding: 12,
    alignItems: "center",
    gap: 4,
  },
  confirmText: { fontSize: 13.5, fontWeight: "700", color: CORES.gold },
  deltaBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: CORES.surfaceElevated,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  deltaText: { fontSize: 13, fontWeight: "700", color: CORES.textPrimary },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: CORES.border,
    backgroundColor: CORES.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: CORES.textPrimary,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 10 },
  saveBtn: {
    backgroundColor: CORES.gold,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  saveBtnText: { fontSize: 13.5, fontWeight: "700", color: CORES.goldInk },
});