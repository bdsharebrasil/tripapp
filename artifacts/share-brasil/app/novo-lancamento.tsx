import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";
import { CampoTexto, Escolha } from "@/src/components/CamposOperacao";
import { FotoAeronave } from "@/src/components/FotoAeronave";
import { SeletorNumeroVoo, type VooExistente } from "@/src/components/SeletorNumeroVoo";
import {
  Botao,
  BotaoIcone,
  ErroConsulta,
  Icon,
  Tela,
  Toque,
  tema,
  type Icone,
} from "@/src/components/ui";
import { ApiError, apiFetch } from "@/src/lib/api";
import type { PerfilCompleto } from "@/src/lib/perfil";
import {
  API_DIARIO,
  dataValida,
  minutosOperacao,
  naturezas,
  type DiarioMensalResposta,
  type ModoCelula,
} from "@/src/features/diario/modelo";

const camposHorario = [
  ["tempo_ac", "Acionamento (AC)"],
  ["tempo_dep", "Decolagem (DEP)"],
  ["tempo_pou", "Pouso (POU)"],
  ["tempo_cor", "Corte (COR)"],
] as const;

const PASSOS: { titulo: string; apoio: string; icone: Icone }[] = [
  {
    titulo: "Voo",
    apoio: "Defina a data, o número e a natureza da operação.",
    icone: "airplane",
  },
  {
    titulo: "Rota",
    apoio: "Informe a origem e o destino do voo.",
    icone: "map",
  },
  {
    titulo: "Horários",
    apoio: "Registre os horários operacionais em UTC.",
    icone: "clock",
  },
  {
    titulo: "Tripulação",
    apoio: "Confirme o comandante e, se houver, o copiloto.",
    icone: "users",
  },
  {
    titulo: "Revisão",
    apoio: "Confira as informações antes de gravar.",
    icone: "file-text",
  },
];
const ULTIMO_PASSO = PASSOS.length - 1;
const decimal = /^\d+(?:[.,]\d+)?$/;

const formatarMinutos = (total: number) =>
  `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;

const formatarData = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");

function Metrica({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={s.metrica}>
      <Text style={s.rotuloMetrica}>{rotulo}</Text>
      <Text style={s.valorMetrica}>{valor}</Text>
    </View>
  );
}

function LinhaResumo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={s.linhaResumo}>
      <Text style={s.rotuloResumo}>{rotulo}</Text>
      <Text style={s.valorResumo} numberOfLines={2}>
        {valor}
      </Text>
    </View>
  );
}

export default function NovoLancamento() {
  const router = useRouter();
  const { aeronaveId, diarioMesId, competencia, matricula, modoAnterior } =
    useLocalSearchParams<{
      aeronaveId?: string;
      diarioMesId?: string;
      competencia?: string;
      matricula?: string;
      modoAnterior?: string;
    }>();
  const hoje = new Date().toISOString().slice(0, 10);
  const mes = competencia || "";
  const [passo, setPasso] = useState(0);
  const [data, setData] = useState(
    hoje.startsWith(mes) ? hoje : `${mes}-01`,
  );
  const [numeroVoo, setNumeroVoo] = useState("");
  const [natureza, setNatureza] = useState("");
  const [origem, setOrigem] = useState(""),
    [destino, setDestino] = useState("");
  const [sic, setSic] = useState("");
  const [horarios, setHorarios] = useState({
    tempo_ac: "",
    tempo_dep: "",
    tempo_pou: "",
    tempo_cor: "",
  });
  const [mesId, setMesId] = useState(diarioMesId);
  const [modo, setModo] = useState<ModoCelula>(
    modoAnterior === "tvoo" ? "tvoo" : "tempo_total",
  );
  const [celula, setCelula] = useState(""),
    [revisao, setRevisao] = useState("");
  const [erro, setErro] = useState(""),
    [salvando, setSalvando] = useState(false);

  const ano = Number(mes.slice(0, 4));
  const mesNumero = Number(mes.slice(5, 7));
  const monthLabel = new Date(`${mes}-01T12:00:00`).toLocaleDateString(
    "pt-BR",
    { month: "long", year: "numeric" },
  );
  const consulta = useQuery({
    queryKey: ["diario-mensal", aeronaveId, mes],
    queryFn: ({ signal }) =>
      apiFetch<DiarioMensalResposta>(
        `${API_DIARIO}/detalhes?aeronave_id=${encodeURIComponent(aeronaveId || "")}&ano=${ano}&mes=${mesNumero}`,
        { signal },
      ),
    enabled: Boolean(aeronaveId && mes),
  });
  const perfil = useQuery({
    queryKey: ["perfil"],
    queryFn: ({ signal }) =>
      apiFetch<PerfilCompleto>("/api/colaborador/perfil", { signal }),
  });

  const dados = consulta.data;
  const aeronave = dados?.aeronave;
  const diario = dados?.diario_mes;
  const fechado = Boolean(Number(diario?.fechado));
  const bloqueado = !dados || fechado;
  const picCanac = (
    perfil.data?.perfil?.canac ||
    perfil.data?.tripulante?.canac ||
    ""
  ).trim();
  const piloto =
    perfil.data?.perfil?.nome_exibicao ||
    perfil.data?.perfil?.nome_completo ||
    "Piloto";
  const primeiroMes = !mesId && !modoAnterior;
  const duracao = minutosOperacao(
    camposHorario.map(([chave]) => horarios[chave]),
  );

  const lancamentos = useMemo(() => dados?.lancamentos ?? [], [dados]);
  const opcoesVoo = useMemo<VooExistente[]>(() => {
    const vistos = new Set<string>();
    return [...lancamentos]
      .sort(
        (a, b) =>
          b.data_registro.localeCompare(a.data_registro) ||
          b.numero_sequencial - a.numero_sequencial,
      )
      .flatMap((lancamento) => {
        const numero = (lancamento.numero_voo || "").trim();
        const chave = numero.toLocaleUpperCase("pt-BR");
        if (!numero || vistos.has(chave)) return [];
        vistos.add(chave);
        return [
          {
            id: lancamento.id,
            numero,
            rota: `${lancamento.aerodromo_partida_icao || "—"} → ${lancamento.aerodromo_chegada_icao || "—"}`,
            data: formatarData(lancamento.data_registro),
          },
        ];
      });
  }, [lancamentos]);
  const selecionarNumeroVoo = (numero: string) => {
    setNumeroVoo(numero);
    const opcao = opcoesVoo.find(
      (item) =>
        item.numero.trim().toLocaleUpperCase("pt-BR") ===
        numero.trim().toLocaleUpperCase("pt-BR"),
    );
    const lancamento = lancamentos.find((item) => item.id === opcao?.id);
    if (!lancamento) return;

    setData(lancamento.data_registro.slice(0, 10));
    setOrigem(lancamento.aerodromo_partida_icao || "");
    setDestino(lancamento.aerodromo_chegada_icao || "");
    if (lancamento.natureza_voo) setNatureza(lancamento.natureza_voo);
    setHorarios({
      tempo_ac: lancamento.tempo_ac || "",
      tempo_dep: lancamento.tempo_dep || "",
      tempo_pou: lancamento.tempo_pou || "",
      tempo_cor: lancamento.tempo_cor || "",
    });
    setSic(lancamento.sic_canac || "");
  };
  const ultimaChegada = useMemo(() => {
    const ordenados = [...lancamentos].sort(
      (a, b) => a.numero_sequencial - b.numero_sequencial,
    );
    return ordenados[ordenados.length - 1]?.aerodromo_chegada_icao || "";
  }, [lancamentos]);

  useEffect(() => {
    if (ultimaChegada) setOrigem((atual) => atual || ultimaChegada);
  }, [ultimaChegada]);

  const validarPasso = (etapa: number): string | null => {
    if (etapa === 0) {
      if (
        !dataValida(data) ||
        !data.startsWith(mes + "-") ||
        data > hoje
      )
        return "Informe uma data de voo dentro do mês selecionado, até hoje.";
      if (!natureza) return "Selecione a natureza do voo.";
      if (
        primeiroMes &&
        (!decimal.test(celula) || (revisao && !decimal.test(revisao)))
      )
        return "Informe a leitura inicial de célula em horas decimais e confira a próxima revisão.";
    }
    if (etapa === 1 && (!origem.trim() || !destino.trim()))
      return "Informe o aeródromo de partida e o de chegada.";
    if (etapa === 2 && !duracao)
      return "Confira os quatro horários UTC. Acionamento, decolagem, pouso e corte precisam estar em sequência.";
    if (etapa === 3) {
      if (!picCanac)
        return "Seu CANAC não está cadastrado no perfil. Atualize o cadastro para continuar.";
      if (sic.trim() && sic.trim() === picCanac)
        return "Confira os CANAC do comandante e do copiloto.";
    }
    return null;
  };

  const avancar = () => {
    const mensagem = validarPasso(passo);
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    setErro("");
    setPasso((atual) => Math.min(atual + 1, ULTIMO_PASSO));
  };
  const voltar = () => {
    setErro("");
    if (passo === 0) router.back();
    else setPasso((atual) => atual - 1);
  };
  const irPara = (etapa: number) => {
    if (etapa > passo) return;
    setErro("");
    setPasso(etapa);
  };

  const salvar = async () => {
    if (!aeronaveId || !mes || salvando) return;
    for (let etapa = 0; etapa < ULTIMO_PASSO; etapa++) {
      const mensagem = validarPasso(etapa);
      if (mensagem) {
        setPasso(etapa);
        setErro(mensagem);
        return;
      }
    }
    if (fechado) {
      setErro("Este diário está fechado e não aceita novos lançamentos.");
      return;
    }
    setErro("");
    setSalvando(true);
    try {
      let id = mesId;
      if (!id) {
        const unidade = modo === "tvoo" ? "tvoo" : "ttotal";
        try {
          const criado = await apiFetch<{ id: string }>(API_DIARIO + "/mes", {
            method: "POST",
            body: JSON.stringify({
              aeronave_id: aeronaveId,
              ano,
              mes: mesNumero,
              modo_celula: modo,
              ...(primeiroMes
                ? {
                    ["celula_anterior_" + unidade]: Number(
                      celula.replace(",", "."),
                    ),
                  }
                : {}),
              ...(primeiroMes && revisao
                ? {
                    ["celula_prox_revisao_" + unidade]: Number(
                      revisao.replace(",", "."),
                    ),
                  }
                : {}),
            }),
          });
          id = criado.id;
        } catch (e) {
          const conflito =
            e instanceof ApiError && e.status === 409
              ? (e.body as { error?: string; id?: string } | null)
              : null;
          if (conflito?.error !== "diario_mes_ja_existe" || !conflito.id)
            throw e;
          id = conflito.id;
        }
        setMesId(id);
      }
      await apiFetch(API_DIARIO + "/lancamentos", {
        method: "POST",
        body: JSON.stringify({
          diario_mes_id: id,
          aeronave_id: aeronaveId,
          data_registro: data,
          numero_voo: numeroVoo.trim() || null,
          aerodromo_partida: origem.trim(),
          aerodromo_chegada: destino.trim(),
          pic_canac: picCanac,
          sic_canac: sic.trim() || null,
          natureza_voo: natureza,
          ...horarios,
        }),
      });
      router.back();
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : "Não foi possível salvar o lançamento.",
      );
    } finally {
      setSalvando(false);
    }
  };

  if (!aeronaveId || !mes) {
    return (
      <Tela edges={["top", "bottom"]}>
        <View style={s.topo}>
          <BotaoIcone
            icone="chevron-left"
            rotulo="Voltar"
            onPress={() => router.back()}
          />
          <Text style={s.topoMatricula}>Novo lançamento</Text>
        </View>
        <View style={s.conteudo}>
          <Botao
            texto="Escolher aeronave e mês"
            onPress={() => router.replace("/diario-bordo")}
          />
        </View>
      </Tela>
    );
  }

  const statusDiario = consulta.isLoading
    ? "Verificando o diário…"
    : consulta.isError
      ? "Falha ao consultar o diário"
      : fechado
        ? "Diário do mês encerrado"
        : diario
          ? "Diário aberto para lançamentos"
          : "Diário será aberto neste lançamento";
  const statusOk = Boolean(diario) && !fechado && !consulta.isError;
  const etapa = PASSOS[passo];
  const resumoLinhas = [
    {
      passo: 0,
      titulo: "Voo",
      linhas: [
        { rotulo: "Data", valor: data },
        { rotulo: "Número", valor: numeroVoo.trim() || "—" },
        { rotulo: "Natureza", valor: natureza || "—" },
        ...(primeiroMes
          ? [
              {
                rotulo: "Base da célula",
                valor:
                  modo === "tvoo"
                    ? "Tempo de voo (DEP–POU)"
                    : "Tempo total (AC–COR)",
              },
              { rotulo: "Célula inicial", valor: celula ? `${celula} h` : "—" },
              { rotulo: "Próxima revisão", valor: revisao ? `${revisao} h` : "—" },
            ]
          : []),
      ],
    },
    {
      passo: 1,
      titulo: "Rota",
      linhas: [
        { rotulo: "Partida", valor: origem.trim() || "—" },
        { rotulo: "Chegada", valor: destino.trim() || "—" },
      ],
    },
    {
      passo: 2,
      titulo: "Horários UTC",
      linhas: [
        {
          rotulo: "AC / DEP / POU / COR",
          valor: camposHorario.map(([chave]) => horarios[chave] || "--:--").join(" / "),
        },
        {
          rotulo: "Tempo de voo",
          valor: duracao ? formatarMinutos(duracao.voo) : "—",
        },
        {
          rotulo: "Tempo total",
          valor: duracao ? formatarMinutos(duracao.total) : "—",
        },
      ],
    },
    {
      passo: 3,
      titulo: "Tripulação",
      linhas: [
        { rotulo: "Comandante", valor: `${piloto} · CANAC ${picCanac || "—"}` },
        { rotulo: "Copiloto (CANAC)", valor: sic.trim() || "—" },
      ],
    },
  ];

  return (
    <Tela edges={["top", "bottom"]}>
      <View style={s.topo}>
        <BotaoIcone icone="chevron-left" rotulo="Voltar" onPress={voltar} />
        <View style={s.topoCentro}>
          <Text style={s.topoMatricula} numberOfLines={1}>
            {aeronave?.matricula_registro || matricula || "Aeronave"}
          </Text>
          <Text style={s.topoMes}>{monthLabel}</Text>
        </View>
        <View style={s.contador}>
          <Text style={s.contadorTexto}>
            {passo + 1}/{PASSOS.length}
          </Text>
        </View>
      </View>
      <View style={s.progresso}>
        {PASSOS.map((item, indice) => (
          <Toque
            key={item.titulo}
            accessibilityRole="button"
            accessibilityLabel={`Etapa ${indice + 1}: ${item.titulo}`}
            accessibilityState={{ selected: indice === passo }}
            disabled={indice > passo}
            haptico={false}
            onPress={() => irPara(indice)}
            style={[s.segmento, indice <= passo && s.segmentoConcluido]}
          />
        ))}
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.conteudo}
      >
        <View style={s.cartaoAeronave}>
          <Image
            source={require("../assets/images/ceu-asa.jpg")}
            style={s.fotoFundo}
            resizeMode="cover"
          />
          <FotoAeronave uri={aeronave?.image_url} style={s.fotoFundo} />
          <View style={s.veu} />
          <View style={s.textoAeronave}>
            <Text style={s.kicker}>Diário de bordo</Text>
            <View>
              <Text style={s.matricula}>
                {aeronave?.matricula_registro || matricula || "Aeronave"}
              </Text>
              <Text style={s.modelo}>
                {[aeronave?.fabricante, aeronave?.modelo]
                  .filter(Boolean)
                  .join(" ") || "Modelo não informado"}
              </Text>
            </View>
            <Text
              style={[
                s.pilula,
                statusOk ? s.pilulaOk : s.pilulaAlerta,
              ]}
            >
              {statusDiario}
            </Text>
          </View>
        </View>

        {consulta.isError && (
          <ErroConsulta
            mensagem="Não foi possível validar o diário deste mês. Tente novamente antes de continuar."
            atualizar={() => void consulta.refetch()}
          />
        )}

        <View style={s.cartaoPasso}>
          <View style={s.iconePasso}>
            <Icon name={etapa.icone} size={20} color={tema.destaque} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.tituloPasso}>{etapa.titulo}</Text>
            <Text style={s.apoioPasso}>{etapa.apoio}</Text>
          </View>
        </View>

        <Animated.View
          key={`passo-${passo}`}
          entering={FadeInRight.duration(220)}
          style={{ gap: 14 }}
        >
        {passo === 0 && (
          <>
            <View style={s.bloco}>
              <View style={s.linhaDupla}>
                <View style={s.metade}>
                  <CampoTexto
                    rotulo="Data do voo (AAAA-MM-DD)"
                    value={data}
                    onChangeText={setData}
                    maxLength={10}
                  />
                </View>
                <View style={s.metade}>
                  <Text style={s.rotulo}>Número do voo (opcional)</Text>
                  <SeletorNumeroVoo
                    valor={numeroVoo}
                    opcoes={opcoesVoo}
                    mes={monthLabel}
                    carregando={consulta.isLoading}
                    alterar={selecionarNumeroVoo}
                  />
                </View>
              </View>
              <Escolha
                rotulo="Natureza do voo"
                opcoes={naturezas.map((nome) => ({ id: nome, nome }))}
                valor={natureza}
                alterar={setNatureza}
              />
            </View>
            {primeiroMes && (
              <View style={s.bloco}>
                <Text style={s.rotuloSecao}>Início do diário</Text>
                <Text style={s.apoioPasso}>
                  Informe a célula atual para abrir o diário deste mês.
                </Text>
                <Escolha
                  rotulo="Base da célula"
                  opcoes={[
                    { id: "tempo_total", nome: "Tempo total (AC–COR)" },
                    { id: "tvoo", nome: "Tempo de voo (DEP–POU)" },
                  ]}
                  valor={modo}
                  alterar={(valor) => setModo(valor as ModoCelula)}
                />
                <CampoTexto
                  rotulo="Célula no início do mês (horas decimais)"
                  keyboardType="decimal-pad"
                  value={celula}
                  onChangeText={setCelula}
                />
                <CampoTexto
                  rotulo="Próxima revisão (horas decimais, opcional)"
                  keyboardType="decimal-pad"
                  value={revisao}
                  onChangeText={setRevisao}
                />
              </View>
            )}
          </>
        )}

        {passo === 1 && (
          <View style={s.bloco}>
            <CampoTexto
              rotulo="Aeródromo de partida (ICAO)"
              value={origem}
              onChangeText={setOrigem}
              autoCapitalize="characters"
              maxLength={4}
            />
            {!!ultimaChegada && (
              <Text style={s.apoioPasso}>
                Preenchido com a última chegada registrada no mês ({ultimaChegada}).
              </Text>
            )}
            <CampoTexto
              rotulo="Aeródromo de chegada (ICAO)"
              value={destino}
              onChangeText={setDestino}
              autoCapitalize="characters"
              maxLength={4}
            />
          </View>
        )}

        {passo === 2 && (
          <View style={s.bloco}>
            <View style={s.linhaDupla}>
              {camposHorario.slice(0, 2).map(([chave, rotulo]) => (
                <View key={chave} style={s.metade}>
                  <CampoTexto
                    rotulo={rotulo}
                    placeholder="HH:MM"
                    value={horarios[chave]}
                    maxLength={5}
                    onChangeText={(valor) =>
                      setHorarios((anterior) => ({ ...anterior, [chave]: valor }))
                    }
                  />
                </View>
              ))}
            </View>
            <View style={s.linhaDupla}>
              {camposHorario.slice(2).map(([chave, rotulo]) => (
                <View key={chave} style={s.metade}>
                  <CampoTexto
                    rotulo={rotulo}
                    placeholder="HH:MM"
                    value={horarios[chave]}
                    maxLength={5}
                    onChangeText={(valor) =>
                      setHorarios((anterior) => ({ ...anterior, [chave]: valor }))
                    }
                  />
                </View>
              ))}
            </View>
            <View style={s.linhaDupla}>
              <Metrica
                rotulo="Tempo de voo"
                valor={duracao ? formatarMinutos(duracao.voo) : "--:--"}
              />
              <Metrica
                rotulo="Tempo total"
                valor={duracao ? formatarMinutos(duracao.total) : "--:--"}
              />
            </View>
            <Text style={s.apoioPasso}>
              Horários em UTC. O tempo de voo é calculado de DEP a POU.
            </Text>
          </View>
        )}

        {passo === 3 && (
          <>
            <View style={s.bloco}>
              <View style={s.linhaTripulante}>
                <View style={s.iconePasso}>
                  <Icon name="user" size={18} color={tema.destaque} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.rotuloSecao}>Comandante (PIC)</Text>
                  <Text style={s.tituloPasso}>
                    {perfil.isLoading ? "Carregando perfil…" : piloto}
                  </Text>
                  <Text style={s.apoioPasso}>CANAC: {picCanac || "—"}</Text>
                </View>
                <Text style={[s.pilula, s.pilulaOk]}>Automático</Text>
              </View>
            </View>
            <View style={s.bloco}>
              <Text style={s.rotuloSecao}>Copiloto (SIC) · opcional</Text>
              <CampoTexto
                rotulo="CANAC do copiloto"
                value={sic}
                onChangeText={setSic}
                placeholder="Nº CANAC"
                keyboardType="number-pad"
              />
            </View>
            {!perfil.isLoading && !picCanac && (
              <Text accessibilityRole="alert" style={s.erro}>
                Seu perfil não possui CANAC. O lançamento não poderá ser salvo sem esse identificador.
              </Text>
            )}
          </>
        )}

        {passo === ULTIMO_PASSO && (
          <View style={{ gap: 12 }}>
            {resumoLinhas.map((secao) => (
              <Toque
                key={secao.passo}
                accessibilityRole="button"
                accessibilityLabel={`Editar ${secao.titulo}`}
                onPress={() => setPasso(secao.passo)}
                style={s.cartaoResumo}
              >
                <View style={s.cabecalhoResumo}>
                  <Text style={s.tituloResumo}>{secao.titulo}</Text>
                  <View style={s.editar}>
                    <Icon name="edit-3" size={14} color={tema.azul} />
                    <Text style={s.textoEditar}>Editar</Text>
                  </View>
                </View>
                {secao.linhas.map((linha) => (
                  <LinhaResumo
                    key={linha.rotulo}
                    rotulo={linha.rotulo}
                    valor={linha.valor}
                  />
                ))}
              </Toque>
            ))}
          </View>
        )}

        {!!erro && (
          <Text accessibilityRole="alert" style={s.erro}>
            {erro}
          </Text>
        )}
        </Animated.View>
      </ScrollView>

      <View style={s.rodape}>
        <View style={{ flex: 1 }}>
          <Botao
            texto={passo === 0 ? "Sair" : "Anterior"}
            secundario
            onPress={voltar}
          />
        </View>
        <View style={{ flex: 2 }}>
          {passo < ULTIMO_PASSO ? (
            <Botao texto="Continuar" onPress={avancar} />
          ) : (
            <Botao
              texto="Salvar lançamento"
              carregando={salvando}
              disabled={bloqueado}
              onPress={() => void salvar()}
            />
          )}
        </View>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  topo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
  },
  topoCentro: { flex: 1, alignItems: "center" },
  topoMatricula: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  topoMes: { color: tema.suave, fontSize: 12, textTransform: "capitalize" },
  contador: {
    minWidth: 48,
    height: 40,
    borderRadius: 14,
    backgroundColor: tema.elevado,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  contadorTexto: {
    color: tema.destaque,
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
  },
  progresso: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  segmento: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: tema.borda,
  },
  segmentoConcluido: { backgroundColor: tema.azul },
  conteudo: { padding: 18, paddingBottom: 28, gap: 14 },
  cartaoAeronave: {
    height: 170,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: tema.elevado,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tema.borda,
  },
  fotoFundo: StyleSheet.absoluteFill,
  veu: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(6,12,26,0.55)",
  },
  textoAeronave: {
    flex: 1,
    justifyContent: "space-between",
    padding: 16,
  },
  kicker: {
    color: tema.verde,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  matricula: {
    color: "#FFFFFF",
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  modelo: { color: "#D5DCEB", fontSize: 13, marginTop: 2 },
  pilula: {
    alignSelf: "flex-start",
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  pilulaOk: { color: tema.verde, backgroundColor: "#6FCF9729" },
  pilulaAlerta: { color: tema.destaque, backgroundColor: "#F4C54229" },
  cartaoPasso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: tema.superficie,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tema.borda,
  },
  iconePasso: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: tema.elevado,
    alignItems: "center",
    justifyContent: "center",
  },
  tituloPasso: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  apoioPasso: { color: tema.suave, fontSize: 13, lineHeight: 18 },
  bloco: {
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: tema.superficie,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tema.borda,
  },
  rotuloSecao: {
    color: tema.suave,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  rotulo: { color: tema.suave, fontSize: 14, marginBottom: 6 },
  linhaDupla: { flexDirection: "row", gap: 12 },
  metade: { flex: 1, gap: 6 },
  metrica: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    backgroundColor: tema.elevado,
    gap: 4,
  },
  rotuloMetrica: {
    color: tema.suave,
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
  },
  valorMetrica: {
    color: tema.destaque,
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    fontVariant: ["tabular-nums"],
  },
  linhaTripulante: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cartaoResumo: {
    padding: 16,
    gap: 10,
    borderRadius: 22,
    backgroundColor: tema.superficie,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: tema.borda,
  },
  cabecalhoResumo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tituloResumo: {
    color: tema.texto,
    fontFamily: "Inter_700Bold",
    fontSize: 15,
  },
  editar: { flexDirection: "row", alignItems: "center", gap: 4 },
  textoEditar: {
    color: tema.azul,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  linhaResumo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  rotuloResumo: { color: tema.suave, fontSize: 13 },
  valorResumo: {
    flexShrink: 1,
    color: tema.texto,
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    textAlign: "right",
  },
  erro: {
    color: tema.perigo,
    fontSize: 14,
    lineHeight: 20,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#FF8A8A14",
  },
  rodape: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: tema.borda,
    backgroundColor: tema.fundo,
  },
});
