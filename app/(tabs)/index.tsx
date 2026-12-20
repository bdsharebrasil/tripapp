import { useFocusEffect, useRouter, type Href } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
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
import { CardAgendamento, selecionarAgendamentos } from "@/src/components/CardAgendamento";
import {
  ErroConsulta,
  Icon,
  Toque,
  tema,
  type Icone,
} from "@/src/components/ui";
import { aerodromoMaisProximo } from "@/src/lib/aerodromos-proximos";
import {
  buscarAerodromoRotaer,
  buscarClima,
  type Clima,
} from "@/src/features/plano-voo/modelo";
import { lerMetar, lerPrevisaoDiaria } from "@/src/features/home/meteorologia";
import { StatusBar } from "expo-status-bar";
import { FundoCeu } from "@/src/features/home/estilo-ios/FundoCeu";
import { HeroClima } from "@/src/features/home/estilo-ios/HeroClima";
import { BotaoVidro } from "@/src/features/home/estilo-ios/Vidro";
import { Simbolo } from "@/src/features/home/estilo-ios/Simbolo";
import { AtalhosIOS } from "@/src/features/home/estilo-ios/AtalhosIOS";
import { ControleSegmentado } from "@/src/features/home/estilo-ios/ControleSegmentado";
import { PrevisaoCard } from "@/src/features/home/estilo-ios/PrevisaoCard";
import { PrevisaoHoras } from "@/src/features/home/estilo-ios/PrevisaoHoras";
import { TilesAerodromo } from "@/src/features/home/estilo-ios/TilesAerodromo";
import { GrupoLista, LinhaLista } from "@/src/features/home/estilo-ios/ListaAgrupada";
import { FolhaIOS } from "@/src/features/home/estilo-ios/FolhaIOS";
import { ios } from "@/src/features/home/estilo-ios/tokens";
import {
  buscarClimaAgora,
  buscarPrevisaoSemanal,
  type ClimaAgora,
  type PrevisaoDia,
} from "@/src/features/home/previsaoDiaria";
import {
  ATALHOS,
  ATALHOS_KEY,
  CORES_ATALHO,
  menusPorIds,
  PADRAO_IDS,
} from "@/src/features/home/menuAtalhos";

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

const LOCAL_KEY = "tripshare.home.location.v1";
const ICAO_PADRAO = "SBMT";

type LocalHome = {
  codigo: string;
  nome: string;
  origem: "gps" | "manual";
};

const MENU_NAVEGACAO: { titulo: string; icone: Icone; path: Href }[] = [
  { titulo: "Início", icone: "home", path: "/(tabs)" },
  { titulo: "Meus voos", icone: "airplane", path: "/(tabs)/agenda" },
  {
    titulo: "Diário de bordo",
    icone: "book-open",
    path: "/(tabs)/diario",
  },
  { titulo: "Plano de voo", icone: "navigation", path: "/(tabs)/plano-voo" },
  {
    titulo: "Despesas e relatórios",
    icone: "file-text",
    path: "/(tabs)/despesa-viagem",
  },
  { titulo: "Financeiro", icone: "wallet", path: "/(tabs)/financeiro" },
  {
    titulo: "Manutenção",
    icone: "tool",
    path: "/(tabs)/manutencao",
  },
  { titulo: "Férias", icone: "sun", path: "/ferias" },
  { titulo: "Minhas horas", icone: "clock", path: "/minhas-horas" },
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
  const [previsaoSemanal, setPrevisaoSemanal] = useState<PrevisaoDia[] | null>(
    null,
  );
  const [carregandoPrevisao, setCarregandoPrevisao] = useState(false);
  const [erroPrevisao, setErroPrevisao] = useState("");
  const [climaAgora, setClimaAgora] = useState<ClimaAgora | null>(null);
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
    useState<string[]>(PADRAO_IDS);

  useEffect(() => {
    let ativo = true;
    void AsyncStorage.getItem(ATALHOS_KEY).then((valor) => {
      if (!ativo || !valor) return;
      try {
        const salvos: unknown = JSON.parse(valor);
        if (Array.isArray(salvos)) {
          setAtalhosVisiveis(menusPorIds(salvos).map((atalho) => atalho.id));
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
  const hora = new Date().getHours();
  const saudacao =
    hora < 5 || hora >= 18 ? "Boa noite" : hora < 12 ? "Bom dia" : "Boa tarde";

  const hojeIso = hoje();
  const fimSemana = isoLocal(new Date(Date.now() + 7 * 86400000));

  const relevantes = selecionarAgendamentos(voos || [], hojeIso);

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

  useEffect(() => {
    let ativo = true;
    setPrevisaoSemanal(null);
    setErroPrevisao("");
    setCarregandoPrevisao(true);
    buscarPrevisaoSemanal(localHome.codigo)
      .then((resposta) => {
        if (ativo) setPrevisaoSemanal(resposta);
      })
      .catch(() => {
        if (ativo) {
          setErroPrevisao("Não foi possível carregar a previsão semanal.");
        }
      })
      .finally(() => {
        if (ativo) setCarregandoPrevisao(false);
      });
    return () => {
      ativo = false;
    };
  }, [localHome.codigo]);

  useEffect(() => {
    let ativo = true;
    setClimaAgora(null);
    const atualizar = () =>
      buscarClimaAgora(localHome.codigo)
        .then((resposta) => {
          if (ativo) setClimaAgora(resposta);
        })
        .catch(() => {
          if (ativo) setClimaAgora(null);
        });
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

  const [boletim, setBoletim] = useState<"METAR" | "TAF" | null>(null);
  const m = lerMetar(clima?.metar);
  const temperatura = m.temperatura ?? clima?.temperature_c ?? null;
  const condicaoTexto = clima?.metar
    ? m.condicao.texto
    : carregandoClima
      ? "Consultando…"
      : "Meteorologia indisponível";
  const previsao: PrevisaoDia[] = previsaoSemanal?.length
    ? previsaoSemanal
    : lerPrevisaoDiaria(clima?.taf).map((item) => ({ ...item, hoje: false }));
  const fontePrevisao = previsaoSemanal?.length ? "Open-Meteo" : "TAF";
  const diaHoje = previsao.find((d) => d.hoje);
  const maximaHoje = diaHoje?.temperatura ?? null;
  const minimaHoje = diaHoje?.minima ?? null;
  const agora = new Date();
  const dataExtenso = `${DIAS[agora.getDay()]}, ${agora.getDate()} de ${MESES[agora.getMonth()]}`;
  const icaoAtual = clima?.loc || localHome.codigo;

  const atalhosIOS = menusPorIds(atalhosVisiveis).map((a) => ({
    id: a.id,
    rotulo: a.rotulo,
    apoio: a.apoio,
    icone: a.icone,
    cores: CORES_ATALHO[a.id],
    aoPressionar: () => router.push(a.path),
  }));

  return (
    <View style={s.root}>
      <StatusBar style="light" />
      <FundoCeu />
      <SafeAreaView edges={["top"]} style={s.safe}>
        {!!error && (
          <ErroConsulta mensagem={error} atualizar={() => void load()} />
        )}
        {loading ? (
          <ActivityIndicator color="#FFFFFF" style={{ marginTop: 50 }} />
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() => void load()}
                tintColor="#FFFFFF"
              />
            }
            contentContainerStyle={s.content}
          >
            <View style={s.barra}>
              <Toque
                accessibilityLabel="Abrir perfil"
                accessibilityRole="button"
                onPress={() => router.push("/(tabs)/perfil")}
                style={s.perfil}
              >
                <View style={s.avatar}>
                  <Avatar nome={nome} disponivel={!!p?.foto_url} tamanho={40} />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={s.saudacao} numberOfLines={1}>
                    {saudacao}, Cmte
                  </Text>
                  <Text style={s.nome} numberOfLines={1}>
                    {nome}
                  </Text>
                </View>
              </Toque>
              <View style={s.acoes}>
                <BotaoVidro
                  label="Abrir notificações"
                  onPress={() => router.push("/notificacoes")}
                >
                  <Simbolo nome="bell" size={17} color="#FFFFFF" />
                </BotaoVidro>
                <BotaoVidro
                  label="Abrir menu do aplicativo"
                  onPress={() => setMenuVisivel(true)}
                >
                  <Simbolo nome="menu" size={19} color="#FFFFFF" />
                </BotaoVidro>
              </View>
            </View>

            <HeroClima
              local={localHome.nome}
              icao={icaoAtual}
              temperatura={temperatura}
              condicao={condicaoTexto}
              sensacao={climaAgora?.sensacao ?? null}
              maxima={maximaHoje}
              minima={minimaHoje}
              carregando={carregandoClima}
              aoEditarLocal={() => setLocalConfigVisivel(true)}
            />

            {climaAgora && climaAgora.horas.length > 0 && (
              <PrevisaoHoras horas={climaAgora.horas} />
            )}

            <PrevisaoCard
              dias={previsao}
              carregando={carregandoPrevisao}
              erro={erroPrevisao}
              fonte={fontePrevisao}
            />
            <TilesAerodromo
              dados={clima}
              icao={icaoAtual}
              aoAbrirBoletim={setBoletim}
            />

            {proximo && (
              <CardAgendamento
                voo={proximo}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/agenda",
                    params: { vooId: proximo.id },
                  })
                }
              />
            )}

            <AtalhosIOS itens={atalhosIOS} aoEditar={() => setConfigVisivel(true)} />

            {!dashboardLivre && (
              <View style={s.secao}>
                <View style={s.secaoLinha}>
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
                    hitSlop={10}
                  >
                    <Text style={s.verTodas}>Ver todas</Text>
                  </Toque>
                </View>
                <ControleSegmentado
                  opcoes={PERIODOS}
                  valor={periodo}
                  aoMudar={setPeriodo}
                />
                <GrupoLista>
                  {totalPendencias ? (
                    <>
                      {relatoriosPendentes.map((relatorio, i) => {
                        const id = String(relatorio.id || relatorio.relatorio_id);
                        const data =
                          relatorio.criado_em ||
                          relatorio.data_fim ||
                          relatorio.data_inicio;
                        const referencia =
                          relatorio.numero_relatorio || relatorio.numero_voo;
                        return (
                          <LinhaLista
                            key={`relatorio-${id}`}
                            icone="file-text"
                            cor={ios.roxo}
                            titulo={`Relatório de viagem${referencia ? ` ${referencia}` : ""}`}
                            apoio="Aguardando aprovação"
                            rotuloAcessivel={`Abrir relatório de viagem ${referencia || ""}`}
                            fim={
                              data?.slice(0, 10) === hojeIso ? (
                                <Text style={s.hoje}>Hoje</Text>
                              ) : undefined
                            }
                            ultimo={
                              i === relatoriosPendentes.length - 1 &&
                              filtrados.length === 0
                            }
                            aoPressionar={() =>
                              router.push({
                                pathname: "/(tabs)/despesa-viagem",
                                params: { relatorioId: id },
                              })
                            }
                          />
                        );
                      })}
                      {filtrados.map((v, i) => {
                        const ativo = EM_OPERACAO.has(normalizarStatus(v.status));
                        return (
                          <LinhaLista
                            key={v.id}
                            icone="airplane"
                            cor={ativo ? ios.verde : ios.azul}
                            titulo={`${v.origem || "—"} → ${v.destino || "—"} · ${diaMes(v.data_agendada)}`}
                            apoio={`${v.matricula_registro || v.numero_voo || "Voo programado"} · ${rotuloStatus(v.status)}`}
                            rotuloAcessivel={`${v.origem || "—"} para ${v.destino || "—"}`}
                            fim={
                              dataDo(v) === hojeIso ? (
                                <Text style={s.hoje}>Hoje</Text>
                              ) : undefined
                            }
                            ultimo={i === filtrados.length - 1}
                            aoPressionar={() =>
                              router.push({
                                pathname: "/(tabs)/agenda",
                                params: { vooId: v.id },
                              })
                            }
                          />
                        );
                      })}
                    </>
                  ) : (
                    <View style={s.vazio}>
                      <Text style={s.vazioTitulo}>Nenhuma pendência</Text>
                      <Text style={s.vazioApoio}>
                        Voos em solo, em rota e confirmados aparecerão aqui.
                      </Text>
                    </View>
                  )}
                </GrupoLista>
              </View>
            )}

            <Text style={s.rodape}>{dataExtenso}</Text>
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Menu */}
      <FolhaIOS
        visivel={menuVisivel}
        titulo="Todos os menus"
        aoFechar={() => setMenuVisivel(false)}
        rotuloAcao="Atalhos"
        aoAcao={() => {
          setMenuVisivel(false);
          setConfigVisivel(true);
        }}
      >
        <GrupoLista sobreFolha>
          {MENU_NAVEGACAO.map((item, i) => (
            <LinhaLista
              key={item.titulo}
              icone={item.icone}
              cor={COR_MENU[item.titulo] ?? ios.azul}
              titulo={item.titulo}
              ultimo={i === MENU_NAVEGACAO.length - 1}
              aoPressionar={() => {
                setMenuVisivel(false);
                router.push(item.path);
              }}
            />
          ))}
        </GrupoLista>
      </FolhaIOS>

      {/* Local da meteorologia */}
      <FolhaIOS
        visivel={localConfigVisivel}
        titulo="Local do tempo"
        rotuloCancelar="Cancelar"
        rotuloAcao={salvandoLocal ? "Salvando…" : "Salvar"}
        desabilitarAcao={salvandoLocal}
        aoFechar={() => setLocalConfigVisivel(false)}
        aoAcao={() => void salvarLocal()}
      >
        <Text style={s.legendaFolha}>
          Informe o código ICAO do aeródromo ou use a sua localização.
        </Text>
        <GrupoLista sobreFolha>
          <View style={s.campoLinha}>
            <Text style={s.campoRotulo}>ICAO</Text>
            <TextInput
              accessibilityLabel="Código ICAO do local"
              value={icaoLocal}
              onChangeText={(valor) =>
                setIcaoLocal(valor.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))
              }
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={4}
              placeholder="SBGR"
              placeholderTextColor={ios.rotuloTer}
              selectionColor={ios.azul}
              style={s.campoInput}
            />
          </View>
        </GrupoLista>
        {!!erroLocal && <Text style={s.erroFolha}>{erroLocal}</Text>}
        <GrupoLista sobreFolha>
          <LinhaLista
            icone="navigation"
            cor={ios.azul}
            titulo="Usar localização atual"
            semSeta
            ultimo
            desabilitado={salvandoLocal}
            aoPressionar={() => void usarLocalAtual()}
          />
        </GrupoLista>
      </FolhaIOS>

      {/* Atalhos */}
      <FolhaIOS
        visivel={configVisivel}
        titulo="Atalhos"
        aoFechar={() => setConfigVisivel(false)}
      >
        <Text style={s.legendaFolha}>
          Escolha até 4 itens para a tela inicial ({atalhosVisiveis.length}/4).
        </Text>
        <GrupoLista sobreFolha>
          {ATALHOS.map((item, i) => {
            const ativo = atalhosVisiveis.includes(item.id);
            const bloqueado = !ativo && atalhosVisiveis.length >= 4;
            return (
              <LinhaLista
                key={item.id}
                icone={item.icone}
                cor={CORES_ATALHO[item.id][1]}
                titulo={item.rotulo}
                apoio={item.apoio}
                semSeta
                desabilitado={bloqueado}
                ultimo={i === ATALHOS.length - 1}
                fim={
                  ativo ? (
                    <Simbolo nome="check" size={17} color={ios.azul} />
                  ) : undefined
                }
                aoPressionar={() => alternarAtalho(item.id)}
              />
            );
          })}
        </GrupoLista>
      </FolhaIOS>

      {/* METAR / TAF */}
      <FolhaIOS
        visivel={boletim !== null}
        titulo={`${boletim ?? ""} · ${icaoAtual}`}
        aoFechar={() => setBoletim(null)}
      >
        <View style={s.boletimCaixa}>
          <Text selectable style={s.boletimTexto}>
            {(boletim === "TAF" ? clima?.taf : clima?.metar) ||
              "Mensagem indisponível."}
          </Text>
        </View>
        <Text style={s.legendaFolha}>
          Leitura informativa. Confirme sempre nos canais oficiais antes do voo.
        </Text>
      </FolhaIOS>
    </View>
  );
}

const COR_MENU: Record<string, string> = {
  "Início": ios.azul,
  "Meus voos": ios.azul,
  "Diário de bordo": ios.ciano,
  "Plano de voo": ios.ciano,
  "Despesas e relatórios": ios.laranja,
  Financeiro: ios.verde,
  Manutenção: ios.vermelho,
  "Férias": ios.amarelo,
  "Minhas horas": ios.roxo,
  "Notificações": ios.vermelho,
  "Meu perfil": ios.cinza,
};

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1226" },
  safe: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 140, gap: 18 },
  barra: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  perfil: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 26,
    backgroundColor: "rgba(18,34,58,0.48)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: "rgba(255,255,255,0.4)",
  },
  saudacao: { fontSize: 13, color: "rgba(255,255,255,0.78)" },
  nome: { fontSize: 17, fontWeight: "600", color: "#FFFFFF" },
  acoes: { flexDirection: "row", gap: 10 },
  secao: { gap: 12 },
  secaoLinha: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  secaoTituloLinha: { flexDirection: "row", alignItems: "center", gap: 8 },
  secaoTitulo: { fontSize: 22, fontWeight: "700", color: "#FFFFFF" },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ios.vermelho,
  },
  badgeTexto: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
  verTodas: { fontSize: 17, color: "#FFFFFF", fontWeight: "500" },
  hoje: { fontSize: 15, fontWeight: "600", color: ios.azul },
  vazio: { padding: 20, alignItems: "center", gap: 4 },
  vazioTitulo: { fontSize: 17, fontWeight: "600", color: "#FFFFFF" },
  vazioApoio: { fontSize: 13, color: ios.rotuloSec, textAlign: "center" },
  rodape: {
    textAlign: "center",
    fontSize: 13,
    color: "rgba(255,255,255,0.6)",
    marginTop: -4,
  },
  legendaFolha: { fontSize: 13, color: ios.rotuloSec, paddingHorizontal: 4 },
  erroFolha: { fontSize: 13, color: ios.vermelho, paddingHorizontal: 4, marginTop: -8 },
  campoLinha: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
  },
  campoRotulo: { fontSize: 17, color: "#FFFFFF", width: 56 },
  campoInput: {
    flex: 1,
    fontSize: 17,
    color: "#FFFFFF",
    letterSpacing: 2,
    paddingVertical: 12,
  },
  boletimCaixa: {
    backgroundColor: ios.grupo,
    borderRadius: 16,
    padding: 16,
    borderCurve: "continuous",
  },
  boletimTexto: {
    fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }),
    fontSize: 14,
    lineHeight: 21,
    color: "#FFFFFF",
  },
});
