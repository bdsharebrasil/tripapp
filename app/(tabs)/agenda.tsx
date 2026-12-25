import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Modal, StyleSheet, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiFetch } from "@/src/lib/api";
import { abrirBriefingPdf } from "@/src/lib/briefing-pdf";
import { VoosHomeScreen } from "@/src/features/voos/VoosHomeScreen";
import { BriefingVooScreen } from "@/src/features/voos/BriefingVooScreen";
import { ChecklistPreVooScreen } from "@/src/features/voos/ChecklistPreVooScreen";
import { HorariosVooScreen } from "@/src/features/voos/HorariosVooScreen";
import type {
  BriefingVoo,
  ChecklistPreVooVoo,
  EstadoItemChecklist,
  HorariosRegistro,
  MeteorologiaAerodromo,
  ShareUiState,
  Voo,
} from "@/src/features/voos/tipos";

type FlightApi = {
  id: string;
  numero_voo?: string;
  origem?: string;
  destino?: string;
  origem_cidade?: string;
  destino_cidade?: string;
  data_agendada?: string;
  horario_previsto_agendamento?: string;
  duracao?: string | number;
  matricula_registro?: string;
  modelo?: string;
  status?: string;
  cliente_razao_social?: string | null;
  socio_nome?: string | null;
  piloto_nome?: string | null;
  copiloto_nome?: string | null;
  pernas?: {
    id?: string;
    numero?: number;
    origem?: string;
    destino?: string;
    horario_ac?: string | null;
    horario_dep?: string | null;
    horario_pouso?: string | null;
    horario_corte?: string | null;
  }[];
};

type DetailApi = {
  voo: FlightApi & { mensagem?: string | null };
  jornadas: {
    id: string;
    status: string;
    pernas: {
      id: string;
      numero: number;
      origem: string;
      destino: string;
      horario_ac?: string | null;
      horario_dep?: string | null;
      horario_pouso?: string | null;
      horario_corte?: string | null;
    }[];
  }[];
};

type TelaAtiva =
  | { tipo: "lista" }
  | { tipo: "briefing"; voo: Voo; briefing: BriefingVoo; meteo: MeteorologiaAerodromo[] }
  | { tipo: "checklist"; voo: Voo; checklist: ChecklistPreVooVoo }
  | { tipo: "horarios"; voo: Voo; pernaId: string; jornadaId: string };

const hhmm = (v?: string | null) =>
  v ? String(v).match(/(\d{2}:\d{2})/)?.[1] || "" : "";

function mapearVoo(f: FlightApi): Voo {
  const statusNorm = String(f.status || "").toUpperCase();
  const status =
    statusNorm.includes("CONCLU") || statusNorm.includes("ENCERR")
      ? "CONCLUIDO"
      : statusNorm.includes("ROTA") || statusNorm.includes("VOO")
        ? "EM_ANDAMENTO"
        : statusNorm.includes("ATUAL")
          ? "ATUAL"
          : "PROGRAMADO";

  const ano = Number(String(f.data_agendada || "").slice(0, 4)) || new Date().getFullYear();
  const pernasBase = f.pernas?.length
    ? f.pernas.map((p, idx) => ({
        id: p.id || `${f.id}-perna-${idx + 1}`,
        ordem: p.numero ?? idx + 1,
        origemIcao: p.origem || f.origem || "—",
        origemCidade: f.origem_cidade || "Origem",
        destinoIcao: p.destino || f.destino || "—",
        destinoCidade: f.destino_cidade || "Destino",
        eobtUtc: hhmm(f.horario_previsto_agendamento) || "00:00",
        duracaoEstimada: String(f.duracao || "—"),
        distanciaNm: 0,
        rotaSugeridaAisweb: "DCT",
        passageiros: [],
      }))
    : [
        {
          id: `${f.id}-perna-1`,
          ordem: 1,
          origemIcao: f.origem || "—",
          origemCidade: f.origem_cidade || "Origem",
          destinoIcao: f.destino || "—",
          destinoCidade: f.destino_cidade || "Destino",
          eobtUtc: hhmm(f.horario_previsto_agendamento) || "00:00",
          duracaoEstimada: String(f.duracao || "—"),
          distanciaNm: 0,
          rotaSugeridaAisweb: "DCT",
          passageiros: [],
        },
      ];

  const tripulacao = [
    f.piloto_nome ? { nome: f.piloto_nome, funcao: "PIC", codigoAnac: "ANAC" } : null,
    f.copiloto_nome ? { nome: f.copiloto_nome, funcao: "SIC", codigoAnac: "ANAC" } : null,
  ].filter((x): x is NonNullable<typeof x> => Boolean(x));

  return {
    id: f.id,
    numeroVoo: f.numero_voo || "S/N",
    ano,
    status,
    clienteCotista: f.cliente_razao_social || f.socio_nome || "Share Brasil",
    jornadaInicioPrevisto: f.data_agendada?.slice(0, 10) || "A definir",
    aeronave: {
      matricula: f.matricula_registro || "—",
      modelo: f.modelo || "Aeronave",
    },
    tripulacao,
    pernas: pernasBase,
  };
}

function checklistInicial(): ChecklistPreVooVoo {
  return {
    somenteLeitura: false,
    concluidoEm: null,
    etapasConcluidas: [],
    nivelOleo: "",
    observacoesGerais: "",
    itens: [
      { id: "ext-1", etapaId: "despachante", rotulo: "Fuselagem, superfícies e calços", estado: "PENDENTE", observacao: "" },
      { id: "ext-2", etapaId: "despachante", rotulo: "Nível de óleo e fluidos", estado: "PENDENTE", observacao: "", tipoOleo: true },
      { id: "int-1", etapaId: "interno", rotulo: "Documentos a bordo e painel", estado: "PENDENTE", observacao: "" },
      { id: "seg-1", etapaId: "seguranca", rotulo: "Equipamentos de emergência e briefing", estado: "PENDENTE", observacao: "" },
    ],
  };
}

export default function AgendaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { vooId } = useLocalSearchParams<{ vooId?: string }>();

  const [voosRaw, setVoosRaw] = useState<FlightApi[]>([]);
  const [atualizando, setAtualizando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [online, setOnline] = useState(true);
  const [pendentesSync, setPendentesSync] = useState(0);
  const [jornadasPorVoo, setJornadasPorVoo] = useState<Record<string, DetailApi["jornadas"]>>({});
  const [horariosPorPerna, setHorariosPorPerna] = useState<Record<string, HorariosRegistro>>({});
  const [tela, setTela] = useState<TelaAtiva>({ tipo: "lista" });
  const loaded = useRef(false);

  const carregarVoos = useCallback(async () => {
    if (loaded.current) setAtualizando(true);
    try {
      const res = await apiFetch<{ voos: FlightApi[] }>("/api/colaborador/meus-voos");
      setVoosRaw(res.voos || []);
      setOnline(true);
    } catch (e) {
      setOnline(false);
      Alert.alert(
        "Agenda",
        e instanceof Error ? e.message : "Não foi possível consultar sua agenda.",
      );
    } finally {
      loaded.current = true;
      setAtualizando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void carregarVoos();
    }, [carregarVoos]),
  );

  const abrirDetalheApi = useCallback(async (id: string) => {
    const detalhe = await apiFetch<DetailApi>(
      `/api/colaborador/meus-voos/${encodeURIComponent(id)}`,
    );
    setJornadasPorVoo((prev) => ({ ...prev, [id]: detalhe.jornadas || [] }));

    const novosHorarios: Record<string, HorariosRegistro> = {};
    (detalhe.jornadas || []).forEach((j) => {
      (j.pernas || []).forEach((p) => {
        novosHorarios[p.id] = {
          acionamentoUtc: hhmm(p.horario_ac),
          decolagemUtc: hhmm(p.horario_dep),
          pousoUtc: hhmm(p.horario_pouso),
          corteUtc: hhmm(p.horario_corte),
          statusSync: "SINCRONIZADO",
        };
      });
    });
    setHorariosPorPerna((prev) => ({ ...prev, ...novosHorarios }));
    return detalhe;
  }, []);

  useEffect(() => {
    if (!vooId) return;
    void (async () => {
      try {
        const det = await abrirDetalheApi(vooId);
        const voo = mapearVoo(det.voo);
        const briefing: BriefingVoo = {
          dataEmissao: det.voo.data_agendada?.slice(0, 10) || "—",
          despachante: "Coordenação Share Brasil",
          combustivelBlocoKg: "—",
          combustivelViagemKg: "—",
          combustivelAlternativaKg: "—",
          combustivelReservaKg: "—",
          combustivelExtraKg: "—",
          ventoMedio: "—",
          nivelInicial: "—",
          raimStatus: "OK",
          alternativaIcao: "—",
          alternativaDistNm: 0,
          alternativaTempo: "—",
          alternativaCombKg: "—",
          etowKg: 0,
          maltowKg: 1,
          itensMelRestricoes: [],
          notamsResumo: [],
          observacoesCoordenacao:
            det.voo.mensagem || "Nenhuma observação operacional cadastrada.",
        };
        setTela({ tipo: "briefing", voo, briefing, meteo: [] });
      } catch {
        // Mantém a lista caso o detalhe não abra
      }
    })();
  }, [abrirDetalheApi, vooId]);

  const { ativos, concluidos } = useMemo(() => {
    const mapeados = voosRaw.map(mapearVoo);
    return {
      ativos: mapeados.filter((v) => v.status !== "CONCLUIDO"),
      concluidos: mapeados.filter((v) => v.status === "CONCLUIDO"),
    };
  }, [voosRaw]);

  const uiState: ShareUiState = {
    atualizando,
    sincronizando,
    online,
    pendentesSync,
    conflitosSync: 0,
    notificacoesNaoLidas: 0,
    voos: ativos,
    voosConcluidos: concluidos,
  };

  const abrirBriefing = async (voo: Voo) => {
    try {
      const [det, prep] = await Promise.all([
        abrirDetalheApi(voo.id),
        apiFetch<{ versao: number }>(
          `/api/interno/agendamento/${encodeURIComponent(voo.id)}/preparacao`,
        ).catch(() => null),
      ]);

      const briefing: BriefingVoo = {
        dataEmissao: det.voo.data_agendada?.slice(0, 10) || "—",
        despachante: "Coordenação Share Brasil",
        combustivelBlocoKg: "—",
        combustivelViagemKg: "—",
        combustivelAlternativaKg: "—",
        combustivelReservaKg: "—",
        combustivelExtraKg: "—",
        ventoMedio: "—",
        nivelInicial: "—",
        raimStatus: "OK",
        alternativaIcao: "—",
        alternativaDistNm: 0,
        alternativaTempo: "—",
        alternativaCombKg: "—",
        etowKg: 0,
        maltowKg: 1,
        itensMelRestricoes: [],
        notamsResumo: [],
        observacoesCoordenacao:
          det.voo.mensagem || "Nenhuma observação operacional cadastrada.",
      };

      setTela({ tipo: "briefing", voo: mapearVoo(det.voo), briefing, meteo: [] });
      if (prep?.versao) {
        void abrirBriefingPdf(voo.id, prep.versao, voo.numeroVoo).catch(() => {});
      }
    } catch (e) {
      Alert.alert(
        "Briefing",
        e instanceof Error ? e.message : "Não foi possível abrir o briefing.",
      );
    }
  };

  const abrirHorarios = async (voo: Voo) => {
    try {
      const det = await abrirDetalheApi(voo.id);
      const jornada = det.jornadas?.[0];
      const pernaId = jornada?.pernas?.[0]?.id || voo.pernas[0]?.id || "";
      setTela({
        tipo: "horarios",
        voo: mapearVoo(det.voo),
        pernaId,
        jornadaId: jornada?.id || "",
      });
    } catch {
      setTela({
        tipo: "horarios",
        voo,
        pernaId: voo.pernas[0]?.id || "",
        jornadaId: "",
      });
    }
  };

  const salvarHorarioApi = async (
    vooIdAlvo: string,
    jornadaId: string,
    pernaId: string,
    chave: string,
    horaUtc: string,
    horaLocal: string,
  ) => {
    const campoMap: Record<string, string> = {
      acionamento: "horario_ac",
      decolagem: "horario_dep",
      pouso: "horario_pouso",
      corte: "horario_corte",
    };
    const campo = campoMap[chave];
    const hhmmUtc = horaUtc.replace(/[zZ]$/, "");

    setHorariosPorPerna((prev) => {
      const atual = prev[pernaId] ?? {};
      const patch: HorariosRegistro =
        chave === "inicio"
          ? { inicioVooUtc: horaUtc, inicioVooLocal: horaLocal }
          : chave === "acionamento"
            ? { acionamentoUtc: horaUtc, acionamentoLocal: horaLocal }
            : chave === "decolagem"
              ? { decolagemUtc: horaUtc, decolagemLocal: horaLocal }
              : chave === "pouso"
                ? { pousoUtc: horaUtc, pousoLocal: horaLocal }
                : { corteUtc: horaUtc, corteLocal: horaLocal };
      return { ...prev, [pernaId]: { ...atual, ...patch, statusSync: "PENDENTE" } };
    });

    if (!jornadaId || !pernaId || !campo || !/^\d{2}:\d{2}$/.test(hhmmUtc)) {
      setPendentesSync((n) => n + 1);
      return;
    }

    try {
      const resultado = await apiFetch<{
        diario_bordo?: {
          status: string;
          detalhe?: string;
          lancamento_id?: string;
        };
      }>(
        `/api/interno/jornadas/${encodeURIComponent(jornadaId)}/pernas/${encodeURIComponent(pernaId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ [campo]: hhmmUtc }),
        },
      );
      setHorariosPorPerna((prev) => ({
        ...prev,
        [pernaId]: { ...(prev[pernaId] ?? {}), statusSync: "SINCRONIZADO" },
      }));
      void abrirDetalheApi(vooIdAlvo).catch(() => {});
      const diario = resultado.diario_bordo;
      const diarioSincronizado =
        diario?.status === "rascunho" || diario?.status === "assinado";
      Alert.alert(
        diarioSincronizado ? "Horários e Diário atualizados" : "Horários salvos",
        diarioSincronizado
          ? "Os horários foram gravados no Worker e vinculados ao Diário de Bordo da aeronave. O lançamento permanece em rascunho até a assinatura do CMTE."
          : `Horários gravados. ${diario?.detalhe || "O Diário será criado após registrar o AC."}`,
        diarioSincronizado
          ? [
              { text: "Continuar na Agenda" },
              {
                text: "Abrir Diário",
                onPress: () =>
                  router.push({
                    pathname: "/diario-bordo",
                    params: { vooId: vooIdAlvo },
                  } as never),
              },
            ]
          : [{ text: "OK" }],
      );
    } catch {
      setPendentesSync((n) => n + 1);
    }
  };

  return (
    <View style={s.root}>
      <VoosHomeScreen
        state={uiState}
        aoAtualizar={() => void carregarVoos()}
        aoSincronizar={() => {
          setSincronizando(true);
          void carregarVoos().finally(() => {
            setSincronizando(false);
            setPendentesSync(0);
          });
        }}
        aoAbrirNotificacoes={() => router.push("/notificacoes" as never)}
        aoAbrirVoo={(voo) => void abrirBriefing(voo)}
        aoIniciarHorarios={(voo) => void abrirHorarios(voo)}
        aoAbrirChecklist={(voo) =>
          setTela({ tipo: "checklist", voo, checklist: checklistInicial() })
        }
        aoAbrirBriefing={(voo) => void abrirBriefing(voo)}
        aoAbrirPlnDoVoo={(voo) =>
          router.push({ pathname: "/plano-voo", params: { vooId: voo.id } } as never)
        }
      />

      <Modal
        visible={tela.tipo !== "lista"}
        animationType="slide"
        onRequestClose={() => setTela({ tipo: "lista" })}
      >
        <View style={[s.modalRoot, { paddingBottom: insets.bottom }]}>
          {tela.tipo === "briefing" ? (
            <BriefingVooScreen
              voo={tela.voo}
              briefing={tela.briefing}
              meteorologia={tela.meteo}
              aoVoltar={() => setTela({ tipo: "lista" })}
            />
          ) : null}

          {tela.tipo === "checklist" ? (
            <ChecklistPreVooScreen
              voo={tela.voo}
              checklist={tela.checklist}
              aoVoltar={() => setTela({ tipo: "lista" })}
              aoAtualizarItem={(itemId, estado: EstadoItemChecklist, observacao) =>
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? {
                        ...prev,
                        checklist: {
                          ...prev.checklist,
                          itens: prev.checklist.itens.map((it) =>
                            it.id === itemId ? { ...it, estado, observacao } : it,
                          ),
                        },
                      }
                    : prev,
                )
              }
              aoAtualizarNivelOleo={(nivelOleo) =>
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? { ...prev, checklist: { ...prev.checklist, nivelOleo } }
                    : prev,
                )
              }
              aoAtualizarObsGeral={(observacoesGerais) =>
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? { ...prev, checklist: { ...prev.checklist, observacoesGerais } }
                    : prev,
                )
              }
              aoMarcarTudoEtapa={(etapaId) =>
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? {
                        ...prev,
                        checklist: {
                          ...prev.checklist,
                          itens: prev.checklist.itens.map((it) =>
                            it.etapaId === etapaId
                              ? { ...it, estado: "CONCLUIDO" }
                              : it,
                          ),
                        },
                      }
                    : prev,
                )
              }
              aoConcluirEtapa={(etapaId) =>
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? {
                        ...prev,
                        checklist: {
                          ...prev.checklist,
                          etapasConcluidas: Array.from(
                            new Set([...prev.checklist.etapasConcluidas, etapaId]),
                          ),
                        },
                      }
                    : prev,
                )
              }
              aoConcluirChecklist={() => {
                setTela((prev) =>
                  prev.tipo === "checklist"
                    ? {
                        ...prev,
                        checklist: {
                          ...prev.checklist,
                          somenteLeitura: true,
                          concluidoEm: new Date().toISOString().slice(0, 16),
                        },
                      }
                    : prev,
                );
                Alert.alert("Checklist", "Checklist pré-voo concluído.");
              }}
              aoReportarOcorrencia={() =>
                router.push({
                  pathname: "/diario-bordo",
                  params: { vooId: tela.voo.id },
                } as never)
              }
            />
          ) : null}

          {tela.tipo === "horarios" ? (
            <HorariosVooScreen
              voo={tela.voo}
              pernaId={tela.pernaId}
              registro={horariosPorPerna[tela.pernaId]}
              aoVoltar={() => setTela({ tipo: "lista" })}
              aoAjustarManual={(chave, horaUtc, horaLocal) => {
                void salvarHorarioApi(
                  tela.voo.id,
                  tela.jornadaId,
                  tela.pernaId,
                  chave,
                  horaUtc,
                  horaLocal,
                );
              }}
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#090F1A" },
  modalRoot: { flex: 1, backgroundColor: "#090F1A" },
});
