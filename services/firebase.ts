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

// Vite requires env variables to start with VITE_
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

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

      // Handle Public Share Mirroring
      const publicRef = doc(db, 'shared_notes', note.id);
      if (note.isShared) {
        // Remove sensitive/user-specific fields if necessary, but for now copy all
        // We might want to strip 'userId' if it was there, but it's not in the type.
        // Add ownerUid for reference
        await setDoc(publicRef, { ...note, ownerUid: user.uid, updatedAt: Date.now() }, { merge: true });
      } else {
        // If not shared (or no longer shared), ensure it's removed from public
        // We use deleteDoc. It's okay if it doesn't exist.
        await deleteDoc(publicRef);
      }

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
      // Also delete from shared
      await deleteDoc(doc(db, 'shared_notes', noteId));
    } catch (e) {
      console.error("Sync delete note error:", e);
    }
  },

  // Get a public note (no auth required)
  async getPublicNote(noteId: string) {
    try {
      const snap = await getDoc(doc(db, 'shared_notes', noteId));
      if (snap.exists()) {
        return snap.data();
      }
      return null;
    } catch (e) {
      console.error("Error fetching public note:", e);
      return null;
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
