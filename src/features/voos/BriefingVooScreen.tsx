import React, { useMemo, useState } from "react";
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@/src/components/ui";
import type {
  BriefingVoo,
  MeteorologiaAerodromo,
  Voo,
} from "./tipos";

const CORES = {
  midnight: "#090F1A",
  surface: "#111B2B",
  surfaceElevated: "#172338",
  border: "rgba(255, 255, 255, 0.12)",
  borderSubtle: "rgba(255, 255, 255, 0.08)",
  gold: "#E0B45A",
  azure: "#38BDF8",
  roxo: "#A78BFA",
  success: "#34D399",
  warning: "#FBBF24",
  textPrimary: "#F4F6FA",
  textSecondary: "#A8B3C7",
  textMuted: "#738099",
};

interface BriefingVooScreenProps {
  voo: Voo;
  briefing: BriefingVoo;
  meteorologia: MeteorologiaAerodromo[];
  aoVoltar: () => void;
}

export function BriefingVooScreen({
  voo,
  briefing,
  meteorologia,
  aoVoltar,
}: BriefingVooScreenProps) {
  const insets = useSafeAreaInsets();
  const primeira = voo.pernas[0];
  const ultima = voo.pernas[voo.pernas.length - 1];

  const meteoOrigem =
    meteorologia.find((m) => m.icao === primeira?.origemIcao) ??
    meteorologia[0];
  const meteoDestino =
    meteorologia.find((m) => m.icao === ultima?.destinoIcao) ??
    meteorologia[1];

  const aerodromos = useMemo(() => {
    const mapa = new Map<string, MeteorologiaAerodromo>();
    [meteoOrigem, meteoDestino].forEach((item) => {
      if (item && !mapa.has(item.icao)) mapa.set(item.icao, item);
    });
    return Array.from(mapa.values());
  }, [meteoDestino, meteoOrigem]);

  const [dialogMeteo, setDialogMeteo] = useState<{
    titulo: string;
    mensagem: string;
    detalhe: string;
    isMetar: boolean;
  } | null>(null);

  const discar = (telefone: string) => {
    const digitos = telefone.replace(/[^\d+]/g, "");
    if (!digitos) return;
    void Linking.openURL(`tel:${digitos}`);
  };

  const margemEtow =
    briefing.maltowKg > 0
      ? Math.max(0, Math.min(1, briefing.etowKg / briefing.maltowKg))
      : 0;

  const hotel = briefing.hotel ?? null;

  return (
    <View
      style={[
        s.root,
        { paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      {/* Topo secundário */}
      <View style={s.topBar}>
        <Pressable onPress={aoVoltar} style={s.backBtn} hitSlop={8}>
          <Icon name="chevronLeft" size={20} color={CORES.textPrimary} />
        </Pressable>
        <View style={s.flex1}>
          <Text style={s.topTitle}>Briefing do Voo</Text>
          <Text style={s.topSub}>
            Somente consulta · Coordenação · {voo.numeroVoo}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho executivo */}
        <LinearGradient
          colors={["#0E2540", "#091627"]}
          style={s.heroCard}
        >
          <View style={s.rowBetween}>
            <View style={s.rowGap6}>
              <Icon name="lock" size={13} color={CORES.gold} />
              <Text style={s.monoGold}>BRIEFING EXECUTIVO · CONSULTA</Text>
            </View>
            <View style={s.pillAzure}>
              <Text style={s.pillAzureText}>{voo.aeronave.matricula}</Text>
            </View>
          </View>

          <View style={s.routeRow}>
            <View>
              <Text style={s.icaoText}>{primeira?.origemIcao ?? "—"}</Text>
              <Text style={s.mutedSmall}>
                {primeira?.origemCidade ?? ""} · {primeira?.eobtUtc ?? ""}Z
              </Text>
            </View>
            <View style={s.center}>
              <Icon name="airplane" size={20} color={CORES.gold} />
              <Text style={s.monoGoldSmall}>
                {primeira?.duracaoEstimada ?? ""}
              </Text>
            </View>
            <View style={s.alignEnd}>
              <Text style={s.icaoText}>{ultima?.destinoIcao ?? "—"}</Text>
              <Text style={s.mutedSmall}>{ultima?.destinoCidade ?? ""}</Text>
            </View>
          </View>

          <Text style={s.heroMeta}>
            {voo.aeronave.modelo} · {voo.clienteCotista} · Emitido em{" "}
            {briefing.dataEmissao}
          </Text>
        </LinearGradient>

        {/* KPIs */}
        <View style={s.grid2}>
          <TileKpi
            rotulo="COMB. BLOCO"
            valor={briefing.combustivelBlocoKg}
            sub={`Viagem ${briefing.combustivelViagemKg}`}
            cor={CORES.gold}
          />
          <TileKpi
            rotulo="TEMPO EST."
            valor={primeira?.duracaoEstimada ?? "—"}
            sub={`${primeira?.distanciaNm ?? 0} NM · ${briefing.ventoMedio}`}
            cor={CORES.azure}
          />
          <TileKpi
            rotulo="NÍVEL INICIAL"
            valor={briefing.nivelInicial}
            sub={`RAIM: ${briefing.raimStatus.split(" —")[0]}`}
            cor={CORES.success}
          />
          <TileKpi
            rotulo="ALTERNATIVA"
            valor={briefing.alternativaIcao}
            sub={`${briefing.alternativaDistNm} NM · ${briefing.alternativaTempo}`}
            cor={CORES.roxo}
          />
        </View>

        {/* ETOW / MALTOW */}
        <View style={s.card}>
          <View style={s.rowBetween}>
            <Text style={s.monoMuted}>ETOW / MALTOW</Text>
            <Text style={s.monoPrimary}>
              {briefing.etowKg} kg / {briefing.maltowKg} kg
            </Text>
          </View>
          <View style={s.progressTrack}>
            <View
              style={[
                s.progressFill,
                {
                  width: `${Math.round(margemEtow * 100)}%`,
                  backgroundColor:
                    margemEtow > 0.92 ? CORES.warning : CORES.success,
                },
              ]}
            />
          </View>
        </View>

        {/* Perfil simplificado da rota */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Perfil Simplificado do Voo</Text>
          <View style={s.profileBox}>
            <View style={s.profileLine} />
            <View style={s.profileCruiseBar} />
            <View style={[s.dot, { backgroundColor: CORES.azure }]} />
            <View style={[s.dotGold, { backgroundColor: CORES.gold }]} />
            <View style={[s.dot, { backgroundColor: CORES.azure }]} />
          </View>
          <View style={s.rowBetween}>
            <Text style={s.monoAzure}>{primeira?.origemIcao}</Text>
            <Text style={s.monoGoldSmall}>Cruzeiro {briefing.nivelInicial}</Text>
            <Text style={s.monoAzure}>{ultima?.destinoIcao}</Text>
          </View>
          <Text style={s.monoSecondary}>
            Rota: {primeira?.rotaSugeridaAisweb ?? "—"}
          </Text>
        </View>

        {/* Hotel */}
        <View style={s.card}>
          <View style={s.rowBetween}>
            <View style={s.rowGap8}>
              <Icon name="hotel" size={18} color={CORES.gold} />
              <Text style={s.sectionTitle}>Hotel Reservado</Text>
            </View>
            {hotel ? (
              <View style={s.pillGold}>
                <Text style={s.pillGoldText}>{hotel.status}</Text>
              </View>
            ) : null}
          </View>

          {!hotel ? (
            <Text style={s.mutedSmall}>
              Sem hospedagem prevista para este voo (bate-volta / concluído).
            </Text>
          ) : (
            <>
              <Text style={s.boldWhite}>{hotel.nome}</Text>
              <Text style={s.secondarySmall}>{hotel.endereco}</Text>
              <View style={s.grid2}>
                <MiniInfo rotulo="Check-in" valor={hotel.checkIn} />
                <MiniInfo rotulo="Check-out" valor={hotel.checkOut} />
                <MiniInfo rotulo="Acomodação" valor={hotel.quartos} />
                <MiniInfo rotulo="Café da manhã" valor={hotel.cafeManha} />
              </View>
              <Text style={s.secondarySmall}>
                {hotel.tipoQuarto} · Hóspedes: {hotel.hospedes.join(", ")}
              </Text>
              {hotel.observacoes ? (
                <Text style={s.mutedSmall}>{hotel.observacoes}</Text>
              ) : null}
              <BotaoLigar
                label={`Ligar para o hotel · ${hotel.telefone}`}
                onPress={() => discar(hotel.telefone)}
              />
            </>
          )}
        </View>

        {/* Apoio de solo */}
        {briefing.apoioSolo ? (
          <View style={s.card}>
            <View style={s.rowGap8}>
              <Icon name="support" size={18} color={CORES.azure} />
              <Text style={s.sectionTitle}>Hangar / FBO & Apoio de Solo</Text>
            </View>
            <Text style={s.boldWhite}>{briefing.apoioSolo.hangarNome}</Text>
            <LinhaStatus rotulo="Hangaragem" valor={briefing.apoioSolo.hangarStatus} />
            <LinhaStatus rotulo="GPU" valor={briefing.apoioSolo.gpuStatus} />
            <LinhaStatus
              rotulo="Ar-condicionado"
              valor={briefing.apoioSolo.arCondicionadoStatus}
            />
            <LinhaStatus rotulo="Transfer" valor={briefing.apoioSolo.transferStatus} />
            <LinhaStatus
              rotulo="Posição / Balizamento"
              valor={briefing.apoioSolo.balizamentoStatus}
            />
            <BotaoLigar
              label={`Ligar para o FBO · ${briefing.apoioSolo.telefone}`}
              onPress={() => discar(briefing.apoioSolo!.telefone)}
            />
          </View>
        ) : null}

        {/* Combustível */}
        {briefing.combustivel ? (
          <View style={s.card}>
            <View style={s.rowBetween}>
              <View style={s.rowGap8}>
                <Icon name="fuel" size={18} color={CORES.success} />
                <Text style={s.sectionTitle}>Combustível Planejado</Text>
              </View>
              <View style={s.pillSuccess}>
                <Text style={s.pillSuccessText}>{briefing.combustivel.status}</Text>
              </View>
            </View>
            <Text style={s.boldWhite}>
              {briefing.combustivel.fornecedor} · {briefing.combustivel.icao}
            </Text>
            <Text style={s.secondarySmall}>
              Contato: {briefing.combustivel.contato} · Ref. JET:{" "}
              {briefing.combustivel.precoJetRef}
            </Text>
            <View style={s.grid2}>
              <MiniInfo rotulo="Viagem" valor={briefing.combustivelViagemKg} />
              <MiniInfo
                rotulo="Altern."
                valor={briefing.combustivelAlternativaKg}
              />
              <MiniInfo rotulo="Reserva" valor={briefing.combustivelReservaKg} />
              <MiniInfo rotulo="Extra" valor={briefing.combustivelExtraKg} />
            </View>
            <BotaoLigar
              label={`Ligar para fornecedor · ${briefing.combustivel.telefone}`}
              onPress={() => discar(briefing.combustivel!.telefone)}
            />
          </View>
        ) : null}

        {/* Tripulação e passageiros */}
        <View style={s.card}>
          <View style={s.rowGap8}>
            <Icon name="users" size={18} color={CORES.gold} />
            <Text style={s.sectionTitle}>Tripulação & Passageiros</Text>
          </View>
          {voo.tripulacao.map((t, i) => (
            <View
              key={`tripulante-${i}-${t.nome}-${t.funcao}`}
              style={s.rowBetween}
            >
              <Text style={s.secondarySmall}>
                {t.nome} ({t.funcao})
              </Text>
              <Text style={s.monoAzure}>{t.codigoAnac}</Text>
            </View>
          ))}
          <Text style={s.secondarySmall}>
            Passageiros ({primeira?.passageiros.length ?? 0}):{" "}
            {primeira?.passageiros.length
              ? primeira.passageiros.map((p) => p.nome).join(", ")
              : "nenhum listado"}
          </Text>
        </View>

        {/* METAR / TAF */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>Meteorologia do Voo</Text>
          <Text style={s.mutedSmall}>
            Toque para abrir a mensagem completa.
          </Text>
          {aerodromos.map((aero) => (
            <View key={aero.icao} style={s.rowGap8}>
              <Pressable
                onPress={() =>
                  setDialogMeteo({
                    titulo: `METAR · ${aero.icao}`,
                    mensagem: aero.metar,
                    detalhe: `Vento ${aero.vento} · Vis ${aero.visibilidade} · QNH ${aero.qnh}`,
                    isMetar: true,
                  })
                }
                style={s.metarBtn}
              >
                <Text style={s.metarText}>METAR {aero.icao}</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  setDialogMeteo({
                    titulo: `TAF · ${aero.icao}`,
                    mensagem: aero.taf,
                    detalhe:
                      aero.sigmet ?? `Sem SIGMET ativo para ${aero.icao}.`,
                    isMetar: false,
                  })
                }
                style={s.tafBtn}
              >
                <Text style={s.tafText}>TAF {aero.icao}</Text>
              </Pressable>
            </View>
          ))}
        </View>

        {/* MEL & NOTAMs */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>MEL & Restrições Técnicas</Text>
          {briefing.itensMelRestricoes.map((linha, i) => (
            <Text key={`mel-${i}`} style={s.secondarySmall}>
              • {linha}
            </Text>
          ))}
          <Text style={[s.sectionTitle, { marginTop: 8 }]}>
            NOTAMs Relevantes
          </Text>
          {briefing.notamsResumo.map((linha, i) => (
            <Text key={`notam-${i}`} style={s.monoWarning}>
              {linha}
            </Text>
          ))}
        </View>

        {/* Notas */}
        <View style={[s.card, { borderColor: "rgba(224,180,90,0.28)" }]}>
          <Text style={s.monoGoldSmall}>Notas da Coordenação</Text>
          <Text style={s.secondarySmall}>
            {briefing.observacoesCoordenacao}
          </Text>
          <Text style={s.mutedSmall}>
            {briefing.despachante} · Preparado pela coordenação — somente
            consulta.
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={dialogMeteo != null}
        transparent
        animationType="fade"
        onRequestClose={() => setDialogMeteo(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>{dialogMeteo?.titulo}</Text>
            <Text
              style={[
                s.monoCode,
                {
                  color: dialogMeteo?.isMetar ? "#4ADE80" : CORES.gold,
                },
              ]}
            >
              {dialogMeteo?.mensagem}
            </Text>
            <Text style={s.secondarySmall}>{dialogMeteo?.detalhe}</Text>
            <Pressable
              onPress={() => setDialogMeteo(null)}
              style={s.modalCloseBtn}
            >
              <Text style={s.monoGoldSmall}>Fechar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function TileKpi({
  rotulo,
  valor,
  sub,
  cor,
}: {
  rotulo: string;
  valor: string;
  sub: string;
  cor: string;
}) {
  return (
    <View style={s.kpiTile}>
      <Text style={s.monoMutedTiny}>{rotulo}</Text>
      <Text style={[s.kpiValue, { color: cor }]} numberOfLines={1}>
        {valor}
      </Text>
      <Text style={s.mutedSmall} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

function MiniInfo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={s.miniInfo}>
      <Text style={s.mutedSmall}>{rotulo}</Text>
      <Text style={s.boldWhiteSmall} numberOfLines={1}>
        {valor}
      </Text>
    </View>
  );
}

function LinhaStatus({ rotulo, valor }: { rotulo: string; valor: string }) {
  const ok = /confirmado|reservado/i.test(valor);
  return (
    <View style={s.rowBetween}>
      <Text style={s.secondarySmall}>{rotulo}</Text>
      <Text
        style={[
          s.boldWhiteSmall,
          { color: ok ? CORES.success : CORES.gold },
        ]}
      >
        {valor}
      </Text>
    </View>
  );
}

function BotaoLigar({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.callBtn}>
      <Icon name="phone" size={16} color={CORES.azure} />
      <Text style={s.callBtnText} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: CORES.midnight },
  flex1: { flex: 1 },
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
  topTitle: { fontSize: 18, fontWeight: "700", color: CORES.textPrimary },
  topSub: { fontSize: 12, color: CORES.textSecondary },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  heroCard: {
    borderRadius: 22,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.35)",
  },
  routeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  icaoText: { fontSize: 28, fontWeight: "700", color: "#FFFFFF" },
  heroMeta: { fontSize: 12, color: "rgba(255,255,255,0.68)" },
  grid2: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiTile: {
    width: "48.4%",
    backgroundColor: CORES.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    gap: 3,
  },
  kpiValue: { fontSize: 18, fontWeight: "700" },
  card: {
    backgroundColor: CORES.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: CORES.borderSubtle,
    gap: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: CORES.textPrimary },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: CORES.surfaceElevated,
    overflow: "hidden",
  },
  progressFill: { height: "100%", borderRadius: 999 },
  profileBox: {
    height: 74,
    justifyContent: "center",
    position: "relative",
  },
  profileLine: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    height: 2,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  profileCruiseBar: {
    position: "absolute",
    left: "26%",
    right: "26%",
    top: 16,
    height: 4,
    borderRadius: 999,
    backgroundColor: CORES.gold,
  },
  dot: { position: "absolute", width: 12, height: 12, borderRadius: 6 },
  dotGold: {
    position: "absolute",
    alignSelf: "center",
    top: 12,
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  miniInfo: {
    width: "48.4%",
    backgroundColor: CORES.surfaceElevated,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  callBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#0E2236",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.45)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  callBtnText: { fontSize: 13, fontWeight: "700", color: CORES.azure },
  metarBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#071A14",
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  metarText: { fontSize: 12, fontWeight: "700", color: "#4ADE80" },
  tafBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#1E1708",
    borderWidth: 1,
    borderColor: "rgba(224,180,90,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  tafText: { fontSize: 12, fontWeight: "700", color: CORES.gold },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  rowGap6: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowGap8: { flexDirection: "row", alignItems: "center", gap: 8 },
  center: { alignItems: "center" },
  alignEnd: { alignItems: "flex-end" },
  boldWhite: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },
  boldWhiteSmall: { fontSize: 12.5, fontWeight: "600", color: CORES.textPrimary },
  secondarySmall: { fontSize: 12.5, lineHeight: 18, color: CORES.textSecondary },
  mutedSmall: { fontSize: 11.5, color: CORES.textMuted },
  monoGold: { fontSize: 10, fontWeight: "700", color: CORES.gold },
  monoGoldSmall: { fontSize: 11, fontWeight: "700", color: CORES.gold },
  monoAzure: { fontSize: 11.5, fontWeight: "700", color: CORES.azure },
  monoPrimary: { fontSize: 12, fontWeight: "700", color: CORES.textPrimary },
  monoSecondary: { fontSize: 11, color: CORES.textSecondary },
  monoMuted: { fontSize: 11, color: CORES.textMuted },
  monoMutedTiny: { fontSize: 9.5, color: CORES.textMuted },
  monoWarning: { fontSize: 11, lineHeight: 16, color: CORES.warning },
  monoCode: { fontSize: 12, lineHeight: 18 },
  pillAzure: {
    backgroundColor: "rgba(56,189,248,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillAzureText: { fontSize: 11, fontWeight: "700", color: CORES.azure },
  pillGold: {
    backgroundColor: "rgba(224,180,90,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillGoldText: { fontSize: 11, fontWeight: "700", color: CORES.gold },
  pillSuccess: {
    backgroundColor: "rgba(52,211,153,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillSuccessText: { fontSize: 11, fontWeight: "700", color: CORES.success },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#0A121D",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: CORES.border,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#FFFFFF" },
  modalCloseBtn: { alignSelf: "flex-end", paddingVertical: 8, paddingHorizontal: 12 },
});
