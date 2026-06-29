import { useEffect, useMemo, useRef, useState } from "react";
import type { NoteTabDTO, PublicUser } from "@shared/contracts";
import {
  ApiError,
  createTab,
  deleteTab,
  listTabs,
  logout,
  renameTab,
  reorderTabs,
  saveTabContent,
  setLastActiveTab,
  uploadPastedImage
} from "../api/client";
import { FilesPane } from "../components/FilesPane";
import { RichEditor } from "../components/RichEditor";

interface NotesPageProps {
  user: PublicUser;
  onLoggedOut: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

type SaveState = "idle" | "saving" | "saved" | "error";
type ActiveView = "notes" | "files";

export function NotesPage({ user, onLoggedOut, isDark, onToggleTheme }: NotesPageProps) {
  const [tabs, setTabs] = useState<NoteTabDTO[]>([]);
  const [selectedTabId, setSelectedTabId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [activeView, setActiveView] = useState<ActiveView>("notes");

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedTab = useMemo(
    () => tabs.find((tab) => tab.id === selectedTabId) ?? null,
    [tabs, selectedTabId]
  );

  useEffect(() => {
    let mounted = true;

    void (async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await listTabs();
        const sortedTabs = [...response.tabs].sort((a, b) => a.position - b.position || a.id - b.id);

        if (!mounted) {
          return;
        }

        setTabs(sortedTabs);

        const hasPreferredTab =
          response.lastActiveTabId !== null &&
          sortedTabs.some((tab) => tab.id === response.lastActiveTabId);

        const initialTabId = hasPreferredTab
          ? response.lastActiveTabId
          : sortedTabs.length > 0
            ? sortedTabs[0].id
            : null;

        setSelectedTabId(initialTabId);
      } catch (err) {
        if (!mounted) {
          return;
        }

        setError(err instanceof ApiError ? err.message : "Unable to load tabs.");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;

      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  async function handleLogout() {
    await logout();
    onLoggedOut();
  }

  async function handleCreateTab() {
    try {
      const response = await createTab("Untitled");
      const nextTabs = [...tabs, response.tab].sort((a, b) => a.position - b.position || a.id - b.id);
      setTabs(nextTabs);
      setSelectedTabId(response.tab.id);
      await setLastActiveTab(response.tab.id);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to create tab.");
    }
  }

  async function handleRenameTab(tab: NoteTabDTO) {
    const nextTitle = window.prompt("Rename tab", tab.title)?.trim();

    if (!nextTitle || nextTitle === tab.title) {
      return;
    }

    try {
      const response = await renameTab(tab.id, nextTitle);
      setTabs((currentTabs) =>
        currentTabs.map((currentTab) => (currentTab.id === tab.id ? response.tab : currentTab))
      );
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to rename tab.");
    }
  }

  async function handleDeleteTab(tab: NoteTabDTO) {
    const confirmed = window.confirm(`Delete tab \"${tab.title}\"?`);

    if (!confirmed) {
      return;
    }

    try {
      await deleteTab(tab.id);

      const nextTabs = tabs.filter((currentTab) => currentTab.id !== tab.id);
      setTabs(nextTabs);

      const nextActiveId = nextTabs.length > 0 ? nextTabs[0].id : null;
      setSelectedTabId(nextActiveId);
      await setLastActiveTab(nextActiveId);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to delete tab.");
    }
  }

  async function handleSelectTab(tabId: number) {
    setSelectedTabId(tabId);

    try {
      await setLastActiveTab(tabId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to set active tab.");
    }
  }

  async function handleEditorContentChange(content: string) {
    if (!selectedTab) {
      return;
    }

    const currentTabId = selectedTab.id;
    setTabs((currentTabs) =>
      currentTabs.map((tab) => (tab.id === currentTabId ? { ...tab, content } : tab))
    );

    setSaveState("saving");

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      void (async () => {
        try {
          const response = await saveTabContent(currentTabId, content);
          setTabs((currentTabs) =>
            currentTabs.map((tab) =>
              tab.id === currentTabId
                ? { ...response.tab, content: tab.content }
                : tab
            )
          );
          setSaveState("saved");
        } catch {
          setSaveState("error");
        }
      })();
    }, 700);
  }

  async function handlePasteImage(file: File): Promise<string> {
    if (!selectedTab) {
      throw new Error("No active tab selected.");
    }

    const response = await uploadPastedImage(file, selectedTab.id);
    return response.url;
  }

  async function handleMoveTab(tabId: number, direction: "up" | "down") {
    const currentIndex = tabs.findIndex((tab) => tab.id === tabId);

    if (currentIndex < 0) {
      return;
    }

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (targetIndex < 0 || targetIndex >= tabs.length) {
      return;
    }

    const nextTabs = [...tabs];
    const [moved] = nextTabs.splice(currentIndex, 1);
    nextTabs.splice(targetIndex, 0, moved);

    const reindexedTabs = nextTabs.map((tab, position) => ({ ...tab, position }));
    setTabs(reindexedTabs);

    try {
      await reorderTabs(reindexedTabs.map((tab) => tab.id));
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to reorder tabs.");
    }
  }

  return (
    <div className="notes-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div>
            <h2>zomg-pad</h2>
            <p>{user.email}</p>
          </div>
          <button onClick={() => void handleCreateTab()} type="button">
            New
          </button>
        </div>

        <div className="sidebar-nav">
          <button
            type="button"
            className={`nav-item ${activeView === "notes" ? "active" : ""}`}
            onClick={() => setActiveView("notes")}
          >
            Notes
          </button>
          <button
            type="button"
            className={`nav-item ${activeView === "files" ? "active" : ""}`}
            onClick={() => setActiveView("files")}
          >
            Files
          </button>
        </div>

        <div className="tabs-list">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`tab-item ${tab.id === selectedTabId ? "active" : ""}`}
              onClick={() => void handleSelectTab(tab.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  void handleSelectTab(tab.id);
                }
              }}
            >
              <span title={tab.title}>{tab.title}</span>
              <div className="tab-actions">
                <button
                  type="button"
                  title="Move up"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleMoveTab(tab.id, "up");
                  }}
                >
                  ↑
                </button>
                <button
                  type="button"
                  title="Move down"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleMoveTab(tab.id, "down");
                  }}
                >
                  ↓
                </button>
                <button
                  type="button"
                  title="Rename"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleRenameTab(tab);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  title="Delete"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handleDeleteTab(tab);
                  }}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>

        <button className="logout-button" type="button" onClick={() => void handleLogout()}>
          Logout
        </button>
      </aside>

      <main className="editor-pane">
        <div className="editor-header">
          <h1>{activeView === "files" ? "Files" : (selectedTab?.title ?? "No tab selected")}</h1>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            {activeView === "notes" ? (
              <span className={`save-state ${saveState}`}>Status: {saveState}</span>
            ) : null}
            <button type="button" className="theme-toggle" onClick={onToggleTheme} title="Toggle dark mode">
              {isDark ? "☀" : "🌙"}
            </button>
          </div>
        </div>

        {activeView === "files" ? (
          <FilesPane isDark={isDark} />
        ) : (
          <>
            {loading ? <div className="empty-state">Loading tabs...</div> : null}
            {!loading && !selectedTab ? (
              <div className="empty-state">
                <p>Create your first tab to start writing.</p>
                <button onClick={() => void handleCreateTab()} type="button">
                  Create tab
                </button>
              </div>
            ) : null}

            {!loading && selectedTab ? (
              <RichEditor
                content={selectedTab.content}
                onContentChange={(content) => {
                  void handleEditorContentChange(content);
                }}
                onImagePaste={handlePasteImage}
              />
            ) : null}

            {error ? <div className="error-banner">{error}</div> : null}
          </>
        )}
      </main>
    </div>
  );
}