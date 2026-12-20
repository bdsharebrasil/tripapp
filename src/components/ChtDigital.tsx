import { useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  dataBr,
  situacaoCredencial,
  type Credencial,
  type NivelValidade,
  type PerfilCompleto,
} from "@/src/lib/perfil";
import { Icon, Toque, tema } from "./ui";

const SECOES = [
  { rotulo: "Identificação", icone: "user" },
  { rotulo: "Habilitações", icone: "file-text" },
  { rotulo: "CMA", icone: "activity" },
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
  habilitacoes: Credencial[];
  cma: NonNullable<PerfilCompleto["cma"]> | null;
  secaoInicial: number;
  aoFechar: () => void;
};

export function ChtDigital({
  nome,
  funcao,
  canac,
  habilitacoes,
  cma,
  secaoInicial,
  aoFechar,
}: Props) {
  const [secao, setSecao] = useState(secaoInicial);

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
                valor={habilitacoes.map((h) => h.tipo_habilitacao).join(" · ") || "—"}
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
                  size={16}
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

        <Text style={styles.rodape}>
          Credencial de consulta. Confirme a validade no portal da ANAC.
        </Text>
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

const INK = "#0B253A";
const INK_SUAVE = "#3E637D";
const AZUL = "#0077B6";

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tema.fundo, paddingHorizontal: 20 },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 8,
    paddingBottom: 18,
  },
  kicker: {
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: "800",
    color: tema.destaque,
  },
  titulo: { fontSize: 20, fontWeight: "800", color: tema.texto, marginTop: 2 },
  fechar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  cartao: {
    backgroundColor: "#EBF6FB",
    borderRadius: 22,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(0, 119, 182, 0.25)",
  },
  cabecalhoCartao: { flexDirection: "row", alignItems: "center", gap: 10 },
  orgao: { fontSize: 9, fontWeight: "800", color: INK },
  orgaoAnac: { fontSize: 9, fontWeight: "800", color: AZUL, marginTop: 2 },
  selo: {
    backgroundColor: AZUL,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  seloTexto: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  campo: { gap: 2 },
  campoRotulo: { fontSize: 11, color: INK_SUAVE },
  campoValor: { fontSize: 14, fontWeight: "700", color: INK },
  campoDestaque: { fontSize: 18 },
  linha: { flexDirection: "row", gap: 16 },
  linhaCht: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(0, 119, 182, 0.18)",
  },
  pill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  pillTexto: { fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  vazio: { fontSize: 13, color: INK_SUAVE },
  trilho: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  trilhoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 44,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: tema.superficie,
    borderWidth: 1,
    borderColor: tema.borda,
  },
  trilhoAtivo: { backgroundColor: tema.destaque, borderColor: tema.destaque },
  trilhoTexto: { fontSize: 12, fontWeight: "700", color: tema.texto },
  rodape: {
    marginTop: 16,
    marginBottom: 12,
    textAlign: "center",
    fontSize: 12,
    color: tema.suave,
  },
});
