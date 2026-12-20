import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { fromByteArray } from "base64-js";
import { apiFetch, type ApiBinary } from "../lib/api";
import { tema } from "./ui";

/** A foto é carregada com autorização antes de renderizar, inclusive no navegador. */
export function Avatar({
  nome,
  disponivel,
  versao = 0,
  tamanho = 58,
  encaixe = "contain",
}: {
  nome: string;
  disponivel?: boolean;
  versao?: number;
  tamanho?: number;
  encaixe?: "contain" | "cover";
}) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setUri(null);
    if (disponivel)
      void (async () => {
        const { bytes, mime } = await apiFetch<ApiBinary>(
          `/api/colaborador/foto?v=${versao}`,
          {
            responseType: "binary",
            signal: controller.signal,
            maxBytes: 10 * 1024 * 1024,
          },
        );
        if (
          !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(mime)
        )
          return;
        if (!controller.signal.aborted && bytes.length <= 10 * 1024 * 1024)
          setUri(`data:${mime};base64,${fromByteArray(bytes)}`);
      })().catch(() => undefined);
    return () => controller.abort();
  }, [disponivel, versao, nome]);

  const raio = tamanho * 0.34;
  const raioInterno = Math.max(0, raio - 1);

  return (
    <View
      accessibilityLabel={`Foto de ${nome || "tripulante"}`}
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: raio,
        backgroundColor: tema.elevado,
        borderWidth: 1,
        borderColor: tema.borda,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          resizeMode={encaixe}
          style={{
            width: "100%",
            height: "100%",
            borderRadius: raioInterno,
          }}
          onError={() => setUri(null)}
        />
      ) : (
        <Text
          style={{
            fontSize: tamanho * 0.32,
            fontFamily: "Inter_700Bold",
            color: tema.azul,
          }}
        >
          {nome
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((n) => n[0])
            .join("")
            .toUpperCase() || "TS"}
        </Text>
      )}
    </View>
  );
}