import { useFocusEffect, useRouter, type Href } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { SafeAreaView } from "react-native-safe-area-context";
import { apiFetch } from "@/src/lib/api";
import { PerfilCompleto, hoje } from "@/src/lib/perfil";
import { Avatar } from "@/src/components/Avatar";
import { FotoAeronave } from "@/src/components/FotoAeronave";
import {
  ErroConsulta,
  Icon,
  Toque,
  tema,
  type Icone,
} from "@/src/components/ui";
import { obterImagemAeronave } from "@/src/lib/aeronave-imagem";
import { aerodromoMaisProximo } from "@/src/lib/aerodromos-proximos";
import {
  buscarAerodromoRotaer,
  buscarClima,
  type Clima,
} from "@/src/features/plano-voo/modelo";
import {
  FundoMeteorologia,
  ResumoMeteorologia,
  PainelMeteorologia,
} from "@/src/features/home/PainelMeteorologia";

type Voo = {
  id: string;
  numero_voo?: string;
  origem?: string;
  origem_cidade?: string;
  destino?: string;
  destino_cidade?: string;
  data_agendada?: string;
  horario_previsto_agendamento?: string;
  aeronave_id?: string | null;
  matricula_registro?: string;
  modelo?: string;
  aeronave_modelo?: string;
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
  numero_passageiros?: number | null;
  status?: string;
  pagamento_total?: number;
};

type RelatorioDespesa = {
  id?: string | number;
  relatorio_id?: string | number;
  numero_relatorio?: string;
  numero_voo?: string;
  status?: string;
  criado_em?: string;
  data_inicio?: string;
  data_fim?: string;
};

type Periodo = "hoje" | "semana" | "escala";

const PERIODOS: { chave: Periodo; rotulo: string }[] = [
  { chave: "hoje", rotulo: "Hoje" },
  { chave: "semana", rotulo: "Semana" },
  { chave: "escala", rotulo: "Escala" },
];

const AZUL_CLARO = "#60A5FA";
const LOGO = require("@/assets/images/share-icon.png");
const ATALHOS_KEY = "tripshare.home.shortcuts.v1";
const LOCAL_KEY = "tripshare.home.location.v1";
const ICAO_PADRAO = "SBMT";

type LocalHome = {
  codigo: string;
  nome: string;
  origem: "gps" | "manual";
};

const ATALHOS: {
  id: string;
  rotulo: string;
  apoio: string;
  icone: Icone;
  path: Href;
  cor: string;
  corSuave: string;
}[] = [
  {
    id: "diario",
    rotulo: "Diário",
    apoio: "Registros de voo",
    icone: "book-open",
    path: "/(tabs)/diario",
    cor: "#3171D8",
    corSuave: "rgba(96, 165, 250, 0.16)",
  },
  {
    id: "plano",
    rotulo: "Plano de voo",
    apoio: "Planejar rota",
    icone: "navigation",
    path: "/(tabs)/plano-voo",
    cor: "#167D78",
    corSuave: "rgba(45, 212, 191, 0.16)",
  },
  {
    id: "agenda",
    rotulo: "Agenda de voos",
    apoio: "Voos e escala",
    icone: "calendar",
    path: "/(tabs)/agenda",
    cor: "#7952C8",
    corSuave: "rgba(167, 139, 250, 0.16)",
  },
  {
    id: "despesas",
    rotulo: "Relatórios",
    apoio: "Despesas",
    icone: "file-text",
    path: "/(tabs)/despesa-viagem",
    cor: "#EA580C",
    corSuave: "rgba(251, 146, 60, 0.16)",
  },
  {
    id: "financeiro",
    rotulo: "Financeiro",
    apoio: "Extratos",
    icone: "wallet",
    path: "/(tabs)/financeiro",
    cor: "#118b5eff",
    corSuave: "rgba(52, 211, 153, 0.16)",
  },
  {
    id: "manutencao",
    rotulo: "Manutenção",
    apoio: "Ocorrências",
    icone: "tool",
    path: "/manutencao",
    cor: "#bd3d0bff",
    corSuave: "rgba(251, 113, 133, 0.16)",
  },
  {
    id: "ferias",
    rotulo: "Férias",
    apoio: "Programação",
    icone: "sun",
    path: "/ferias",
    cor: "#B7791F",
    corSuave: "rgba(251, 191, 36, 0.16)",
  },
  {
    id: "perfil",
    rotulo: "Meu perfil",
    apoio: "Dados pessoais",
    icone: "user",
    path: "/(tabs)/perfil",
    cor: "#3F6B83",
    corSuave: "rgba(125, 211, 252, 0.16)",
  },
];

const ATALHOS_INICIAIS = ["diario", "plano", "despesas", "financeiro"];
const MENUS: { titulo: string; icone: Icone; path: Href }[] = [
  { titulo: "Início", icone: "home", path: "/(tabs)" },
  { titulo: "Voos e agenda", icone: "airplane", path: "/(tabs)/agenda" },
  { titulo: "Plano de voo", icone: "navigation", path: "/(tabs)/plano-voo" },
  { titulo: "Diário de bordo", icone: "book-open", path: "/(tabs)/diario" },
  {
    titulo: "Despesas de viagem",
    icone: "file-text",
    path: "/(tabs)/despesa-viagem",
  },
  { titulo: "Financeiro", icone: "wallet", path: "/(tabs)/financeiro" },
  {
    titulo: "Relatórios de viagem",
    icone: "bar-chart-2",
    path: "/relatorio-viagem",
  },
  { titulo: "Manutenção", icone: "tool", path: "/manutencao" },
  { titulo: "Férias", icone: "sun", path: "/ferias" },
  { titulo: "Horas de voo", icone: "clock", path: "/(tabs)/horas" },
  { titulo: "Minhas horas", icone: "clock", path: "/minhas-horas" },
  { titulo: "Documentos de voo", icone: "file", path: "/relatorio-voo" },
  { titulo: "Notificações", icone: "bell", path: "/notificacoes" },
  { titulo: "Meu perfil", icone: "user", path: "/(tabs)/perfil" },
];

const DIAS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

const MESES_ABREVIADOS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

const EM_OPERACAO = new Set(["EM_SOLO", "EM_ROTA", "EM_VOO"]);
const CONFIRMADOS = new Set([
  "APROVADA",
  "APROVADO",
  "CONFIRMADA",
  "CONFIRMADO",
]);
const STATUS_APROVACAO_RELATORIO = new Set([
  "AGUARDANDO_APROVACAO",
  "AJUSTE_CONCLUIDO",
]);

const normalizarStatus = (status?: string) =>
  String(status || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

const rotuloStatus = (status?: string) => {
  const chave = normalizarStatus(status);
  if (chave === "EM_SOLO") return "Em solo";
  if (chave === "EM_ROTA" || chave === "EM_VOO") return "Em rota";
  if (CONFIRMADOS.has(chave)) return "Confirmado";
  return status || "Programado";
};

const dataDo = (v: Voo) => String(v.data_agendada || "").slice(0, 10);

const horarioDo = (v?: Voo) =>
  v?.horario_previsto_agendamento?.match(/\d{2}:\d{2}/)?.[0] ?? null;

const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const diaMes = (d?: string | null) => {
  if (!d) return "—";
  const [, m, dia] = d.slice(0, 10).split("-");
  const mes = MESES[Number(m) - 1] ?? "";
  return `${dia} ${mes.charAt(0).toUpperCase()}${mes.slice(1, 3)}`;
};

const dataEmDestaque = (d?: string) => {
  const [ano, mes, dia] = String(d || "")
    .slice(0, 10)
    .split("-");
  const mesAbreviado = MESES_ABREVIADOS[Number(mes) - 1];
  return ano && dia && mesAbreviado
    ? `${dia} ${mesAbreviado} ${ano}`
    : "A definir";
};

const identificadorSolicitacao = (id?: string) => {
  const codigo = String(id || "")
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, 8)
    .toUpperCase();
  return codigo ? `SOL-${codigo}` : "—";
};

const tempoParaPartida = (v: Voo) => {
  const hr = horarioDo(v);
  const dia = dataDo(v);
  if (!hr || !dia) return null;
  const minutos = Math.round(
    (new Date(`${dia}T${hr}:00`).getTime() - Date.now()) / 60000,
  );
  if (Number.isNaN(minutos) || minutos <= 0) return null;
  if (minutos < 60) return `${minutos}MIN`;
  return `${Math.floor(minutos / 60)}H${String(minutos % 60).padStart(2, "0")}MIN`;
};

export default function HomeScreen() {
  const router = useRouter();
  const [perfil, setPerfil] = useState<PerfilCompleto | null>(null);
  const [voos, setVoos] = useState<Voo[] | null>(null);
  const [relatorios, setRelatorios] = useState<RelatorioDespesa[]>([]);
  const [periodo, setPeriodo] = useState<Periodo>("escala");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clima, setClima] = useState<Clima | null>(null);
  const [carregandoClima, setCarregandoClima] = useState(false);
  const [menuVisivel, setMenuVisivel] = useState(false);
  const [configVisivel, setConfigVisivel] = useState(false);
  const [localConfigVisivel, setLocalConfigVisivel] = useState(false);
  const [localHome, setLocalHome] = useState<LocalHome>({
    codigo: ICAO_PADRAO,
    nome: "São Paulo",
    origem: "manual",
  });
  const [icaoLocal, setIcaoLocal] = useState(ICAO_PADRAO);
  const [salvandoLocal, setSalvandoLocal] = useState(false);
  const [erroLocal, setErroLocal] = useState("");
  const [atalhosVisiveis, setAtalhosVisiveis] =
    useState<string[]>(ATALHOS_INICIAIS);

  useEffect(() => {
    let ativo = true;
    void AsyncStorage.getItem(ATALHOS_KEY).then((valor) => {
      if (!ativo || !valor) return;
      try {
        const salvos: unknown = JSON.parse(valor);
        if (Array.isArray(salvos)) {
          const idsValidos = salvos.filter(
            (id, indice, itens): id is string =>
              typeof id === "string" &&
              itens.indexOf(id) === indice &&
              ATALHOS.some((atalho) => atalho.id === id),
          );
          setAtalhosVisiveis(idsValidos.slice(0, 4));
        }
      } catch {
        /* A configuração padrão permanece se os dados locais forem inválidos. */
      }
    });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    let ativo = true;
    const carregarLocal = async () => {
      const salvo = await AsyncStorage.getItem(LOCAL_KEY);
      if (ativo && salvo) {
        try {
          const valor = JSON.parse(salvo) as Partial<LocalHome>;
          if (
            typeof valor.codigo === "string" &&
            /^[A-Z]{4}$/.test(valor.codigo) &&
            typeof valor.nome === "string"
          ) {
            const local = {
              codigo: valor.codigo,
              nome: valor.nome,
              origem: valor.origem === "gps" ? "gps" : "manual",
            } as const;
            setLocalHome(local);
            setIcaoLocal(local.codigo);
            if (local.origem === "manual") return;
          }
        } catch {
          // Mantém o local padrão quando o dado salvo não é válido.
        }
      }

      try {
        const permissao = await Location.requestForegroundPermissionsAsync();
        if (!permissao.granted) return;
        const posicao = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        const [endereco] = await Location.reverseGeocodeAsync({
          latitude: posicao.coords.latitude,
          longitude: posicao.coords.longitude,
        });
        const aerodromo = aerodromoMaisProximo(
          posicao.coords.latitude,
          posicao.coords.longitude,
        );
        const nome =
          endereco?.city ||
          endereco?.subregion ||
          endereco?.region ||
          "Local atual";
        if (!ativo) return;
        const local = {
          codigo: aerodromo.codigo,
          nome: `${nome} · ${aerodromo.nome}`,
          origem: "gps",
        } as const;
        setLocalHome(local);
        setIcaoLocal(local.codigo);
      } catch {
        // O local padrão continua disponível quando o GPS não puder ser usado.
      }
    };
    void carregarLocal();
    return () => {
      ativo = false;
    };
  }, []);

  const load = useCallback(async () => {
    setError("");
    const resultados = await Promise.allSettled([
      apiFetch<PerfilCompleto>("/api/colaborador/perfil"),
      apiFetch<{ voos: Voo[] }>("/api/colaborador/meus-voos"),
      apiFetch<{ relatorios: RelatorioDespesa[] }>(
        "/api/financeiro/relatorios-despesa-viagem/minhas",
      ),
    ]);
    const [p, v, r] = resultados;
    setPerfil(p.status === "fulfilled" ? p.value : null);
    setVoos(v.status === "fulfilled" ? v.value.voos : null);
    setRelatorios(
      r.status === "fulfilled" && Array.isArray(r.value.relatorios)
        ? r.value.relatorios
        : [],
    );
    if (resultados.some((x) => x.status === "rejected")) {
      setError("Alguns dados não puderam ser atualizados.");
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const p = perfil?.perfil;
  const nome = p?.nome_exibicao || p?.nome_completo || "Comandante";
  const primeiroNome =
    p?.nome_exibicao?.split(" ")[0] ||
    p?.nome_completo?.split(" ")[0] ||
    "tripulante";

  const hojeIso = hoje();
  const fimSemana = isoLocal(new Date(Date.now() + 7 * 86400000));

  const relevantes = (voos || [])
    .filter((v) => {
      const status = normalizarStatus(v.status);
      return (
        EM_OPERACAO.has(status) ||
        (dataDo(v) >= hojeIso && CONFIRMADOS.has(status))
      );
    })
    .sort((a, b) => {
      const aAtivo = EM_OPERACAO.has(normalizarStatus(a.status));
      const bAtivo = EM_OPERACAO.has(normalizarStatus(b.status));
      if (aAtivo !== bAtivo) return aAtivo ? -1 : 1;
      const partida = (v: Voo) => `${dataDo(v)} ${horarioDo(v) ?? ""}`;
      return partida(a).localeCompare(partida(b));
    });

  const filtrados = relevantes.filter((v) => {
    if (EM_OPERACAO.has(normalizarStatus(v.status))) return true;
    if (periodo === "hoje") return dataDo(v) === hojeIso;
    if (periodo === "semana") return dataDo(v) <= fimSemana;
    return true;
  });
  const relatoriosPendentes = relatorios.filter(
    (relatorio) =>
      Boolean(relatorio.id || relatorio.relatorio_id) &&
      STATUS_APROVACAO_RELATORIO.has(normalizarStatus(relatorio.status)),
  );
  const totalPendencias = filtrados.length + relatoriosPendentes.length;
  const dashboardLivre =
    relevantes.length === 0 && relatoriosPendentes.length === 0;

  useEffect(() => {
    let ativo = true;
    const atualizar = async () => {
      setCarregandoClima(true);
      try {
        const resposta = await buscarClima(localHome.codigo);
        if (ativo) setClima(resposta);
      } catch {
        if (ativo) setClima(null);
      } finally {
        if (ativo) setCarregandoClima(false);
      }
    };
    void atualizar();
    const timer = setInterval(() => void atualizar(), 5 * 60 * 1000);
    return () => {
      ativo = false;
      clearInterval(timer);
    };
  }, [localHome.codigo]);

  const salvarLocal = async () => {
    const codigo = icaoLocal.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(codigo)) {
      setErroLocal("Informe um código ICAO de quatro letras.");
      return;
    }
    setSalvandoLocal(true);
    setErroLocal("");
    try {
      const aeroporto = await buscarAerodromoRotaer(codigo);
      const local = {
        codigo,
        nome: aeroporto?.name || codigo,
        origem: "manual",
      } as const;
      await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(local));
      setLocalHome(local);
      setLocalConfigVisivel(false);
    } catch {
      setErroLocal("Não foi possível confirmar este aeródromo.");
    } finally {
      setSalvandoLocal(false);
    }
  };

  const usarLocalAtual = async () => {
    setSalvandoLocal(true);
    setErroLocal("");
    try {
      const permissao = await Location.requestForegroundPermissionsAsync();
      if (!permissao.granted) {
        setErroLocal("Autorize o acesso à localização para usar este recurso.");
        return;
      }
      const posicao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const [endereco] = await Location.reverseGeocodeAsync({
        latitude: posicao.coords.latitude,
        longitude: posicao.coords.longitude,
      });
      const aerodromo = aerodromoMaisProximo(
        posicao.coords.latitude,
        posicao.coords.longitude,
      );
      const local = {
        codigo: aerodromo.codigo,
        nome: `${(
          endereco?.city ||
          endereco?.subregion ||
          endereco?.region ||
          "Local atual"
        ).trim()} · ${aerodromo.nome}`,
        origem: "gps",
      } as const;
      await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(local));
      setLocalHome(local);
      setIcaoLocal(local.codigo);
      setLocalConfigVisivel(false);
    } catch {
      setErroLocal("Não foi possível obter sua localização atual.");
    } finally {
      setSalvandoLocal(false);
    }
  };

  const alternarAtalho = (id: string) => {
    setAtalhosVisiveis((atuais) => {
      if (!atuais.includes(id) && atuais.length >= 4) return atuais;
      const novos = atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id];
      void AsyncStorage.setItem(ATALHOS_KEY, JSON.stringify(novos));
      return novos;
    });
  };

  const proximo: Voo | undefined = relevantes[0];
  const proximoAtivo =
    !!proximo && EM_OPERACAO.has(normalizarStatus(proximo.status));
  const contagem = proximo && !proximoAtivo ? tempoParaPartida(proximo) : null;
  const fotoAeronave = obterImagemAeronave(proximo);
  const matriculaProximo =
    proximo?.matricula_registro || proximo?.aeronave?.matricula || "PR-SHB";
  const modeloProximo =
    proximo?.aeronave_modelo || proximo?.aeronave?.modelo || proximo?.modelo;

  const kicker = proximoAtivo
    ? "EM OPERAÇÃO"
    : contagem
      ? `PRÓXIMO VOO · EM ${contagem}`
      : "PRÓXIMO VOO";

  const corStatusSuave = "rgba(111, 207, 151, 0.14)";

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        s.root,
        dashboardLivre && !loading && { backgroundColor: "#397CC6" },
      ]}
    >
      {!!error && (
        <ErroConsulta mensagem={error} atualizar={() => void load()} />
      )}
      {loading ? (
        <ActivityIndicator color={tema.destaque} style={{ marginTop: 50 }} />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={s.scroll}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => void load()}
              tintColor={tema.destaque}
            />
          }
          contentContainerStyle={s.content}
        >
          {dashboardLivre && <FundoMeteorologia />}
          <View style={s.cabecalho}>
            <View style={s.topo}>
              <Toque
                accessibilityLabel="Abrir perfil"
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/perfil")}
                style={s.perfilPill}
              >
                <View style={s.avatarCircular}>
                  <Avatar nome={nome} disponivel={!!p?.foto_url} tamanho={42} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.perfilCargo} numberOfLines={1}>
                    {perfil?.tripulante?.tipo_licenca || "Tripulante"}
                  </Text>
                  <Text style={s.perfilNome} numberOfLines={1}>
                    {nome}
                  </Text>
                </View>
              </Toque>
              <View style={s.acoesTopo}>
                <Toque
                  accessibilityLabel="Abrir menu do aplicativo"
                  accessibilityRole="button"
                  onPress={() => setMenuVisivel(true)}
                  style={s.iconBtn}
                >
                  <Icon name="menu" size={20} color="#FFFFFF" />
                </Toque>
                <Toque
                  accessibilityLabel="Abrir notificações"
                  accessibilityRole="button"
                  onPress={() => router.push("/notificacoes")}
                  style={s.iconBtn}
                >
                  <Icon name="bell" size={22} color="#FFFFFF" />
                </Toque>
              </View>
            </View>

            <Toque
              accessibilityRole="button"
              accessibilityLabel={`Alterar local atual: ${localHome.nome}`}
              onPress={() => {
                setIcaoLocal(localHome.codigo);
                setErroLocal("");
                setLocalConfigVisivel(true);
              }}
              style={s.localHome}
            >
              <View style={s.localHomeIcone}>
                <Icon name="map" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.localHomeRotulo}>
                  {localHome.origem === "gps"
                    ? "LOCAL ATUAL"
                    : "LOCAL CONFIGURADO"}
                </Text>
                <Text style={s.localHomeNome} numberOfLines={1}>
                  {localHome.nome} · {localHome.codigo}
                </Text>
              </View>
              <Icon name="edit-3" size={18} color="#DDEEFF" />
            </Toque>
          </View>

          {!dashboardLivre && (
            <View style={s.chips}>
              {PERIODOS.map((op) => {
                const ativo = periodo === op.chave;
                return (
                  <Toque
                    key={op.chave}
                    accessibilityRole="button"
                    accessibilityState={{ selected: ativo }}
                    onPress={() => setPeriodo(op.chave)}
                    style={[s.chip, ativo && s.chipAtivo]}
                  >
                    {op.chave === "hoje" && (
                      <Icon
                        name="sun"
                        size={16}
                        color={ativo ? "#FFFFFF" : tema.suave}
                      />
                    )}
                    <Text style={[s.chipTexto, ativo && s.chipTextoAtivo]}>
                      {op.rotulo}
                    </Text>
                  </Toque>
                );
              })}
            </View>
          )}

          <>
            <ResumoMeteorologia dados={clima} carregando={carregandoClima} />
            {dashboardLivre && (
              <View style={s.statusHoje}>
                <View
                  style={[
                    s.statusIcone,
                    !!error && { backgroundColor: "rgba(251,191,36,0.15)" },
                  ]}
                >
                  <Icon
                    name={error ? "alert-circle" : "check-circle"}
                    size={25}
                    color={error ? "#FBC44C" : "#6EE7B7"}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.statusTitulo}>
                    {error
                      ? "Dados incompletos"
                      : `Tudo em dia, ${primeiroNome}.`}
                  </Text>
                  <Text style={s.statusApoio}>
                    {error
                      ? "Atualize para confirmar seus voos e pendências."
                      : "Sem voos ou relatórios pendentes encontrados."}
                  </Text>
                </View>
              </View>
            )}
            <PainelMeteorologia dados={clima} carregando={carregandoClima} />
          </>

          {proximo && (
            <View style={s.hero}>
              <View style={s.heroBgFallback}>
                <Image
                  source={LOGO}
                  resizeMode="contain"
                  style={s.heroBgLogoFallback}
                />
              </View>
              {!!fotoAeronave && (
                <FotoAeronave
                  uri={fotoAeronave}
                  style={s.heroBgImagem}
                  accessibilityLabel={`Foto da aeronave ${matriculaProximo}`}
                />
              )}
              <View pointerEvents="none" style={s.heroOverlayBase} />
              <View pointerEvents="none" style={s.heroOverlayInferior} />
              <Toque
                accessibilityRole="button"
                accessibilityLabel={`Abrir voo ${proximo.numero_voo || ""}`}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/agenda",
                    params: { vooId: proximo.id },
                  })
                }
                style={s.heroTopo}
              >
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={s.kicker} numberOfLines={1}>
                    {kicker}
                  </Text>
                  <Text style={s.matricula} numberOfLines={1}>
                    {matriculaProximo}
                  </Text>
                  {!!modeloProximo && (
                    <Text style={s.modelo} numberOfLines={1}>
                      {modeloProximo}
                    </Text>
                  )}
                </View>

                <View
                  style={[s.pillStatus, { backgroundColor: corStatusSuave }]}
                >
                  <Text style={[s.pillStatusTexto, { color: tema.verde }]}>
                    {rotuloStatus(proximo.status).toUpperCase()}
                  </Text>
                </View>
              </Toque>

              <View style={s.dataVoo}>
                <Text style={s.dataVooRotulo}>DATA DO VOO</Text>
                <Text style={s.dataVooValor}>
                  {dataEmDestaque(proximo.data_agendada)}
                </Text>
              </View>

              <View style={s.rota}>
                <View>
                  <Text style={s.aeroporto}>{proximo.origem || "—"}</Text>
                  {!!proximo.origem_cidade && (
                    <Text style={s.aeroportoSub} numberOfLines={1}>
                      {proximo.origem_cidade}
                    </Text>
                  )}
                  <Text style={s.horaRota}>
                    {horarioDo(proximo) ? `${horarioDo(proximo)} LT` : "--:--"}
                  </Text>
                </View>

                <View style={s.trilha}>
                  <View style={s.pontoRota} />
                  <View style={s.linhaPontilhada} />
                  <Icon name="airplane" size={18} color={tema.destaque} />
                  <View style={s.linhaPontilhada} />
                  <View style={s.pontoRota} />
                </View>

                <View style={{ alignItems: "flex-end" }}>
                  <Text style={s.aeroporto}>{proximo.destino || "—"}</Text>
                  <Text style={s.aeroportoSub} numberOfLines={1}>
                    {proximo.destino_cidade || "Destino"}
                  </Text>
                </View>
              </View>

              <View style={s.resumoVoo}>
                <View style={s.resumoItem}>
                  <Text style={s.resumoRotulo}>SOLICITAÇÃO</Text>
                  <Text style={s.resumoValor} numberOfLines={1}>
                    {identificadorSolicitacao(proximo.id)}
                  </Text>
                </View>
                <View style={s.resumoItem}>
                  <Text style={s.resumoRotulo}>PAX</Text>
                  <Text style={s.resumoValor}>
                    {proximo.numero_passageiros ?? "—"}
                  </Text>
                </View>
              </View>

              <View style={s.heroAcoes}>
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel="Abrir plano de voo"
                  onPress={() => router.push("/(tabs)/plano-voo")}
                  style={s.botaoPlano}
                >
                  <Icon name="navigation" size={16} color={tema.texto} />
                  <Text style={s.botaoPlanoTexto}>Plano de voo</Text>
                </Toque>
                <Toque
                  accessibilityRole="button"
                  accessibilityLabel={`Ver detalhes do voo ${proximo.numero_voo || ""}`}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/agenda",
                      params: { vooId: proximo.id },
                    })
                  }
                  style={s.botaoDetalhes}
                >
                  <Text style={s.botaoDetalhesTexto}>Ver detalhes</Text>
                  <Icon name="chevron-right" size={18} color="#FFFFFF" />
                </Toque>
              </View>
            </View>
          )}

          <View style={s.secaoLinha}>
            <Text style={s.secaoTitulo}>Atalhos</Text>
            <Toque
              accessibilityRole="button"
              accessibilityLabel="Configurar atalhos da tela inicial"
              onPress={() => setConfigVisivel(true)}
              style={s.configAtalhos}
            >
              <Icon name="settings" size={18} color={AZUL_CLARO} />
            </Toque>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.grade}
          >
            {atalhosVisiveis
              .map((id) => ATALHOS.find((a) => a.id === id))
              .filter((a): a is (typeof ATALHOS)[number] => !!a)
              .map((a) => (
                <Toque
                  key={a.rotulo}
                  accessibilityLabel={`${a.rotulo} - ${a.apoio}`}
                  accessibilityRole="button"
                  onPress={() => router.push(a.path)}
                  style={s.atalhoItem}
                >
                  <View style={s.atalhoTile}>
                    <LinearGradient
                      colors={["#FFFFFF35", a.corSuave, "#111A27"]}
                      style={StyleSheet.absoluteFill}
                    />
                    <Icon name={a.icone} size={28} color="#F2F6FC" />
                  </View>

                  <Text style={s.atalhoRotulo}>{a.rotulo}</Text>
                </Toque>
              ))}
          </ScrollView>
          {dashboardLivre && (
            <Toque
              accessibilityRole="button"
              accessibilityLabel="Planejar um voo"
              onPress={() => router.push("/(tabs)/plano-voo")}
              style={s.planejarVooCard}
            >
              <LinearGradient
                colors={["#30B1C2", "#337FC8"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.planejarKicker}>PLANEJAMENTO</Text>
                <Text style={s.planejarTitulo}>Planejar um voo</Text>
                <Text style={s.planejarApoio}>
                  Rota, AISWEB, METAR/TAF e combustível
                </Text>
              </View>
              <View style={s.planejarSeta}>
                <Icon name="arrow-right" size={25} color="#286BB2" />
              </View>
            </Toque>
          )}

          <View style={[s.secaoLinha, dashboardLivre && s.oculto]}>
            <View style={s.secaoTituloLinha}>
              <Text style={s.secaoTitulo}>Pendências</Text>
              {totalPendencias > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeTexto}>{totalPendencias}</Text>
                </View>
              )}
            </View>
            <Toque
              accessibilityRole="button"
              accessibilityLabel="Ver todas as pendências"
              onPress={() => router.push("/(tabs)/agenda")}
              hitSlop={8}
            >
              <Text style={s.verTodas}>Ver todas</Text>
            </Toque>
          </View>

          <View style={[s.listaPendencias, dashboardLivre && s.oculto]}>
            {totalPendencias ? (
              <>
                {relatoriosPendentes.map((relatorio) => {
                  const id = String(relatorio.id || relatorio.relatorio_id);
                  const data =
                    relatorio.criado_em ||
                    relatorio.data_fim ||
                    relatorio.data_inicio;
                  const referencia =
                    relatorio.numero_relatorio || relatorio.numero_voo;
                  return (
                    <Toque
                      key={`relatorio-${id}`}
                      accessibilityRole="button"
                      accessibilityLabel={`Abrir relatório de viagem ${referencia || ""}`}
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/despesa-viagem",
                          params: { relatorioId: id },
                        })
                      }
                      style={s.item}
                    >
                      <View
                        style={[
                          s.itemIcone,
                          { backgroundColor: "rgba(167, 139, 250, 0.16)" },
                        ]}
                      >
                        <Icon name="file-text" size={22} color="#A78BFA" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemTitulo} numberOfLines={1}>
                          Relatório de viagem
                          {referencia ? ` ${referencia}` : ""}
                        </Text>
                        <Text style={s.itemApoio} numberOfLines={1}>
                          Aguardando aprovação
                        </Text>
                      </View>
                      {data?.slice(0, 10) === hojeIso ? (
                        <Text style={s.itemHoje}>Hoje</Text>
                      ) : (
                        <Icon
                          name="chevron-right"
                          size={20}
                          color={tema.suave}
                        />
                      )}
                    </Toque>
                  );
                })}
                {filtrados.map((v) => {
                  const ativo = EM_OPERACAO.has(normalizarStatus(v.status));
                  const hojeVoo = dataDo(v) === hojeIso;
                  return (
                    <Toque
                      key={v.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${v.origem || "—"} para ${v.destino || "—"}`}
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/agenda",
                          params: { vooId: v.id },
                        })
                      }
                      style={s.item}
                    >
                      <View
                        style={[
                          s.itemIcone,
                          {
                            backgroundColor: ativo
                              ? "rgba(111, 207, 151, 0.16)"
                              : "rgba(244, 197, 66, 0.16)",
                          },
                        ]}
                      >
                        <Icon
                          name="file-text"
                          size={22}
                          color={ativo ? tema.verde : tema.destaque}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.itemTitulo} numberOfLines={1}>
                          {v.origem || "—"} → {v.destino || "—"} ·{" "}
                          {diaMes(v.data_agendada)}
                        </Text>
                        <Text style={s.itemApoio} numberOfLines={1}>
                          {v.matricula_registro ||
                            v.numero_voo ||
                            "Voo programado"}{" "}
                          · {rotuloStatus(v.status)}
                        </Text>
                      </View>
                      {hojeVoo ? (
                        <Text style={s.itemHoje}>Hoje</Text>
                      ) : (
                        <Icon
                          name="chevron-right"
                          size={20}
                          color={tema.suave}
                        />
                      )}
                    </Toque>
                  );
                })}
              </>
            ) : (
              <View style={s.vazio}>
                <Text style={s.itemTitulo}>Nenhuma pendência</Text>
                <Text style={s.itemApoio}>
                  Voos em solo, em rota e confirmados aparecerão aqui.
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}
      <Modal
        visible={menuVisivel}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisivel(false)}
      >
        <View style={s.modalFundo}>
          <Toque
            accessibilityLabel="Fechar menu"
            onPress={() => setMenuVisivel(false)}
            style={s.modalBackdrop}
          />
          <View style={s.menuPainel}>
            <View style={s.modalTopo}>
              <View>
                <Text style={s.modalTitulo}>Menu</Text>
                <Text style={s.modalSubtitulo}>Acesse as áreas do app</Text>
              </View>
              <Toque
                accessibilityLabel="Fechar menu"
                onPress={() => setMenuVisivel(false)}
                style={s.fecharBtn}
              >
                <Icon name="x" size={20} color={tema.texto} />
              </Toque>
            </View>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.menuLista}
            >
              {MENUS.map((item) => (
                <Toque
                  key={item.titulo}
                  accessibilityRole="button"
                  onPress={() => {
                    setMenuVisivel(false);
                    router.push(item.path);
                  }}
                  style={s.menuItem}
                >
                  <View style={s.menuIcon}>
                    <Icon name={item.icone} size={19} color={AZUL_CLARO} />
                  </View>
                  <Text style={s.menuItemTexto}>{item.titulo}</Text>
                  <Icon name="chevron-right" size={17} color={tema.suave} />
                </Toque>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        visible={localConfigVisivel}
        transparent
        animationType="slide"
        onRequestClose={() => setLocalConfigVisivel(false)}
      >
        <View style={s.configModalFundo}>
          <View style={s.configPainel}>
            <View style={s.modalTopo}>
              <View>
                <Text style={s.modalTitulo}>Local da meteorologia</Text>
                <Text style={s.modalSubtitulo}>
                  Informe o código ICAO do aeródromo
                </Text>
              </View>
              <Toque
                accessibilityLabel="Fechar configuração do local"
                onPress={() => setLocalConfigVisivel(false)}
                style={s.fecharBtn}
              >
                <Icon name="x" size={20} color={tema.texto} />
              </Toque>
            </View>
            <Text style={s.localCampoLabel}>CÓDIGO ICAO</Text>
            <TextInput
              accessibilityLabel="Código ICAO do local"
              value={icaoLocal}
              onChangeText={(valor) =>
                setIcaoLocal(
                  valor
                    .toUpperCase()
                    .replace(/[^A-Z]/g, "")
                    .slice(0, 4),
                )
              }
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={4}
              placeholder="Ex.: SBGR"
              placeholderTextColor={tema.suave}
              style={s.localInput}
            />
            {!!erroLocal && <Text style={s.localErro}>{erroLocal}</Text>}
            <Toque
              accessibilityRole="button"
              disabled={salvandoLocal}
              onPress={() => void usarLocalAtual()}
              style={s.usarLocalAtual}
            >
              <Icon name="navigation" size={18} color={AZUL_CLARO} />
              <Text style={s.usarLocalAtualTexto}>Usar localização atual</Text>
            </Toque>
            <Toque
              accessibilityRole="button"
              disabled={salvandoLocal}
              onPress={() => void salvarLocal()}
              style={s.concluirConfig}
            >
              {salvandoLocal ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={s.concluirConfigTexto}>Salvar local</Text>
              )}
            </Toque>
          </View>
        </View>
      </Modal>
      <Modal
        visible={configVisivel}
        transparent
        animationType="slide"
        onRequestClose={() => setConfigVisivel(false)}
      >
        <View style={s.configModalFundo}>
          <View style={s.configPainel}>
            <View style={s.modalTopo}>
              <View>
                <Text style={s.modalTitulo}>Atalhos da home</Text>
                <Text style={s.modalSubtitulo}>
                  Escolha 4 itens para a tela inicial
                </Text>
              </View>
              <Toque
                accessibilityLabel="Fechar configurações"
                onPress={() => setConfigVisivel(false)}
                style={s.fecharBtn}
              >
                <Icon name="x" size={20} color={tema.texto} />
              </Toque>
            </View>
            <ScrollView contentContainerStyle={s.configLista}>
              {ATALHOS.map((item) => {
                const ativo = atalhosVisiveis.includes(item.id);
                return (
                  <Toque
                    key={item.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{
                      checked: ativo,
                      disabled: !ativo && atalhosVisiveis.length >= 4,
                    }}
                    disabled={!ativo && atalhosVisiveis.length >= 4}
                    onPress={() => alternarAtalho(item.id)}
                    style={[
                      s.configItem,
                      !ativo &&
                        atalhosVisiveis.length >= 4 &&
                        s.configItemDesativado,
                    ]}
                  >
                    <View
                      style={[s.menuIcon, { backgroundColor: item.corSuave }]}
                    >
                      <Icon name={item.icone} size={19} color={AZUL_CLARO} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.menuItemTexto}>{item.rotulo}</Text>
                      <Text style={s.itemApoio}>{item.apoio}</Text>
                    </View>
                    <View style={[s.checkbox, ativo && s.checkboxAtivo]}>
                      {ativo && <Icon name="check" size={15} color="#FFFFFF" />}
                    </View>
                  </Toque>
                );
              })}
            </ScrollView>
            <Toque
              accessibilityRole="button"
              onPress={() => setConfigVisivel(false)}
              style={s.concluirConfig}
            >
              <Text style={s.concluirConfigTexto}>Concluir</Text>
            </Toque>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#090F19",
  },
  scroll: {
    flex: 1,
    backgroundColor: "#090F19",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 156,
  },
  cabecalho: {
    overflow: "hidden",
  },
  marcaDagua: {
    position: "absolute",
    top: -30,
    right: -70,
    width: 300,
    height: 260,
    opacity: 0.06,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 8,
  },
  avatarWrap: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: tema.borda,
    padding: 2,
  },
  perfilPill: {
    flex: 1,
    maxWidth: 235,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 5,
    paddingRight: 12,
    borderRadius: 36,
    backgroundColor: "rgba(15,36,62,0.34)",
    borderWidth: 1,
    borderColor: "#FFFFFF16",
  },
  avatarCircular: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
  },
  perfilCargo: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "#C1D4EC",
  },
  perfilNome: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
  },
  acoesTopo: { flexDirection: "row", gap: 7, marginLeft: 8 },
  iconBtn: {
    width: 43,
    height: 43,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15,36,62,0.34)",
    borderWidth: 1,
    borderColor: "#FFFFFF16",
  },
  statusHoje: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 78,
    padding: 15,
    borderRadius: 18,
    backgroundColor: "rgba(191,211,235,0.13)",
    borderWidth: 1,
    borderColor: "rgba(220,232,248,0.22)",
  },
  statusIcone: {
    width: 43,
    height: 43,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(45,212,191,0.18)",
  },
  statusTitulo: { fontFamily: "Inter_700Bold", fontSize: 16, color: "#F6F8FC" },
  statusApoio: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 18,
    color: "#C0CAD9",
    marginTop: 3,
  },
  saudacaoPill: {
    alignSelf: "flex-start",
    borderWidth: 1.5,
    borderColor: "rgba(53, 99, 233, 0.8)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  saudacao: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  saudacaoDestaque: {
    color: AZUL_CLARO,
  },
  nome: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 36,
    letterSpacing: -0.6,
    marginTop: 10,
  },
  heroTituloWrap: {
    marginTop: 18,
    marginBottom: 4,
  },
  heroTitulo: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    lineHeight: 36,
    letterSpacing: -0.7,
  },
  heroTituloDestaque: {
    color: AZUL_CLARO,
  },
  chips: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
    marginBottom: 20,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 42,
    paddingHorizontal: 18,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: tema.borda,
    backgroundColor: tema.superficie,
  },
  chipAtivo: {
    backgroundColor: tema.azul,
    borderColor: tema.azul,
  },
  chipTexto: {
    color: tema.suave,
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  chipTextoAtivo: {
    color: "#FFFFFF",
  },
  hero: {
    borderRadius: 26,
    padding: 20,
    minHeight: 280,
    justifyContent: "space-between",
    overflow: "hidden",
    gap: 14,
    backgroundColor: "#0D172A",
    borderWidth: 1,
    borderColor: tema.borda,
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  heroBgImagem: {
    ...StyleSheet.absoluteFill,
    width: "100%",
    height: "100%",
  },
  heroBgFallback: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#0E1B33",
    alignItems: "center",
    justifyContent: "center",
  },
  heroBgLogoFallback: {
    width: 180,
    height: 180,
    opacity: 0.08,
  },
  heroOverlayBase: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(6, 11, 22, 0.50)",
  },
  heroOverlayInferior: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "62%",
    backgroundColor: "rgba(6, 11, 22, 0.72)",
  },
  heroTopo: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  kicker: {
    color: AZUL_CLARO,
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.2,
  },
  matricula: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    marginTop: 2,
  },
  modelo: {
    color: "rgba(248, 250, 252, 0.74)",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
  },
  dataVoo: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "rgba(244, 197, 66, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(244, 197, 66, 0.24)",
    gap: 3,
  },
  dataVooRotulo: {
    color: tema.suave,
    fontFamily: "Inter_700Bold",
    fontSize: 9,
    letterSpacing: 1,
  },
  dataVooValor: {
    color: tema.destaque,
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    letterSpacing: 0.4,
  },
  pillStatus: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillStatusTexto: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 0.6,
  },
  rota: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  aeroporto: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 30,
    letterSpacing: 0.4,
  },
  aeroportoSub: {
    color: "rgba(248, 250, 252, 0.78)",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 1,
  },
  horaRota: {
    color: tema.texto,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    marginTop: 2,
  },
  trilha: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  linhaPontilhada: {
    flex: 1,
    height: 1,
    borderTopWidth: 1.5,
    borderStyle: "dotted",
    borderColor: "#3A4A73",
  },
  pontoRota: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AZUL_CLARO,
  },
  resumoVoo: {
    flexDirection: "row",
    gap: 8,
  },
  resumoItem: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: tema.fundo,
    borderWidth: 1,
    borderColor: tema.borda,
    gap: 3,
  },
  resumoRotulo: {
    color: tema.suave,
    fontFamily: "Inter_500Medium",
    fontSize: 9,
    letterSpacing: 0.5,
  },
  resumoValor: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  heroAcoes: {
    flexDirection: "row",
    gap: 10,
  },
  botaoPlano: {
    height: 46,
    maxWidth: 142,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  botaoPlanoTexto: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
  botaoDetalhes: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: tema.azul,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  botaoDetalhesTexto: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  secaoLinha: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
    marginBottom: 14,
  },
  secaoTituloLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  secaoTitulo: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  verTodas: {
    color: AZUL_CLARO,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  badge: {
    minWidth: 26,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tema.perigo,
  },
  badgeTexto: {
    color: tema.fundo,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
  grade: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 13,
    paddingRight: 4,
    paddingBottom: 5,
  },
  atalhoItem: { width: 82, alignItems: "center" },
  atalhoTile: {
    width: 70,
    height: 70,
    borderRadius: 21,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
    borderTopColor: "rgba(255, 255, 255, 0.42)",
    borderLeftColor: "rgba(255, 255, 255, 0.24)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  atalhoGlow: {
    position: "absolute",
    width: 56,
    height: 56,
    borderRadius: 28,
    zIndex: 1,
  },
  atalhoIconeWrap: {
    position: "relative",
    zIndex: 2,
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  atalhoRotulo: {
    marginTop: 8,
    color: "rgba(248, 250, 252, 0.92)",
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    textAlign: "center",
  },
  listaPendencias: {
    gap: 10,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  itemIcone: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  itemTitulo: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  itemApoio: {
    color: tema.suave,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 3,
  },
  itemHoje: {
    color: tema.destaque,
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
  dashboardLivre: { gap: 12, marginTop: 8 },
  climaCartao: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(166, 216, 255, 0.28)",
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 7,
  },
  climaGradient: { padding: 12, gap: 8 },
  climaTopo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  climaLocal: { flexDirection: "row", alignItems: "center", gap: 7 },
  climaLocalTexto: {
    color: "#DDEEFF",
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.8,
  },
  climaFonte: {
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(42, 221, 164, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(42, 221, 164, 0.35)",
  },
  climaFonteTexto: {
    color: "#6CE6BF",
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 0.6,
  },
  climaPrincipal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  climaTemperatura: {
    color: "#FFFFFF",
    fontFamily: "Inter_400Regular",
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -2,
  },
  climaDescricao: {
    color: "#FFFFFF",
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  climaAtualizacao: {
    color: "rgba(231, 243, 255, 0.72)",
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    marginTop: 2,
  },
  climaMetricas: { flexDirection: "row", gap: 6 },
  climaMetrica: {
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    backgroundColor: "rgba(222, 239, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(222, 239, 255, 0.10)",
  },
  climaValor: { color: "#FFFFFF", fontFamily: "Inter_700Bold", fontSize: 13 },
  climaLegenda: {
    color: "rgba(231, 243, 255, 0.72)",
    fontFamily: "Inter_600SemiBold",
    fontSize: 8,
    letterSpacing: 0.55,
  },
  metarRaw: {
    color: "rgba(245, 250, 255, 0.85)",
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    lineHeight: 15,
  },
  tafRaw: {
    color: "rgba(245, 250, 255, 0.7)",
    fontFamily: "Inter_400Regular",
    fontSize: 9,
    lineHeight: 13,
  },
  planejarVooCard: {
    marginTop: 24,
    minHeight: 114,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 20,
    borderRadius: 26,
    overflow: "hidden",
    backgroundColor: "#337FC8",
  },
  planejarKicker: {
    color: "#D4F2FB",
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 1.7,
    marginBottom: 3,
  },
  planejarTitulo: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    letterSpacing: -0.6,
  },
  planejarApoio: {
    color: "#E3F5FF",
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  planejarSeta: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  configAtalhos: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 5,
    paddingLeft: 8,
  },
  modalFundo: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    backgroundColor: "rgba(3, 8, 18, 0.66)",
  },
  modalBackdrop: StyleSheet.absoluteFill,
  menuPainel: {
    width: "88%",
    maxWidth: 420,
    height: "100%",
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 24,
    backgroundColor: "#0D1628",
    borderLeftWidth: 1,
    borderColor: tema.borda,
  },
  modalTopo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modalTitulo: { color: tema.texto, fontFamily: "Inter_700Bold", fontSize: 23 },
  modalSubtitulo: {
    color: tema.suave,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 3,
  },
  fecharBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  menuLista: { paddingBottom: 18 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tema.borda,
  },
  menuIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "rgba(96, 165, 250, 0.12)",
  },
  menuItemTexto: {
    flex: 1,
    color: tema.texto,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  configModalFundo: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(3, 8, 18, 0.72)",
  },
  configPainel: {
    maxHeight: "88%",
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 26,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: "#0D1628",
    borderWidth: 1,
    borderColor: tema.borda,
  },
  localHome: {
    minHeight: 58,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 18,
    backgroundColor: "rgba(10, 16, 32, 0.54)",
    borderWidth: 1,
    borderColor: "rgba(221, 238, 255, 0.18)",
  },
  localHomeIcone: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "rgba(96, 165, 250, 0.22)",
  },
  localHomeRotulo: {
    color: "#AFCBEA",
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    letterSpacing: 1,
  },
  localHomeNome: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    marginTop: 2,
  },
  localCampoLabel: {
    color: tema.suave,
    fontFamily: "Inter_600SemiBold",
    fontSize: 10,
    letterSpacing: 1,
    marginBottom: 6,
  },
  localInput: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: tema.borda,
    backgroundColor: tema.superficie,
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: 2,
  },
  localErro: {
    color: tema.perigo,
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 8,
  },
  usarLocalAtual: {
    minHeight: 48,
    marginTop: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(96, 165, 250, 0.45)",
    backgroundColor: "rgba(96, 165, 250, 0.12)",
  },
  usarLocalAtualTexto: {
    color: AZUL_CLARO,
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
  configLista: { paddingBottom: 14 },
  configItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 62,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: tema.borda,
  },
  configItemDesativado: { opacity: 0.45 },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#58647D",
  },
  checkboxAtivo: { backgroundColor: tema.azul, borderColor: tema.azul },
  concluirConfig: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: tema.azul,
  },
  concluirConfigTexto: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 15,
  },
  oculto: { display: "none" },
  vazio: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
    gap: 6,
  },
});
