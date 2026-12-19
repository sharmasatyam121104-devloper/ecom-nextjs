import { App, message as staticMessage } from "antd";

export type MessageApi = ReturnType<typeof App.useApp>["message"];

// Lets non-component helpers (e.g. clientCatchError) post messages through the
// theme-aware instance provided by antd's <App> wrapper.
let api: MessageApi = staticMessage;

export function setMessageApi(instance: MessageApi) {
  api = instance;
}

export function getMessageApi(): MessageApi {
  return api;
}