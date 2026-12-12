import { get, set, del, keys } from 'idb-keyval';
import { CodeFile } from '@/stores/filesStore';

const FILE_PREFIX = '8085_file_';
const TABS_STATE_KEY = '8085_tabs_state';

export async function saveFileStorage(file: CodeFile): Promise<void> {
  try {
    await set(`${FILE_PREFIX}${file.id}`, file);
  } catch (err) {
    console.error('Failed to save file to IndexedDB:', err);
  }
}

export async function deleteFileStorage(id: string): Promise<void> {
  try {
    await del(`${FILE_PREFIX}${id}`);
  } catch (err) {
    console.error('Failed to delete file from IndexedDB:', err);
  }
}

export async function loadAllFilesStorage(): Promise<CodeFile[]> {
  try {
    const allKeys = await keys();
    const fileKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(FILE_PREFIX)
    );
    const files: CodeFile[] = [];
    for (const key of fileKeys) {
      const file = await get<CodeFile>(key);
      if (file) files.push(file);
    }
    return files;
  } catch (err) {
    console.error('Failed to load files from IndexedDB:', err);
    return [];
  }
}

export async function saveTabsStateStorage(
  activeTabId: string | null,
  openTabIds: string[]
): Promise<void> {
  try {
    await set(TABS_STATE_KEY, { activeTabId, openTabIds });
  } catch (err) {
    console.error('Failed to save tabs state:', err);
  }
}

export async function loadTabsStateStorage(): Promise<{
  activeTabId: string | null;
  openTabIds: string[];
} | null> {
  try {
    const res = await get<{ activeTabId: string | null; openTabIds: string[] }>(
      TABS_STATE_KEY
    );
    return res ?? null;
  } catch (err) {
    console.error('Failed to load tabs state:', err);
    return null;
  }
}
