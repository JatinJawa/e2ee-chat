// client/src/utils/sessionManagerInstance.js
// client/src/utils/sessionManagerInstance.js
import { SessionManager, DeviceKeyManager } from "./sessionManager.js";

/**
 * getSessionManager(currentUserId) returns a singleton SessionManager instance.
 * It will load/generate device keys and restore sessions from localStorage.
 */
let _instance = null;

export async function getSessionManager(currentUserId) {
  if (_instance) return _instance;

  // ensure we have a currentUserId
  if (!currentUserId) {
    throw new Error("getSessionManager requires currentUserId");
  }

  const keyManager = new DeviceKeyManager();
  const deviceKeys = await keyManager.loadOrGenerateKeys();

  _instance = new SessionManager(currentUserId, deviceKeys);
  await _instance.loadSessions();

  console.log("🔐 SessionManager initialized for user:", currentUserId);

  // expose on window for legacy/global callers
  if (typeof window !== "undefined") {
    window.sessionManager = _instance;
  }

  return _instance;
}

// optional: expose helper for devtools
if (typeof window !== "undefined") {
  window.getSessionManager = getSessionManager;
}
