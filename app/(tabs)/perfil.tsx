import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { HorasVoo } from "@/src/components/HorasVoo";
import { Avatar } from "@/src/components/Avatar";
import { ChtDigital } from "@/src/components/ChtDigital";
import { ProfileCardFull } from "@/src/components/ProfileCard";
import { DeleteButton } from "@/src/components/DeleteButton";
import {
  ErroConsulta,
  tema,
  Icon,
  Toque,
  type Icone,
} from "@/src/components/ui";
import { apiFetch } from "@/src/lib/api";
import { signOut } from "@/src/lib/session";
import {
  PerfilCompleto,
  situacaoCredencial,
  situacaoValidade,
  type NivelValidade,
} from "@/src/lib/perfil";
import { avisar } from "@/src/lib/confirmar";
import { anexarArquivo } from "@/src/lib/upload";
import { abrirArquivoPrivado } from "@/src/lib/arquivo-privado";

type Info = PerfilCompleto;
type Document = {
  id: string;
  nome_arquivo: string;
  tipo_documento?: string;
  categoria?: string;
  mime_type?: string;
  tipo_arquivo?: string;
  arquivo_url?: string;
  criado_em?: string;
};
type Salary = {
  id: string;
  competencia_ano: number;
  competencia_mes: number;
  rotulo?: string;
  tipo_pagamento?: string;
  valor_centavos: number;
  status: string;
  data_pagamento?: string;
  data_prevista?: string;
  holerite_url?: string | null;
  comprovante_url?: string | null;
};

// Seções de detalhe. `null` = tela resumo (a do layout novo).
type Secao = "dados" | "licencas" | "salario" | "ferias" | "docs";
const SECOES: Secao[] = ["dados", "licencas", "salario", "ferias", "docs"];
const titulos: Record<Secao, string> = {
  dados: "Dados pessoais",
  licencas: "Licenças e CMA",
  salario: "Salário",
  ferias: "Férias",
  docs: "Documentos",
};

const VERDE = "#2ee6a6";
const COR_NIVEL: Record<NivelValidade, string> = {
  ok: "#6FCF97",
  alerta: "#F2B84B",
  critico: "#FF8A8A",
  sem: "#98A2BC",
};
const RESUMO = [
  { rotulo: "Em dia", nivel: "ok" },
  { rotulo: "Alerta", nivel: "alerta" },
  { rotulo: "Crítico", nivel: "critico" },
] as const;
const MESES = [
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
const date = (d?: string | null) =>
  d ? d.slice(0, 10).split("-").reverse().join("/") : "—";
const dataCurta = (d?: string | null) => {
  if (!d) return "—";
  const [a, m, dia] = d.slice(0, 10).split("-");
  return `${dia} ${MESES[Number(m) - 1] ?? ""} ${a}`;
};
const money = (c?: number) =>
  (Number(c || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
const mimeFromPath = (path: string): string => {
  const value = decodeURIComponent(
    path.split("?key=").pop() || path,
  ).toLowerCase();
  return /\.jpe?g$/.test(value)
    ? "image/jpeg"
    : /\.png$/.test(value)
      ? "image/png"
      : /\.webp$/.test(value)
        ? "image/webp"
        : "application/pdf";
};
function CartaoHabilitacao({
  codigo,
  detalhe,
  validade,
  aoAbrir,
}: {
  codigo: string;
  detalhe?: string;
  validade?: string | null;
  aoAbrir: () => void;
}) {
  const situacao = situacaoCredencial(validade);
  const cor = COR_NIVEL[situacao.nivel];
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${codigo} na CHT`}
      onPress={aoAbrir}
      style={[styles.hab, { borderColor: cor + "59" }]}
    >
      <View style={styles.between}>
        <View style={styles.codigoLinha}>
          <Text style={styles.codigo}>{codigo}</Text>
          {!!detalhe && (
            <Text style={styles.detalhe} numberOfLines={1}>
              {detalhe}
            </Text>
          )}
        </View>
        <Icon name="chevron-right" size={20} color={tema.suave} />
      </View>
      <View style={styles.between}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>VALIDADE</Text>
          <Text style={[styles.validade, { color: cor }]}>
            {validade ? `${date(validade)} · ${situacao.prazo}` : "—"}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: cor + "1F" }]}>
          <Text style={[styles.pillTexto, { color: cor }]}>
            {situacao.rotulo}
          </Text>
        </View>
      </View>
    </Toque>
  );
}

export function PerfilScreen({ initialTab }: { initialTab?: Secao } = {}) {
  const insets = useSafeAreaInsets(),
    router = useRouter();
  const { secao: secaoParam } = useLocalSearchParams<{ secao?: string }>();
  const [secao, setSecao] = useState<Secao | null>(() => {
    if (initialTab) return initialTab;
    if (secaoParam === "horas") return "licencas";
    return SECOES.find((s) => s === secaoParam) ?? null;
  });
  const [licencasTab, setLicencasTab] = useState<"licencas" | "horas">(
    secaoParam === "horas" ? "horas" : "licencas",
  );
  const queryClient = useQueryClient();
  const [data, setData] = useState<Info | null>(null);
  const [docs, setDocs] = useState<Document[]>([]),
    [salaries, setSalaries] = useState<Salary[]>([]);
  const [loading, setLoading] = useState(true),
    [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  const [editing, setEditing] = useState(false),
    [displayName, setDisplayName] = useState(""),
    [phone, setPhone] = useState("");
  const [docCategory, setDocCategory] = useState("Documentos pessoais");
  const [photoVersion, setPhotoVersion] = useState(0);
  const [paymentsError, setPaymentsError] = useState(false),
    [documentsError, setDocumentsError] = useState(false);
  const [chtSecao, setChtSecao] = useState<number | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [p, d, s] = await Promise.allSettled([
        apiFetch<Info>("/api/colaborador/perfil"),
        apiFetch<Document[]>("/api/colaborador/documentos"),
        apiFetch<{ pagamentos: Salary[] }>("/api/colaborador/folha-pagamento"),
      ]);
      if (p.status === "fulfilled") {
        setData(p.value);
        setDisplayName(
          p.value.perfil?.nome_exibicao || p.value.perfil?.nome_completo || "",
        );
        setPhone(p.value.perfil?.telefone || "");
      } else {
        setData(null);
        setError(
          p.reason instanceof Error ? p.reason.message : "Perfil indisponível.",
        );
      }
      setDocs(
        d.status === "fulfilled" && Array.isArray(d.value) ? d.value : [],
      );
      setSalaries(
        s.status === "fulfilled" && Array.isArray(s.value.pagamentos)
          ? s.value.pagamentos
          : [],
      );
      setPaymentsError(s.status === "rejected");
      setDocumentsError(d.status === "rejected");
      if (d.status === "rejected" || s.status === "rejected")
        setError(
          "Documentos ou pagamentos indisponíveis. Atualize para tentar novamente.",
        );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Não foi possível carregar o perfil.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const saveProfile = async () => {
    if (busy || !data) return;
    setBusy("profile");
    try {
      await apiFetch("/api/colaborador/perfil", {
        method: "PATCH",
        body: JSON.stringify({
          nome_exibicao: displayName.trim(),
          telefone: phone.trim(),
        }),
      });
      setEditing(false);
      await load(true);
      avisar("Perfil atualizado", "Seus dados foram atualizados.");
    } catch (e) {
      avisar(
        "Erro",
        e instanceof Error ? e.message : "Falha ao atualizar perfil.",
      );
    } finally {
      setBusy("");
    }
  };
  const uploadPhoto = async () => {
    if (busy) return;
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted)
        return avisar("Permissão necessária", "Autorize acesso às fotos.");
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.fileSize && a.fileSize > 10 * 1024 * 1024)
        return avisar("Arquivo grande", "O limite da foto é 10 MB.");
      setBusy("foto");
      const form = new FormData();
      await anexarArquivo(
        form,
        "foto",
        a.uri,
        a.fileName || "foto-perfil.jpg",
        a.mimeType || "image/jpeg",
      );
      await apiFetch("/api/colaborador/foto", { method: "POST", body: form });
      setPhotoVersion((v) => v + 1);
      await load(true);
      avisar("Foto atualizada", "A foto do perfil foi salva.");
    } catch (e) {
      avisar(
        "Não foi possível enviar",
        e instanceof Error ? e.message : "Tente novamente.",
      );
    } finally {
      setBusy("");
    }
  };
  const uploadDoc = async () => {
    if (busy) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.size && a.size > 10 * 1024 * 1024)
        return avisar("Arquivo grande", "O limite de documentos é 10 MB.");
      if (
        !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
          a.mimeType || "",
        )
      )
        return avisar(
          "Formato não permitido",
          "Selecione PDF, JPG, PNG ou WEBP.",
        );
      setBusy("doc");
      const form = new FormData();
      await anexarArquivo(
        form,
        "arquivo",
        a.uri,
        a.name || "documento.pdf",
        a.mimeType || "application/pdf",
      );
      form.append("tipo_documento", docCategory);
      await apiFetch("/api/colaborador/documentos", {
        method: "POST",
        body: form,
      });
      await load(true);
      avisar(
        "Documento enviado",
        "O arquivo foi adicionado aos seus documentos.",
      );
    } catch (e) {
      avisar(
        "Não foi possível enviar",
        e instanceof Error ? e.message : "Verifique os dados.",
      );
    } finally {
      setBusy("");
    }
  };
  const openPrivate = async (
    path: string | undefined,
    name: string,
    mime: string,
  ) => {
    if (!path || busy) return;
    setBusy("abrir");
    try {
      await abrirArquivoPrivado(path, name, mime);
    } catch (e) {
      avisar(
        "Arquivo indisponível",
        e instanceof Error ? e.message : "Não foi possível abrir.",
      );
    } finally {
      setBusy("");
    }
  };
  const removeDoc = async (doc: Document) => {
    if (busy) throw new Error("Aguarde a operação atual terminar.");
    setBusy("delete");
    try {
      await apiFetch(
        `/api/colaborador/documentos/${encodeURIComponent(doc.id)}`,
        { method: "DELETE" },
      );
      await load(true);
    } catch (e) {
      avisar(
        "Erro",
        e instanceof Error ? e.message : "Não foi possível excluir.",
      );
      throw e;
    } finally {
      setBusy("");
    }
  };
  const logout = async () => {
    if (busy) return;
    setBusy("logout");
    try {
      await signOut();
      queryClient.clear();
      router.replace("/login");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível sair. Tente novamente.",
      );
      setBusy("");
    }
  };

  const p = data?.perfil;
  const fullName = p?.nome_exibicao || p?.nome_completo || "Colaborador";
  const cargo = p?.departamento || p?.tipo_user || "Tripulação";
  const canac = p?.canac || data?.tripulante?.canac;

  const hoje = new Date().toISOString().slice(0, 10);
  const proximasFerias = [...(data?.ferias || [])]
    .filter((f) => (f.data_fim || "") >= hoje)
    .sort((a, b) =>
      (a.data_inicio || "").localeCompare(b.data_inicio || ""),
    )[0];
  const situacaoCma = situacaoValidade(data?.cma?.validade);
  const niveis = (data?.habilitacoes ?? []).map(
    (h) => situacaoCredencial(h.data_validade).nivel,
  );
  if (data?.cma) niveis.push(situacaoCredencial(data.cma.validade).nivel);
  const contagem: Record<NivelValidade, number> = {
    ok: 0,
    alerta: 0,
    critico: 0,
    sem: 0,
  };
  for (const nivel of niveis) contagem[nivel] += 1;
  const stats = (
    [
      ["total", "Horas totais"],
      ["mes", "Este mês"],
      ["ano", "Este ano"],
    ] as const
  ).map(([chave, rotulo]) => {
    const minutos = data?.horas_voo_minutos?.[chave];
    return {
      rotulo,
      valor:
        minutos == null
          ? "—"
          : `${Math.floor(minutos / 60)}:${String(minutos % 60).padStart(2, "0")}`,
    };
  });

  const row = (a: string, b: unknown) => (
    <View style={styles.infoRow}>
      <Text style={styles.muted}>{a}</Text>
      <Text style={styles.infoValue}>
        {b === null || b === undefined || b === "" ? "—" : String(b)}
      </Text>
    </View>
  );
  const linha = (
    icone: Icone,
    rotulo: string,
    onPress: () => void,
    opts: { extra?: React.ReactNode; cor?: string; ultimo?: boolean } = {},
  ) => (
    <Toque
      key={rotulo}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      style={[styles.listaLinha, !opts.ultimo && styles.listaDivisor]}
    >
      <Icon name={icone} size={20} color={opts.cor ?? tema.destaque} />
      <Text style={[styles.listaTexto, opts.cor ? { color: opts.cor } : null]}>
        {rotulo}
      </Text>
      {opts.extra}
      {opts.cor ? null : (
        <Icon name="chevron-right" size={20} color={tema.suave} />
      )}
    </Toque>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        {secao ? (
          <View style={styles.headerEsq}>
            <Toque
              accessibilityRole="button"
              accessibilityLabel="Voltar ao perfil"
              onPress={() => {
                setSecao(null);
                setEditing(false);
              }}
              style={styles.iconBtn}
            >
              <Icon name="chevron-left" color={tema.texto} size={20} />
            </Toque>
            <Text style={styles.titleSecao}>{titulos[secao]}</Text>
          </View>
        ) : (
          <>
            <Text style={styles.title}>Perfil</Text>
            <Toque
              accessibilityRole="button"
              accessibilityLabel="Editar dados pessoais"
              onPress={() => setSecao("dados")}
              style={styles.iconBtn}
            >
              <Icon name="edit-3" color={tema.texto} size={20} />
            </Toque>
          </>
        )}
      </View>
      {!!error && (
        <ErroConsulta mensagem={error} atualizar={() => void load(true)} />
      )}
      {loading ? (
        <ActivityIndicator color={tema.destaque} style={{ marginTop: 36 }} />
      ) : (
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={tema.destaque}
            />
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: insets.bottom + 110,
          }}
        >
          {!secao && (
            <>
              <ProfileCardFull
                nome={fullName}
                cargo={cargo}
                bio={canac ? `CANAC ${canac}` : "CANAC não informado"}
                stats={stats}
                links={[
                  {
                    rotulo: "Minhas horas",
                    icone: "bar-chart-2",
                    estilo: [styles.chipLink, styles.linkHoras],
                    onClick: () => {
                      setLicencasTab("horas");
                      setSecao("licencas");
                    },
                  },
                  {
                    rotulo: "Documentos",
                    icone: "file-text",
                    estilo: [styles.chipLink, styles.linkDocumentos],
                    onClick: () => setSecao("docs"),
                  },
                  {
                    rotulo: "CHT",
                    icone: "credit-card",
                    estilo: [styles.chipLink, styles.linkCht],
                    onClick: () => setChtSecao(0),
                  },
                ]}
                avatar={
                  <Toque
                    accessibilityRole="button"
                    accessibilityLabel="Atualizar foto do perfil"
                    accessibilityState={{ disabled: !!busy }}
                    disabled={!!busy}
                    onPress={() => void uploadPhoto()}
                    style={styles.avatarToque}
                  >
                    {busy === "foto" ? (
                      <ActivityIndicator color={tema.destaque} />
                    ) : (
                      <Avatar
                        nome={fullName}
                        disponivel={!!p?.foto_url}
                        versao={photoVersion}
                        tamanho={64}
                      />
                    )}
                  </Toque>
                }
                style={styles.cartaoPerfil}
              />

              <Toque
                accessibilityRole="button"
                accessibilityLabel="Férias"
                onPress={() => setSecao("ferias")}
                style={styles.feriasCard}
              >
                <View style={styles.iconeQuadro}>
                  <Icon name="sun" size={24} color="#7cc4ff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.feriasTitulo}>Férias</Text>
                  <Text style={styles.subtitulo}>
                    {proximasFerias
                      ? `Próximas: ${dataCurta(proximasFerias.data_inicio)} – ${dataCurta(proximasFerias.data_fim)}`
                      : "Nenhuma programada"}
                  </Text>
                </View>
                <Icon name="chevron-right" size={22} color={tema.suave} />
              </Toque>

              <View style={styles.lista}>
                {linha("user", "Dados pessoais", () => setSecao("dados"))}
                {linha(
                  "shield",
                  "Licenças e CMA",
                  () => {
                    setLicencasTab("licencas");
                    setSecao("licencas");
                  },
                  {
                    extra: (
                      <Text
                        style={{
                          color:
                            situacaoCma === "Vencido" ? tema.perigo : VERDE,
                          fontSize: 14,
                        }}
                      >
                        {situacaoCma}
                      </Text>
                    ),
                  },
                )}
                {/* AJUSTAR: nomes das rotas abaixo */}
                {linha("map", "Relatórios de viagem", () =>
                  router.push("/relatorio-viagem"),
                )}
                {linha("tool", "Reports de manutenção", () =>
                  router.push("/manutencao"),
                )}
                {linha("log-out", "Sair", () => void logout(), {
                  cor: tema.perigo,
                  ultimo: true,
                })}
              </View>
            </>
          )}

          {secao === "dados" && (
            <View style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.heading}>Dados pessoais</Text>
                <Toque onPress={() => setEditing(!editing)}>
                  <Text style={styles.link}>
                    {editing ? "Cancelar" : "Editar"}
                  </Text>
                </Toque>
              </View>
              {editing ? (
                <>
                  <Text style={styles.label}>Nome de exibição</Text>
                  <TextInput
                    style={styles.input}
                    value={displayName}
                    onChangeText={setDisplayName}
                  />
                  <Text style={styles.label}>Telefone</Text>
                  <TextInput
                    style={styles.input}
                    value={phone}
                    keyboardType="phone-pad"
                    onChangeText={setPhone}
                  />
                  <Toque
                    style={styles.primary}
                    disabled={!!busy}
                    onPress={() => void saveProfile()}
                  >
                    <Text style={styles.primaryText}>
                      {busy === "profile" ? "Salvando…" : "Salvar alterações"}
                    </Text>
                  </Toque>
                </>
              ) : (
                <>
                  {row("Nome completo", p?.nome_completo)}
                  {row("E-mail", p?.email_envio || p?.email)}
                  {row("Telefone", p?.telefone)}
                  {row("CANAC", canac)}
                  {row("Tipo de licença", data?.tripulante?.tipo_licenca)}
                  {row(
                    "Cidade/UF",
                    [p?.cidade, p?.uf].filter(Boolean).join(" / "),
                  )}
                  {row("Admissão", date(p?.data_admissao))}
                </>
              )}
            </View>
          )}

          {secao === "licencas" && (
            <>
              <View style={styles.tabs}>
                <Toque
                  accessibilityRole="tab"
                  accessibilityState={{ selected: licencasTab === "licencas" }}
                  onPress={() => setLicencasTab("licencas")}
                  style={[
                    styles.tab,
                    licencasTab === "licencas" && styles.tabActive,
                  ]}
                >
                  <Icon
                    name="shield"
                    size={17}
                    color={licencasTab === "licencas" ? tema.fundo : tema.suave}
                  />
                  <Text
                    style={[
                      styles.tabText,
                      licencasTab === "licencas" && { color: tema.fundo },
                    ]}
                  >
                    Licenças
                  </Text>
                </Toque>
              </View>
              {licencasTab === "horas" ? (
                <HorasVoo />
              ) : (
                <>
                  <Text style={styles.subtituloSemaforo}>
                    Semáforo de vencimentos ANAC / DECEA
                  </Text>
                  <Toque
                    accessibilityRole="button"
                    accessibilityLabel="Abrir CHT Digital"
                    onPress={() => setChtSecao(0)}
                    style={styles.chtDestaque}
                  >
                    <View style={styles.chtIcone}>
                      <Icon name="credit-card" size={24} color="#0077B6" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.heading}>CHT Digital (ANAC)</Text>
                      <Text style={styles.secondary}>
                        Toque para abrir a credencial interativa
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={20} color={tema.destaque} />
                  </Toque>

                  <View style={styles.resumo}>
                    {RESUMO.map((item) => (
                      <View
                        key={item.rotulo}
                        style={[
                          styles.resumoCard,
                          {
                            borderColor: COR_NIVEL[item.nivel] + "59",
                            backgroundColor: COR_NIVEL[item.nivel] + "14",
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.resumoNumero,
                            { color: COR_NIVEL[item.nivel] },
                          ]}
                        >
                          {contagem[item.nivel]}
                        </Text>
                        <Text style={styles.resumoRotulo}>{item.rotulo}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={styles.section}>CERTIFICADO MÉDICO</Text>
                  {data?.cma ? (
                    <CartaoHabilitacao
                      codigo="CMA"
                      detalhe={
                        data.cma.classe
                          ? `Classe ${data.cma.classe}`
                          : undefined
                      }
                      validade={data.cma.validade}
                      aoAbrir={() => setChtSecao(2)}
                    />
                  ) : (
                    <View style={styles.card}>
                      <Text style={styles.muted}>
                        Nenhum CMA cadastrado. Solicite a atualização à equipe
                        responsável.
                      </Text>
                    </View>
                  )}
                  <Text style={styles.section}>
                    MINHAS HABILITAÇÕES · {data?.habilitacoes?.length ?? "—"}
                  </Text>
                  {data?.habilitacoes === undefined ? (
                    <View style={styles.card}>
                      <Text style={styles.muted}>
                        Não foi possível consultar as habilitações. Atualize o
                        aplicativo e tente novamente.
                      </Text>
                    </View>
                  ) : !data.habilitacoes.length ? (
                    <View style={styles.card}>
                      <Text style={styles.muted}>
                        Nenhuma habilitação cadastrada.
                      </Text>
                    </View>
                  ) : (
                    data.habilitacoes.map((h) => (
                      <CartaoHabilitacao
                        key={h.id}
                        codigo={h.tipo_habilitacao}
                        validade={h.data_validade}
                        aoAbrir={() =>
                          setChtSecao(
                            h.tipo_habilitacao.toUpperCase().includes("CMA")
                              ? 2
                              : 1,
                          )
                        }
                      />
                    ))
                  )}
                </>
              )}
            </>
          )}

          {secao === "salario" && (
            <>
              <Text style={styles.section}>MEUS PAGAMENTOS</Text>
              {!salaries.length && (
                <View style={styles.card}>
                  <Text style={styles.muted}>
                    {paymentsError
                      ? "Não foi possível consultar seus pagamentos."
                      : "Nenhum pagamento registrado."}
                  </Text>
                </View>
              )}
              {salaries.map((x) => (
                <View key={x.id} style={styles.card}>
                  <View style={styles.between}>
                    <Text style={styles.heading}>
                      {x.rotulo || x.tipo_pagamento || "Pagamento"}
                    </Text>
                    <Text style={styles.status}>{x.status}</Text>
                  </View>
                  <Text style={styles.amount}>{money(x.valor_centavos)}</Text>
                  <Text style={styles.secondary}>
                    Competência {String(x.competencia_mes).padStart(2, "0")}/
                    {x.competencia_ano}
                  </Text>
                  <Text style={styles.muted}>
                    Pagamento: {date(x.data_pagamento || x.data_prevista)}
                  </Text>
                  {x.holerite_url && (
                    <Toque
                      style={styles.outline}
                      onPress={() =>
                        void openPrivate(
                          x.holerite_url || undefined,
                          "Holerite",
                          "application/pdf",
                        )
                      }
                    >
                      <Icon name="file-text" color={tema.destaque} size={16} />
                      <Text style={styles.link}>Abrir holerite</Text>
                    </Toque>
                  )}
                  {x.comprovante_url && (
                    <Toque
                      style={styles.outline}
                      onPress={() =>
                        void openPrivate(
                          x.comprovante_url || undefined,
                          "Comprovante de pagamento",
                          mimeFromPath(x.comprovante_url || ""),
                        )
                      }
                    >
                      <Icon name="paperclip" color={tema.destaque} size={16} />
                      <Text style={styles.link}>Comprovante</Text>
                    </Toque>
                  )}
                </View>
              ))}
            </>
          )}

          {secao === "ferias" && (
            <View style={styles.card}>
              <Text style={styles.heading}>Férias</Text>
              <Text style={styles.secondary}>
                Referência de 30 dias ·{" "}
                {data?.resumo_ferias?.dias_utilizados ?? "—"} dias aprovados
              </Text>
              <Text style={styles.muted}>
                *O saldo depende do fechamento do RH.
              </Text>
              <Toque
                style={styles.primary}
                onPress={() => router.push("/ferias")}
              >
                <Icon name="calendar" color={tema.fundo} size={17} />
                <Text style={styles.primaryText}>
                  Consultar e solicitar férias
                </Text>
              </Toque>
              {(data?.ferias || []).slice(0, 3).map((f) => (
                <View key={f.id} style={styles.infoRow}>
                  <Text style={styles.muted}>
                    {date(f.data_inicio)} — {date(f.data_fim)}
                  </Text>
                  <Text style={styles.infoValue}>{f.status}</Text>
                </View>
              ))}
            </View>
          )}

          {secao === "docs" && (
            <>
              <View style={styles.card}>
                <Text style={styles.heading}>Adicionar documento</Text>
                <Text style={styles.muted}>
                  PDF ou imagem até 10 MB, armazenados com acesso privado.
                </Text>
                <Text style={styles.label}>Categoria</Text>
                <View style={styles.categories}>
                  {[
                    "Documentos pessoais",
                    "CMA",
                    "Habilitação",
                    "Licença",
                    "Outros",
                  ].map((cat) => (
                    <Toque
                      key={cat}
                      style={[
                        styles.chip,
                        docCategory === cat && styles.chipActive,
                      ]}
                      onPress={() => setDocCategory(cat)}
                    >
                      <Text
                        style={{
                          color: docCategory === cat ? tema.fundo : tema.suave,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        {cat}
                      </Text>
                    </Toque>
                  ))}
                </View>
                <Toque
                  style={styles.primary}
                  disabled={!!busy}
                  onPress={() => void uploadDoc()}
                >
                  <Icon name="upload" size={17} color={tema.fundo} />
                  <Text style={styles.primaryText}>
                    {busy === "doc"
                      ? "Enviando…"
                      : "Selecionar e enviar arquivo"}
                  </Text>
                </Toque>
              </View>
              <Text style={styles.section}>
                MEUS DOCUMENTOS · {documentsError ? "—" : docs.length}
              </Text>
              {!docs.length && (
                <View style={styles.card}>
                  <Text style={styles.muted}>
                    {documentsError
                      ? "Não foi possível consultar seus documentos."
                      : "Nenhum documento registrado."}
                  </Text>
                </View>
              )}
              {docs.map((d) => (
                <View key={d.id} style={styles.docRow}>
                  <Icon name="file" size={20} color={tema.destaque} />
                  <Toque
                    style={{ flex: 1 }}
                    onPress={() =>
                      void openPrivate(
                        d.arquivo_url ||
                          `/api/colaborador/documentos/${encodeURIComponent(d.id)}/arquivo`,
                        d.nome_arquivo,
                        d.mime_type || d.tipo_arquivo || "application/pdf",
                      )
                    }
                  >
                    <Text style={styles.link} numberOfLines={1}>
                      {d.nome_arquivo}
                    </Text>
                    <Text style={styles.muted}>
                      {d.tipo_documento || d.categoria || "Documento"} ·{" "}
                      {date(d.criado_em)}
                    </Text>
                  </Toque>
                  <DeleteButton
                    accessibilityLabel={`Excluir documento ${d.nome_arquivo}`}
                    disabled={!!busy}
                    onDelete={() => removeDoc(d)}
                  />
                </View>
              ))}
            </>
          )}
        </ScrollView>
      )}
      {chtSecao !== null && (
        <ChtDigital
          nome={fullName}
          funcao={data?.tripulante?.tipo_licenca || cargo}
          canac={canac}
          habilitacoes={data?.habilitacoes ?? []}
          cma={data?.cma ?? null}
          secaoInicial={chtSecao}
          aoFechar={() => setChtSecao(null)}
        />
      )}
    </SafeAreaView>
  );
}
export default PerfilScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.fundo },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerEsq: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 34, fontWeight: "800", color: tema.texto },
  titleSecao: { fontSize: 22, fontWeight: "800", color: tema.texto },
  iconBtn: {
    height: 44,
    width: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  cartaoPerfil: { marginTop: 8, marginBottom: 16 },
  avatarToque: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  subtitulo: { fontSize: 14, color: tema.suave, marginTop: 4 },
  chipLink: {
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: "center",
    paddingHorizontal: 10,
    gap: 5,
  },
  linkCht: {
    borderRadius: 12,
    overflow: "hidden",
    borderColor: "rgba(56, 189, 248, 0.6)",
  },
  linkHoras: {
    borderRadius: 12,
    overflow: "hidden",
    borderColor: "rgba(28, 137, 150, 1)",
  },
  linkDocumentos: {
    borderRadius: 11,
    overflow: "hidden",
    borderColor: "rgba(12, 121, 139, 1)",
  },
  feriasCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 24,
    marginBottom: 16,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  iconeQuadro: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1d3a5c",
  },
  feriasTitulo: { color: tema.texto, fontSize: 20, fontWeight: "700" },
  lista: {
    borderRadius: 24,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
    overflow: "hidden",
  },
  listaLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 18,
  },
  listaDivisor: { borderBottomWidth: 1, borderBottomColor: tema.borda },
  listaTexto: { flex: 1, color: tema.texto, fontSize: 18 },

  // detalhes das seções
  kicker: {
    fontSize: 9,
    color: tema.destaque,
    letterSpacing: 1.5,
    fontWeight: "800",
  },
  secondary: { fontSize: 13, color: tema.suave, marginTop: 6, lineHeight: 19 },
  subtituloSemaforo: {
    fontSize: 13,
    color: tema.suave,
    marginBottom: 14,
  },
  chtDestaque: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: "#0E2942",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.5)",
  },
  chtIcone: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EBF6FB",
  },
  resumo: { flexDirection: "row", gap: 10, marginBottom: 12 },
  resumoCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  resumoNumero: { fontSize: 22, fontWeight: "800" },
  resumoRotulo: { fontSize: 12, color: tema.texto, marginTop: 2 },
  hab: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: tema.superficie,
    borderWidth: 1,
  },
  codigoLinha: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  codigo: {
    color: tema.destaque,
    fontWeight: "800",
    fontSize: 15,
    backgroundColor: tema.elevado,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    overflow: "hidden",
  },
  detalhe: { flex: 1, color: tema.suave, fontSize: 13 },
  validade: { fontSize: 13, fontWeight: "700", marginTop: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  pillTexto: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  tabs: { flexDirection: "row", gap: 16, paddingTop: 15, paddingBottom: 31 },
  tab: {
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
    borderRadius: 13,
    gap: 7,
    backgroundColor: tema.fundo,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  tabActive: { backgroundColor: tema.destaque, borderColor: tema.destaque },
  tabText: {
    fontSize: 11,
    fontWeight: "700",
    color: tema.suave,
    textAlign: "center",
  },
  card: {
    backgroundColor: tema.elevado,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
  },
  heading: { color: tema.texto, fontWeight: "800", fontSize: 16 },
  muted: { color: tema.suave, fontSize: 12, lineHeight: 19, marginTop: 4 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 9,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: tema.borda,
  },
  infoValue: {
    color: tema.texto,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "right",
    flexShrink: 1,
  },
  between: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 9,
  },
  label: {
    color: tema.suave,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 15,
    marginBottom: 6,
  },
  input: {
    backgroundColor: tema.fundo,
    borderWidth: 1,
    borderColor: tema.borda,
    color: tema.texto,
    fontSize: 15,
    padding: 12,
    borderRadius: 10,
    minHeight: 47,
  },
  primary: {
    minHeight: 52,
    backgroundColor: tema.destaque,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 15,
  },
  primaryText: { color: tema.fundo, fontSize: 14, fontWeight: "800" },
  outline: {
    borderColor: tema.borda,
    borderWidth: 1,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
    minHeight: 47,
    marginTop: 13,
  },
  link: { color: tema.destaque, fontSize: 13, fontWeight: "700" },
  status: {
    fontSize: 11,
    color: "#9be6c7",
    backgroundColor: "#194c3d",
    borderRadius: 7,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  section: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: tema.suave,
    marginTop: 13,
    marginBottom: 12,
  },
  amount: { fontSize: 24, fontWeight: "800", color: tema.texto, marginTop: 11 },
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: {
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: tema.elevado,
  },
  chipActive: { backgroundColor: tema.destaque, borderColor: tema.destaque },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: tema.elevado,
    borderRadius: 20,
    padding: 15,
    marginBottom: 9,
  },
});
