(() => {
  "use strict";

  const CLOUD_KEY = "focuslist.tasks.v1";
  const LOCAL_KEY = "focuslist.tasks.local.v1";

  const state = {
    tasks: [],
    filter: "all",
    search: "",
    signedIn: false,
    user: null,
    saveTimer: null,
    toastTimer: null,
  };

  const $ = (selector) => document.querySelector(selector);
  const elements = {
    taskForm: $("#taskForm"),
    taskTitle: $("#taskTitle"),
    taskDue: $("#taskDue"),
    taskPriority: $("#taskPriority"),
    taskList: $("#taskList"),
    emptyState: $("#emptyState"),
    emptyTitle: $("#emptyTitle"),
    emptyCopy: $("#emptyCopy"),
    searchInput: $("#searchInput"),
    filterTabs: $("#filterTabs"),
    clearCompleted: $("#clearCompleted"),
    allCount: $("#allCount"),
    activeCount: $("#activeCount"),
    completedCount: $("#completedCount"),
    remainingCount: $("#remainingCount"),
    completionRate: $("#completionRate"),
    progressBar: $("#progressBar"),
    dueTodayCount: $("#dueTodayCount"),
    highPriorityCount: $("#highPriorityCount"),
    authButton: $("#authButton"),
    syncBadge: $("#syncBadge"),
    syncText: $("#syncText"),
    toast: $("#toast"),
    editDialog: $("#editDialog"),
    editTaskId: $("#editTaskId"),
    editTitle: $("#editTitle"),
    editDue: $("#editDue"),
    editPriority: $("#editPriority"),
    saveEdit: $("#saveEdit"),
  };

  function makeId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `task-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function sanitizeTasks(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter((task) => task && typeof task === "object" && typeof task.title === "string")
      .map((task) => ({
        id: String(task.id || makeId()),
        title: task.title.trim().slice(0, 180),
        due: typeof task.due === "string" ? task.due : "",
        priority: ["low", "normal", "high"].includes(task.priority) ? task.priority : "normal",
        completed: Boolean(task.completed),
        createdAt: Number(task.createdAt) || Date.now(),
        updatedAt: Number(task.updatedAt) || Date.now(),
      }))
      .filter((task) => task.title.length > 0);
  }

  function loadLocal() {
    try {
      return sanitizeTasks(JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"));
    } catch {
      return [];
    }
  }

  function saveLocal() {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state.tasks));
  }

  function setSyncStatus(mode, label) {
    elements.syncBadge.dataset.state = mode;
    elements.syncText.textContent = label;
  }

  function showToast(message) {
    clearTimeout(state.toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    state.toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 2300);
  }

  function normalizeDate(dateString) {
    if (!dateString) return null;
    const parts = dateString.split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function dateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatDue(due) {
    const parsed = normalizeDate(due);
    if (!parsed) return "";
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(parsed);
  }

  function dueClass(due, completed) {
    if (!due || completed) return "";
    if (due === dateKey()) return "today";
    return due < dateKey() ? "overdue" : "";
  }

  function filteredTasks() {
    const term = state.search.trim().toLowerCase();
    return state.tasks
      .filter((task) => {
        if (state.filter === "active" && task.completed) return false;
        if (state.filter === "completed" && !task.completed) return false;
        if (term && !task.title.toLowerCase().includes(term)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return Number(a.completed) - Number(b.completed);
        const priorityOrder = { high: 0, normal: 1, low: 2 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        }
        if (a.due && b.due && a.due !== b.due) return a.due.localeCompare(b.due);
        if (a.due && !b.due) return -1;
        if (!a.due && b.due) return 1;
        return b.createdAt - a.createdAt;
      });
  }

  function escapeHTML(value) {
    return value.replace(/[&<>'"]/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    }[char]));
  }

  function render() {
    const visible = filteredTasks();
    const active = state.tasks.filter((task) => !task.completed).length;
    const completed = state.tasks.length - active;
    const total = state.tasks.length;
    const completion = total ? Math.round((completed / total) * 100) : 0;
    const today = dateKey();

    elements.allCount.textContent = String(total);
    elements.activeCount.textContent = String(active);
    elements.completedCount.textContent = String(completed);
    elements.remainingCount.textContent = String(active);
    elements.completionRate.textContent = `${completion}%`;
    elements.progressBar.style.width = `${completion}%`;
    elements.dueTodayCount.textContent = String(state.tasks.filter((t) => !t.completed && t.due === today).length);
    elements.highPriorityCount.textContent = String(state.tasks.filter((t) => !t.completed && t.priority === "high").length);
    elements.clearCompleted.disabled = completed === 0;
    elements.clearCompleted.style.opacity = completed === 0 ? ".45" : "1";

    elements.taskList.innerHTML = visible.map((task) => {
      const dueState = dueClass(task.due, task.completed);
      const dueText = task.due ? `<span class="due ${dueState}">${dueState === "overdue" ? "Overdue · " : dueState === "today" ? "Today · " : "Due · "}${escapeHTML(formatDue(task.due))}</span>` : "";
      return `
        <article class="task-item ${task.completed ? "completed" : ""}" data-id="${escapeHTML(task.id)}">
          <button class="check-button" type="button" data-action="toggle" aria-label="${task.completed ? "Mark active" : "Mark complete"}">✓</button>
          <div class="task-copy">
            <p class="task-title">${escapeHTML(task.title)}</p>
            <div class="task-meta">
              <span class="pill ${task.priority}">${task.priority[0].toUpperCase() + task.priority.slice(1)}</span>
              ${dueText}
            </div>
          </div>
          <div class="task-actions">
            <button class="icon-button" type="button" data-action="edit" aria-label="Edit task" title="Edit">✎</button>
            <button class="icon-button danger" type="button" data-action="delete" aria-label="Delete task" title="Delete">×</button>
          </div>
        </article>`;
    }).join("");

    const isEmpty = visible.length === 0;
    elements.emptyState.hidden = !isEmpty;
    if (isEmpty) {
      if (state.search.trim()) {
        elements.emptyTitle.textContent = "No matching tasks";
        elements.emptyCopy.textContent = "Try a different search phrase.";
      } else if (state.filter === "completed") {
        elements.emptyTitle.textContent = "No completed tasks";
        elements.emptyCopy.textContent = "Finished tasks will appear here.";
      } else if (state.filter === "active") {
        elements.emptyTitle.textContent = "All clear";
        elements.emptyCopy.textContent = "You have no active tasks right now.";
      } else {
        elements.emptyTitle.textContent = "Nothing here yet";
        elements.emptyCopy.textContent = "Add your first task above and start moving.";
      }
    }
  }

  async function saveCloudNow() {
    if (!state.signedIn || typeof puter === "undefined") return;
    try {
      setSyncStatus("saving", "Saving…");
      await puter.kv.set(CLOUD_KEY, state.tasks, { disableSharing: true });
      setSyncStatus("cloud", "Synced to Puter");
    } catch (error) {
      console.error("Puter save failed:", error);
      setSyncStatus("error", "Sync failed");
      showToast("Cloud sync failed. Your local copy is safe.");
    }
  }

  function persist() {
    saveLocal();
    clearTimeout(state.saveTimer);
    if (state.signedIn) {
      state.saveTimer = setTimeout(saveCloudNow, 350);
    }
  }

  async function loadCloud() {
    setSyncStatus("saving", "Loading…");
    const cloudTasks = sanitizeTasks(await puter.kv.get(CLOUD_KEY));
    const localTasks = loadLocal();

    if (cloudTasks.length === 0 && localTasks.length > 0) {
      state.tasks = localTasks;
      await puter.kv.set(CLOUD_KEY, state.tasks, { disableSharing: true });
      showToast("Local tasks moved to your Puter account.");
    } else {
      state.tasks = cloudTasks;
      saveLocal();
    }

    setSyncStatus("cloud", "Synced to Puter");
    render();
  }

  async function refreshAuth() {
    if (typeof puter === "undefined") {
      setSyncStatus("error", "Puter unavailable");
      return;
    }

    try {
      state.signedIn = Boolean(await puter.auth.isSignedIn());
      if (state.signedIn) {
        state.user = await puter.auth.getUser();
        const name = state.user?.username || state.user?.email || "Puter user";
        elements.authButton.textContent = name;
        elements.authButton.title = "Sign out of Puter";
        await loadCloud();
      } else {
        state.user = null;
        elements.authButton.textContent = "Sign in to Puter";
        elements.authButton.title = "Sign in for cloud sync";
        setSyncStatus("local", "Local mode");
        state.tasks = loadLocal();
        render();
      }
    } catch (error) {
      console.error("Puter auth check failed:", error);
      state.signedIn = false;
      state.tasks = loadLocal();
      setSyncStatus("error", "Offline / local");
      render();
    }
  }

  async function handleAuth() {
    if (typeof puter === "undefined") return showToast("Puter.js could not be loaded.");

    try {
      if (state.signedIn) {
        await saveCloudNow();
        await puter.auth.signOut();
        state.signedIn = false;
        state.user = null;
        elements.authButton.textContent = "Sign in to Puter";
        elements.authButton.title = "Sign in for cloud sync";
        setSyncStatus("local", "Local mode");
        showToast("Signed out. Local mode is active.");
        render();
      } else {
        await puter.auth.signIn();
        await refreshAuth();
        showToast("Signed in. Cloud sync is active.");
      }
    } catch (error) {
      console.error("Authentication failed:", error);
      if (error?.error !== "auth_window_closed") showToast(error?.msg || "Sign-in was not completed.");
    }
  }

  function addTask(event) {
    event.preventDefault();
    const title = elements.taskTitle.value.trim();
    if (!title) return;

    const now = Date.now();
    state.tasks.unshift({
      id: makeId(),
      title: title.slice(0, 180),
      due: elements.taskDue.value,
      priority: elements.taskPriority.value,
      completed: false,
      createdAt: now,
      updatedAt: now,
    });

    elements.taskForm.reset();
    elements.taskPriority.value = "normal";
    elements.taskTitle.focus();
    persist();
    render();
    showToast("Task added.");
  }

  function taskById(id) {
    return state.tasks.find((task) => task.id === id);
  }

  function handleTaskAction(event) {
    const button = event.target.closest("[data-action]");
    const item = event.target.closest("[data-id]");
    if (!button || !item) return;

    const task = taskById(item.dataset.id);
    if (!task) return;

    const action = button.dataset.action;
    if (action === "toggle") {
      task.completed = !task.completed;
      task.updatedAt = Date.now();
      persist();
      render();
      if (task.completed) showToast("Nice. Task completed.");
    }

    if (action === "delete") {
      state.tasks = state.tasks.filter((candidate) => candidate.id !== task.id);
      persist();
      render();
      showToast("Task deleted.");
    }

    if (action === "edit") {
      elements.editTaskId.value = task.id;
      elements.editTitle.value = task.title;
      elements.editDue.value = task.due;
      elements.editPriority.value = task.priority;
      elements.editDialog.showModal();
      setTimeout(() => elements.editTitle.focus(), 0);
    }
  }

  function saveEdit() {
    const task = taskById(elements.editTaskId.value);
    const title = elements.editTitle.value.trim();
    if (!task || !title) return;

    task.title = title.slice(0, 180);
    task.due = elements.editDue.value;
    task.priority = elements.editPriority.value;
    task.updatedAt = Date.now();
    persist();
    render();
    elements.editDialog.close();
    showToast("Task updated.");
  }

  function clearCompleted() {
    const count = state.tasks.filter((task) => task.completed).length;
    if (!count) return;
    state.tasks = state.tasks.filter((task) => !task.completed);
    persist();
    render();
    showToast(`${count} completed ${count === 1 ? "task" : "tasks"} cleared.`);
  }

  elements.taskForm.addEventListener("submit", addTask);
  elements.taskList.addEventListener("click", handleTaskAction);
  elements.authButton.addEventListener("click", handleAuth);
  elements.clearCompleted.addEventListener("click", clearCompleted);
  elements.saveEdit.addEventListener("click", saveEdit);

  elements.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    render();
  });

  elements.filterTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    state.filter = button.dataset.filter;
    document.querySelectorAll(".filter-tab").forEach((tab) => tab.classList.toggle("active", tab === button));
    render();
  });

  elements.editTitle.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveEdit();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
      event.preventDefault();
      elements.searchInput.focus();
    }
  });

  // Start in local mode immediately, then upgrade to Puter cloud mode when already authenticated.
  state.tasks = loadLocal();
  render();
  refreshAuth();
})();
