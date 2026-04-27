let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let editingIndex = -1;

const table = document.getElementById("tableBody");
let modal; // Will be initialized after DOM load

// Notification
if ("Notification" in window) {
    Notification.requestPermission();
}

// Page switch
function showPage(page, el) {
    document.getElementById("dashboardPage").style.display = "none";
    document.getElementById("tasksPage").style.display = "none";
    document.getElementById("analyticsPage").style.display = "none";

    document.getElementById(page + "Page").style.display = "block";

    document.querySelectorAll(".nav-link").forEach(n => n.classList.remove("active"));
    el.classList.add("active");

    if (page === "tasks") renderAllTasks();
    if (page === "analytics") renderAnalytics();
}

// Initialize modal after DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    modal = new bootstrap.Modal(document.getElementById('taskModal'));
    render();
});

// Render dashboard
function render() {
    table.innerHTML = "";

    if (tasks.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2"></i><br>
                    No tasks yet. Click "Add Task" to get started!
                </td>
            </tr>
        `;
        updateProgress();
        showReminders();
        return;
    }

    // Ensure all tasks have required fields for backward compatibility
    tasks.forEach(task => {
        if (!task.category) task.category = 'other';
        if (!task.priority) task.priority = 'low';
        if (!task.status) task.status = 'pending';
    });

    tasks.forEach((t, i) => {
        const priorityClass = getPriorityClass(t.priority);
        const statusBadge = getStatusBadge(t.status);
        const categoryBadge = getCategoryBadge(t.category);

        const row = document.createElement("tr");
        row.className = t.status === 'done' ? 'table-secondary' : '';

        row.innerHTML = `
        <td><i class="fas fa-clock text-muted me-1"></i>${t.time || 'No time'}</td>
        <td>
            <div class="${t.status === 'done' ? 'text-decoration-line-through text-muted' : ''}">
                ${t.text}
            </div>
        </td>
        <td>${categoryBadge}</td>
        <td><span class="badge ${priorityClass}">${t.priority || 'low'}</span></td>
        <td><i class="fas fa-bell text-warning me-1"></i>${t.reminder || 'No reminder'}</td>
        <td>${statusBadge}</td>
        <td>
            <div class="btn-group btn-group-sm">
                <button class="btn btn-outline-primary" onclick="editTask(${i})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-outline-success" onclick="toggleStatus(${i})" title="Toggle Status">
                    <i class="fas fa-check"></i>
                </button>
                <button class="btn btn-outline-danger" onclick="deleteTask(${i})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </td>
        `;

        table.appendChild(row);
    });

    updateProgress();
    showReminders();
}

// Helper functions for badges and classes
function getPriorityClass(priority) {
    const classes = {
        'low': 'bg-secondary',
        'medium': 'bg-info',
        'high': 'bg-warning',
        'urgent': 'bg-danger'
    };
    return classes[priority] || 'bg-secondary';
}

function getStatusBadge(status) {
    if (status === 'done') {
        return '<span class="badge bg-success"><i class="fas fa-check"></i> Done</span>';
    }
    return '<span class="badge bg-warning"><i class="fas fa-clock"></i> Pending</span>';
}

function getCategoryBadge(category) {
    const icons = {
        'work': 'fas fa-briefcase',
        'personal': 'fas fa-user',
        'health': 'fas fa-heartbeat',
        'learning': 'fas fa-book',
        'other': 'fas fa-tag'
    };
    const colors = {
        'work': 'primary',
        'personal': 'info',
        'health': 'danger',
        'learning': 'success',
        'other': 'secondary'
    };
    const icon = icons[category] || 'fas fa-tag';
    const color = colors[category] || 'secondary';
    return `<span class="badge bg-${color}"><i class="${icon} me-1"></i>${category || 'other'}</span>`;
}

// Open modal for adding task
function openTaskModal(index = -1) {
    if (!modal) {
        console.error('Modal not initialized yet');
        return;
    }
    
    editingIndex = index;
    const modalTitle = document.getElementById('modalTitle');
    const form = document.getElementById('taskForm');

    if (index >= 0) {
        // Editing existing task
        const task = tasks[index];
        modalTitle.textContent = 'Edit Task';
        document.getElementById('taskText').value = task.text || '';
        document.getElementById('taskTime').value = task.time || '';
        document.getElementById('taskReminder').value = task.reminder || '';
        document.getElementById('taskCategory').value = task.category || 'other';
        document.getElementById('taskPriority').value = task.priority || 'low';
    } else {
        // Adding new task
        modalTitle.textContent = 'Add New Task';
        form.reset();
    }

    modal.show();
}

// Save task from modal
function saveTask() {
    const text = document.getElementById('taskText').value.trim();
    if (!text) {
        alert('Please enter a task description');
        return;
    }

    const task = {
        text: text,
        time: document.getElementById('taskTime').value,
        reminder: document.getElementById('taskReminder').value,
        category: document.getElementById('taskCategory').value,
        priority: document.getElementById('taskPriority').value,
        status: 'pending'
    };

    if (editingIndex >= 0) {
        // Update existing task
        tasks[editingIndex] = { ...tasks[editingIndex], ...task };
    } else {
        // Add new task
        tasks.push(task);
    }

    save();
    modal.hide();

    // Show success message
    showToast('Task saved successfully!', 'success');
}

// Toggle task status
function toggleStatus(index) {
    tasks[index].status = tasks[index].status === 'done' ? 'pending' : 'done';
    save();
}

// Edit task
function editTask(index) {
    openTaskModal(index);
}

// Delete task
function deleteTask(index) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks.splice(index, 1);
        save();
        showToast('Task deleted successfully!', 'danger');
    }
}

// Save to localStorage
function save() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
    render();
}

// Show toast notification
function showToast(message, type) {
    // Simple toast implementation
    const toast = document.createElement('div');
    toast.className = `alert alert-${type} position-fixed`;
    toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'} me-2"></i>
        ${message}
        <button type="button" class="btn-close float-end" onclick="this.parentElement.remove()"></button>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// Progress
function updateProgress() {
    let done = tasks.filter(t => t.status === "done").length;
    let total = tasks.length;
    let percent = total ? Math.round((done / total) * 100) : 0;

    const bar = document.getElementById("progressBar");
    bar.style.width = percent + "%";
    bar.innerText = percent + "%";

    // Update progress bar color based on completion
    bar.className = 'progress-bar';
    if (percent === 100) {
        bar.classList.add('bg-success');
    } else if (percent >= 75) {
        bar.classList.add('bg-info');
    } else if (percent >= 50) {
        bar.classList.add('bg-warning');
    } else {
        bar.classList.add('bg-danger');
    }
    bar.classList.add('progress-bar-striped');
}

// Reminders
function checkReminder() {
    let now = new Date().toTimeString().slice(0, 5);

    tasks.forEach(t => {
        if (t.reminder === now && t.text && t.status !== 'done') {
            notify(t.text, t.time);
        }
    });
}

function notify(msg, time) {
    const fullMessage = time ? `${time}: ${msg}` : msg;

    if (Notification.permission === "granted") {
        new Notification("⏰ Task Reminder", { body: fullMessage });
    }

    // Play sound (fallback for browsers that don't support notifications)
    try {
        new Audio("https://www.soundjay.com/buttons/beep-01a.mp3").play();
    } catch (e) {
        console.log('Audio play failed:', e);
    }

    showToast(`Reminder: ${fullMessage}`, 'warning');
}

setInterval(checkReminder, 60000);

// Show reminders
function showReminders() {
    const list = document.getElementById("reminderList");
    list.innerHTML = "";

    const upcomingTasks = tasks
        .filter(t => t.reminder && t.status !== 'done')
        .sort((a, b) => (a.reminder || '23:59').localeCompare(b.reminder || '23:59'))
        .slice(0, 5); // Show only next 5 reminders

    if (upcomingTasks.length === 0) {
        list.innerHTML = '<li class="list-group-item text-muted">No upcoming reminders</li>';
        return;
    }

    upcomingTasks.forEach(t => {
        let li = document.createElement("li");
        li.className = "list-group-item d-flex justify-content-between align-items-center";
        li.innerHTML = `
            <div>
                <strong>${t.reminder}</strong> - ${t.text}
                <br><small class="text-muted">${t.category || 'other'} • ${t.priority || 'low'} priority</small>
            </div>
            <span class="badge bg-${getPriorityClass(t.priority).split('-')[1]}">${t.priority}</span>
        `;
        list.appendChild(li);
    });
}

// Tasks page
function renderAllTasks() {
    const completedContainer = document.getElementById("completedTasksList");
    const pendingContainer = document.getElementById("pendingTasksList");

    completedContainer.innerHTML = "";
    pendingContainer.innerHTML = "";

    const completedTasks = tasks.filter(t => t.status === 'done');
    const pendingTasks = tasks.filter(t => t.status !== 'done');

    // Render completed tasks
    if (completedTasks.length === 0) {
        completedContainer.innerHTML = '<p class="text-muted">No completed tasks yet</p>';
    } else {
        completedTasks.forEach(t => {
            const div = document.createElement("div");
            div.className = "card p-2 mb-2 border-success";
            div.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">${t.text}</h6>
                        <small class="text-muted">
                            ${t.time ? `<i class="fas fa-clock me-1"></i>${t.time}` : ''}
                            ${t.category ? ` • ${t.category}` : ''}
                            ${t.priority ? ` • ${t.priority} priority` : ''}
                        </small>
                    </div>
                    <i class="fas fa-check-circle text-success"></i>
                </div>
            `;
            completedContainer.appendChild(div);
        });
    }

    // Render pending tasks
    if (pendingTasks.length === 0) {
        pendingContainer.innerHTML = '<p class="text-muted">No pending tasks</p>';
    } else {
        pendingTasks.forEach(t => {
            const div = document.createElement("div");
            div.className = "card p-2 mb-2";
            div.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">${t.text}</h6>
                        <small class="text-muted">
                            ${t.time ? `<i class="fas fa-clock me-1"></i>${t.time}` : ''}
                            ${t.category ? ` • ${t.category}` : ''}
                            ${t.priority ? ` • ${t.priority} priority` : ''}
                            ${t.reminder ? ` • <i class="fas fa-bell"></i> ${t.reminder}` : ''}
                        </small>
                    </div>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-success" onclick="toggleStatus(${tasks.indexOf(t)})">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-outline-primary" onclick="editTask(${tasks.indexOf(t)})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </div>
            `;
            pendingContainer.appendChild(div);
        });
    }
}

// Analytics
function renderAnalytics() {
    let total = tasks.length;
    let done = tasks.filter(t => t.status === "done").length;
    let pending = total - done;
    let percent = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("a_total").innerText = total;
    document.getElementById("a_done").innerText = done;
    document.getElementById("a_pending").innerText = pending;
    document.getElementById("a_percent").innerText = percent + "%";

    // Category stats
    const categoryStats = document.getElementById("categoryStats");
    categoryStats.innerHTML = "";

    const categories = {};
    tasks.forEach(t => {
        const cat = t.category || 'other';
        categories[cat] = (categories[cat] || 0) + 1;
    });

    for (const [category, count] of Object.entries(categories)) {
        const percentage = Math.round((count / total) * 100);
        const div = document.createElement("div");
        div.className = "mb-2";
        div.innerHTML = `
            <div class="d-flex justify-content-between align-items-center">
                <span>${category.charAt(0).toUpperCase() + category.slice(1)}</span>
                <span class="badge bg-primary">${count} (${percentage}%)</span>
            </div>
            <div class="progress" style="height: 8px;">
                <div class="progress-bar bg-primary" style="width: ${percentage}%"></div>
            </div>
        `;
        categoryStats.appendChild(div);
    }
}

// AI
function aiSuggest() {
    const currentHour = new Date().getHours();
    let suggestions = [];

    if (currentHour >= 6 && currentHour < 9) {
        suggestions = ["Morning workout", "Plan your day", "Healthy breakfast", "Review goals"];
    } else if (currentHour >= 9 && currentHour < 12) {
        suggestions = ["Deep work session", "Team meeting prep", "Code review", "Learning time"];
    } else if (currentHour >= 12 && currentHour < 14) {
        suggestions = ["Lunch break", "Walk outside", "Read industry news", "Quick meditation"];
    } else if (currentHour >= 14 && currentHour < 17) {
        suggestions = ["Focus work", "Client calls", "Project planning", "Skill development"];
    } else if (currentHour >= 17 && currentHour < 21) {
        suggestions = ["Evening exercise", "Family time", "Light reading", "Plan tomorrow"];
    } else {
        suggestions = ["Wind down", "Reflect on day", "Light stretching", "Early bedtime prep"];
    }

    const suggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
    document.getElementById("aiText").innerText = suggestion;
    showToast(`AI Suggestion: ${suggestion}`, 'info');
}

// Export
function exportExcel() {
    let data = "Time\tTask\tCategory\tPriority\tReminder\tStatus\n";
    tasks.forEach(t => {
        data += `${t.time || ''}\t${t.text}\t${t.category || 'other'}\t${t.priority || 'low'}\t${t.reminder || ''}\t${t.status}\n`;
    });

    const blob = new Blob([data], { type: 'text/tab-separated-values' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `daily_planner_${new Date().toISOString().split('T')[0]}.tsv`;
    link.click();

    showToast('Tasks exported successfully!', 'success');
}

// Clear
function clearAll() {
    if (confirm("Are you sure you want to clear all tasks? This action cannot be undone.")) {
        tasks = [];
        save();
        showToast('All tasks cleared!', 'danger');
    }
}

// Application is initialized in DOMContentLoaded event above
