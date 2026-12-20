import React from "react";
import { Platform } from "react-native";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { Icon, type Icone } from "@/src/components/ui";

/** Equivalência entre os ícones do app (Lucide) e os SF Symbols do iOS. */
const SF: Partial<Record<Icone, SFSymbol>> = {
  home: "house.fill",
  airplane: "airplane",
  navigation: "paperplane.fill",
  "file-text": "doc.text.fill",
  wallet: "creditcard.fill",
  sun: "sun.max.fill",
  clock: "clock.fill",
  bell: "bell.fill",
  user: "person.fill",
  "book-open": "book.fill",
  calendar: "calendar",
  tool: "wrench.and.screwdriver.fill",
  settings: "gearshape.fill",
  check: "checkmark",
  x: "xmark",
  cloud: "cloud.fill",
  wind: "wind",
  eye: "eye.fill",
  gauge: "gauge.with.needle.fill",
  menu: "line.3.horizontal",
  map: "location.fill",
};

type Props = {
  nome: Icone;
  /** Substitui o SF Symbol padrão do ícone. */
  sf?: SFSymbol;
  size?: number;
  color: string;
  peso?: "regular" | "medium" | "semibold" | "bold";
};

/** SF Symbol no iOS; ícone Lucide nas demais plataformas. */
export function Simbolo({ nome, sf, size = 20, color, peso = "semibold" }: Props) {
  const simbolo = sf ?? SF[nome];
  if (Platform.OS !== "ios" || !simbolo) {
    return <Icon name={nome} size={size} color={color} />;
  }
  return (
    <SymbolView
      name={simbolo}
      size={size}
      tintColor={color}
      weight={peso}
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}
