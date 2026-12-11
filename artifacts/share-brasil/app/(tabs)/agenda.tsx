import { useLocalSearchParams, useFocusEffect, useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  Cabecalho,
  Vazio,
  Icon,
  Toque,
  type Icone,
} from "@/src/components/ui";
import { FotoAeronave } from "@/src/components/FotoAeronave";
import { apiFetch } from "@/src/lib/api";
import { obterImagemAeronave } from "@/src/lib/aeronave-imagem";
import { abrirBriefingPdf } from "@/src/lib/briefing-pdf";

type Flight = {
  id: string;
  numero_voo?: string;
  origem?: string;
  destino?: string;
  origem_cidade?: string;
  destino_cidade?: string;
  data_agendada?: string;
  horario_previsto_agendamento?: string;
  duracao?: string | number;
  duracao_minutos?: number | string;
  tempo_voo?: string | number;
  matricula_registro?: string;
  modelo?: string;
  status?: string;
  solicitacao_id?: string;
  numero_passageiros?: number | null;
  aeronave_id?: string | null;
  cliente_id?: string;
  socio_id?: string;
  url_imagem?: string | null;
  aeronave_url_imagem?: string | null;
  foto_aeronave?: string | null;
  aeronave_foto_url?: string | null;
  imagem_aeronave?: string | null;
  aeronave?: {
    url_imagem?: string | null;
    image_url?: string | null;
    foto_url?: string | null;
    imagem_url?: string | null;
  } | null;
};

type Leg = {
  id: string;
  numero: number;
  origem: string;
  destino: string;
  horario_ac?: string | null;
  horario_dep?: string | null;
  horario_pouso?: string | null;
  horario_corte?: string | null;
  lancamento_diario_id?: string | null;
  diario_confirmado?: number;
  diario_assinado_pic?: string | null;
  diario_fechado?: number;
};

type Journey = {
  id: string;
  status: string;
  pernas: Leg[];
  funcao_tripulante?: string;
};

type Detail = {
  voo: Flight & {
    mensagem?: string | null;
    cliente_razao_social?: string | null;
    piloto_nome?: string | null;
    copiloto_nome?: string | null;
  };
  jornadas: Journey[];
  hospedagens: Record<string, unknown>[];
};

const CORES = {
  fundo: "#051428",
  card: "#0B2442",
  cardDestaque: "#10325B",
  cardBorda: "rgba(120, 185, 255, 0.16)",
  cardDestaqueBorda: "rgba(77, 166, 255, 0.42)",
  pillBg: "#081C34",
  destaque: "#168EFF",
  ciano: "#4FD1FF",
  cianoEscuro: "#05203B",
  cianoSuave: "rgba(79, 209, 255, 0.14)",
  verde: "#34D399",
  verdeSuave: "rgba(52, 211, 153, 0.15)",
  muted: "#7D93B0",
  textoSecundario: "#B4C7DF",
};

const MESES_CURTOS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const FILTERS = [
  ["todos", "Todos"],
  ["aprovar", "A aprovar"],
  ["aprovados", "Aprovados"],
  ["historico", "Histórico"],
] as const;

const hhmm = (v?: string | null) =>
  v ? String(v).match(/(\d{2}:\d{2})/)?.[1] || "" : "";

const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDateFull = (v?: string) =>
  v ? v.slice(0, 10).split("-").reverse().join("/") : "—";

const formatDateEmphasis = (v?: string) => {
  const [year, month, day] = String(v || "")
    .slice(0, 10)
    .split("-");
  const monthLabel = MESES_CURTOS[Number(month) - 1];
  return year && day && monthLabel
    ? `${day} ${monthLabel.toUpperCase()} ${year}`
    : "A definir";
};

const aircraftImageOf = (voo: Flight) => obterImagemAeronave(voo);

const dateKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");

function DiaAgenda({
  data,
  selecionado,
  temVoo,
  onPress,
}: {
  data: string;
  selecionado: boolean;
  temVoo: boolean;
  onPress: () => void;
}) {
  const escala = useSharedValue(selecionado ? 1.04 : 1);
  const estiloAnimado = useAnimatedStyle(() => ({
    transform: [{ scale: escala.value }],
  }));
  const dataLocal = new Date(`${data}T12:00:00`);
  const dia = dataLocal
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "")
    .toUpperCase();

  useEffect(() => {
    escala.value = withSpring(selecionado ? 1.04 : 1, {
      damping: 16,
      stiffness: 220,
    });
  }, [escala, selecionado]);

  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={dataLocal.toLocaleDateString("pt-BR", {
        dateStyle: "full",
      })}
      accessibilityState={{ selected: selecionado }}
      haptico="selecao"
      onPress={onPress}
      style={s.dayPillTouch}
    >
      <Animated.View
        style={[s.dayPill, selecionado && s.dayPillSelected, estiloAnimado]}
      >
        <Text style={[s.dayNumber, selecionado && s.dayTextSelected]}>
          {Number(data.slice(-2))}
        </Text>
        <Text style={[s.dayName, selecionado && s.dayTextSelected]}>{dia}</Text>
        <View
          style={[
            s.dayDot,
            temVoo && s.dayDotVisible,
            selecionado && temVoo && s.dayDotSelected,
          ]}
        />
      </Animated.View>
    </Toque>
  );
}

const flightDurationMinutes = (voo: Flight) => {
  const minutes = Number(voo.duracao_minutos);
  if (Number.isFinite(minutes) && minutes > 0) return Math.round(minutes);

  const raw = voo.tempo_voo ?? voo.duracao;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw * 60) : 0;
  }
  if (typeof raw !== "string") return 0;

  const value = raw.trim().toLowerCase().replace(",", ".");
  const clock = value.match(/^(\d+):([0-5]\d)(?::[0-5]\d)?$/);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);

  const hoursAndMinutes = value.match(
    /^(\d+(?:\.\d+)?)\s*h(?:oras?)?\s*(\d+)?\s*m?(?:in(?:utos?)?)?$/,
  );
  if (hoursAndMinutes) {
    return (
      Math.round(Number(hoursAndMinutes[1]) * 60) +
      Number(hoursAndMinutes[2] || 0)
    );
  }

  const decimalHours = value.match(/^(\d+(?:\.\d+)?)\s*(?:h|horas?)?$/);
  return decimalHours ? Math.round(Number(decimalHours[1]) * 60) : 0;
};

const normalizeStatus = (status?: string) =>
  String(status || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

const isClosedStatus = (status?: string) =>
  [
    "ENCERRADO",
    "ENCERRADA",
    "CONCLUIDO",
    "CONCLUIDA",
    "FINALIZADO",
    "FINALIZADA",
    "CLOSED",
  ].includes(normalizeStatus(status));

const STATUS_APROVAR = new Set([
  "PENDENTE",
  "A_APROVAR",
  "AGUARDANDO_APROVACAO",
]);

const STATUS_APROVADOS = new Set([
  "APROVADA",
  "APROVADO",
  "CONFIRMADA",
  "CONFIRMADO",
]);

function getStatusBadge(status?: string) {
  const norm = normalizeStatus(status);
  if (isClosedStatus(status)) {
    return {
      label: "Concluído",
      bg: "rgba(125, 147, 176, 0.16)",
      color: CORES.textoSecundario,
    };
  }
  if (["EM_ROTA", "EM_VOO", "DECOLADO"].includes(norm)) {
    return {
      label: "Em voo",
      bg: CORES.verdeSuave,
      color: CORES.verde,
    };
  }
  if (["EM_SOLO", "ACIONADO", "POUSADO"].includes(norm)) {
    return {
      label: norm === "ACIONADO" ? "Acionado" : "Em solo",
      bg: CORES.verdeSuave,
      color: CORES.verde,
    };
  }
  if (STATUS_APROVAR.has(norm)) {
    return {
      label: "A aprovar",
      bg: CORES.cianoSuave,
      color: CORES.ciano,
    };
  }
  if (STATUS_APROVADOS.has(norm)) {
    return {
      label: "Confirmado",
      bg: CORES.verdeSuave,
      color: CORES.verde,
    };
  }
  return {
    label: status || "Agendado",
    bg: "rgba(125, 147, 176, 0.16)",
    color: CORES.textoSecundario,
  };
}

function CardVooItem({
  voo,
  onPress,
  isNextFlight = false,
}: {
  voo: Flight;
  onPress?: () => void;
  isNextFlight?: boolean;
}) {
  const badge = getStatusBadge(voo.status);
  const horaZ = hhmm(voo.horario_previsto_agendamento);

  const content = (
    <View style={[s.scheduledFlightCard, isNextFlight && s.scheduledFlightNext]}>
      <View style={s.scheduledFlightIcon}>
        <Icon name="airplane" size={19} color={CORES.ciano} />
      </View>
      <View style={s.scheduledFlightDivider} />
      <View style={s.scheduledFlightInfo}>
        <Text numberOfLines={1} style={s.scheduledFlightRoute}>
          {horaZ ? `${horaZ} — ` : ""}
          {voo.origem || "----"} → {voo.destino || "----"}
        </Text>
        <View style={s.scheduledFlightMeta}>
          <Text numberOfLines={1} style={s.scheduledFlightRegistration}>
            {voo.matricula_registro || voo.modelo || voo.numero_voo || "Aeronave"}
          </Text>
          <View style={s.scheduledFlightDot} />
          <View style={[s.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[s.statusBadgeText, { color: badge.color }]}>
              {isNextFlight ? "Próximo" : badge.label}
            </Text>
          </View>
        </View>
      </View>
      <View style={s.scheduledFlightArrow}>
        <Icon name="chevron-right" size={17} color={CORES.textoSecundario} />
      </View>
    </View>
  );

  if (!onPress) return content;
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={`Detalhes do voo ${voo.numero_voo || voo.origem || ""}`}
      onPress={onPress}
      style={s.flightRowTouch}
    >
      {content}
    </Toque>
  );
}

function CardVooDetalhe({
  voo,
  imagemAeronave,
}: {
  voo: Flight;
  imagemAeronave?: string | null;
}) {
  const badge = getStatusBadge(voo.status);
  const hora = hhmm(voo.horario_previsto_agendamento);
  const photo = imagemAeronave?.trim() || obterImagemAeronave(voo);

  return (
    <View style={s.detailFlightCard}>
      <View style={s.detailCover}>
        <FotoAeronave
          uri={photo}
          style={s.detailCoverImage}
          accessibilityLabel={`Foto da aeronave ${voo.matricula_registro || ""}`}
        />
        <View style={s.detailCoverShade}>
          <View style={s.detailCoverTop}>
            <Text numberOfLines={1} style={s.detailCoverFlight}>
              Voo {voo.numero_voo || "—"}
            </Text>
            <Text numberOfLines={1} style={s.detailCoverRegistration}>
              {voo.matricula_registro || "—"}
            </Text>
          </View>
          <View style={[s.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[s.statusBadgeText, { color: badge.color }]}>
              {badge.label}
            </Text>
          </View>
        </View>
      </View>

      <View style={s.detailRouteRow}>
        <View style={s.detailAirport}>
          <Text style={s.detailAirportCode}>{voo.origem || "—"}</Text>
          <Text numberOfLines={1} style={s.detailAirportCity}>
            {voo.origem_cidade || "Origem"}
          </Text>
        </View>

        <View style={s.detailRouteCenter}>
          <View style={s.routeLineWrap}>
            <View style={s.routeDot} />
            <View style={s.dashedLine} />
            <View style={s.detailPlane}>
              <Icon name="airplane" size={16} color={CORES.ciano} />
            </View>
            <View style={s.dashedLine} />
            <View style={s.routeDot} />
          </View>
        </View>

        <View style={[s.detailAirport, { alignItems: "flex-end" }]}>
          <Text style={s.detailAirportCode}>{voo.destino || "—"}</Text>
          <Text numberOfLines={1} style={s.detailAirportCity}>
            {voo.destino_cidade || "Destino"}
          </Text>
        </View>
      </View>

      <View style={s.detailFlightMeta}>
        <Text style={s.detailFlightTime}>
          {hora ? `${hora} UTC` : "Horário não informado"}
        </Text>
        <Text style={s.detailFlightDate}>
          {formatDateEmphasis(voo.data_agendada)}
        </Text>
      </View>
    </View>
  );
}

export default function AgendaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { vooId } = useLocalSearchParams<{ vooId?: string }>();
  const [filter, setFilter] = useState<
    "todos" | "aprovar" | "aprovados" | "historico"
  >("todos");
  const [filterWidth, setFilterWidth] = useState(0);
  const filterOffset = useSharedValue(0);
  const filterIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: filterOffset.value }],
  }));
  const [detailTab, setDetailTab] = useState<
    "checklist" | "briefing" | "horarios"
  >("checklist");
  const [detailTabWidth, setDetailTabWidth] = useState(0);
  const detailTabOffset = useSharedValue(0);
  const detailTabIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: detailTabOffset.value }],
  }));
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [selectedDate, setSelectedDate] = useState<string | null>(() => today());
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(today().slice(0, 7));
  const [flights, setFlights] = useState<Flight[]>([]);
  const [horasMesPerfil, setHorasMesPerfil] = useState<number | null>(null);
  const [selected, setSelected] = useState<Detail | null>(null);
  const listedSelectedFlight = selected
    ? flights.find((flight) => flight.id === selected.voo.id)
    : undefined;
  const imagemAeronave = obterImagemAeronave(listedSelectedFlight);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [openingBriefing, setOpeningBriefing] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{
    journeyId: string;
    leg: Leg;
  } | null>(null);
  const [times, setTimes] = useState({
    horario_ac: "",
    horario_dep: "",
    horario_pouso: "",
    horario_corte: "",
  });

  const loaded = useRef(false);
  const load = useCallback(async () => {
    if (!loaded.current) setLoading(true);
    setError("");
    try {
      const [result, perfil] = await Promise.all([
        apiFetch<{ voos: Flight[] }>("/api/colaborador/meus-voos"),
        apiFetch<{
          horas_voo_minutos?: { mes?: number | null } | null;
        }>("/api/colaborador/perfil").catch(() => null),
      ]);
      setFlights(result.voos || []);
      const minutosMes = perfil?.horas_voo_minutos?.mes;
      setHorasMesPerfil(
        typeof minutosMes === "number" && Number.isFinite(minutosMes)
          ? Math.max(0, Math.round(minutosMes))
          : null,
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível consultar sua agenda.",
      );
    } finally {
      loaded.current = true;
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const openFlight = async (id: string, refresh = false) => {
    if (!refresh) setLoading(true);
    if (!refresh) setDetailTab("checklist");
    setError("");
    try {
      setSelected(
        await apiFetch<Detail>(
          `/api/colaborador/meus-voos/${encodeURIComponent(id)}`,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao consultar voo.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (vooId) void openFlight(vooId);
  }, [vooId]);

  useEffect(() => {
    if (!selected) return;
    const currentImage = aircraftImageOf(selected.voo);
    if (currentImage) return;

    const listedFlight = flights.find(
      (flight) => flight.id === selected.voo.id,
    );
    const listedImage = listedFlight && aircraftImageOf(listedFlight);
    if (!listedImage) return;

    setSelected((current) => {
      if (!current || current.voo.id !== selected.voo.id) return current;
      if (aircraftImageOf(current.voo)) return current;
      return {
        ...current,
        voo: { ...current.voo, url_imagem: listedImage },
      };
    });
  }, [flights, selected]);

  const saveTimes = async () => {
    if (!editing || saving) return;
    const fields = Object.entries(times).filter(([, v]) => v.trim());
    if (!fields.length || fields.some(([, v]) => !/^\d{2}:\d{2}$/.test(v)))
      return Alert.alert("Horários", "Informe horários UTC no formato HH:MM.");
    setSaving(true);
    try {
      const resultado = await apiFetch<{
        diario_bordo?: {
          status: string;
          detalhe?: string;
          lancamento_id?: string;
        };
      }>(
        `/api/interno/jornadas/${encodeURIComponent(editing.journeyId)}/pernas/${encodeURIComponent(editing.leg.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(Object.fromEntries(fields)),
        },
      );
      const id = selected?.voo.id;
      if (id)
        setSelected(
          await apiFetch<Detail>(
            `/api/colaborador/meus-voos/${encodeURIComponent(id)}`,
          ),
        );
      setEditing(null);
      const diario = resultado.diario_bordo;
      const sincronizado =
        diario?.status === "rascunho" || diario?.status === "assinado";
      Alert.alert(
        sincronizado ? "Horários e Diário atualizados" : "Horários salvos",
        sincronizado
          ? "Os horários foram gravados no Worker e vinculados ao Diário de Bordo da aeronave. O lançamento permanece em rascunho até a assinatura do CMTE."
          : `Horários gravados. ${diario?.detalhe || "O Diário será criado após registrar o AC."}`,
        sincronizado && id
          ? [
              { text: "Continuar na Agenda" },
              {
                text: "Abrir Diário",
                onPress: () =>
                  router.push({
                    pathname: "/diario-bordo",
                    params: { vooId: id },
                  }),
              },
            ]
          : [{ text: "OK" }],
      );
    } catch (e) {
      Alert.alert(
        "Não foi possível salvar",
        e instanceof Error ? e.message : "Verifique sua conexão e permissões.",
      );
    } finally {
      setSaving(false);
    }
  };

  const openBriefing = async (voo: Flight) => {
    if (openingBriefing) return;
    setOpeningBriefing(true);
    try {
      const snapshot = await apiFetch<{ versao: number }>(
        `/api/interno/agendamento/${encodeURIComponent(voo.id)}/preparacao`,
      );
      await abrirBriefingPdf(voo.id, snapshot.versao, voo.numero_voo || "");
    } catch (err) {
      Alert.alert(
        "Briefing indisponível",
        err instanceof Error ? err.message : "Não foi possível abrir o PDF.",
      );
    } finally {
      setOpeningBriefing(false);
    }
  };

  const action = (label: string, icon: Icone, onPress: () => void) => (
    <Toque accessibilityRole="button" onPress={onPress} style={s.action}>
      <Icon name={icon} size={19} color={CORES.ciano} />
      <Text style={s.actionText}>{label}</Text>
      <Icon name="chevron-right" size={16} color={CORES.muted} />
    </Toque>
  );

  const horasMesFormatada = useMemo(() => {
    if (horasMesPerfil != null) {
      const h = Math.floor(horasMesPerfil / 60);
      const m = horasMesPerfil % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    const mesAtual = today().slice(0, 7);
    const totalMin = flights.reduce((acc, f) => {
      if (!String(f.data_agendada || "").startsWith(mesAtual)) return acc;
      return acc + flightDurationMinutes(f);
    }, 0);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }, [flights, horasMesPerfil]);

  const pendentesCount = useMemo(
    () =>
      flights.filter((f) => STATUS_APROVAR.has(normalizeStatus(f.status)))
        .length,
    [flights],
  );

  const detail = selected;

  const visible = flights
    .filter((f) => {
      const flightDate = String(f.data_agendada || "").slice(0, 10);
      const status = normalizeStatus(f.status);
      if (selectedDate && flightDate !== selectedDate) return false;
      if (filter === "aprovar") return STATUS_APROVAR.has(status);
      if (filter === "aprovados") return STATUS_APROVADOS.has(status);
      if (filter === "historico")
        return Boolean(flightDate) && flightDate < today();
      return !isClosedStatus(f.status);
    })
    .filter((f) => {
      if (!searchText.trim()) return true;
      const query = searchText.trim().toLowerCase();
      return [
        f.numero_voo,
        f.origem,
        f.destino,
        f.origem_cidade,
        f.destino_cidade,
        f.matricula_registro,
        f.modelo,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    })
    .sort((a, b) =>
      filter === "historico"
        ? String(b.data_agendada).localeCompare(String(a.data_agendada))
        : String(a.data_agendada).localeCompare(String(b.data_agendada)),
    );

  const nextFlightId =
    filter === "historico"
      ? null
      : visible.find(
          (flight) =>
            String(flight.data_agendada || "").slice(0, 10) >= today() &&
            !isClosedStatus(flight.status),
        )?.id;

  const upcomingFlights = flights
    .filter(
      (flight) =>
        String(flight.data_agendada || "").slice(0, 10) >= today() &&
        !isClosedStatus(flight.status),
    )
    .sort((a, b) =>
      `${a.data_agendada || ""} ${hhmm(a.horario_previsto_agendamento)}`.localeCompare(
        `${b.data_agendada || ""} ${hhmm(b.horario_previsto_agendamento)}`,
      ),
    );

  const nextFlight = upcomingFlights[0];
  const resumoDia = selectedDate || today();
  const voosDoDia = flights
    .filter((flight) => flight.data_agendada?.slice(0, 10) === resumoDia)
    .sort((a, b) =>
      hhmm(a.horario_previsto_agendamento).localeCompare(
        hhmm(b.horario_previsto_agendamento),
      ),
    );

  const minutosDoDia = voosDoDia.reduce(
    (total, flight) => total + flightDurationMinutes(flight),
    0,
  );

  const horasDoDia =
    minutosDoDia > 0
      ? `${Math.floor(minutosDoDia / 60)}h${minutosDoDia % 60 ? ` ${minutosDoDia % 60}m` : ""}`
      : "—";

  const monthDate = new Date(`${calendarMonth}-01T12:00:00`);
  const monthDayCount = new Date(
    monthDate.getFullYear(),
    monthDate.getMonth() + 1,
    0,
  ).getDate();
  const monthOffset = (monthDate.getDay() + 6) % 7;
  const monthCells: (string | null)[] = [
    ...Array.from({ length: monthOffset }, () => null),
    ...Array.from({ length: monthDayCount }, (_, i) =>
      dateKey(
        new Date(monthDate.getFullYear(), monthDate.getMonth(), i + 1, 12),
      ),
    ),
  ];

  const dateAnchor = new Date(`${selectedDate || today()}T12:00:00`);
  const calendarDays = Array.from({ length: 5 }, (_, index) =>
    dateKey(
      new Date(
        dateAnchor.getFullYear(),
        dateAnchor.getMonth(),
        dateAnchor.getDate() + index - 2,
        12,
      ),
    ),
  );

  const filterIndex = FILTERS.findIndex(([id]) => id === filter);
  const filterSegmentWidth = Math.max(0, (filterWidth - 10) / FILTERS.length);

  const detailTabOptions = [
    ["checklist", "Checklist"],
    ["briefing", "Briefing"],
    ["horarios", "Horários"],
  ] as const;
  const detailTabIndex = detailTabOptions.findIndex(([id]) => id === detailTab);
  const detailTabSegmentWidth = Math.max(0, (detailTabWidth - 10) / 3);

  useEffect(() => {
    if (filterSegmentWidth > 0)
      filterOffset.value = withSpring(filterIndex * filterSegmentWidth, {
        damping: 18,
        stiffness: 220,
      });
  }, [filterIndex, filterOffset, filterSegmentWidth]);

  useEffect(() => {
    if (detailTabSegmentWidth > 0)
      detailTabOffset.value = withSpring(
        detailTabIndex * detailTabSegmentWidth,
        { damping: 18, stiffness: 220 },
      );
  }, [detailTabIndex, detailTabOffset, detailTabSegmentWidth]);

  return (
    <SafeAreaView edges={["top"]} style={s.root}>
      {detail ? (
        <Cabecalho
          titulo="Detalhes do voo"
          apoio="MEUS VOOS"
          voltar={() => setSelected(null)}
          acao={() => void openFlight(detail.voo.id, true)}
        />
      ) : (
        <ImageBackground
          source={require("../../assets/images/ceu-asa.jpg")}
          resizeMode="cover"
          imageStyle={s.heroImage}
          style={s.heroHeader}
        >
          <View style={s.heroShade}>
            <View style={s.header}>
              <View>
                <Text style={s.headerEyebrow}>MEUS VOOS</Text>
                <Text style={s.headerTitle}>AGENDA DE VOOS</Text>
              </View>
              <View style={s.headerActions}>
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel="Criar agendamento"
                  onPress={() => router.push("/criar-agendamento")}
                  style={s.circleBtn}
                >
                  <Icon name="plus" size={20} color="#FFFFFF" />
                </Toque>
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel="Buscar voos"
                  onPress={() => setSearchOpen((open) => !open)}
                  style={[
                    s.circleBtn,
                    searchOpen && { borderColor: CORES.ciano },
                  ]}
                >
                  <Icon
                    name="search"
                    size={19}
                    color={searchOpen ? CORES.ciano : "#FFFFFF"}
                  />
                </Toque>
              </View>
            </View>
          </View>
        </ImageBackground>
      )}

      {error ? (
        <Toque onPress={() => void load()} style={s.error}>
          <Text style={{ color: "#ffb6b6", fontSize: 13 }}>
            {error} · Toque para tentar novamente
          </Text>
        </Toque>
      ) : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={CORES.ciano} />
      ) : (
        <ScrollView
          contentContainerStyle={[
            s.pageContent,
            editing && { paddingBottom: 280 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {!detail ? (
            <>
              {searchOpen && (
                <TextInput
                  value={searchText}
                  onChangeText={setSearchText}
                  placeholder="Buscar voo, aeroporto ou aeronave"
                  placeholderTextColor={CORES.muted}
                  style={s.search}
                  autoFocus
                />
              )}

              {/* Card Resumo do Dia */}
              <View style={s.summaryCard}>
                <View style={s.summaryIcon}>
                  <Icon name="airplane" size={22} color={CORES.ciano} />
                </View>
                <Text style={s.summaryTitle}>Resumo do dia</Text>
                <Text style={s.summarySubtitle}>
                  Agenda operacional · {formatDateFull(resumoDia)}
                </Text>

                <View style={s.summaryRoute}>
                  <View style={s.summaryAirport}>
                    <Text style={s.summaryAirportCode}>
                      {voosDoDia[0]?.origem || "----"}
                    </Text>
                    <Text numberOfLines={1} style={s.summaryAirportCity}>
                      {voosDoDia[0]?.origem_cidade ||
                        (voosDoDia.length ? "Origem" : "Sem voo no dia")}
                    </Text>
                  </View>

                  <View style={s.summaryRouteLine}>
                    <View style={s.routeDot} />
                    <View style={s.dashedLine} />
                    <Icon name="airplane" size={16} color={CORES.destaque} />
                    <View style={s.dashedLine} />
                    <View style={s.routeDot} />
                  </View>

                  <View style={[s.summaryAirport, { alignItems: "flex-end" }]}>
                    <Text style={s.summaryAirportCode}>
                      {voosDoDia[0]?.destino || "----"}
                    </Text>
                    <Text numberOfLines={1} style={s.summaryAirportCity}>
                      {voosDoDia[0]?.destino_cidade ||
                        (voosDoDia.length ? "Destino" : "Sem voo no dia")}
                    </Text>
                  </View>
                </View>

                <View style={s.summaryDivider} />

                <View style={s.summaryStats}>
                  <View style={s.summaryStat}>
                    <Icon name="calendar" size={20} color={CORES.destaque} />
                    <Text style={s.summaryStatValue}>{voosDoDia.length}</Text>
                    <Text style={s.summaryStatLabel}>VOOS PROGRAMADOS</Text>
                  </View>
                  <View style={s.summaryStatDivider} />
                  <View style={s.summaryStat}>
                    <Icon name="clock" size={20} color={CORES.destaque} />
                    <Text style={s.summaryStatValue}>{horasDoDia}</Text>
                    <Text style={s.summaryStatLabel}>HORAS PROGRAMADAS</Text>
                  </View>
                </View>
              </View>

              {/* Atividades */}
              <Text style={s.sectionHeading}>ATIVIDADES</Text>
              <View style={s.activitiesRow}>
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={`Próximos voos: ${upcomingFlights.length}`}
                  onPress={() => {
                    setFilter("todos");
                    const nextDate = nextFlight?.data_agendada?.slice(0, 10);
                    setSelectedDate(nextDate || null);
                    if (nextDate) setCalendarMonth(nextDate.slice(0, 7));
                  }}
                  style={[s.activityCard, s.activityCardPrimary]}
                >
                  <Icon name="airplane" size={20} color={CORES.ciano} />
                  <Text style={s.activityTitlePrimary}>Próximos voos</Text>
                  <Text style={s.activityValuePrimary}>
                    {upcomingFlights.length}
                  </Text>
                  <Text style={s.activityCaptionPrimary}>VER AGENDA</Text>
                </Toque>

                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={`Voos a aprovar: ${pendentesCount}`}
                  onPress={() => {
                    setFilter("aprovar");
                    setSelectedDate(null);
                  }}
                  style={s.activityCard}
                >
                  <Icon name="users" size={20} color={CORES.ciano} />
                  <Text style={s.activityTitle}>A aprovar</Text>
                  <Text style={s.activityValue}>{pendentesCount}</Text>
                  <Text style={s.activityCaption}>PENDÊNCIAS</Text>
                </Toque>

                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={`Horas no mês: ${horasMesFormatada}`}
                  onPress={() => {
                    setFilter("todos");
                    setSelectedDate(null);
                  }}
                  style={s.activityCard}
                >
                  <Icon name="clock" size={20} color={CORES.ciano} />
                  <Text style={s.activityTitle}>Horas no mês</Text>
                  <Text style={s.activityValue}>{horasMesFormatada}</Text>
                  <Text style={s.activityCaption}>VER VOOS</Text>
                </Toque>
              </View>

              {/* Seletor de Data */}
              <View style={s.datePickerCard}>
                <Text style={s.datePickerTitle}>Selecionar data</Text>
                <Text style={s.datePickerSubtitle}>
                  Escolha o dia para ver a programação de voos
                </Text>

                <View style={s.monthNavigation}>
                  <Toque
                    accessibilityRole="button"
                    accessibilityLabel="Mês anterior"
                    onPress={() => {
                      const anchor = selectedDate || today();
                      const current = new Date(`${anchor}T12:00:00`);
                      const target = new Date(
                        current.getFullYear(),
                        current.getMonth() - 1,
                        1,
                        12,
                      );
                      const day = Math.min(
                        current.getDate(),
                        new Date(
                          target.getFullYear(),
                          target.getMonth() + 1,
                          0,
                        ).getDate(),
                      );
                      const date = dateKey(
                        new Date(
                          target.getFullYear(),
                          target.getMonth(),
                          day,
                          12,
                        ),
                      );
                      setSelectedDate(date);
                      setCalendarMonth(date.slice(0, 7));
                    }}
                    style={s.monthArrow}
                  >
                    <Icon name="chevron-left" size={18} color="#FFFFFF" />
                  </Toque>

                  <Toque
                    accessibilityRole="button"
                    accessibilityLabel="Abrir calendário mensal"
                    onPress={() => {
                      setCalendarMonth((selectedDate || today()).slice(0, 7));
                      setMonthPickerOpen(true);
                    }}
                    style={s.monthHeading}
                  >
                    <Text style={s.monthTitle}>
                      {dateAnchor.toLocaleDateString("pt-BR", {
                        month: "long",
                        year: "numeric",
                      })}
                    </Text>
                    <Icon name="chevron-down" size={14} color="#FFFFFF" />
                  </Toque>

                  <Toque
                    accessibilityRole="button"
                    accessibilityLabel="Próximo mês"
                    onPress={() => {
                      const anchor = selectedDate || today();
                      const current = new Date(`${anchor}T12:00:00`);
                      const target = new Date(
                        current.getFullYear(),
                        current.getMonth() + 1,
                        1,
                        12,
                      );
                      const day = Math.min(
                        current.getDate(),
                        new Date(
                          target.getFullYear(),
                          target.getMonth() + 1,
                          0,
                        ).getDate(),
                      );
                      const date = dateKey(
                        new Date(
                          target.getFullYear(),
                          target.getMonth(),
                          day,
                          12,
                        ),
                      );
                      setSelectedDate(date);
                      setCalendarMonth(date.slice(0, 7));
                    }}
                    style={s.monthArrow}
                  >
                    <Icon name="chevron-right" size={18} color="#FFFFFF" />
                  </Toque>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={s.dayPills}
                >
                  {calendarDays.map((date) => (
                    <DiaAgenda
                      key={date}
                      data={date}
                      selecionado={selectedDate === date}
                      temVoo={flights.some(
                        (flight) => flight.data_agendada?.slice(0, 10) === date,
                      )}
                      onPress={() => {
                        setSelectedDate(date);
                        setCalendarMonth(date.slice(0, 7));
                      }}
                    />
                  ))}
                </ScrollView>

                <Toque
                  accessibilityRole="button"
                  accessibilityLabel="Mostrar voos de todas as datas"
                  onPress={() => setSelectedDate(null)}
                  style={s.showAllDates}
                >
                  <Text style={s.showAllDatesText}>
                    {selectedDate
                      ? "Ver todos os voos"
                      : "Todas as datas selecionadas"}
                  </Text>
                </Toque>
              </View>

              {/* Voos Programados */}
              <View style={s.scheduleHeading}>
                <View style={s.scheduleDot} />
                <Text style={s.scheduleTitle}>VOOS PROGRAMADOS</Text>
                <View style={s.scheduleDot} />
              </View>
              <Text style={s.scheduleDate}>
                {selectedDate ? formatDateFull(selectedDate) : "Todas as datas"}
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={s.filterScroll}
                contentContainerStyle={s.filterBar}
                onLayout={(event) =>
                  setFilterWidth(event.nativeEvent.layout.width)
                }
              >
                <View style={s.filterTrack}>
                  {filterSegmentWidth > 0 && (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        s.filterIndicator,
                        { width: filterSegmentWidth },
                        filterIndicatorStyle,
                      ]}
                    />
                  )}
                  {FILTERS.map(([id, label]) => {
                    const active = filter === id;
                    return (
                      <Toque
                        key={id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        haptico="selecao"
                        onPress={() => {
                          setFilter(id);
                          setSelectedDate(null);
                        }}
                        style={s.filterSegment}
                      >
                        <Text
                          style={[
                            s.filterSegmentText,
                            active && s.filterSegmentTextActive,
                          ]}
                        >
                          {label}
                        </Text>
                      </Toque>
                    );
                  })}
                </View>
              </ScrollView>

              {visible.length ? (
                <Animated.View
                  key={`${filter}-${selectedDate || "all"}`}
                  entering={FadeInDown.duration(240)}
                >
                  {visible.map((f) => (
                    <CardVooItem
                      key={f.id}
                      voo={f}
                      onPress={() => void openFlight(f.id)}
                      isNextFlight={f.id === nextFlightId}
                    />
                  ))}
                </Animated.View>
              ) : (
                <Vazio
                  icone="calendar"
                  titulo="Nenhum voo neste filtro"
                  texto="Altere o filtro ou use a busca para localizar outro voo."
                />
              )}
            </>
          ) : (
            <>
              <View style={{ marginBottom: 14 }}>
                <CardVooDetalhe
                  voo={detail.voo}
                  imagemAeronave={
                    obterImagemAeronave(detail.voo) || imagemAeronave
                  }
                />
              </View>

              {action("Acompanhar voo", "map", () =>
                router.push({
                  pathname: "/acompanhar-voo",
                  params: { vooId: detail.voo.id },
                }),
              )}

              <View
                onLayout={(event) =>
                  setDetailTabWidth(event.nativeEvent.layout.width)
                }
                style={s.detailTabTrack}
              >
                {detailTabSegmentWidth > 0 && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      s.filterIndicator,
                      { width: detailTabSegmentWidth },
                      detailTabIndicatorStyle,
                    ]}
                  />
                )}
                {detailTabOptions.map(([id, label]) => {
                  const active = detailTab === id;
                  return (
                    <Toque
                      key={id}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      haptico="selecao"
                      onPress={() => setDetailTab(id)}
                      style={s.filterSegment}
                    >
                      <Text
                        style={[
                          s.filterSegmentText,
                          active && s.filterSegmentTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </Toque>
                  );
                })}
              </View>

              <Animated.View
                key={detailTab}
                entering={FadeInDown.duration(240)}
                style={s.detailTabContent}
              >
                {detailTab === "checklist" && (
                  <>
                    <Text style={s.section}>PREPARAÇÃO DA AERONAVE</Text>
                    <View style={s.panel}>
                      <Text style={s.rowTitle}>Checklist pré-voo</Text>
                      <Text style={[s.secondary, { marginTop: 4 }]}>
                        Confira a aeronave e a tripulação antes da operação.
                      </Text>
                    </View>
                    {action("Abrir checklist", "check-square", () =>
                      router.push({
                        pathname: "/preparacao-voo",
                        params: { id: detail.voo.id },
                      }),
                    )}
                  </>
                )}

                {detailTab === "briefing" && (
                  <>
                    <Text style={s.section}>BRIEFING E TRIPULAÇÃO</Text>
                    <View style={s.panel}>
                      <Text style={s.rowTitle}>Informações do briefing</Text>
                      <Text style={[s.secondary, { marginTop: 4 }]}>
                        {detail.voo.mensagem ||
                          "Nenhuma observação operacional cadastrada."}
                      </Text>
                      <Text style={[s.secondary, { marginTop: 4 }]}>
                        Piloto: {detail.voo.piloto_nome || "—"} · Copiloto:{" "}
                        {detail.voo.copiloto_nome || "—"}
                      </Text>
                    </View>
                    {action(
                      openingBriefing
                        ? "Abrindo briefing PDF…"
                        : "Abrir briefing em PDF",
                      "file-text",
                      () => void openBriefing(detail.voo),
                    )}

                    <Text style={s.section}>HOSPEDAGEM DA TRIPULAÇÃO</Text>
                    {detail.hospedagens.length ? (
                      detail.hospedagens.map((h, i) => (
                        <View key={i} style={s.panel}>
                          {Object.entries(h)
                            .filter(
                              ([, value]) =>
                                value != null && typeof value !== "object",
                            )
                            .map(([key, value]) => (
                              <Text key={key} style={s.secondary}>
                                {key.replace(/_/g, " ")}: {String(value)}
                              </Text>
                            ))}
                        </View>
                      ))
                    ) : (
                      <View style={s.panel}>
                        <Text style={s.secondary}>
                          Nenhuma hospedagem vinculada a este voo.
                        </Text>
                      </View>
                    )}

                    <Toque
                      accessibilityRole="button"
                      accessibilityLabel="Criar nova perna nesta solicitação"
                      onPress={() => {
                        const jornada = detail.jornadas[0];
                        const ultimaPerna =
                          jornada?.pernas?.[jornada.pernas.length - 1];
                        router.push({
                          pathname: "/criar-agendamento",
                          params: {
                            vooId: detail.voo.id,
                            solicitacaoId:
                              detail.voo.solicitacao_id || detail.voo.id,
                            jornadaId: jornada?.id || "",
                            aeronaveId: detail.voo.aeronave_id || "",
                            clienteId: detail.voo.cliente_id || "",
                            socioId: detail.voo.socio_id || "",
                            origem:
                              ultimaPerna?.destino || detail.voo.destino || "",
                            destino: "",
                            data:
                              detail.voo.data_agendada?.slice(0, 10) || today(),
                          },
                        });
                      }}
                      style={[
                        s.action,
                        {
                          backgroundColor: CORES.destaque,
                          borderColor: CORES.destaque,
                        },
                      ]}
                    >
                      <Icon name="plus-circle" size={18} color="#fff" />
                      <Text style={[s.actionText, { color: "#FFFFFF" }]}>
                        Nova perna nesta solicitação
                      </Text>
                    </Toque>
                  </>
                )}

                {detailTab === "horarios" && (
                  <>
                    <Text style={s.section}>DIÁRIO DE BORDO</Text>
                    {action("Completar e assinar diário", "book-open", () =>
                      router.push({
                        pathname: "/diario-bordo",
                        params: { vooId: detail.voo.id },
                      }),
                    )}

                    <Text style={s.section}>HORÁRIOS · UTC</Text>
                    {detail.jornadas.length ? (
                      detail.jornadas.map((j) => (
                        <View key={j.id} style={s.panel}>
                          <Text style={s.rowTitle}>Jornada · {j.status}</Text>
                          {(j.pernas || []).map((leg) => (
                            <View key={leg.id} style={s.leg}>
                              <Text style={s.rowTitle}>
                                Perna {leg.numero} · {leg.origem} →{" "}
                                {leg.destino}
                              </Text>
                              <Text style={s.secondary}>
                                AC {hhmm(leg.horario_ac) || "—"} · DEP{" "}
                                {hhmm(leg.horario_dep) || "—"} · POU{" "}
                                {hhmm(leg.horario_pouso) || "—"} · COR{" "}
                                {hhmm(leg.horario_corte) || "—"}
                              </Text>
                              <Text
                                style={[
                                  s.secondary,
                                  {
                                    color:
                                      leg.diario_confirmado ||
                                      leg.diario_assinado_pic
                                        ? CORES.verde
                                        : CORES.ciano,
                                  },
                                ]}
                              >
                                {leg.diario_confirmado ||
                                leg.diario_assinado_pic
                                  ? "DIÁRIO ASSINADO"
                                  : leg.lancamento_diario_id
                                    ? "DIÁRIO EM RASCUNHO"
                                    : "DIÁRIO AGUARDANDO SINCRONIZAÇÃO"}
                              </Text>
                              {!leg.diario_confirmado &&
                              !leg.diario_assinado_pic &&
                              !leg.diario_fechado ? (
                                <Toque
                                  onPress={() => {
                                    setEditing({ journeyId: j.id, leg });
                                    setTimes({
                                      horario_ac: hhmm(leg.horario_ac),
                                      horario_dep: hhmm(leg.horario_dep),
                                      horario_pouso: hhmm(leg.horario_pouso),
                                      horario_corte: hhmm(leg.horario_corte),
                                    });
                                  }}
                                >
                                  <Text style={s.link}>
                                    Registrar / corrigir horários
                                  </Text>
                                </Toque>
                              ) : null}
                            </View>
                          ))}
                        </View>
                      ))
                    ) : (
                      <View style={s.panel}>
                        <Text style={s.secondary}>
                          Nenhuma jornada registrada para este voo.
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </Animated.View>
            </>
          )}
        </ScrollView>
      )}

      <Modal
        transparent
        animationType="fade"
        visible={monthPickerOpen}
        onRequestClose={() => setMonthPickerOpen(false)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.monthSheet}>
            <View style={s.between}>
              <Text style={s.monthSheetTitle}>Escolher data</Text>
              <Toque
                accessibilityRole="button"
                accessibilityLabel="Fechar calendário mensal"
                onPress={() => setMonthPickerOpen(false)}
                hitSlop={10}
              >
                <Icon name="x" size={22} color="#fff" />
              </Toque>
            </View>
            <View style={[s.between, { marginTop: 18 }]}>
              <Toque
                accessibilityLabel="Mês anterior"
                onPress={() => {
                  const prev = new Date(
                    monthDate.getFullYear(),
                    monthDate.getMonth() - 1,
                    1,
                    12,
                  );
                  setCalendarMonth(dateKey(prev).slice(0, 7));
                }}
                style={s.calendarArrow}
              >
                <Icon name="chevron-left" color={CORES.ciano} size={18} />
              </Toque>
              <Text style={s.rowTitle}>
                {monthDate.toLocaleDateString("pt-BR", {
                  month: "long",
                  year: "numeric",
                })}
              </Text>
              <Toque
                accessibilityLabel="Próximo mês"
                onPress={() => {
                  const next = new Date(
                    monthDate.getFullYear(),
                    monthDate.getMonth() + 1,
                    1,
                    12,
                  );
                  setCalendarMonth(dateKey(next).slice(0, 7));
                }}
                style={s.calendarArrow}
              >
                <Icon name="chevron-right" color={CORES.ciano} size={18} />
              </Toque>
            </View>
            <View style={s.monthGrid}>
              {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map(
                (weekday) => (
                  <Text key={weekday} style={s.weekdayLabel}>
                    {weekday}
                  </Text>
                ),
              )}
              {monthCells.map((d, index) => {
                if (!d)
                  return <View key={`blank-${index}`} style={s.monthCell} />;
                const isSelected = selectedDate === d;
                const hasFlight = flights.some(
                  (f) => f.data_agendada?.slice(0, 10) === d,
                );
                return (
                  <Toque
                    key={d}
                    accessibilityRole="button"
                    accessibilityLabel={new Date(
                      d + "T12:00:00",
                    ).toLocaleDateString("pt-BR", { dateStyle: "full" })}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => {
                      setSelectedDate(d);
                      setCalendarMonth(d.slice(0, 7));
                      setMonthPickerOpen(false);
                    }}
                    style={[s.monthCell, isSelected && s.selectedDay]}
                  >
                    <Text
                      style={[
                        s.monthCellText,
                        isSelected && { color: CORES.cianoEscuro },
                      ]}
                    >
                      {Number(d.slice(-2))}
                    </Text>
                    {hasFlight ? (
                      <View
                        style={[
                          s.monthCellDot,
                          isSelected && { backgroundColor: CORES.cianoEscuro },
                        ]}
                      />
                    ) : null}
                  </Toque>
                );
              })}
            </View>
            {selectedDate ? (
              <Toque
                accessibilityRole="button"
                onPress={() => {
                  setSelectedDate(null);
                  setMonthPickerOpen(false);
                }}
                style={s.clearMonthDate}
              >
                <Text style={s.clearDateText}>
                  Remover filtro de data · ver todos os voos
                </Text>
              </Toque>
            ) : null}
          </View>
        </View>
      </Modal>

      {editing && (
        <View style={[s.editor, { bottom: insets.bottom + 12 }]}>
          <View style={s.between}>
            <Text style={s.rowTitle}>
              Horários da perna {editing.leg.numero} · UTC
            </Text>
            <Toque onPress={() => setEditing(null)}>
              <Icon name="x" size={23} color="#fff" />
            </Toque>
          </View>
          <View style={s.timeGrid}>
            {(
              [
                "horario_ac",
                "horario_dep",
                "horario_pouso",
                "horario_corte",
              ] as const
            ).map((key, i) => (
              <View key={key} style={{ width: "47%" }}>
                <Text style={s.secondary}>
                  {["AC", "DEP", "POU", "COR"][i]}
                </Text>
                <TextInput
                  style={s.input}
                  placeholder="HH:MM"
                  placeholderTextColor={CORES.muted}
                  keyboardType="numbers-and-punctuation"
                  value={times[key]}
                  onChangeText={(v) => setTimes((p) => ({ ...p, [key]: v }))}
                />
              </View>
            ))}
          </View>
          <Toque
            disabled={saving}
            onPress={() => void saveTimes()}
            style={s.primary}
          >
            <Text style={s.primaryText}>
              {saving ? "Salvando…" : "Salvar horários"}
            </Text>
          </Toque>
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CORES.fundo,
  },
  heroHeader: {
    minHeight: 122,
    backgroundColor: "#08203E",
  },
  heroImage: {
    opacity: 0.55,
  },
  heroShade: {
    flex: 1,
    minHeight: 122,
    backgroundColor: "rgba(5, 20, 40, 0.68)",
    justifyContent: "flex-end",
    borderBottomWidth: 1,
    borderBottomColor: CORES.cardBorda,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerEyebrow: {
    color: CORES.ciano,
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.5,
  },
  headerTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    alignItems: "center",
    justifyContent: "center",
  },
  pageContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 120,
  },
  search: {
    height: 46,
    borderRadius: 14,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    color: "#FFFFFF",
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  summaryCard: {
    backgroundColor: CORES.cardDestaque,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 16,
    borderWidth: 1,
    borderColor: CORES.cardDestaqueBorda,
  },
  summaryIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(22, 142, 255, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(79, 209, 255, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 19,
  },
  summarySubtitle: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 3,
  },
  summaryRoute: {
    minHeight: 62,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  summaryAirport: {
    flex: 1,
    minWidth: 0,
  },
  summaryAirportCode: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    letterSpacing: 0.4,
  },
  summaryAirportCity: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    marginTop: 2,
  },
  summaryRouteLine: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(180, 199, 223, 0.22)",
    marginTop: 10,
    marginBottom: 14,
  },
  summaryStats: {
    flexDirection: "row",
    alignItems: "center",
  },
  summaryStat: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  summaryStatValue: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 18,
  },
  summaryStatLabel: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_600SemiBold",
    fontSize: 9,
    letterSpacing: 0.5,
    textAlign: "center",
  },
  summaryStatDivider: {
    width: StyleSheet.hairlineWidth,
    height: 42,
    backgroundColor: "rgba(180, 199, 223, 0.22)",
  },
  sectionHeading: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.2,
    marginTop: 20,
    marginBottom: 10,
  },
  activitiesRow: {
    flexDirection: "row",
    gap: 8,
  },
  activityCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 118,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  activityCardPrimary: {
    backgroundColor: CORES.cardDestaque,
    borderColor: CORES.cardDestaqueBorda,
  },
  activityTitle: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    marginTop: 4,
  },
  activityTitlePrimary: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    marginTop: 4,
  },
  activityValue: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 19,
  },
  activityValuePrimary: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  activityCaption: {
    color: CORES.muted,
    fontFamily: "Inter_700Bold",
    fontSize: 8,
    letterSpacing: 0.6,
  },
  activityCaptionPrimary: {
    color: CORES.ciano,
    fontFamily: "Inter_700Bold",
    fontSize: 8,
    letterSpacing: 0.6,
  },
  datePickerCard: {
    marginTop: 18,
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 12,
    borderRadius: 20,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
  },
  datePickerTitle: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  datePickerSubtitle: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    marginTop: 2,
  },
  monthNavigation: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthArrow: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: CORES.pillBg,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
  },
  monthHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  monthTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    textTransform: "capitalize",
  },
  dayPills: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 10,
  },
  dayPillTouch: {
    width: 50,
  },
  dayPill: {
    width: 48,
    minHeight: 62,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: CORES.pillBg,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
  },
  dayPillSelected: {
    backgroundColor: CORES.destaque,
    borderColor: CORES.ciano,
  },
  dayNumber: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 18,
    fontFamily: "Inter_700Bold",
  },
  dayName: {
    color: CORES.textoSecundario,
    fontSize: 9,
    lineHeight: 12,
    fontFamily: "Inter_600SemiBold",
    marginTop: 2,
  },
  dayTextSelected: {
    color: "#FFFFFF",
  },
  dayDot: {
    position: "absolute",
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "transparent",
  },
  dayDotVisible: {
    backgroundColor: CORES.ciano,
  },
  dayDotSelected: {
    backgroundColor: "#FFFFFF",
  },
  showAllDates: {
    alignSelf: "center",
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 2,
  },
  showAllDatesText: {
    color: CORES.ciano,
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
  },
  scheduleHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 22,
    marginBottom: 2,
  },
  scheduleDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: CORES.ciano,
  },
  scheduleTitle: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
  },
  scheduleDate: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    textAlign: "center",
    marginBottom: 12,
  },
  filterScroll: {
    width: "100%",
    height: 48,
    marginBottom: 14,
  },
  filterBar: {
    flexGrow: 1,
  },
  filterTrack: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 5,
    borderRadius: 999,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    overflow: "hidden",
  },
  filterIndicator: {
    position: "absolute",
    left: 5,
    top: 5,
    bottom: 5,
    borderRadius: 999,
    backgroundColor: CORES.destaque,
  },
  filterSegment: {
    flex: 1,
    minWidth: 0,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  filterSegmentText: {
    color: CORES.textoSecundario,
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    textAlign: "center",
  },
  filterSegmentTextActive: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
  },
  flightRowTouch: {
    width: "100%",
    marginBottom: 10,
    borderRadius: 18,
  },
  scheduledFlightCard: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
  },
  scheduledFlightNext: {
    backgroundColor: CORES.cardDestaque,
    borderColor: CORES.cardDestaqueBorda,
  },
  scheduledFlightIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CORES.pillBg,
  },
  scheduledFlightDivider: {
    width: 1,
    height: 36,
    backgroundColor: CORES.cardBorda,
  },
  scheduledFlightInfo: {
    flex: 1,
    minWidth: 0,
  },
  scheduledFlightRoute: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  scheduledFlightMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 5,
  },
  scheduledFlightRegistration: {
    flexShrink: 1,
    color: CORES.textoSecundario,
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  scheduledFlightDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: CORES.muted,
  },
  scheduledFlightArrow: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: CORES.pillBg,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  detailTabTrack: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 8,
    padding: 5,
    borderRadius: 999,
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    overflow: "hidden",
  },
  detailTabContent: {
    gap: 8,
  },
  detailFlightCard: {
    backgroundColor: CORES.card,
    borderColor: CORES.cardBorda,
    borderWidth: 1,
    borderRadius: 22,
    overflow: "hidden",
  },
  detailCover: {
    height: 116,
    overflow: "hidden",
    backgroundColor: CORES.pillBg,
  },
  detailCoverImage: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  detailCoverShade: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(5, 20, 40, 0.48)",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  detailCoverTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  detailCoverFlight: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  detailCoverRegistration: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  detailRouteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 16,
  },
  detailAirport: {
    flex: 1,
    minWidth: 0,
  },
  detailAirportCode: {
    color: "#FFFFFF",
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.4,
  },
  detailAirportCity: {
    color: CORES.muted,
    fontSize: 11,
    marginTop: 2,
  },
  detailRouteCenter: {
    flex: 0.9,
    alignItems: "center",
    justifyContent: "center",
  },
  routeLineWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  routeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: CORES.ciano,
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderBottomWidth: 1,
    borderStyle: "dashed",
    borderColor: "rgba(180, 199, 223, 0.5)",
  },
  detailPlane: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(22, 142, 255, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(79, 209, 255, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  detailFlightMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: CORES.cardBorda,
  },
  detailFlightTime: {
    color: "#FFFFFF",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  detailFlightDate: {
    color: CORES.textoSecundario,
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  section: {
    color: CORES.muted,
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    letterSpacing: 1.4,
    marginTop: 16,
    marginBottom: 8,
  },
  secondary: {
    fontSize: 13,
    color: CORES.textoSecundario,
    lineHeight: 20,
  },
  link: {
    color: CORES.ciano,
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    marginTop: 8,
  },
  rowTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  panel: {
    backgroundColor: CORES.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    padding: 15,
    gap: 4,
    marginBottom: 8,
  },
  action: {
    backgroundColor: CORES.card,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    padding: 15,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionText: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    flex: 1,
  },
  leg: {
    borderTopWidth: 1,
    borderTopColor: CORES.cardBorda,
    marginTop: 12,
    paddingTop: 12,
    gap: 5,
  },
  error: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 13,
    backgroundColor: "#4b202a",
    borderRadius: 12,
  },
  editor: {
    position: "absolute",
    left: 12,
    right: 12,
    backgroundColor: CORES.cardDestaque,
    borderWidth: 1,
    borderColor: CORES.ciano,
    borderRadius: 22,
    padding: 18,
    elevation: 15,
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginVertical: 14,
  },
  input: {
    backgroundColor: CORES.fundo,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    padding: 12,
    color: "#FFFFFF",
    fontSize: 16,
    marginTop: 4,
  },
  primary: {
    backgroundColor: CORES.ciano,
    borderRadius: 12,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: {
    color: CORES.cianoEscuro,
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.72)",
  },
  monthSheet: {
    backgroundColor: CORES.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: CORES.cardBorda,
    padding: 20,
  },
  monthSheetTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 16,
  },
  weekdayLabel: {
    width: `${100 / 7}%`,
    color: CORES.muted,
    textAlign: "center",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    paddingBottom: 8,
  },
  monthCell: {
    width: `${100 / 7}%`,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  monthCellText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  monthCellDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: CORES.ciano,
    position: "absolute",
    bottom: 4,
  },
  selectedDay: {
    backgroundColor: CORES.ciano,
  },
  calendarArrow: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: CORES.pillBg,
  },
  clearMonthDate: {
    alignItems: "center",
    paddingTop: 16,
  },
  clearDateText: {
    color: CORES.ciano,
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
});