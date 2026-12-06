let config = null;
let editingTaskId = null;

const taskForm = document.getElementById("task-form");
const taskIdInput = document.getElementById("task-id");
const taskTitleInput = document.getElementById("task-title");
const taskDescriptionInput = document.getElementById("task-description");
const taskSubmitButton = document.getElementById("task-submit");
const taskCancelEditButton = document.getElementById("task-cancel-edit");
const taskList = document.getElementById("task-list");
const statusMessage = document.getElementById("status-message");
const taskItemTemplate = document.getElementById("task-item-template");
const taskCategorySelect = document.getElementById("task-category");
const categoryForm = document.getElementById("category-form");
const categoryNameInput = document.getElementById("category-name");
const categoryList = document.getElementById("category-list");
const filterCategory = document.getElementById("filter-category");
const filterStatus = document.getElementById("filter-status");

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "crimson" : "green";
}

function apiHeaders(extra = {}) {
  return {
    apikey: config.supabasePublishableKey,
    Authorization: `Bearer ${config.supabasePublishableKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

function apiUrl(path) {
  return `${config.supabaseUrl}/rest/v1/${path}`;
}

async function loadConfig() {
  const response = await fetch("config.json");
  if (!response.ok) {
    throw new Error("Failed to load config.json");
  }
  config = await response.json();
}

// --- Categories ---

// GET /categories?select=*
async function fetchCategories() {
  const response = await fetch(apiUrl("categories?select=*&order=name.asc"), {
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch categories (status ${response.status})`);
  }
  return response.json();
}

// POST /categories
async function createCategory(name) {
  const response = await fetch(apiUrl("categories"), {
    method: "POST",
    headers: apiHeaders(),
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw new Error(`Failed to create category (status ${response.status})`);
  }
}

// Rebuild a dropdown, keeping the option the user had selected
function fillCategorySelect(select, categories, firstOptionText) {
  const previousValue = select.value;
  select.innerHTML = "";
  select.add(new Option(firstOptionText, ""));
  for (const category of categories) {
    select.add(new Option(category.name, category.id));
  }
  select.value = previousValue;
}

async function refreshCategories() {
  const categories = await fetchCategories();
  fillCategorySelect(taskCategorySelect, categories, "Choose a category");
  fillCategorySelect(filterCategory, categories, "All categories");

  categoryList.innerHTML = "";
  for (const category of categories) {
    const item = document.createElement("li");
    item.textContent = category.name;
    categoryList.appendChild(item);
  }
}

async function handleCategorySubmit(event) {
  event.preventDefault();
  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus("Category name is required.", true);
    return;
  }
  try {
    await createCategory(name);
    categoryForm.reset();
    await refreshCategories();
    showStatus("Category added.");
  } catch (error) {
    showStatus(error.message, true);
  }
}

// --- Tasks ---

// GET /tasks?select=*,categories(name), plus the selected filters
async function fetchTasks() {
  let path = "tasks?select=*,categories(name)&order=id.asc";
  if (filterCategory.value) {
    path += `&category_id=eq.${filterCategory.value}`;
  }
  if (filterStatus.value) {
    path += `&completed=eq.${filterStatus.value}`;
  }
  const response = await fetch(apiUrl(path), {
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch tasks (status ${response.status})`);
  }
  return response.json();
}

async function createTask(task) {
  const response = await fetch(apiUrl("tasks"), {
    method: "POST",
    headers: apiHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    throw new Error(`Failed to create task (status ${response.status})`);
  }
  return response.json();
}

async function updateTask(id, task) {
  const response = await fetch(apiUrl(`tasks?id=eq.${id}`), {
    method: "PATCH",
    headers: apiHeaders({ Prefer: "return=representation" }),
    body: JSON.stringify(task),
  });
  if (!response.ok) {
    throw new Error(`Failed to update task (status ${response.status})`);
  }
  return response.json();
}

async function deleteTask(id) {
  const response = await fetch(apiUrl(`tasks?id=eq.${id}`), {
    method: "DELETE",
    headers: apiHeaders(),
  });
  if (!response.ok) {
    throw new Error(`Failed to delete task (status ${response.status})`);
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = "";

  if (tasks.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No tasks to show.";
    taskList.appendChild(empty);
    return;
  }

  for (const task of tasks) {
    const node = taskItemTemplate.content.cloneNode(true);
    const item = node.querySelector(".task-item");
    item.dataset.id = task.id;

    node.querySelector(".task-title").textContent = task.title;
    node.querySelector(".task-description").textContent = task.description || "";
    node.querySelector(".task-category").textContent =
      `Category: ${task.categories.name}`;
    node.querySelector(".task-status").textContent = task.completed
      ? "Completed"
      : "Incomplete";

    const toggleButton = node.querySelector(".toggle-task");
    toggleButton.textContent = task.completed
      ? "Mark Incomplete"
      : "Mark Complete";
    toggleButton.addEventListener("click", () => handleToggleTask(task));

    node.querySelector(".edit-task").addEventListener("click", () => {
      startEditingTask(task);
    });

    node.querySelector(".delete-task").addEventListener("click", () => {
      handleDeleteTask(task.id);
    });

    taskList.appendChild(node);
  }
}

async function refreshTasks() {
  try {
    const tasks = await fetchTasks();
    renderTasks(tasks);
  } catch (error) {
    showStatus(error.message, true);
  }
}

function startEditingTask(task) {
  editingTaskId = task.id;
  taskIdInput.value = task.id;
  taskTitleInput.value = task.title;
  taskDescriptionInput.value = task.description || "";
  taskCategorySelect.value = task.category_id;
  taskSubmitButton.textContent = "Save Changes";
  taskCancelEditButton.hidden = false;
  taskTitleInput.focus();
}

function stopEditingTask() {
  editingTaskId = null;
  taskIdInput.value = "";
  taskForm.reset();
  taskSubmitButton.textContent = "Add Task";
  taskCancelEditButton.hidden = true;
}

async function handleToggleTask(task) {
  try {
    await updateTask(task.id, { completed: !task.completed });
    showStatus("Task updated.");
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function handleDeleteTask(id) {
  try {
    await deleteTask(id);
    showStatus("Task deleted.");
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim();
  const category_id = Number(taskCategorySelect.value);

  if (!title) {
    showStatus("Title is required.", true);
    return;
  }
  if (!category_id) {
    showStatus("Category is required.", true);
    return;
  }

  try {
    if (editingTaskId) {
      await updateTask(editingTaskId, { title, description, category_id });
      showStatus("Task updated.");
    } else {
      await createTask({ title, description, completed: false, category_id });
      showStatus("Task added.");
    }
    stopEditingTask();
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

taskForm.addEventListener("submit", handleFormSubmit);
taskCancelEditButton.addEventListener("click", stopEditingTask);
categoryForm.addEventListener("submit", handleCategorySubmit);
filterCategory.addEventListener("change", refreshTasks);
filterStatus.addEventListener("change", refreshTasks);

async function init() {
  try {
    await loadConfig();
    await refreshCategories();
    await refreshTasks();
  } catch (error) {
    showStatus(error.message, true);
  }
}

init();
