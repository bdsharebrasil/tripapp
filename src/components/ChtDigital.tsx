import { useState } from "react";
import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import {
  dataBr,
  situacaoCredencial,
  type Credencial,
  type NivelValidade,
  type PerfilCompleto,
} from "@/src/lib/perfil";
import { Icon, Toque, tema } from "./ui";
import RelatorioPdfViewer from "./RelatorioPdfViewer";

const CAMINHO_CHT_PDF = "/api/colaborador/cht/pdf";

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: tema.fundo,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  kicker: {
    color: tema.suave,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  titulo: {
    color: tema.texto,
    fontSize: 20,
    fontWeight: "700",
    marginTop: 4,
  },
  fechar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  cartao: {
    marginHorizontal: 16,
    marginTop: 8,
    padding: 16,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
    borderRadius: 16,
  },
  cabecalhoCartao: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  orgao: {
    color: tema.suave,
    fontSize: 12,
    fontWeight: "700",
  },
  orgaoAnac: {
    color: tema.texto,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 2,
  },
  selo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: tema.destaque,
    alignItems: "center",
    justifyContent: "center",
  },
  seloTexto: {
    color: tema.destaque,
    fontSize: 11,
    fontWeight: "800",
  },
  linha: {
    flexDirection: "row",
    gap: 12,
  },
  campo: {
    flex: 1,
    gap: 2,
    marginBottom: 12,
  },
  campoRotulo: {
    color: tema.suave,
    fontSize: 11,
  },
  campoValor: {
    color: tema.texto,
    fontSize: 14,
    fontWeight: "700",
  },
  campoDestaque: {
    fontSize: 18,
  },
  linhaCht: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: tema.borda,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillTexto: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  vazio: {
    color: tema.suave,
    fontSize: 13,
    paddingVertical: 20,
    textAlign: "center",
  },
  qrBox: {
    alignItems: "center",
  },
  qrFrame: {
    padding: 4,
    backgroundColor: "#FFFFFF",
  },
  qrLegenda: {
    color: tema.suave,
    fontSize: 12,
    marginTop: 12,
    textAlign: "center",
  },
  trilho: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 16,
    gap: 6,
  },
  trilhoItem: {
    flex: 1,
    minWidth: 0,
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: tema.borda,
    alignItems: "center",
    justifyContent: "center",
  },
  trilhoAtivo: {
    backgroundColor: tema.destaque,
    borderColor: tema.destaque,
  },
  trilhoTexto: {
    color: tema.texto,
    fontSize: 11,
    marginTop: 4,
  },
  acoes: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 12,
    gap: 8,
  },
  acao: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: tema.borda,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 10,
  },
  acaoPrimaria: {
    backgroundColor: tema.destaque,
    borderColor: tema.destaque,
  },
  acaoTexto: {
    color: tema.texto,
    fontSize: 13,
    fontWeight: "700",
  },
  rodape: {
    color: tema.suave,
    fontSize: 11,
    marginTop: 12,
    paddingHorizontal: 16,
    textAlign: "center",
  },
});

const SECOES = [
  { rotulo: "Identificação", icone: "user" },
  { rotulo: "Habilitações", icone: "file-text" },
  { rotulo: "CMA", icone: "activity" },
  { rotulo: "QR Code", icone: "shield" },
] as const;

const COR_NIVEL: Record<NivelValidade, string> = {
  ok: "#157A4B",
  alerta: "#B54708",
  critico: "#B42318",
  sem: "#3E637D",
};

type Props = {
  nome: string;
  funcao: string;
  canac?: string | null;
  qrPayload?: string | null;
  habilitacoes: Credencial[];
  cma: NonNullable<PerfilCompleto["cma"]> | null;
  secaoInicial: number;
  temPdf?: boolean;
  enviandoPdf?: boolean;
  aoEnviarPdf?: () => void;
  aoFechar: () => void;
};

export function ChtDigital({
  nome,
  funcao,
  canac,
  qrPayload,
  habilitacoes,
  cma,
  secaoInicial,
  temPdf = false,
  enviandoPdf = false,
  aoEnviarPdf,
  aoFechar,
}: Props) {
  const [secao, setSecao] = useState(secaoInicial);
  const [pdfAberto, setPdfAberto] = useState(false);
  const payloadLimpo = qrPayload?.trim() || "";

  return (
    <Modal visible animationType="slide" onRequestClose={aoFechar}>
      <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
        <View style={styles.topo}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>CREDENCIAIS DIGITAIS</Text>
            <Text style={styles.titulo}>CHT Digital · ANAC</Text>
          </View>
          <Toque
            accessibilityRole="button"
            accessibilityLabel="Fechar CHT"
            onPress={aoFechar}
            style={styles.fechar}
          >
            <Icon name="x" size={20} color={tema.texto} />
          </Toque>
        </View>

        <View style={styles.cartao}>
          <View style={styles.cabecalhoCartao}>
            <View style={{ flex: 1 }}>
              <Text style={styles.orgao}>REPÚBLICA FEDERATIVA DO BRASIL</Text>
              <Text style={styles.orgaoAnac}>
                AGÊNCIA NACIONAL DE AVIAÇÃO CIVIL
              </Text>
            </View>
            <View style={styles.selo}>
              <Text style={styles.seloTexto}>ANAC</Text>
            </View>
          </View>

          {secao === 0 && (
            <>
              <Campo rotulo="Nome" valor={nome} destaque />
              <View style={styles.linha}>
                <Campo rotulo="Função" valor={funcao} />
                <Campo rotulo="CANAC" valor={canac || "—"} />
              </View>
              <Campo
                rotulo="Habilitações"
                valor={
                  habilitacoes.map((h) => h.tipo_habilitacao).join(" · ") || "—"
                }
              />
            </>
          )}

          {secao === 1 &&
            (habilitacoes.length ? (
              habilitacoes.map((h) => (
                <LinhaCht
                  key={h.id}
                  codigo={h.tipo_habilitacao}
                  validade={h.data_validade}
                />
              ))
            ) : (
              <Text style={styles.vazio}>Nenhuma habilitação cadastrada.</Text>
            ))}

          {secao === 2 &&
            (cma ? (
              <>
                <Campo rotulo="Classe" valor={cma.classe || "—"} destaque />
                <LinhaCht codigo="CMA" validade={cma.validade} />
              </>
            ) : (
              <Text style={styles.vazio}>Nenhum CMA cadastrado.</Text>
            ))}

          {secao === 3 && (
            <View style={styles.qrBox}>
              {payloadLimpo ? (
                <>
                  <View style={styles.qrFrame}>
                    <QRCode
                      value={payloadLimpo}
                      size={188}
                      color="#0B253A"
                      backgroundColor="#FFFFFF"
                      quietZone={10}
                    />
                  </View>
                  <Text style={styles.qrLegenda}>
                    Aponte o leitor para validar no portal oficial da ANAC.
                  </Text>
                </>
              ) : (
                <Text style={styles.vazio}>
                  QR Code da CHT ainda não cadastrado. Envie o PDF da CHT
                  com o QR Code para exibi-lo aqui.
                </Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.trilho}>
          {SECOES.map((item, indice) => {
            const ativo = indice === secao;
            return (
              <Toque
                key={item.rotulo}
                accessibilityRole="tab"
                accessibilityState={{ selected: ativo }}
                onPress={() => setSecao(indice)}
                style={[styles.trilhoItem, ativo && styles.trilhoAtivo]}
              >
                <Icon
                  name={item.icone}
                  size={15}
                  color={ativo ? "#141106" : tema.texto}
                />
                <Text
                  style={[styles.trilhoTexto, ativo && { color: "#141106" }]}
                  numberOfLines={1}
                >
                  {item.rotulo}
                </Text>
              </Toque>
            );
          })}
        </View>

        {(temPdf || aoEnviarPdf) && (
          <View style={styles.acoes}>
            {temPdf && (
              <Toque
                accessibilityRole="button"
                accessibilityLabel="Ver CHT em PDF"
                onPress={() => setPdfAberto(true)}
                style={[styles.acao, styles.acaoPrimaria]}
              >
                <Icon name="file-text" size={16} color="#141106" />
                <Text style={[styles.acaoTexto, { color: "#141106" }]}>
                  Ver CHT em PDF
                </Text>
              </Toque>
            )}
            {aoEnviarPdf && (
              <Toque
                accessibilityRole="button"
                accessibilityLabel={temPdf ? "Substituir PDF da CHT" : "Enviar PDF da CHT"}
                disabled={enviandoPdf}
                onPress={aoEnviarPdf}
                style={[styles.acao, enviandoPdf && { opacity: 0.6 }]}
              >
                {enviandoPdf ? (
                  <ActivityIndicator size="small" color={tema.texto} />
                ) : (
                  <Icon name="upload" size={16} color={tema.texto} />
                )}
                <Text style={styles.acaoTexto}>
                  {enviandoPdf
                    ? "Enviando…"
                    : temPdf
                      ? "Substituir PDF"
                      : "Enviar CHT (PDF)"}
                </Text>
              </Toque>
            )}
          </View>
        )}

        <Text style={styles.rodape}>
          Credencial de consulta. Confirme a validade no portal da ANAC.
        </Text>

        <RelatorioPdfViewer
          visible={pdfAberto}
          path={CAMINHO_CHT_PDF}
          title="CHT Digital"
          onClose={() => setPdfAberto(false)}
        />
      </SafeAreaView>
    </Modal>
  );
}

function Campo({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <View style={styles.campo}>
      <Text style={styles.campoRotulo}>{rotulo}</Text>
      <Text
        style={[styles.campoValor, destaque && styles.campoDestaque]}
        numberOfLines={1}
      >
        {valor}
      </Text>
    </View>
  );
}

function LinhaCht({
  codigo,
  validade,
}: {
  codigo: string;
  validade?: string | null;
}) {
  const situacao = situacaoCredencial(validade);
  const cor = COR_NIVEL[situacao.nivel];
  return (
    <View style={styles.linhaCht}>
      <View style={{ flex: 1 }}>
        <Text style={styles.campoRotulo}>{codigo}</Text>
        <Text style={[styles.campoValor, { color: cor }]}>
          {validade ? `${dataBr(validade)} · ${situacao.prazo}` : "—"}
        </Text>
      </View>
      <View style={[styles.pill, { backgroundColor: cor + "1F" }]}>
        <Text style={[styles.pillTexto, { color: cor }]}>{situacao.rotulo}</Text>
      </View>
    </View>
  );
}
