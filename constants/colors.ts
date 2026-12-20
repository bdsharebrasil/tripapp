export const colors = {
  dark: {
    // Tipografia e contraste
    text: "#F4F7FA",
    foreground: "#F4F7FA",
    mutedForeground: "#A9BACB",
    mutedText: "#70859A",

    // Marca (âmbar/champagne moderno + azul aviação)
    tint: "#E8B84B",
    primary: "#4C9AFF",
    primaryForeground: "#071322",
    secondary: "#E8B84B",
    secondaryForeground: "#171206",
    accent: "#56B4FF",
    accentForeground: "#061424",

    // Superfícies e bordas (cockpit escuro limpo)
    background: "#0B1520",
    card: "#132230",
    cardForeground: "#F4F7FA",
    surfaceElevated: "#1B2F42",
    muted: "#18293A",
    border: "#284259",
    borderSubtle: "#1E3448",
    input: "#132230",

    // Status e semáforos aeronáuticos
    success: "#34C759",
    successForeground: "#062010",
    warning: "#E8A838",
    warningForeground: "#1D1404",
    destructive: "#FF5C5C",
    destructiveForeground: "#FFFFFF",

    vfr: "#2ECC71",
    mvfr: "#4C9AFF",
    ifr: "#E8A838",
    lifr: "#FF5A5F",
    aog: "#FF4D4F",
    neutral: "#647B92",

    // Apoio e pills suaves (sem transparência estourada)
    navy: "#003B6F",
    green: "#5E9358",
    gold: "#E8B84B",
    goldDark: "#C5962C",
    goldSoft: "#2B2412",
    azure: "#4C9AFF",
    azureSoft: "#152A44",
    successSoft: "#163326",
    warningSoft: "#332512",
    errorSoft: "#3A1A1E",
  },
  radius: {
    card: 20,
    control: 16,
    pill: 999,
    base: 16,
  },
} as const;

export default colors;