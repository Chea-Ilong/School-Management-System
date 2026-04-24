interface AppConfigShape {
  apiUrl?: string;
}

const runtimeConfig = (globalThis as typeof globalThis & { __APP_CONFIG__?: AppConfigShape }).__APP_CONFIG__;

export const appConfig = {
  apiUrl: runtimeConfig?.apiUrl?.trim() || '/api'
};
