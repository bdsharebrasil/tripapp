import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Icon, Toque } from "@/src/components/ui";

type PernaAtual = {
  origem?: string | null;
  destino?: string | null;
  horario_dep?: string | null;
  horario_pouso?: string | null;
  horario_corte?: string | null;
};

export type VooAgendado = {
  id: string;
  numero_voo?: string;
  origem?: string;
  destino?: string;
  origem_cidade?: string;
  destino_cidade?: string;
  data_agendada?: string;
  horario_previsto_agendamento?: string;
  horario_previsto_pouso?: string | null;
  duracao?: string | number;
  duracao_minutos?: string | number;
  tempo_voo?: string | number;
  matricula_registro?: string;
  modelo?: string;
  aeronave_modelo?: string;
  status?: string;
  status_voo?: string;
  situacao_voo?: string;
  situacao?: string;
  concluido?: boolean;
  finalizado?: boolean;
  concluido_em?: string | null;
  finalizado_em?: string | null;
  encerrado_em?: string | null;
  numero_passageiros?: number | null;
  piloto_id?: string | null;
  copiloto_id?: string | null;
  piloto_nome?: string | null;
  copiloto_nome?: string | null;
  socio_nome?: string | null;
  cliente_razao_social?: string | null;
  perna_atual_origem?: string | null;
  perna_atual_destino?: string | null;
  perna_atual_horario_dep?: string | null;
  perna_atual_horario_pouso?: string | null;
  perna_atual_horario_corte?: string | null;
  perna_atual?: PernaAtual | null;
  url_imagem?: string | null;
  aeronave_url_imagem?: string | null;
  foto_aeronave?: string | null;
  aeronave_foto_url?: string | null;
  imagem_aeronave?: string | null;
  aeronave?: {
    matricula?: string;
    modelo?: string;
    url_imagem?: string | null;
    image_url?: string | null;
    foto_url?: string | null;
    imagem_url?: string | null;
  } | null;
};

const norm = (v?: string) =>
  (v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

const ativos = new Set([
  "EM_SOLO",
  "EM_ROTA",
  "EM_VOO",
  "DECOLADO",
  "ACIONADO",
  "POUSADO",
  "EM_OPERACAO",
  "JORNADA_ENCERRADA",
]);
const encerrados = new Set([
  "ENCERRADO",
  "ENCERRADA",
  "CONCLUIDO",
  "CONCLUIDA",
  "FINALIZADO",
  "FINALIZADA",
  "CLOSED",
  "CANCELADO",
  "CANCELADA",
  "RECUSADO",
  "RECUSADA",
  "REJEITADO",
  "REJEITADA",
  "REPROVADO",
  "REPROVADA",
]);
const previstos = new Set([
  "APROVADO",
  "APROVADA",
  "CONFIRMADO",
  "CONFIRMADA",
  "ESCALADO",
  "ESCALADA",
  "PROGRAMADO",
  "PROGRAMADA",
  "AGENDADO",
  "AGENDADA",
  "PENDENTE",
  "A_APROVAR",
  "AGUARDANDO_APROVACAO",
]);
const labels: Record<string, string> = {
  APROVADA: "Confirmado",
  APROVADO: "Confirmado",
  CONFIRMADA: "Confirmado",
  CONFIRMADO: "Confirmado",
  EM_ROTA: "Em voo",
  EM_VOO: "Em voo",
  DECOLADO: "Em voo",
  EM_SOLO: "Em solo",
  POUSADO: "Em solo",
  ENCERRADO: "Concluído",
  ENCERRADA: "Concluído",
  CONCLUIDO: "Concluído",
  CONCLUIDA: "Concluído",
  FINALIZADO: "Concluído",
  FINALIZADA: "Concluído",
  CANCELADO: "Cancelado",
  CANCELADA: "Cancelado",
  PENDENTE: "Pendente",
};

const hora = (v?: string | null) =>
  v ? String(v).match(/(\d{2}:\d{2})/)?.[1] || "" : "";

const formatarData = (v?: string) => {
  const data = String(v || "").slice(0, 10);
  const match = data.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : "A definir";
};

const formatarDuracao = (v?: string | number | null) => {
  if (v == null || v === "") return "";
  const numeric = typeof v === "number" ? v : /^\d+(?:\.\d+)?$/.test(v) ? Number(v) : NaN;
  if (Number.isFinite(numeric) && numeric > 0) {
    const minutos = Math.round(numeric);
    const horas = Math.floor(minutos / 60);
    const resto = minutos % 60;
    return horas ? `${horas}h${resto ? ` ${resto}m` : ""}` : `${resto} min`;
  }
  return String(v).trim();
};

const iniciais = (nome?: string | null) =>
  String(nome || "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0]?.toLocaleUpperCase("pt-BR") || "")
    .join("") || "—";

function Tripulante({ nome, funcao }: { nome?: string | null; funcao: string }) {
  return (
    <View style={s.crewMember}>
      <View style={s.avatar}>
        <Text style={s.avatarText}>{iniciais(nome)}</Text>
      </View>
      <View style={s.crewText}>
        <Text numberOfLines={1} style={s.crewName}>
          {nome || `${funcao} a definir`}
        </Text>
        {!!nome && <Text style={s.crewRole}>{funcao}</Text>}
      </View>
    </View>
  );
}

export const dataVoo = (v: VooAgendado) => (v.data_agendada || "").slice(0, 10);

export const vooEncerrado = (v: VooAgendado) =>
  encerrados.has(norm(v.status));

export function selecionarAgendamentos<T extends VooAgendado>(
  voos: readonly T[],
  hoje: string,
): T[] {
  return voos
    .filter(
      (v) =>
        ativos.has(norm(v.status)) ||
        (dataVoo(v) >= hoje && previstos.has(norm(v.status))),
    )
    .sort(
      (a, b) =>
        Number(ativos.has(norm(b.status))) - Number(ativos.has(norm(a.status))) ||
        (dataVoo(a) + " " + hora(a.horario_previsto_agendamento)).localeCompare(
          dataVoo(b) + " " + hora(b.horario_previsto_agendamento),
        ),
    );
}

export function CardAgendamento({
  voo,
  onPress,
  detalhado = false,
}: {
  voo: VooAgendado;
  onPress: () => void;
  detalhado?: boolean;
}) {
  const status = norm(voo.status_voo || voo.situacao_voo || voo.situacao || voo.status);
  const statusLabel =
    labels[status] || (status ? status.replace(/_/g, " ") : "Agendado");
  const statusColor = ativos.has(status) ? "#64DCAA" : "#A8D3FF";
  const registration =
    voo.matricula_registro || voo.aeronave?.matricula || "A definir";
  if (!detalhado) {
    return (
      <LinearGradient colors={["#14365B", "#0B203A", "#07182D"]} style={s.summaryCard}>
        <View style={s.summaryRow}>
          <View style={s.summaryIcon}>
            <Icon name="airplane" size={21} color="#CDE8FF" />
          </View>
          <View style={s.summaryIdentity}>
            <Text style={s.summaryLabel}>
              {ativos.has(status) ? "VOO EM OPERAÇÃO" : "PRÓXIMO AGENDAMENTO"}
            </Text>
            <Text numberOfLines={1} style={s.summaryTitle}>
              {voo.numero_voo ? `Voo ${voo.numero_voo}` : "Voo programado"} · {registration}
            </Text>
          </View>
          <View style={s.summaryBadge}>
            <Text style={[s.summaryBadgeText, { color: statusColor }]}>
              {statusLabel}
            </Text>
          </View>
        </View>
        <View style={s.summaryRoute}>
          <View style={s.summaryAirport}>
            <Text style={s.summaryCode}>{voo.origem || "—"}</Text>
            <Text numberOfLines={1} style={s.summaryLabel}>{voo.origem_cidade || "Origem"}</Text>
          </View>
          <View style={s.summaryTrack}>
            <View style={s.summaryDot} /><View style={s.summaryLine} />
            <Icon name="airplane" size={19} color="#86C6FF" />
            <View style={s.summaryLine} /><View style={s.summaryDot} />
          </View>
          <View style={[s.summaryAirport, { alignItems: "flex-end" }]}>
            <Text style={s.summaryCode}>{voo.destino || "—"}</Text>
            <Text numberOfLines={1} style={s.summaryLabel}>{voo.destino_cidade || "Destino"}</Text>
          </View>
        </View>
        <View style={s.summaryMeta}>
          <View style={s.summaryValueGroup}>
            <Text style={s.summaryLabel}>DATA</Text>
            <Text style={s.summaryValue}>{formatarData(voo.data_agendada)}</Text>
          </View>
          <View style={s.summaryValueGroup}>
            <Text style={s.summaryLabel}>PREVISTO · UTC</Text>
            <Text style={s.summaryValue}>{hora(voo.horario_previsto_agendamento) || "—"}</Text>
          </View>
          <View style={s.summaryValueGroup}>
            <Text style={s.summaryLabel}>PAX</Text>
            <Text style={s.summaryValue}>{voo.numero_passageiros ?? "—"}</Text>
          </View>
        </View>
        <Toque accessibilityRole="button" onPress={onPress} style={s.summaryButton}>
          <Text style={s.summaryButtonText}>Ver agendamento</Text>
          <Icon name="chevron-right" size={18} color="#FFFFFF" />
        </Toque>
      </LinearGradient>
    );
  }
  const leg = voo.perna_atual;
  const departure = voo.perna_atual_horario_dep || leg?.horario_dep;
  const cutoff = voo.perna_atual_horario_corte || leg?.horario_corte;
  const useCurrentLeg = Boolean(departure && !cutoff);
  const origin = useCurrentLeg
    ? voo.perna_atual_origem || leg?.origem || voo.origem
    : voo.origem;
  const destination = useCurrentLeg
    ? voo.perna_atual_destino || leg?.destino || voo.destino
    : voo.destino;
  const departureTime = hora(
    useCurrentLeg ? departure : voo.horario_previsto_agendamento,
  );
  const arrivalTime = hora(
    useCurrentLeg
      ? voo.perna_atual_horario_pouso || leg?.horario_pouso
      : voo.horario_previsto_pouso,
  );
  const duration = formatarDuracao(
    voo.duracao_minutos ?? voo.duracao ?? voo.tempo_voo,
  );
  const titular = voo.socio_nome || voo.cliente_razao_social;
  const crew = [voo.piloto_nome, voo.copiloto_nome].filter(Boolean);

  return (
    <LinearGradient
      colors={["#102E50", "#0A2039", "#07172B"]}
      style={s.card}
    >
      <View style={s.header}>
        <View style={s.planeIcon}>
          <Icon name="airplane" size={20} color="#D9EEFF" />
        </View>
        <View style={s.flightIdentity}>
          <Text numberOfLines={1} style={s.registration}>
            {registration}
          </Text>
          <Text numberOfLines={1} style={s.flightNumber}>
            {voo.numero_voo || "Voo a gerar"}
          </Text>
        </View>
        <View style={s.dateChip}>
          <Text style={s.dateText}>{formatarData(voo.data_agendada)}</Text>
        </View>
      </View>

      <Text numberOfLines={1} style={s.holder}>
        {titular || "Titular não informado"}
      </Text>

      <View style={s.route}>
        <View style={s.airport}>
          <Text numberOfLines={1} style={s.airportCode}>
            {origin || "—"}
          </Text>
          <Text numberOfLines={1} style={s.airportTime}>
            {departureTime ? `${departureTime} UTC` : "Partida a definir"}
          </Text>
        </View>
        <View style={s.routeCenter}>
          <View style={s.routeLine} />
          <View style={s.routePlane}>
            <Icon name="airplane" size={15} color="#A9D8FF" />
          </View>
          <View style={s.routeLine} />
          {!!duration && <Text style={s.duration}>{duration}</Text>}
        </View>
        <View style={[s.airport, s.destination]}>
          <Text numberOfLines={1} style={s.airportCode}>
            {destination || "—"}
          </Text>
          <Text numberOfLines={1} style={s.airportTime}>
            {arrivalTime ? `${arrivalTime} UTC` : "Chegada a definir"}
          </Text>
        </View>
      </View>

      <View style={s.metaRow}>
        <View style={s.statusChip}>
          <View style={[s.statusDot, { backgroundColor: statusColor }]} />
          <Text numberOfLines={1} style={[s.statusText, { color: statusColor }]}>
            {statusLabel}
          </Text>
        </View>
        <Text numberOfLines={1} style={s.holderLabel}>
          {voo.numero_passageiros != null
            ? `${voo.numero_passageiros} passageiros`
            : "Agenda de voo"}
        </Text>
      </View>

      <View style={s.separator} />
      <View style={s.crewHeading}>
        <Text style={s.crewCaption}>TRIPULAÇÃO</Text>
        {crew.length === 0 && <Text style={s.crewPending}>A definir</Text>}
      </View>
      <View style={s.crewRow}>
        <Tripulante nome={voo.piloto_nome} funcao="Piloto" />
        <Tripulante nome={voo.copiloto_nome} funcao="Copiloto" />
      </View>

      <Toque
        accessibilityRole="button"
        accessibilityLabel={`Abrir voo ${voo.numero_voo || registration}`}
        onPress={onPress}
        style={s.button}
      >
        <Text style={s.buttonText}>Ver detalhes do voo</Text>
        <Icon name="chevron-right" size={17} color="#FFFFFF" />
      </Toque>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  summaryCard: {
    borderRadius: 23,
    borderWidth: 1,
    borderColor: "#294D72",
    padding: 16,
    gap: 17,
    marginBottom: 14,
    overflow: "hidden",
  },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  summaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#245281",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryIdentity: { flex: 1, minWidth: 0 },
  summaryLabel: { color: "#ABC4DF", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  summaryTitle: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 3 },
  summaryBadge: { maxWidth: "32%", borderRadius: 12, paddingHorizontal: 8, paddingVertical: 6, backgroundColor: "#FFFFFF10" },
  summaryBadgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold", textAlign: "center" },
  summaryRoute: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryAirport: { flex: 1, minWidth: 0 },
  summaryCode: { color: "#FFFFFF", fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -1 },
  summaryTrack: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  summaryDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#86C6FF" },
  summaryLine: { flex: 1, height: 1, backgroundColor: "#527BA5" },
  summaryMeta: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  summaryValueGroup: { flex: 1, minWidth: 0 },
  summaryValue: { color: "#FFFFFF", fontSize: 15, fontFamily: "Inter_700Bold", marginTop: 4, fontVariant: ["tabular-nums"] },
  summaryButton: { minHeight: 45, backgroundColor: "#215B96", borderRadius: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  summaryButtonText: { color: "#FFFFFF", fontSize: 13, fontFamily: "Inter_700Bold" },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#294D72",
    padding: 15,
    gap: 13,
    marginBottom: 14,
    overflow: "hidden",
  },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  planeIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#245281",
    alignItems: "center",
    justifyContent: "center",
  },
  flightIdentity: { flex: 1, minWidth: 0 },
  registration: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  flightNumber: {
    color: "#83C8FF",
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    marginTop: 2,
  },
  dateChip: {
    maxWidth: 100,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 7,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  dateText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  holder: {
    color: "#D5E5F5",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginTop: -3,
  },
  route: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 2 },
  airport: { flex: 1, minWidth: 0 },
  destination: { alignItems: "flex-end" },
  airportCode: {
    color: "#FFFFFF",
    fontSize: 25,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.6,
  },
  airportTime: {
    color: "#A9C0D8",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    marginTop: 3,
  },
  routeCenter: {
    flex: 1,
    minWidth: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  routeLine: { flex: 1, height: 1, backgroundColor: "#4D7193" },
  routePlane: {
    width: 25,
    height: 25,
    borderRadius: 13,
    backgroundColor: "#183C60",
    alignItems: "center",
    justifyContent: "center",
  },
  duration: {
    position: "absolute",
    top: 27,
    color: "#91AFCB",
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 2,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  holderLabel: {
    flexShrink: 1,
    color: "#A9C0D8",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
  separator: { height: 1, backgroundColor: "rgba(151,190,226,0.2)" },
  crewHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: -6,
  },
  crewCaption: {
    color: "#A9C0D8",
    fontSize: 9,
    letterSpacing: 0.9,
    fontFamily: "Inter_700Bold",
  },
  crewPending: {
    color: "#8199B2",
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
  crewRow: { flexDirection: "row", gap: 12 },
  crewMember: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 7 },
  avatar: {
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: "#21496D",
    borderWidth: 1,
    borderColor: "#6CA6D7",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#E2F3FF", fontSize: 9, fontFamily: "Inter_700Bold" },
  crewText: { flex: 1, minWidth: 0 },
  crewName: { color: "#FFFFFF", fontSize: 10, fontFamily: "Inter_600SemiBold" },
  crewRole: { color: "#8DA9C4", fontSize: 9, marginTop: 1 },
  button: {
    minHeight: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: "#215B96",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 1,
  },
  buttonText: { color: "#FFFFFF", fontSize: 12, fontFamily: "Inter_700Bold" },
});
