import { useCallback, useEffect, useRef, useState } from "react";
import type { UserFileDTO } from "@shared/contracts";
import { ApiError, deleteFile, listFiles, uploadFiles } from "../api/client";

interface FilesPaneProps {
  isDark: boolean;
}

export function FilesPane({ isDark: _isDark }: FilesPaneProps) {
  const [files, setFiles] = useState<UserFileDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragCounter = useRef(0);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const res = await listFiles();
        if (mounted) setFiles(res.files);
      } catch (err) {
        if (mounted) setError(err instanceof ApiError ? err.message : "Failed to load files.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  async function handleUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const toUpload = Array.from(fileList);
    const oversized = toUpload.filter((f) => f.size > 100 * 1024 * 1024);
    if (oversized.length > 0) {
      setError(`File(s) exceed 100 MB limit: ${oversized.map((f) => f.name).join(", ")}`);
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const res = await uploadFiles(toUpload);
      setFiles((prev) => [...res.files, ...prev]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function handleDelete(file: UserFileDTO) {
    if (!window.confirm(`Delete "${file.originalName}"?`)) return;
    try {
      await deleteFile(file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Delete failed.");
    }
  }

  const onDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    if (dragCounter.current === 1) setDragOver(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current === 0) setDragOver(false);
  }, []);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setDragOver(false);
    void handleUpload(e.dataTransfer.files);
  }, []);

  function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleString();
  }

  return (
    <div className="files-pane">
      <div
        className={`files-drop-zone ${dragOver ? "drag-over" : ""} ${uploading ? "uploading" : ""}`}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onClick={() => !uploading && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          style={{ display: "none" }}
          onChange={(e) => void handleUpload(e.target.files)}
        />
        {uploading ? (
          <span>Uploading...</span>
        ) : dragOver ? (
          <span>Drop files here</span>
        ) : (
          <span>Drag &amp; drop files here, or click to browse — max 100 MB each</span>
        )}
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="empty-state">Loading files...</div>
      ) : files.length === 0 ? (
        <div className="empty-state">No files yet. Upload something above.</div>
      ) : (
        <div className="files-list">
          {files.map((file) => (
            <div key={file.id} className="file-row">
              <div className="file-info">
                <a
                  href={`/${file.filePath}`}
                  download={file.originalName}
                  className="file-name"
                  onClick={(e) => e.stopPropagation()}
                >
                  {file.originalName}
                </a>
                <span className="file-meta">
                  {formatBytes(file.byteSize)} · {file.mimeType} · {formatDate(file.createdAt)}
                </span>
              </div>
              <div className="file-row-actions">
                <a
                  href={`/${file.filePath}`}
                  download={file.originalName}
                  className="file-action-btn"
                  onClick={(e) => e.stopPropagation()}
                >
                  Download
                </a>
                <button
                  type="button"
                  className="file-action-btn file-delete-btn"
                  onClick={() => void handleDelete(file)}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
