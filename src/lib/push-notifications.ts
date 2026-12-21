import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { apiFetch } from "./api";

const APP_ID = "app.sharebrasil.tripshare";
let tokenAtual: string | null = null;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function projectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
}

export async function registerPushNotifications(): Promise<void> {
  if (Platform.OS === "web") return;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("voos", {
      name: "Voos agendados",
      importance: Notifications.AndroidImportance.MAX,
      sound: "default",
    });
  }
  const current = await Notifications.getPermissionsAsync();
  let permission = current.status;
  if (permission !== "granted" && permission !== "denied") {
    permission = (await Notifications.requestPermissionsAsync()).status;
  }
  if (permission !== "granted") return;
  const id = projectId();
  if (!id) return;
  try {
    const response = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const token = response.data?.trim();
    if (!token || token === tokenAtual) return;
    await apiFetch("/api/colaborador/push-token", {
      method: "POST",
      body: JSON.stringify({ token, plataforma: Platform.OS, app_id: APP_ID }),
      timeoutMs: 10000,
    });
    tokenAtual = token;
  } catch {
    // Registro de push é best-effort e não pode impedir o uso do aplicativo.
  }
}

export async function unregisterPushNotifications(): Promise<void> {
  if (Platform.OS === "web" || !tokenAtual) return;
  const token = tokenAtual;
  tokenAtual = null;
  try {
    await apiFetch("/api/colaborador/push-token", {
      method: "DELETE",
      body: JSON.stringify({ token }),
      timeoutMs: 5000,
    });
  } catch {
    // A instalação será desativada quando o Expo retornar token inválido.
  }
}

export function subscribeToPushNotifications(onOpen?: (data: Record<string, unknown>) => void) {
  if (Platform.OS === "web") return () => undefined;
  let lastResponseId: string | null = null;
  const dispatch = (event: Notifications.NotificationResponse) => {
    const id = event.notification.request.identifier;
    if (id === lastResponseId) return;
    lastResponseId = id;
    const data = event.notification.request.content.data;
    if (data && typeof data === "object") onOpen?.(data as Record<string, unknown>);
  };
  const received = Notifications.addNotificationReceivedListener(() => undefined);
  const response = Notifications.addNotificationResponseReceivedListener(dispatch);
  void Notifications.getLastNotificationResponseAsync().then((event) => {
    if (event) dispatch(event);
  }).catch(() => undefined);
  return () => {
    received.remove();
    response.remove();
  };
}
