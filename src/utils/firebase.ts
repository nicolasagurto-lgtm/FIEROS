import { initializeApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  query,
  limit,
  type Firestore,
} from 'firebase/firestore';
import type { InventoryItem } from '../types';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let db: Firestore | null = null;

if (isFirebaseConfigured) {
  const app = initializeApp(firebaseConfig);
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    db = getFirestore(app);
  }
}

const COLLECTION_NAME = 'fieros_inventory';

export function subscribeInventory(
  onData: (items: InventoryItem[]) => void
): () => void {
  if (!db) return () => {};
  const colRef = collection(db, COLLECTION_NAME);
  return onSnapshot(colRef, (snapshot) => {
    const items: InventoryItem[] = snapshot.docs.map((d) => d.data() as InventoryItem);
    onData(items);
  });
}

export async function fetchStoreCatalog(maxItems = 48): Promise<InventoryItem[]> {
  if (!db) return [];
  const q = query(collection(db, COLLECTION_NAME), limit(maxItems));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => d.data() as InventoryItem);
}

export async function saveInventoryItemToCloud(item: InventoryItem): Promise<void> {
  if (!db) return;
  await setDoc(doc(db, COLLECTION_NAME, item.id), item);
}

export async function deleteInventoryItemFromCloud(id: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
