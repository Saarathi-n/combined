use tauri::{AppHandle, Manager};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(serde::Serialize)]
pub struct FileNode {
    name: String,
    path: String,
    #[serde(rename = "isDirectory")]
    is_directory: bool,
    children: Option<Vec<FileNode>>,
}

#[tauri::command]
pub async fn select_vault(_app_handle: AppHandle) -> Result<String, String> {
    // In Tauri, we'd normally use a dialog. 
    // For simplicity in this professional integration, we'll return a default vault path 
    // in the app data directory if none is selected.
    let app_data = _app_handle.path().app_data_dir().map_err(|e| e.to_string())?;
    let vault_path = app_data.join("vault");
    
    if !vault_path.exists() {
        fs::create_dir_all(&vault_path).map_err(|e| e.to_string())?;
    }
    
    Ok(vault_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn get_file_tree(path: String) -> Result<Vec<FileNode>, String> {
    let root = Path::new(&path);
    if !root.exists() {
        return Err("Path does not exist".to_string());
    }
    
    read_dir_recursive(root)
}

fn read_dir_recursive(path: &Path) -> Result<Vec<FileNode>, String> {
    let mut nodes = Vec::new();
    if let Ok(entries) = fs::read_dir(path) {
        for entry in entries.flatten() {
            let meta = entry.metadata().map_err(|e| e.to_string())?;
            let file_path = entry.path();
            let name = entry.file_name().to_string_lossy().to_string();
            
            let is_dir = meta.is_dir();
            let children = if is_dir {
                Some(read_dir_recursive(&file_path)?)
            } else {
                None
            };
            
            nodes.push(FileNode {
                name,
                path: file_path.to_string_lossy().to_string(),
                is_directory: is_dir,
                children,
            });
        }
    }
    Ok(nodes)
}

#[tauri::command]
pub async fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(path).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn write_file(path: String, content: String) -> Result<bool, String> {
    fs::write(path, content).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn create_file(parent_path: String, name: String) -> Result<String, String> {
    let path = Path::new(&parent_path).join(name);
    fs::write(&path, "").map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn create_folder(parent_path: String, name: String) -> Result<String, String> {
    let path = Path::new(&parent_path).join(name);
    fs::create_dir_all(&path).map_err(|e| e.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn ensure_dir(path: String) -> Result<bool, String> {
    fs::create_dir_all(path).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn move_file(source_path: String, target_path: String) -> Result<bool, String> {
    fs::rename(source_path, target_path).map(|_| true).map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn rename_file(path: String, new_name: String) -> Result<String, String> {
    let old_path = Path::new(&path);
    let parent = old_path.parent().ok_or_else(|| "No parent directory found".to_string())?;
    let new_path = parent.join(new_name);
    fs::rename(old_path, &new_path).map_err(|e| e.to_string())?;
    Ok(new_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn delete_file(path: String) -> Result<bool, String> {
    let path = Path::new(&path);
    if path.is_dir() {
        fs::remove_dir_all(path).map(|_| true).map_err(|e| e.to_string())
    } else {
        fs::remove_file(path).map(|_| true).map_err(|e| e.to_string())
    }
}
