import { invoke } from '@tauri-apps/api/core';

export const setupAllentireBridge = () => {
  (window as any).nexusAPI = {
    notes: {
      selectVault: () => invoke('select_vault'),
      getFileTree: (path: string) => invoke('get_file_tree', { path }),
      readFile: (path: string) => invoke('read_file', { path }),
      writeFile: (path: string, content: string) => invoke('write_file', { path, content }),
      createFile: async (parent_path: string, name: string) => {
        try {
          const path = await invoke('create_file', { parent_path, name });
          return { success: true, path };
        } catch (e) {
          return { success: false, error: e };
        }
      },
      createFolder: async (parent_path: string, name: string) => {
        try {
          const path = await invoke('create_folder', { parent_path, name });
          return { success: true, path };
        } catch (e) {
          return { success: false, error: e };
        }
      },
      ensureDir: async (path: string) => {
        try {
          await invoke('ensure_dir', { path });
          return { success: true };
        } catch (e) {
          return { success: false, error: e };
        }
      },
      moveFile: async (source_path: string, target_path: string) => {
        try {
          await invoke('move_file', { source_path, target_path });
          return { success: true };
        } catch (e) {
          return { success: false, error: e };
        }
      },
      rename: async (path: string, new_name: string) => {
        try {
          const newPath = await invoke('rename_file', { path, new_name });
          return { success: true, path: newPath };
        } catch (e) {
          return { success: false, error: e };
        }
      },
      delete: async (path: string) => {
        try {
          await invoke('delete_file', { path });
          return { success: true };
        } catch (e) {
          return { success: false, error: e };
        }
      },
    },
    leetcode: {
        readCsv: async () => {
            try {
                const response = await fetch('/leetcode_problems.csv');
                if (!response.ok) return null;
                return await response.text();
            } catch (e) {
                console.error("Failed to read CSV via bridge", e);
                return null;
            }
        }
    }
  };
};
