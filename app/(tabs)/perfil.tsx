import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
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

type DocumentItem = {
  id: string;
  nome_arquivo: string;
  tipo_documento?: string;
  categoria?: string;
  mime_type?: string;
  tipo_arquivo?: string;
  arquivo_url?: string;
  criado_em?: string;
};

type SalaryItem = {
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

type Secao = "dados" | "licencas" | "salario" | "ferias" | "docs";
const SECOES: Secao[] = ["dados", "licencas", "salario", "ferias", "docs"];
const TITULOS: Record<Secao, string> = {
  dados: "Dados pessoais",
  licencas: "Licenças e CMA",
  salario: "Salário",
  ferias: "Férias",
  docs: "Documentos",
};

const CHAMPAGNE = "#E8B84B";
const VERDE = "#34D399";
const COR_NIVEL: Record<NivelValidade, string> = {
  ok: "#34D399",
  alerta: "#E8B84B",
  critico: "#FF6B6B",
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

const formatDate = (d?: string | null) =>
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
  if (/\.jpe?g$/.test(value)) return "image/jpeg";
  if (/\.png$/.test(value)) return "image/png";
  if (/\.webp$/.test(value)) return "image/webp";
  return "application/pdf";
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
      style={[styles.hab, { borderColor: `${cor}59` }]}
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
        <Icon name="chevron-right" size={18} color={tema.suave} />
      </View>
      <View style={styles.between}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>VALIDADE</Text>
          <Text style={[styles.validade, { color: cor }]}>
            {validade ? `${formatDate(validade)} · ${situacao.prazo}` : "—"}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: `${cor}1F` }]}>
          <Text style={[styles.pillTexto, { color: cor }]}>{situacao.rotulo}</Text>
        </View>
      </View>
    </Toque>
  );
}

export function PerfilScreen({ initialTab }: { initialTab?: Secao } = {}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { secao: secaoParam } = useLocalSearchParams<{ secao?: string }>();

  const [secao, setSecao] = useState<Secao | null>(() => {
    if (initialTab) return initialTab;
    if (secaoParam === "horas") return "licencas";
    return SECOES.find((s) => s === secaoParam) ?? null;
  });
  const [licencasTab, setLicencasTab] = useState<"licencas" | "horas">(
    secaoParam === "horas" ? "horas" : "licencas",
  );

  const [data, setData] = useState<PerfilCompleto | null>(null);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [salaries, setSalaries] = useState<SalaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [paymentsError, setPaymentsError] = useState(false);
  const [documentsError, setDocumentsError] = useState(false);

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [docCategory, setDocCategory] = useState("Documentos pessoais");
  const [photoVersion, setPhotoVersion] = useState(0);
  const [chtSecao, setChtSecao] = useState<number | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const [p, d, s] = await Promise.allSettled([
        apiFetch<PerfilCompleto>("/api/colaborador/perfil"),
        apiFetch<DocumentItem[]>("/api/colaborador/documentos"),
        apiFetch<{ pagamentos: SalaryItem[] }>("/api/colaborador/folha-pagamento"),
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

      setDocs(d.status === "fulfilled" && Array.isArray(d.value) ? d.value : []);
      setSalaries(
        s.status === "fulfilled" && Array.isArray(s.value.pagamentos)
          ? s.value.pagamentos
          : [],
      );
      setDocumentsError(d.status === "rejected");
      setPaymentsError(s.status === "rejected");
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
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        return avisar("Permissão necessária", "Autorize acesso às fotos.");
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.fileSize && a.fileSize > 10 * 1024 * 1024) {
        return avisar("Arquivo grande", "O limite da foto é 10 MB.");
      }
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
      if (a.size && a.size > 10 * 1024 * 1024) {
        return avisar("Arquivo grande", "O limite de documentos é 10 MB.");
      }
      if (
        !["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
          a.mimeType || "",
        )
      ) {
        return avisar("Formato não permitido", "Selecione PDF, JPG, PNG ou WEBP.");
      }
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
      avisar("Documento enviado", "O arquivo foi adicionado aos seus documentos.");
    } catch (e) {
      avisar(
        "Não foi possível enviar",
        e instanceof Error ? e.message : "Verifique os dados.",
      );
    } finally {
      setBusy("");
    }
  };

  const uploadCht = async () => {
    if (busy) return;
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      if (a.size && a.size > 15 * 1024 * 1024) {
        return avisar("Arquivo grande", "O limite do PDF da CHT é 15 MB.");
      }
      const qrPayload = await new Promise<string | null>((resolve) => {
        Alert.prompt(
          "QR Code da CHT",
          "Cole o conteúdo do QR Code que aparece no documento da ANAC.",
          [
            { text: "Cancelar", style: "cancel", onPress: () => resolve(null) },
            { text: "Continuar", onPress: (value) => resolve(value?.trim() || null) },
          ],
          "plain-text",
        );
      });
      if (!qrPayload) return avisar("QR Code obrigatório", "Informe o conteúdo do QR Code da CHT.");
      setBusy("cht");
      const form = new FormData();
      await anexarArquivo(form, "arquivo", a.uri, a.name || "cht.pdf", "application/pdf");
      form.append("qr_payload", qrPayload);
      await apiFetch("/api/colaborador/cht", { method: "POST", body: form, timeoutMs: 30000 });
      await load(true);
      avisar("CHT atualizada", "O PDF foi salvo e o QR Code já está disponível.");
    } catch (e) {
      avisar("Não foi possível enviar", e instanceof Error ? e.message : "Tente novamente.");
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

  const removeDoc = async (doc: DocumentItem) => {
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
        e instanceof Error ? e.message : "Não foi possível sair. Tente novamente.",
      );
      setBusy("");
    }
  };

  const botaoSair = (
    <Toque
      accessibilityRole="button"
      accessibilityLabel="Sair da conta"
      accessibilityState={{ disabled: !!busy }}
      disabled={!!busy}
      onPress={() => void logout()}
      style={styles.logoutBtn}
    >
      {busy === "logout" ? (
        <ActivityIndicator size="small" color={tema.perigo} />
      ) : (
        <Icon name="log-out" size={17} color={tema.perigo} />
      )}
      <Text style={styles.logoutTexto}>
        {busy === "logout" ? "Saindo…" : "Sair"}
      </Text>
    </Toque>
  );

  const p = data?.perfil;
  const fullName = p?.nome_exibicao || p?.nome_completo || "Colaborador";
  const cargo = p?.departamento || p?.tipo_user || "Tripulação";
  const canac = p?.canac || data?.tripulante?.canac;
  const hojeIso = new Date().toISOString().slice(0, 10);

  const proximasFerias = [...(data?.ferias || [])]
    .filter((f) => (f.data_fim || "") >= hojeIso)
    .sort((a, b) => (a.data_inicio || "").localeCompare(b.data_inicio || ""))[0];

  const cmaValidade = data?.cma?.validade ?? data?.tripulante?.cma_validade;
  const cmaClasse = data?.cma?.classe ?? data?.tripulante?.cma_classe;
  const situacaoCma = situacaoValidade(cmaValidade);

  const niveis = (data?.habilitacoes ?? []).map(
    (h) => situacaoCredencial(h.data_validade).nivel,
  );
  if (cmaValidade) niveis.push(situacaoCredencial(cmaValidade).nivel);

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

  const infoRow = (label: string, value: unknown) => (
    <View style={styles.infoRow}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.infoValue}>
        {value === null || value === undefined || value === ""
          ? "—"
          : String(value)}
      </Text>
    </View>
  );

  const menuRow = (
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
      <Icon name={icone} size={19} color={opts.cor ?? CHAMPAGNE} />
      <Text style={[styles.listaTexto, opts.cor ? { color: opts.cor } : null]}>
        {rotulo}
      </Text>
      {opts.extra}
      {opts.cor ? null : (
        <Icon name="chevron-right" size={18} color={tema.suave} />
      )}
    </Toque>
  );

  return (
    <SafeAreaView edges={["top"]} style={styles.root}>
      <View style={styles.header}>
        {secao ? (
          <>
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
              <Text style={styles.titleSecao}>{TITULOS[secao]}</Text>
            </View>
            {botaoSair}
          </>
        ) : (
          <>
            <Text style={styles.title}>Perfil</Text>
            <View style={styles.headerAcoes}>
              <Toque
                accessibilityRole="button"
                accessibilityLabel="Editar dados pessoais"
                onPress={() => {
                  setEditing(true);
                  setSecao("dados");
                }}
                style={styles.iconBtn}
              >
                <Icon name="edit-3" color={tema.texto} size={19} />
              </Toque>
              {botaoSair}
            </View>
          </>
        )}
      </View>

      {!!error && (
        <ErroConsulta mensagem={error} atualizar={() => void load(true)} />
      )}

      {loading ? (
        <ActivityIndicator color={CHAMPAGNE} style={{ marginTop: 36 }} />
      ) : (
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={CHAMPAGNE}
            />
          }
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 6,
            paddingBottom: 24,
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
                    rotulo: "Horas",
                    icone: "bar-chart-2",
                    onClick: () => {
                      setLicencasTab("horas");
                      setSecao("licencas");
                    },
                  },
                  {
                    rotulo: "Docs",
                    icone: "file-text",
                    onClick: () => setSecao("docs"),
                  },
                  {
                    rotulo: "QR CHT",
                    icone: "shield",
                    destaque: true,
                    onClick: () => setChtSecao(3),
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
                      <ActivityIndicator color={CHAMPAGNE} />
                    ) : (
                      <Avatar
                        nome={fullName}
                        disponivel={!!p?.foto_url}
                        versao={photoVersion}
                        tamanho={68}
                        encaixe="cover"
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
                  <Icon name="sun" size={22} color={CHAMPAGNE} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.feriasTitulo}>Férias</Text>
                  <Text style={styles.subtitulo}>
                    {proximasFerias
                      ? `Próximas: ${dataCurta(proximasFerias.data_inicio)} – ${dataCurta(proximasFerias.data_fim)}`
                      : "Nenhuma programada"}
                  </Text>
                </View>
                <Icon name="chevron-right" size={20} color={tema.suave} />
              </Toque>

              <View style={styles.lista}>
                {menuRow("user", "Dados pessoais", () => setSecao("dados"))}
                {menuRow(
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
                          fontSize: 13,
                          fontWeight: "700",
                        }}
                      >
                        {situacaoCma}
                      </Text>
                    ),
                  },
                )}
                {menuRow("credit-card", "Salário e holerites", () =>
                  setSecao("salario"),
                )}
                {menuRow("map", "Relatórios de viagem", () =>
                  router.push("/relatorio-viagem"),
                )}
                {menuRow("tool", "Reports de manutenção", () =>
                  router.push("/manutencao"),
                )}
              </View>
            </>
          )}

          {secao === "dados" && (
            <View style={styles.card}>
              <View style={styles.between}>
                <Text style={styles.heading}>Dados pessoais</Text>
                <Toque onPress={() => setEditing((v) => !v)}>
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
                  {infoRow("Nome completo", p?.nome_completo)}
                  {infoRow("E-mail", p?.email_envio || p?.email)}
                  {infoRow("Telefone", p?.telefone)}
                  {infoRow("CANAC", canac)}
                  {infoRow("Tipo de licença", data?.tripulante?.tipo_licenca)}
                  {infoRow(
                    "Cidade/UF",
                    [p?.cidade, p?.uf].filter(Boolean).join(" / "),
                  )}
                  {infoRow("Admissão", formatDate(p?.data_admissao))}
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
                    size={16}
                    color={licencasTab === "licencas" ? "#141106" : tema.suave}
                  />
                  <Text
                    style={[
                      styles.tabText,
                      licencasTab === "licencas" && styles.tabTextActive,
                    ]}
                  >
                    Licenças
                  </Text>
                </Toque>
                <Toque
                  accessibilityRole="tab"
                  accessibilityState={{ selected: licencasTab === "horas" }}
                  onPress={() => setLicencasTab("horas")}
                  style={[
                    styles.tab,
                    licencasTab === "horas" && styles.tabActive,
                  ]}
                >
                  <Icon
                    name="bar-chart-2"
                    size={16}
                    color={licencasTab === "horas" ? "#141106" : tema.suave}
                  />
                  <Text
                    style={[
                      styles.tabText,
                      licencasTab === "horas" && styles.tabTextActive,
                    ]}
                  >
                    Horas de voo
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
                    onPress={() => setChtSecao(3)}
                    style={styles.chtDestaque}
                  >
                    <View style={styles.chtIcone}>
                      <Icon name="shield" size={22} color="#141106" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.heading}>CHT Digital & QR Code</Text>
                      <Text style={styles.secondary}>
                        Toque para exibir o QR oficial da ANAC
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={18} color={CHAMPAGNE} />
                  </Toque>

                  <View style={styles.resumo}>
                    {RESUMO.map((item) => (
                      <View
                        key={item.rotulo}
                        style={[
                          styles.resumoCard,
                          {
                            borderColor: `${COR_NIVEL[item.nivel]}59`,
                            backgroundColor: `${COR_NIVEL[item.nivel]}14`,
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
                  {cmaValidade ? (
                    <CartaoHabilitacao
                      codigo="CMA"
                      detalhe={cmaClasse ? `Classe ${cmaClasse}` : undefined}
                      validade={cmaValidade}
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
                  {!data?.habilitacoes?.length ? (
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
                        aoAbrir={() => setChtSecao(1)}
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
                      ? "Não foi possível consultar seus pagamentos no momento."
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
                    Pagamento: {formatDate(x.data_pagamento || x.data_prevista)}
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
                      <Icon name="file-text" color={CHAMPAGNE} size={16} />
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
                      <Icon name="paperclip" color={CHAMPAGNE} size={16} />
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
              <Toque style={styles.primary} onPress={() => router.push("/ferias")}>
                <Icon name="calendar" color="#141106" size={17} />
                <Text style={styles.primaryText}>
                  Consultar e solicitar férias
                </Text>
              </Toque>
              {(data?.ferias || []).slice(0, 3).map((f) => (
                <View key={f.id} style={styles.infoRow}>
                  <Text style={styles.muted}>
                    {formatDate(f.data_inicio)} — {formatDate(f.data_fim)}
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
                          color: docCategory === cat ? "#141106" : tema.suave,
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
                  <Icon name="upload" size={17} color="#141106" />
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
                      ? "Não foi possível consultar seus documentos no momento."
                      : "Nenhum documento registrado."}
                  </Text>
                </View>
              )}
              {docs.map((d) => (
                <View key={d.id} style={styles.docRow}>
                  <Icon name="file" size={20} color={CHAMPAGNE} />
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
                      {formatDate(d.criado_em)}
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
          qrPayload={data?.tripulante?.cht_qr_payload ?? null}
          habilitacoes={data?.habilitacoes ?? []}
          cma={
            data?.cma ??
            (cmaValidade
              ? { id: "tripulante-cma", classe: cmaClasse ?? null, validade: cmaValidade }
              : null)
          }
          secaoInicial={chtSecao}
          aoEnviarCht={() => void uploadCht()}
          aoFechar={() => setChtSecao(null)}
        />
      )}
    </SafeAreaView>
  );
}

export default PerfilScreen;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0B1520" },
  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerEsq: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexShrink: 1,
  },
  headerAcoes: { flexDirection: "row", alignItems: "center", gap: 8 },
  logoutBtn: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "rgba(255,107,107,0.1)",
    borderWidth: 1,
    borderColor: "rgba(255,107,107,0.24)",
  },
  logoutTexto: { color: tema.perigo, fontSize: 13, fontWeight: "700" },
  title: { fontSize: 32, fontWeight: "800", letterSpacing: -0.6, color: "#F4F7FA" },
  titleSecao: { fontSize: 21, fontWeight: "800", letterSpacing: -0.3, color: "#F4F7FA" },
  iconBtn: {
    height: 42,
    width: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
  },
  cartaoPerfil: { marginTop: 6, marginBottom: 14 },
  avatarToque: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  subtitulo: { fontSize: 13, color: "#A9BACB", marginTop: 3 },
  feriasCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 22,
    marginBottom: 14,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  iconeQuadro: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2B2412",
  },
  feriasTitulo: { color: "#F4F7FA", fontSize: 18, fontWeight: "700" },
  lista: {
    borderRadius: 22,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    overflow: "hidden",
  },
  listaLinha: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 58,
    paddingHorizontal: 18,
  },
  listaDivisor: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  listaTexto: { flex: 1, color: "#F4F7FA", fontSize: 16, fontWeight: "500" },
  kicker: {
    fontSize: 9,
    color: CHAMPAGNE,
    letterSpacing: 1.4,
    fontWeight: "800",
  },
  secondary: { fontSize: 13, color: "#A9BACB", marginTop: 4, lineHeight: 19 },
  subtituloSemaforo: { fontSize: 13, color: "#A9BACB", marginBottom: 12 },
  chtDestaque: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(232,184,75,0.36)",
  },
  chtIcone: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CHAMPAGNE,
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
  resumoRotulo: { fontSize: 12, color: "#F4F7FA", marginTop: 2 },
  hab: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: "#132230",
    borderWidth: 1,
  },
  codigoLinha: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  codigo: {
    color: CHAMPAGNE,
    fontWeight: "800",
    fontSize: 14,
    backgroundColor: "#1B2F42",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    overflow: "hidden",
  },
  detalhe: { flex: 1, color: "#A9BACB", fontSize: 13 },
  validade: { fontSize: 13, fontWeight: "700", marginTop: 4 },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  pillTexto: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  tabs: { flexDirection: "row", gap: 10, paddingTop: 8, paddingBottom: 18 },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    borderRadius: 999,
    gap: 6,
    backgroundColor: "#132230",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
  },
  tabActive: { backgroundColor: CHAMPAGNE, borderColor: CHAMPAGNE },
  tabText: { fontSize: 12, fontWeight: "700", color: "#A9BACB" },
  tabTextActive: { color: "#141106" },
  card: {
    backgroundColor: "#132230",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  heading: { color: "#F4F7FA", fontWeight: "800", fontSize: 16 },
  muted: { color: "#A9BACB", fontSize: 12, lineHeight: 19, marginTop: 4 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 9,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  infoValue: {
    color: "#F4F7FA",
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
    color: "#A9BACB",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0B1520",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    color: "#F4F7FA",
    fontSize: 15,
    padding: 12,
    borderRadius: 12,
    minHeight: 46,
  },
  primary: {
    minHeight: 48,
    backgroundColor: CHAMPAGNE,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
  },
  primaryText: { color: "#141106", fontSize: 14, fontWeight: "800" },
  outline: {
    borderColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
    marginTop: 12,
  },
  link: { color: CHAMPAGNE, fontSize: 13, fontWeight: "700" },
  status: {
    fontSize: 11,
    color: "#34D399",
    backgroundColor: "#163326",
    borderRadius: 8,
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 5,
    fontWeight: "700",
  },
  section: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#7D93B0",
    marginTop: 12,
    marginBottom: 10,
  },
  amount: { fontSize: 24, fontWeight: "800", color: "#F4F7FA", marginTop: 10 },
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#1B2F42",
  },
  chipActive: { backgroundColor: CHAMPAGNE },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#132230",
    borderRadius: 18,
    padding: 15,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
});
