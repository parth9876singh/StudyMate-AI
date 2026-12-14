import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Bold,
  Check,
  CheckSquare,
  FileText,
  Folder,
  FolderPlus,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Loader2,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Pilcrow,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import api from "../lib/api";

const BASE_FOLDERS = ["All Notes", "Lecture Notes", "Exam Prep"];

const markdownToSimpleHtml = (md = "") => {
  return md
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "<p><br></p>";
      if (trimmed.startsWith("### ")) return `<h3>${trimmed.slice(4)}</h3>`;
      if (trimmed.startsWith("## ")) return `<h2>${trimmed.slice(3)}</h2>`;
      if (trimmed.startsWith("# ")) return `<h1>${trimmed.slice(2)}</h1>`;
      if (trimmed.startsWith("- ") || trimmed.startsWith("* "))
        return `<ul><li>${trimmed.slice(2)}</li></ul>`;
      return `<p>${trimmed.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")}</p>`;
    })
    .join("")
    .replace(/<\/ul><ul>/g, "");
};

export default function NotesPage() {
  const queryClient = useQueryClient();

  const [customFolders, setCustomFolders] = useState([]);
  const [activeFolder, setActiveFolder] = useState("All Notes");
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [folderDraft, setFolderDraft] = useState("Lecture Notes");
  const [search, setSearch] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [aiPanelOpen, setAiPanelOpen] = useState(true);
  const [aiDocumentId, setAiDocumentId] = useState("");
  const [aiPrompt, setAiPrompt] = useState("");

  const editorRef = useRef(null);
  const saveTimerRef = useRef(null);

  const { data: notesData, isLoading: notesLoading } = useQuery({
    queryKey: ["notes"],
    queryFn: async () => (await api.get("/notes")).data,
  });

  const { data: docsData } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => (await api.get("/documents")).data,
  });

  const notes = useMemo(() => notesData?.notes || [], [notesData]);
  const readyDocs = useMemo(
    () => (docsData?.documents || []).filter((d) => d.status === "completed"),
    [docsData]
  );

  const folders = useMemo(() => {
    const set = new Set([...BASE_FOLDERS, ...customFolders]);
    notes.forEach((n) => {
      if (n.folder) set.add(n.folder);
    });
    return Array.from(set);
  }, [customFolders, notes]);

  useEffect(() => {
    if (!aiDocumentId && readyDocs.length > 0) {
      setAiDocumentId(readyDocs[0].id);
    }
  }, [readyDocs, aiDocumentId]);

  useEffect(() => {
    if (!activeNoteId && notes.length > 0) {
      setActiveNoteId(notes[0].id);
    }
  }, [notes, activeNoteId]);

  const activeNote = notes.find((n) => n.id === activeNoteId) || null;

  useEffect(() => {
    if (activeNote) {
      setTitleDraft(activeNote.title || "");
      setFolderDraft(activeNote.folder || "Lecture Notes");
      if (editorRef.current) {
        editorRef.current.innerHTML = activeNote.content || "<p></p>";
      }
    }
  }, [activeNoteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const createMutation = useMutation({
    mutationFn: async (payload) => (await api.post("/notes", payload)).data,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      setActiveNoteId(res.note.id);
      setSaveStatus("Saved");
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create note");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) =>
      (await api.put(`/notes/${id}`, payload)).data,
    onSuccess: () => {
      setSaveStatus("Saved just now");
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
    onError: () => {
      setSaveStatus("Error saving");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/notes/${id}`);
    },
    onSuccess: (_, deletedId) => {
      if (activeNoteId === deletedId) {
        const remaining = notes.filter((n) => n.id !== deletedId);
        setActiveNoteId(remaining[0]?.id || null);
      }
      queryClient.invalidateQueries({ queryKey: ["notes"] });
      toast.success("Note deleted");
    },
  });

  const scheduleSave = (patch) => {
    if (!activeNote) return;
    setSaveStatus("Saving...");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      updateMutation.mutate({ id: activeNote.id, payload: patch });
    }, 600);
  };

  const createNote = () => {
    const targetFolder =
      activeFolder === "All Notes" ? "Lecture Notes" : activeFolder;
    createMutation.mutate({
      title: "Untitled Study Note",
      content: "<p>Start writing your study notes...</p>",
      folder: targetFolder,
      documentId: readyDocs[0]?.id || null,
    });
  };

  const createFolder = (e) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    setCustomFolders((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setActiveFolder(trimmed);
    setNewFolderName("");
    setShowNewFolderInput(false);
  };

  const syncEditorContent = () => {
    if (!editorRef.current || !activeNote) return;
    scheduleSave({
      title: titleDraft || "Untitled Study Note",
      folder: folderDraft,
      content: editorRef.current.innerHTML,
    });
  };

  const execFormat = (command, value = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncEditorContent();
  };

  const insertHighlight = () => {
    editorRef.current?.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      toast("Select text first to highlight it");
      return;
    }
    document.execCommand("hiliteColor", false, "#FEF08A");
    syncEditorContent();
  };

  const insertChecklist = () => {
    editorRef.current?.focus();
    const html = `<div class="flex items-center gap-2 my-1.5"><input type="checkbox" class="accent-[#7465E8] w-4 h-4 rounded cursor-pointer" /><span>To-do study item</span></div><p><br></p>`;
    document.execCommand("insertHTML", false, html);
    syncEditorContent();
  };

  const aiGenerateMutation = useMutation({
    mutationFn: async (promptText) => {
      const { data } = await api.post("/chat", {
        documentId: aiDocumentId,
        message: promptText,
      });
      return data;
    },
    onSuccess: (data) => {
      const generatedHtml = markdownToSimpleHtml(data.answer);
      if (!activeNote) {
        createMutation.mutate({
          title: "AI Generated Study Notes",
          content: generatedHtml,
          folder: activeFolder === "All Notes" ? "Lecture Notes" : activeFolder,
          documentId: aiDocumentId,
        });
      } else if (editorRef.current) {
        const nextHtml = `${editorRef.current.innerHTML}<hr class="my-4 border-[var(--border-soft)]" />${generatedHtml}`;
        editorRef.current.innerHTML = nextHtml;
        updateMutation.mutate({
          id: activeNote.id,
          payload: { content: nextHtml },
        });
      }
      setAiPrompt("");
      toast.success("AI notes inserted!");
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message || "Failed to generate AI notes"
      );
    },
  });

  const filteredNotes = notes.filter((n) => {
    const matchesFolder =
      activeFolder === "All Notes" || n.folder === activeFolder;
    const plainText = (n.content || "").replace(/<[^>]+>/g, " ");
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      plainText.toLowerCase().includes(search.toLowerCase());
    return matchesFolder && matchesSearch;
  });

  return (
    <div className="h-[calc(100vh-8.5rem)] lg:h-[calc(100vh-4.5rem)] flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Study Notes</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Distraction-free Notion-inspired workspace synced to your account.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAiPanelOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--border-soft)] transition-colors cursor-pointer ${
              aiPanelOpen
                ? "bg-[var(--lavender-light)] text-[var(--violet)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
            }`}
          >
            {aiPanelOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
            AI Assistant
          </button>

          <button
            type="button"
            onClick={createNote}
            disabled={createMutation.isPending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] text-white transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Sidebar: Folders & Notes */}
        <aside className="lg:col-span-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] p-3.5 flex flex-col overflow-hidden">
          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--violet)]"
            />
          </div>

          <div className="mb-3">
            <div className="flex items-center justify-between px-1 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Folders
              </span>
              <button
                type="button"
                onClick={() => setShowNewFolderInput((prev) => !prev)}
                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--violet)] cursor-pointer"
                title="Create folder"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>

            {showNewFolderInput && (
              <form onSubmit={createFolder} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-soft)] text-xs focus:outline-none focus:border-[var(--violet)]"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--violet)] text-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </form>
            )}

            <div className="space-y-0.5">
              {folders.map((folder) => (
                <button
                  key={folder}
                  type="button"
                  onClick={() => setActiveFolder(folder)}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    activeFolder === folder
                      ? "bg-[var(--lavender-light)] text-[var(--violet)] font-semibold"
                      : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                  }`}
                >
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{folder}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto border-t border-[var(--border-soft)] pt-3 space-y-1">
            <span className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
              Notes ({filteredNotes.length})
            </span>

            {notesLoading ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--violet)]" />
              </div>
            ) : filteredNotes.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-6">
                No notes in this folder.
              </p>
            ) : (
              filteredNotes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => setActiveNoteId(note.id)}
                  className={`group p-2.5 rounded-xl cursor-pointer transition-colors flex items-start justify-between gap-2 ${
                    activeNoteId === note.id
                      ? "bg-[var(--lavender-light)]"
                      : "hover:bg-[var(--bg-secondary)]"
                  }`}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold truncate ${
                        activeNoteId === note.id
                          ? "text-[var(--violet)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {note.title || "Untitled Note"}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      {(note.content || "").replace(/<[^>]+>/g, " ").trim() ||
                        "Empty note"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMutation.mutate(note.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                    aria-label="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Editor Area */}
        <section
          className={`${
            aiPanelOpen ? "lg:col-span-6" : "lg:col-span-9"
          } rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] flex flex-col overflow-hidden`}
        >
          {!activeNote ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-12 h-12 rounded-2xl bg-[var(--warm-cream)] text-amber-600 flex items-center justify-center mb-3">
                <NotebookPen className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold">
                Create or select a study note
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Use headings, highlights, and checklists—or ask the AI assistant
                to draft structured notes from your PDFs.
              </p>
              <button
                type="button"
                onClick={createNote}
                className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] text-white cursor-pointer"
              >
                Create First Note
              </button>
            </div>
          ) : (
            <>
              <div className="px-5 pt-4 pb-3 border-b border-[var(--border-soft)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={titleDraft}
                    onChange={(e) => {
                      setTitleDraft(e.target.value);
                      scheduleSave({ title: e.target.value || "Untitled Study Note" });
                    }}
                    placeholder="Untitled Study Note"
                    className="flex-1 text-xl font-bold bg-transparent text-[var(--text-primary)] focus:outline-none"
                  />
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] shrink-0">
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    {saveStatus}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "H1")}
                    title="Heading 1"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Heading1 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "H2")}
                    title="Heading 2"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Heading2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("formatBlock", "P")}
                    title="Paragraph"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Pilcrow className="w-4 h-4" />
                  </button>

                  <span className="w-px h-4 bg-[var(--border-soft)] mx-1" />

                  <button
                    type="button"
                    onClick={() => execFormat("bold")}
                    title="Bold"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("italic")}
                    title="Italic"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={insertHighlight}
                    title="Highlight selected text"
                    className="p-1.5 rounded-lg text-amber-600 hover:bg-[var(--warm-cream)] cursor-pointer"
                  >
                    <Highlighter className="w-4 h-4" />
                  </button>

                  <span className="w-px h-4 bg-[var(--border-soft)] mx-1" />

                  <button
                    type="button"
                    onClick={() => execFormat("insertUnorderedList")}
                    title="Bullet list"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => execFormat("insertOrderedList")}
                    title="Numbered list"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ListOrdered className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={insertChecklist}
                    title="Add checklist item"
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4" />
                  </button>

                  <div className="ml-auto flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    <select
                      value={folderDraft}
                      onChange={(e) => {
                        setFolderDraft(e.target.value);
                        scheduleSave({ folder: e.target.value });
                      }}
                      className="text-xs bg-[var(--bg-main)] border border-[var(--border-soft)] rounded-lg px-2 py-1 text-[var(--text-secondary)] focus:outline-none"
                    >
                      {folders
                        .filter((f) => f !== "All Notes")
                        .map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                onInput={syncEditorContent}
                className="flex-1 p-6 overflow-y-auto focus:outline-none text-[15px] leading-relaxed text-[var(--text-primary)] [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mt-3 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3"
              />
            </>
          )}
        </section>

        {/* Right-Side AI Assistant Panel */}
        {aiPanelOpen && (
          <aside className="lg:col-span-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-soft)] p-4 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[var(--lavender-light)] text-[var(--violet)] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold">AI Note Assistant</h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Generate notes from your PDFs
                  </p>
                </div>
              </div>

              {readyDocs.length === 0 ? (
                <div className="p-3 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-xs text-[var(--text-secondary)]">
                  Upload a PDF in Documents to generate AI-assisted study notes.
                </div>
              ) : (
                <>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                      Source Document
                    </label>
                    <div className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)]">
                      <FileText className="w-3.5 h-3.5 text-[var(--violet)] shrink-0" />
                      <select
                        value={aiDocumentId}
                        onChange={(e) => setAiDocumentId(e.target.value)}
                        className="w-full text-xs bg-transparent text-[var(--text-primary)] focus:outline-none"
                      >
                        {readyDocs.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                      Quick Actions
                    </span>
                    <button
                      type="button"
                      disabled={aiGenerateMutation.isPending}
                      onClick={() =>
                        aiGenerateMutation.mutate(
                          "Summarize this document into clean bullet-point study notes with headings."
                        )
                      }
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-main)] border border-[var(--border-soft)] hover:border-[var(--violet)] hover:text-[var(--violet)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Summarize into study notes
                    </button>
                    <button
                      type="button"
                      disabled={aiGenerateMutation.isPending}
                      onClick={() =>
                        aiGenerateMutation.mutate(
                          "List the key terms and definitions from this document in bullet points."
                        )
                      }
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium bg-[var(--bg-main)] border border-[var(--border-soft)] hover:border-[var(--violet)] hover:text-[var(--violet)] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Extract key definitions
                    </button>
                  </div>
                </>
              )}
            </div>

            {readyDocs.length > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!aiPrompt.trim()) return;
                  aiGenerateMutation.mutate(aiPrompt.trim());
                }}
                className="pt-4 mt-4 border-t border-[var(--border-soft)] space-y-2"
              >
                <textarea
                  rows={3}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask AI to draft notes on a specific topic..."
                  className="w-full p-2.5 rounded-xl bg-[var(--bg-main)] border border-[var(--border-soft)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--violet)] resize-none"
                />
                <button
                  type="submit"
                  disabled={aiGenerateMutation.isPending || !aiPrompt.trim()}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--violet)] hover:bg-[var(--violet-hover)] disabled:opacity-50 text-white transition-colors cursor-pointer"
                >
                  {aiGenerateMutation.isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Generating notes...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate &amp; Insert Notes
                    </>
                  )}
                </button>
              </form>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
