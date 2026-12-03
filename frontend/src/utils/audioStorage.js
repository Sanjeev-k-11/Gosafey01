// utils/audioStorage.js
import { openDB } from 'idb';

const DB_NAME = 'SafetyShield_SecureVault';
const STORE_NAME = 'recordings';
const KEY_STORE = 'crypto_keys';
const MAX_RECORDINGS = 20; // Auto-purge limit

/**
 * 1. INITIALIZE DB WITH ENCRYPTION SUPPORT
 */
export const initDB = async () => {
  return openDB(DB_NAME, 2, {
    upgrade(db, oldVersion) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(KEY_STORE)) {
        db.createObjectStore(KEY_STORE);
      }
    },
  });
};

/**
 * 2. SECURE CRYPTO ENGINE (AES-GCM)
 * Generates or retrieves a persistent device-specific key
 */
const getEncryptionKey = async () => {
  const db = await initDB();
  let key = await db.get(KEY_STORE, 'master_key');

  if (!key) {
    key = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    await db.put(KEY_STORE, key, 'master_key');
  }
  return key;
};

/**
 * 3. SAVE AUDIO (WITH ENCRYPTION & AUTO-PURGE)
 */
export const saveAudioLocal = async (audioBlob, rideId) => {
  try {
    const db = await initDB();
    const key = await getEncryptionKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // Initialization Vector
    const arrayBuffer = await audioBlob.arrayBuffer();

    // Encrypt the data
    const encryptedContent = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      arrayBuffer
    );

    const recording = {
      rideId,
      encryptedBlob: encryptedContent,
      iv: iv, // Stored to allow decryption later
      timestamp: new Date().toISOString(),
      size: audioBlob.size,
      mimeType: audioBlob.type
    };

    // Add to DB
    const id = await db.add(STORE_NAME, recording);

    // AUTO-PURGE OLD DATA: Keep storage clean
    const allKeys = await db.getAllKeys(STORE_NAME);
    if (allKeys.length > MAX_RECORDINGS) {
      const deleteCount = allKeys.length - MAX_RECORDINGS;
      for (let i = 0; i < deleteCount; i++) {
        await db.delete(STORE_NAME, allKeys[i]);
      }
    }

    return id;
  } catch (error) {
    console.error("Secure Storage Error:", error);
    throw new Error("Failed to secure audio locally");
  }
};

/**
 * 4. RETRIEVE & DECRYPT
 * We don't create URLs here to save memory (RAM)
 */
export const getAllLocalAudios = async () => {
  const db = await initDB();
  const records = await db.getAll(STORE_NAME);
  // Sort by newest first
  return records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
};

/**
 * 5. ON-DEMAND DECRYPTION
 * Used only when the user clicks "Play", "Share", or "Download"
 */
 export const decryptAudio = async (record) => {
  // 1. Check for Secure Context (HTTPS/Localhost)
  if (!window.crypto || !window.crypto.subtle) {
    // Fallback: If data isn't actually encrypted (old data), return it
    if (record.blob) return record.blob;
    throw new Error("Your browser blocked encryption. Use HTTPS or Localhost.");
  }

  // 2. Backward Compatibility: If record is not encrypted, return the raw blob
  if (record.blob && !record.encryptedBlob) {
    return record.blob;
  }

  try {
    const key = await getEncryptionKey();
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: record.iv },
      key,
      record.encryptedBlob
    );

    return new Blob([decryptedBuffer], { type: record.mimeType || 'audio/webm' });
  } catch (error) {
    console.error("Decryption failed:", error);
    // Final fallback for old data
    if (record.blob) return record.blob;
    throw new Error("Decryption failed. Data might be corrupted.");
  }
};
/**
 * 6. DELETE RECORDING
 */
export const deleteLocalAudio = async (id) => {
  const db = await initDB();
  return db.delete(STORE_NAME, id);
};