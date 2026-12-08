"use client";

export type SyncScope =
  | "all"
  | "products"
  | "categories"
  | "brands"
  | "orders"
  | "coupons"
  | "members";

export interface StoreSyncEvent {
  scope: SyncScope;
  source: "admin" | "storefront";
  timestamp: number;
}

const CHANNEL_NAME = "thltw-store-sync-channel";
const STORAGE_KEY = "thltw_store_sync_event";

export function notifyStoreSync(
  scope: SyncScope = "all",
  source: "admin" | "storefront" = "admin"
) {
  if (typeof window === "undefined") return;

  const payload: StoreSyncEvent = {
    scope,
    source,
    timestamp: Date.now(),
  };

  // Same-tab event
  window.dispatchEvent(new CustomEvent("thltw-store-sync", { detail: payload }));

  // Cross-tab via BroadcastChannel
  try {
    if ("BroadcastChannel" in window) {
      const bc = new BroadcastChannel(CHANNEL_NAME);
      bc.postMessage(payload);
      bc.close();
    }
  } catch {
    // ignore
  }

  // Cross-tab fallback via localStorage
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function subscribeStoreSync(
  callback: (event: StoreSyncEvent) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  let lastTs = 0;
  const emitOnce = (evt: StoreSyncEvent) => {
    if (!evt || typeof evt.timestamp !== "number") return;
    if (evt.timestamp <= lastTs) return;
    lastTs = evt.timestamp;
    callback(evt);
  };

  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<StoreSyncEvent>).detail;
    if (detail) emitOnce(detail);
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        emitOnce(JSON.parse(e.newValue) as StoreSyncEvent);
      } catch {
        // ignore
      }
    }
  };

  let bc: BroadcastChannel | null = null;
  try {
    if ("BroadcastChannel" in window) {
      bc = new BroadcastChannel(CHANNEL_NAME);
      bc.onmessage = (msg) => {
        if (msg.data) emitOnce(msg.data as StoreSyncEvent);
      };
    }
  } catch {
    bc = null;
  }

  window.addEventListener("thltw-store-sync", onCustom);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener("thltw-store-sync", onCustom);
    window.removeEventListener("storage", onStorage);
    if (bc) bc.close();
  };
}
