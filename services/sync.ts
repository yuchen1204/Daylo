import { Note, Notebook } from '../types';
import { syncService } from './firebase';
import { saveNote, saveNotebook, deleteNote, deleteNotebook, initializeData } from './storage';
import { User } from 'firebase/auth';

// Queue for outgoing changes to avoid blocking UI
let syncQueue: Promise<any> = Promise.resolve();

export const handleUserLogin = async (user: User) => {
  // 1. Pull all data from cloud
  const cloudData = await syncService.pullAll(user);
  
  // 2. Merge with local data (Simple strategy: overwrite local if cloud exists, else keep local)
  // Better strategy: Compare timestamps.
  // For now, we will rely on the "Subscription" to update local state, 
  // but initial pull is good for offline-first loading if we cached it.
  // Since we use IndexedDB as source of truth, we should update IndexedDB with Cloud Data.
  
  const localData = await initializeData();
  
  // Merge Notes
  for (const cNote of cloudData.notes) {
    const lNote = localData.notes.find(n => n.id === cNote.id);
    if (!lNote || cNote.updatedAt > lNote.updatedAt) {
      await saveNote(cNote as Note); // Update local DB
    } else if (lNote && lNote.updatedAt > cNote.updatedAt) {
      // Local is newer, push to cloud
      syncService.pushNote(user, lNote);
    }
  }

  // Push local notes that don't exist in cloud
  for (const lNote of localData.notes) {
    if (!cloudData.notes.find(n => n.id === lNote.id)) {
      syncService.pushNote(user, lNote);
    }
  }

  // Merge Notebooks (Similar logic)
  for (const cNb of cloudData.notebooks) {
    // Notebooks don't have timestamp in our simple type, assume cloud wins or merge by ID
    // If we strictly want to sync, let's just ensure it exists
    await saveNotebook(cNb as Notebook);
  }
  for (const lNb of localData.notebooks) {
    if (!cloudData.notebooks.find(n => n.id === lNb.id)) {
      syncService.pushNotebook(user, lNb);
    }
  }

  // 3. Return combined data to update UI immediately
  return await initializeData();
};

// Hook into storage operations
// We need to wrap the existing storage functions or intercept them in App.tsx
// Since we are using App.tsx as the controller, we can call sync logic there.
