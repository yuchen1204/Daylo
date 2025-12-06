import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';

export { onAuthStateChanged, type User, signInWithEmailAndPassword, createUserWithEmailAndPassword };

import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  getDoc,
  query, 
  where, 
  onSnapshot, 
  writeBatch,
  Timestamp,
  deleteDoc
} from 'firebase/firestore';

// Injected by vite.config.ts
declare const __FIREBASE_CONFIG__: any;

const firebaseConfig = __FIREBASE_CONFIG__;

console.log("Firebase Config Check:", {
  hasApiKey: !!firebaseConfig.apiKey,
  hasAuthDomain: !!firebaseConfig.authDomain,
  hasProjectId: !!firebaseConfig.projectId,
});

// TEMPORARY DEBUGGING
// Always alert to inspect the key format even if it exists
alert(`Debug Info:\nAPI Key Type: ${typeof firebaseConfig.apiKey}\nLength: ${firebaseConfig.apiKey?.length}\nFirst 5 chars: ${firebaseConfig.apiKey?.substring(0, 5)}\nContains Quote: ${firebaseConfig.apiKey?.includes('"')}`);

if (!firebaseConfig.apiKey) {
  alert("Firebase Config Error: API Key is missing!\n" + JSON.stringify(firebaseConfig, null, 2));
}

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// --- Auth Helpers ---

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google", error);
    throw error;
  }
};

export const logout = async () => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error("Error signing out", error);
    throw error;
  }
};

// --- Sync Logic ---

// Collection References
// Structure: users/{userId}/notes/{noteId}
// Structure: users/{userId}/notebooks/{notebookId}

export const syncService = {
  // Push a single note to Firestore
  async pushNote(user: User, note: any) {
    if (!user) return;
    try {
      const noteRef = doc(db, 'users', user.uid, 'notes', note.id);
      await setDoc(noteRef, { ...note, updatedAt: Date.now() }, { merge: true });
    } catch (e) {
      console.error("Sync push note error:", e);
    }
  },

  // Push a single notebook to Firestore
  async pushNotebook(user: User, notebook: any) {
    if (!user) return;
    try {
      const nbRef = doc(db, 'users', user.uid, 'notebooks', notebook.id);
      await setDoc(nbRef, { ...notebook }, { merge: true });
    } catch (e) {
      console.error("Sync push notebook error:", e);
    }
  },

  // Delete note from Firestore
  async deleteNote(user: User, noteId: string) {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
    } catch (e) {
      console.error("Sync delete note error:", e);
    }
  },

  // Delete notebook from Firestore
  async deleteNotebook(user: User, notebookId: string) {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'notebooks', notebookId));
    } catch (e) {
      console.error("Sync delete notebook error:", e);
    }
  },

  // Initial Pull & Merge
  // Returns { notes, notebooks } from cloud to be merged by the app
  async pullAll(user: User) {
    if (!user) return { notes: [], notebooks: [] };
    
    try {
      const notesSnapshot = await getDocs(collection(db, 'users', user.uid, 'notes'));
      const notebooksSnapshot = await getDocs(collection(db, 'users', user.uid, 'notebooks'));

      const cloudNotes = notesSnapshot.docs.map(d => d.data());
      const cloudNotebooks = notebooksSnapshot.docs.map(d => d.data());

      return { notes: cloudNotes, notebooks: cloudNotebooks };
    } catch (e) {
      console.error("Sync pull error:", e);
      return { notes: [], notebooks: [] };
    }
  },

  // Realtime Listeners
  subscribeNotes(user: User, onUpdate: (notes: any[]) => void) {
    if (!user) return () => {};
    const q = query(collection(db, 'users', user.uid, 'notes'));
    return onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map(d => d.data());
      onUpdate(notes);
    });
  },

  subscribeNotebooks(user: User, onUpdate: (notebooks: any[]) => void) {
    if (!user) return () => {};
    const q = query(collection(db, 'users', user.uid, 'notebooks'));
    return onSnapshot(q, (snapshot) => {
      const notebooks = snapshot.docs.map(d => d.data());
      onUpdate(notebooks);
    });
  }
};
