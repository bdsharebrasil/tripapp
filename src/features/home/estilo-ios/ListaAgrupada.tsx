import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Toque, type Icone } from "@/src/components/ui";
import { Simbolo } from "./Simbolo";
import { Vidro } from "./Vidro";
import { continuo, ios } from "./tokens";

/** Contêiner "inset grouped" do iOS. */
export function GrupoLista({
  children,
  sobreFolha = false,
}: {
  children: React.ReactNode;
  /** Use dentro de sheets (fundo #1C1C1E) para o grupo ficar mais claro. */
  sobreFolha?: boolean;
}) {
  if (sobreFolha) {
    return <View style={s.grupoSolido}>{children}</View>;
  }
  return <Vidro raio={16}>{children}</Vidro>;
}

/** Linha de lista com ícone colorido, título, apoio e seta. */
export function LinhaLista({
  icone,
  cor,
  titulo,
  apoio,
  fim,
  semSeta = false,
  ultimo = false,
  desabilitado = false,
  rotuloAcessivel,
  aoPressionar,
}: {
  icone: Icone;
  cor: string;
  titulo: string;
  apoio?: string;
  fim?: React.ReactNode;
  semSeta?: boolean;
  ultimo?: boolean;
  desabilitado?: boolean;
  rotuloAcessivel?: string;
  aoPressionar?: () => void;
}) {
  const conteudo = (
    <View style={[s.linha, desabilitado && { opacity: 0.4 }]}>
      <View style={[s.icone, { backgroundColor: cor }]}>
        <Simbolo nome={icone} size={17} color="#FFFFFF" />
      </View>
      <View style={s.textos}>
        <Text style={s.titulo} numberOfLines={1}>
          {titulo}
        </Text>
        {!!apoio && (
          <Text style={s.apoio} numberOfLines={1}>
            {apoio}
          </Text>
        )}
      </View>
      {fim}
      {!fim && !semSeta && (
        <Simbolo nome="x" sf="chevron.right" size={13} color={ios.rotuloTer} />
      )}
      {!ultimo && <View style={s.separador} />}
    </View>
  );
  if (!aoPressionar) return conteudo;
  return (
    <Toque
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel ?? titulo}
      disabled={desabilitado}
      onPress={aoPressionar}
    >
      {conteudo}
    </Toque>
  );
}

const s = StyleSheet.create({
  grupoSolido: {
    backgroundColor: ios.grupo,
    borderRadius: 16,
    overflow: "hidden",
    ...continuo,
  },
  linha: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  icone: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    ...continuo,
  },
  textos: { flex: 1, minWidth: 0 },
  titulo: { fontSize: 17, color: ios.rotulo },
  apoio: { fontSize: 13, color: ios.rotuloSec, marginTop: 1 },
  separador: {
    position: "absolute",
    left: 58,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: ios.separador,
  },
});
