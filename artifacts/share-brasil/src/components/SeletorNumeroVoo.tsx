import React, { useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Icon, Toque, tema } from "@/src/components/ui";

export interface VooExistente {
  id: string;
  numero: string;
  rota: string;
  data: string;
}

interface SeletorNumeroVooProps {
  valor: string;
  opcoes: VooExistente[];
  mes: string;
  carregando?: boolean;
  alterar: (valor: string) => void;
}

export function SeletorNumeroVoo({
  valor,
  opcoes,
  mes,
  carregando = false,
  alterar,
}: SeletorNumeroVooProps) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const consulta = busca.trim().toLocaleUpperCase("pt-BR");
  const filtradas = useMemo(
    () =>
      opcoes.filter((opcao) =>
        `${opcao.numero} ${opcao.rota} ${opcao.data}`
          .toLocaleUpperCase("pt-BR")
          .includes(consulta),
      ),
    [consulta, opcoes],
  );
  const temCorrespondenciaExata = opcoes.some(
    (opcao) =>
      opcao.numero.trim().toLocaleUpperCase("pt-BR") === consulta,
  );

  const fechar = () => {
    setAberto(false);
    setBusca("");
  };
  const escolher = (numero: string) => {
    alterar(numero);
    fechar();
  };

  return (
    <>
      <Toque
        accessibilityRole="button"
        accessibilityLabel={`Selecionar número do voo, ${valor || "buscar ou digitar número"}`}
        accessibilityState={{ expanded: aberto }}
        onPress={() => setAberto(true)}
        style={s.seletor}
      >
        <View style={s.valorSeletor}>
          <Icon name="airplane" size={17} color={tema.suave} />
          <Text style={[s.textoSeletor, !valor && s.placeholder]} numberOfLines={1}>
            {valor || "Buscar ou digitar número"}
          </Text>
        </View>
        <Icon name="chevron-down" size={18} color={tema.suave} />
      </Toque>

      <Modal
        visible={aberto}
        transparent
        animationType="slide"
        onRequestClose={fechar}
      >
        <View style={s.fundoModal}>
          <Toque
            accessibilityLabel="Fechar seleção de número do voo"
            haptico={false}
            onPress={fechar}
            style={StyleSheet.absoluteFill}
          />
          <View style={s.painel}>
            <View style={s.cabecalho}>
              <Text style={s.titulo}>Número do voo</Text>
              <Toque
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={fechar}
                style={s.botaoFechar}
              >
                <Icon name="x" size={20} color={tema.texto} />
              </Toque>
            </View>
            <TextInput
              autoFocus
              accessibilityLabel="Buscar número de voo"
              value={busca}
              onChangeText={setBusca}
              placeholder="Buscar voo ou digitar um número..."
              placeholderTextColor={tema.suave}
              autoCapitalize="characters"
              autoCorrect={false}
              style={s.busca}
            />
            <ScrollView
              keyboardShouldPersistTaps="handled"
              style={s.lista}
              contentContainerStyle={s.conteudoLista}
            >
              {filtradas.length > 0 && (
                <>
                  <Text style={s.tituloGrupo}>
                    Voos já lançados ({filtradas.length})
                  </Text>
                  {filtradas.map((opcao) => (
                    <Toque
                      key={opcao.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${opcao.numero}, ${opcao.rota}, ${opcao.data}`}
                      onPress={() => escolher(opcao.numero)}
                      style={s.opcao}
                    >
                      <Icon
                        name="check"
                        size={18}
                        color={
                          valor === opcao.numero ? tema.destaque : "transparent"
                        }
                      />
                      <View style={s.detalhesOpcao}>
                        <Text style={s.numeroOpcao}>{opcao.numero}</Text>
                        <Text style={s.detalheOpcao} numberOfLines={1}>
                          {opcao.rota} · {opcao.data}
                        </Text>
                      </View>
                    </Toque>
                  ))}
                </>
              )}
              {consulta && !temCorrespondenciaExata && (
                <>
                  <Text style={s.tituloGrupo}>Novo número</Text>
                  <Toque
                    accessibilityRole="button"
                    onPress={() => escolher(consulta)}
                    style={s.novoNumero}
                  >
                    <Text style={s.textoNovo}>
                      Usar “{consulta}” neste lançamento
                    </Text>
                  </Toque>
                </>
              )}
              {!filtradas.length && !consulta && (
                <Text style={s.vazio}>
                  {carregando
                    ? "Carregando voos registrados…"
                    : `Nenhum voo encontrado em ${mes}. Digite um número novo.`}
                </Text>
              )}
              {!filtradas.length && consulta && temCorrespondenciaExata && (
                <Text style={s.vazio}>Voo não encontrado nesta busca.</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  seletor: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: tema.borda,
    borderRadius: 12,
    backgroundColor: tema.superficie,
  },
  valorSeletor: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  textoSeletor: { flex: 1, color: tema.texto, fontSize: 15 },
  placeholder: { color: tema.suave },
  fundoModal: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  painel: {
    maxHeight: "82%",
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 28,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: tema.fundo,
    gap: 12,
  },
  cabecalho: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titulo: { color: tema.texto, fontSize: 18, fontWeight: "700" },
  botaoFechar: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 20,
    backgroundColor: tema.elevado,
  },
  busca: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: tema.borda,
    borderRadius: 12,
    color: tema.texto,
    backgroundColor: tema.superficie,
    fontSize: 15,
  },
  lista: { flexShrink: 1 },
  conteudoLista: { gap: 4, paddingBottom: 12 },
  tituloGrupo: {
    paddingTop: 6,
    paddingBottom: 4,
    color: tema.suave,
    fontSize: 12,
    fontWeight: "600",
  },
  opcao: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: tema.borda,
  },
  detalhesOpcao: { flex: 1, gap: 3 },
  numeroOpcao: { color: tema.texto, fontSize: 15, fontWeight: "600" },
  detalheOpcao: { color: tema.suave, fontSize: 12 },
  novoNumero: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: tema.elevado,
  },
  textoNovo: { color: tema.texto, fontSize: 14 },
  vazio: { paddingVertical: 18, color: tema.suave, fontSize: 13 },
});
