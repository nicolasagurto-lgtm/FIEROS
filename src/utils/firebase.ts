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
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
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

export interface CatalogPageResult {
  items: InventoryItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export async function fetchStoreCatalog(
  maxItems = 48,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<CatalogPageResult> {
  if (!db) return { items: [], lastDoc: null, hasMore: false };
  const colRef = collection(db, COLLECTION_NAME);
  const q = cursor
    ? query(colRef, startAfter(cursor), limit(maxItems))
    : query(colRef, limit(maxItems));
  const snapshot = await getDocs(q);
  const items = snapshot.docs.map((d) => d.data() as InventoryItem);
  const lastDoc = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : null;
  return {
    items,
    lastDoc,
    hasMore: snapshot.docs.length === maxItems,
  };
}

export async function saveInventoryItemToCloud(item: InventoryItem): Promise<void> {
  if (!db) return;
  await setDoc(doc(db, COLLECTION_NAME, item.id), item);
}

export async function deleteInventoryItemFromCloud(id: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, COLLECTION_NAME, id));
}
