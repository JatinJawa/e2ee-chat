import sodium from "libsodium-wrappers";

/**
 * 🔐 Initialize libsodium and load or generate the local keypair.
 * Persists the keypair in localStorage for reuse across sessions.
 */
export async function initCrypto() {
  await sodium.ready;
  const stored = localStorage.getItem("e2ee_keypair");

  if (stored) {
    const parsed = JSON.parse(stored);
    return {
      publicKey: sodium.from_base64(parsed.publicKey, sodium.base64_variants.ORIGINAL),
      privateKey: sodium.from_base64(parsed.privateKey, sodium.base64_variants.ORIGINAL),
    };
  }

  const keyPair = sodium.crypto_box_keypair();
  const obj = {
    publicKey: sodium.to_base64(keyPair.publicKey, sodium.base64_variants.ORIGINAL),
    privateKey: sodium.to_base64(keyPair.privateKey, sodium.base64_variants.ORIGINAL),
  };

  localStorage.setItem("e2ee_keypair", JSON.stringify(obj));
  console.log("🧩 Generated new local keypair");
  return keyPair;
}

export function getLocalPublicKeyBase64() {
  const raw = localStorage.getItem("e2ee_keypair");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed.publicKey || null;
  } catch {
    return null;
  }
}

/**
 * 📨 Encrypt a message with recipient’s public key.
 */
export async function encryptMessage(message, recipientPublicKeyBase64) {
  await sodium.ready;
  const nonce = sodium.randombytes_buf(sodium.crypto_box_NONCEBYTES);

  const myPrivateKey = sodium.from_base64(
    JSON.parse(localStorage.getItem("e2ee_keypair")).privateKey,
    sodium.base64_variants.ORIGINAL
  );

  const recipientPublicKey = sodium.from_base64(recipientPublicKeyBase64, sodium.base64_variants.ORIGINAL);

  const ciphertext = sodium.crypto_box_easy(
    sodium.from_string(message),
    nonce,
    recipientPublicKey,
    myPrivateKey
  );

  return {
    nonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
    ciphertext: sodium.to_base64(ciphertext, sodium.base64_variants.ORIGINAL),
  };
}

/**
 * 📩 Decrypt a message from sender’s public key.
 */
export async function decryptMessage(ciphertextBase64, nonceBase64, senderPublicKeyBase64) {
  await sodium.ready;
  try {
    const { privateKey } = JSON.parse(localStorage.getItem("e2ee_keypair"));
    const myPrivateKey = sodium.from_base64(privateKey, sodium.base64_variants.ORIGINAL);

    const senderPublicKey = sodium.from_base64(senderPublicKeyBase64, sodium.base64_variants.ORIGINAL);
    const nonce = sodium.from_base64(nonceBase64, sodium.base64_variants.ORIGINAL);
    const ciphertext = sodium.from_base64(ciphertextBase64, sodium.base64_variants.ORIGINAL);

    const decrypted = sodium.crypto_box_open_easy(ciphertext, nonce, senderPublicKey, myPrivateKey);
    return sodium.to_string(decrypted);
  } catch (err) {
    console.warn("⚠️ Decryption failed:", err);
    return "[Decryption failed]";
  }
}
