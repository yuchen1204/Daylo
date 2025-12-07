import { Note, Notebook } from '../types';
import { syncService } from './firebase';
import { saveNote, saveNotebook, deleteNote, deleteNotebook, initializeData } from './storage';
import { User } from 'firebase/auth';

// Queue for outgoing changes to avoid blocking UI
let syncQueue: Promise<any> = Promise.resolve();

export const handleUserLogin = async (user: User) => {
  // 1. 从云端拉取全部数据
  const cloudData = await syncService.pullAll(user);

  // 2. 获取本地数据
  const localData = await initializeData();

  // 3. 建立笔记本的权威实例和ID映射表
  const canonicalNotebooks: Notebook[] = [];  // 权威笔记本列表
  const notebookIdMap = new Map<string, string>();  // 旧ID到权威ID的映射

  // 4. 处理本地笔记本 - 首先添加到权威列表
  for (const lNb of localData.notebooks) {
    const existingIndex = canonicalNotebooks.findIndex(c => c.name === lNb.name);

    if (existingIndex === -1) {
      // 这是首次出现的笔记本名称，直接作为权威实例
      canonicalNotebooks.push(lNb);
      notebookIdMap.set(lNb.id, lNb.id);  // ID映射到自身
    } else {
      // 已经存在同名笔记本，将此ID映射到已存在的权威ID
      notebookIdMap.set(lNb.id, canonicalNotebooks[existingIndex].id);
    }
  }

  // 5. 处理云端笔记本 - 整合到权威列表
  for (const cNb of cloudData.notebooks) {
    const existingIndex = canonicalNotebooks.findIndex(c => c.name === cNb.name);

    if (existingIndex === -1) {
      // 这是新的笔记本，添加为权威实例
      canonicalNotebooks.push(cNb);
      notebookIdMap.set(cNb.id, cNb.id);
      await saveNotebook(cNb);  // 保存到本地
    } else {
      // 存在同名笔记本，检查是否需要更新权威实例
      const canonical = canonicalNotebooks[existingIndex];

      // 云端优先原则：如果已有的权威实例是本地的，且当前处理的是云端的，则更新权威实例
      if (localData.notebooks.some(n => n.id === canonical.id) &&
          !localData.notebooks.some(n => n.id === cNb.id)) {
        // 用云端数据更新权威实例，但保留ID不变
        canonicalNotebooks[existingIndex] = {
          ...cNb,
          id: canonical.id
        };
        await saveNotebook(canonicalNotebooks[existingIndex]);
      }

      // 无论如何，记录ID映射
      notebookIdMap.set(cNb.id, canonicalNotebooks[existingIndex].id);
    }
  }

  // 6. 将未出现在云端的笔记本推送到云端
  for (const canonical of canonicalNotebooks) {
    if (!cloudData.notebooks.some(cnb => cnb.id === canonical.id || cnb.name === canonical.name)) {
      await syncService.pushNotebook(user, canonical);
    }
  }

  // 7. 合并处理所有笔记，确保使用权威笔记本ID
  const notesToUpdate: Note[] = [];  // 需要本地更新的笔记
  const notesToPush: Note[] = [];    // 需要推送到云端的笔记

  // 处理云端笔记
  for (const cNote of cloudData.notes) {
    const canonicalNotebookId = notebookIdMap.get(cNote.notebookId);

    // 跳过无法映射的笔记（异常情况）
    if (!canonicalNotebookId) continue;

    // 查找对应的本地笔记
    const lNote = localData.notes.find(n => n.id === cNote.id);
    const updatedNote = { ...cNote, notebookId: canonicalNotebookId };

    if (!lNote || cNote.updatedAt > lNote.updatedAt) {
      // 本地不存在或云端更新，更新到本地
      notesToUpdate.push(updatedNote);
    } else if (lNote.updatedAt > cNote.updatedAt) {
      // 本地更新，需要推送到云端（使用权威ID）
      notesToPush.push({ ...lNote, notebookId: canonicalNotebookId });
    }
  }

  // 处理本地笔记（仅在云端不存在的）
  for (const lNote of localData.notes) {
    const canonicalNotebookId = notebookIdMap.get(lNote.notebookId);

    // 跳过无法映射的笔记（异常情况）
    if (!canonicalNotebookId) continue;

    if (!cloudData.notes.some(cn => cn.id === lNote.id)) {
      // 云端不存在此笔记，推送（使用权威ID）
      notesToPush.push({ ...lNote, notebookId: canonicalNotebookId });
    }
  }

  // 8. 批量保存需要更新的笔记
  for (const note of notesToUpdate) {
    await saveNote(note);
  }

  // 9. 批量推送笔记到云端
  for (const note of notesToPush) {
    syncService.pushNote(user, note);
  }

  // 10. 清理冗余笔记本
  const redundantNotebookIds = [];

  // 找出所有需要删除的冗余ID
  for (const [oldId, canonicalId] of notebookIdMap.entries()) {
    if (oldId !== canonicalId) {
      // 如果是本地笔记本，则需要在本地删除
      const isLocalRedundant = localData.notebooks.some(lnb => lnb.id === oldId);
      if (isLocalRedundant) {
        redundantNotebookIds.push(oldId);
      }

      // 如果是云端笔记本，则需要在云端删除
      const isRemoteRedundant = cloudData.notebooks.some(cnb => cnb.id === oldId);
      if (isRemoteRedundant) {
        syncService.deleteNotebook(user, oldId);
      }
    }
  }

  // 批量删除本地冗余笔记本（在所有笔记都正确映射后）
  for (const redundantId of redundantNotebookIds) {
    await deleteNotebook(redundantId);
  }

  // 11. 返回最终合并后的数据以更新UI
  return await initializeData();
};

// Hook into storage operations
// We need to wrap the existing storage functions or intercept them in App.tsx
// Since we are using App.tsx as the controller, we can call sync logic there.
