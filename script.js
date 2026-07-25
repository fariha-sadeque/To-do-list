// ========== STATE ==========
let selectedDate = new Date();
let currentMonth = new Date();
let tasks = JSON.parse(localStorage.getItem('diaryTasks')) || {};
let currentTaskId = null;
let isDateSelected = false;

// ========== DOM ELEMENTS ==========
const calendarOverlay = document.getElementById('calendarOverlay');
const todoContainer = document.getElementById('todoContainer');
const calendarGrid = document.getElementById('calendarGrid');
const calendarMonth = document.getElementById('calendarMonth');
const displayDate = document.getElementById('displayDate');
const selectedDateText = document.getElementById('selectedDateText');
const selectBtn = document.getElementById('selectDate');
const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const taskList = document.getElementById('taskList');
const subtaskArea = document.getElementById('subtaskArea');
const subtaskInput = document.getElementById('subtaskInput');
const addSubtaskBtn = document.getElementById('addSubtaskBtn');
const cancelSubtaskBtn = document.getElementById('cancelSubtaskBtn');
const taskStats = document.getElementById('taskStats');
const completionStats = document.getElementById('completionStats');

// ========== CALENDAR FUNCTIONS ==========
function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    calendarMonth.textContent = new Date(year, month).toLocaleString('default', { month: 'long' }) + ' ' + year;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    let html = '';
    
    const dayNames = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    dayNames.forEach(function(name) {
        html += '<div class="day-name">' + name + '</div>';
    });
    
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        html += '<div class="day other-month">' + day + '</div>';
    }
    
    const today = new Date();
    const todayDate = today.getDate();
    const todayMonth = today.getMonth();
    const todayYear = today.getFullYear();
    
    for (let i = 1; i <= daysInMonth; i++) {
        const isToday = (i === todayDate && month === todayMonth && year === todayYear);
        const isSelected = (i === selectedDate.getDate() && 
                           month === selectedDate.getMonth() && 
                           year === selectedDate.getFullYear());
        
        let classes = 'day';
        if (isToday) classes += ' today';
        if (isSelected) classes += ' selected';
        
        html += '<div class="' + classes + '" data-day="' + i + '">' + i + '</div>';
    }
    
    const totalDays = firstDay + daysInMonth;
    const remainingDays = (7 - (totalDays % 7)) % 7;
    for (let i = 1; i <= remainingDays; i++) {
        html += '<div class="day other-month">' + i + '</div>';
    }
    
    calendarGrid.innerHTML = html;
    
    document.querySelectorAll('.calendar-grid .day:not(.other-month)').forEach(function(el) {
        el.addEventListener('click', function() {
            document.querySelectorAll('.calendar-grid .day.selected').forEach(function(d) {
                d.classList.remove('selected');
            });
            this.classList.add('selected');
            selectedDate = new Date(year, month, parseInt(this.dataset.day));
            isDateSelected = true;
            
            const dateStr = selectedDate.toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            selectedDateText.textContent = dateStr;
            selectBtn.disabled = false;
            selectBtn.style.opacity = '1';
        });
    });
    
    if (isDateSelected) {
        const dateStr = selectedDate.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        selectedDateText.textContent = dateStr;
        selectBtn.disabled = false;
        selectBtn.style.opacity = '1';
    }
}

// ========== NAVIGATION ==========
document.getElementById('prevMonth').addEventListener('click', function() {
    currentMonth.setMonth(currentMonth.getMonth() - 1);
    renderCalendar();
});

document.getElementById('nextMonth').addEventListener('click', function() {
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    renderCalendar();
});

// ========== OPEN/CLOSE CALENDAR ==========
function openCalendar() {
    calendarOverlay.style.display = 'flex';
    selectedDate = new Date();
    currentMonth = new Date();
    isDateSelected = true;
    renderCalendar();
    
    const dateStr = selectedDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    selectedDateText.textContent = dateStr;
    selectBtn.disabled = false;
    selectBtn.style.opacity = '1';
}

function closeCalendar() {
    calendarOverlay.style.display = 'none';
}

// ========== OPEN TO-DO LIST ==========
function openTodoList() {
    if (!isDateSelected) {
        alert('Please select a date first!');
        return;
    }
    
    const dateStr = selectedDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    displayDate.textContent = dateStr;
    todoContainer.style.display = 'flex';
    closeCalendar();
    renderTasks();
}

// ========== CLOSE TO-DO LIST ==========
function closeTodoList() {
    todoContainer.style.display = 'none';
    isDateSelected = false;
    selectBtn.disabled = true;
    selectBtn.style.opacity = '0.5';
    selectedDateText.textContent = 'None';
    openCalendar();
}

// ========== EVENT LISTENERS ==========
document.getElementById('cancelCalendar').addEventListener('click', function() {
    closeCalendar();
});

document.getElementById('selectDate').addEventListener('click', function() {
    if (isDateSelected) {
        openTodoList();
    }
});

document.getElementById('closeTodo').addEventListener('click', function() {
    closeTodoList();
});

// ========== TASK FUNCTIONS ==========
function getDateKey(date) {
    return date.toISOString().split('T')[0];
}

function getTasksForDate() {
    const key = getDateKey(selectedDate);
    return tasks[key] || [];
}

function saveTasksForDate(taskList) {
    const key = getDateKey(selectedDate);
    if (taskList.length === 0) {
        delete tasks[key];
    } else {
        tasks[key] = taskList;
    }
    localStorage.setItem('diaryTasks', JSON.stringify(tasks));
}

function renderTasks() {
    const dayTasks = getTasksForDate();
    
    if (dayTasks.length === 0) {
        taskList.innerHTML = '<div class="empty-state">No tasks for this day</div>';
        updateStats([]);
        return;
    }
    
    let html = '';
    
    dayTasks.forEach(function(task, index) {
        const subtasks = task.subtasks || [];
        const subtaskCount = subtasks.length;
        
        html += '<div class="task-item" data-task-index="' + index + '">';
        html += '<div class="task-header">';
        html += '<div class="task-checkbox' + (task.completed ? ' checked' : '') + '" onclick="toggleTask(' + index + ')"></div>';
        html += '<span class="task-text' + (task.completed ? ' completed' : '') + '" onclick="toggleTask(' + index + ')">' + task.text + '</span>';
        html += '<div class="task-actions">';
        html += '<button class="add-subtask-btn" onclick="showSubtaskInput(' + index + ')">+</button>';
        if (subtaskCount > 0) {
            html += '<span class="subtask-count">' + subtaskCount + '</span>';
        }
        html += '<button class="delete-btn" onclick="deleteTask(' + index + ')">×</button>';
        html += '</div></div>';
        
        if (subtaskCount > 0) {
            html += '<ul class="subtask-list">';
            subtasks.forEach(function(sub, subIndex) {
                html += '<li class="subtask-item">';
                html += '<div class="subtask-checkbox' + (sub.completed ? ' checked' : '') + '" onclick="toggleSubtask(' + index + ', ' + subIndex + ')"></div>';
                html += '<span class="subtask-text' + (sub.completed ? ' completed' : '') + '" onclick="toggleSubtask(' + index + ', ' + subIndex + ')">' + sub.text + '</span>';
                html += '<button class="subtask-delete" onclick="deleteSubtask(' + index + ', ' + subIndex + ')">×</button>';
                html += '</li>';
            });
            html += '</ul>';
        }
        
        html += '</div>';
    });
    
    taskList.innerHTML = html;
    updateStats(dayTasks);
}

function updateStats(dayTasks) {
    const celebrationMessage = document.getElementById('celebrationMessage');
    
    if (!dayTasks || dayTasks.length === 0) {
        taskStats.textContent = '0 tasks';
        completionStats.textContent = '0% done';
        celebrationMessage.style.display = 'none';
        return;
    }
    
    let totalSubtasks = 0;
    let completedSubtasks = 0;
    
    dayTasks.forEach(function(task) {
        const subtasks = task.subtasks || [];
        totalSubtasks += subtasks.length;
        completedSubtasks += subtasks.filter(function(s) { return s.completed; }).length;
    });
    
    const total = dayTasks.length + totalSubtasks;
    const completed = dayTasks.filter(function(t) { return t.completed; }).length + completedSubtasks;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    taskStats.textContent = total + ' tasks';
    completionStats.textContent = progress + '% done';
    
    if (total > 0 && completed === total) {
        celebrationMessage.style.display = 'block';
        const content = celebrationMessage.querySelector('.celebration-content');
        celebrationMessage.style.animation = 'none';
        setTimeout(function() {
            celebrationMessage.style.animation = 'celebrationPop 0.6s ease';
            const check = content.querySelector('.celebration-check');
            check.style.animation = 'none';
            setTimeout(function() {
                check.style.animation = 'checkBounce 0.8s ease';
            }, 50);
        }, 10);
    } else {
        celebrationMessage.style.display = 'none';
    }
}

function addTask() {
    const text = taskInput.value.trim();
    if (text === '') {
        alert('Please write something!');
        return;
    }
    
    const dayTasks = getTasksForDate();
    dayTasks.push({
        text: text,
        completed: false,
        subtasks: []
    });
    
    saveTasksForDate(dayTasks);
    renderTasks();
    taskInput.value = '';
    taskInput.focus();
}

function toggleTask(index) {
    const dayTasks = getTasksForDate();
    const task = dayTasks[index];
    task.completed = !task.completed;
    
    if (task.completed) {
        task.subtasks.forEach(function(sub) {
            sub.completed = true;
        });
    }
    
    saveTasksForDate(dayTasks);
    renderTasks();
}

function deleteTask(index) {
    if (confirm('Delete this task and all its subtasks?')) {
        const dayTasks = getTasksForDate();
        dayTasks.splice(index, 1);
        saveTasksForDate(dayTasks);
        renderTasks();
    }
}

// ========== SUBTASK FUNCTIONS ==========
function showSubtaskInput(index) {
    currentTaskId = index;
    subtaskArea.style.display = 'flex';
    subtaskInput.focus();
    subtaskInput.dataset.taskIndex = index;
}

function addSubtask() {
    const text = subtaskInput.value.trim();
    if (text === '') {
        alert('Please write a sub-task!');
        return;
    }
    
    const taskIndex = parseInt(subtaskInput.dataset.taskIndex);
    const dayTasks = getTasksForDate();
    const task = dayTasks[taskIndex];
    
    task.subtasks.push({
        text: text,
        completed: false
    });
    
    saveTasksForDate(dayTasks);
    renderTasks();
    subtaskInput.value = '';
    subtaskArea.style.display = 'none';
    currentTaskId = null;
}

function toggleSubtask(taskIndex, subIndex) {
    const dayTasks = getTasksForDate();
    const task = dayTasks[taskIndex];
    task.subtasks[subIndex].completed = !task.subtasks[subIndex].completed;
    
    const allCompleted = task.subtasks.every(function(s) {
        return s.completed;
    });
    if (allCompleted && task.subtasks.length > 0) {
        task.completed = true;
    } else {
        task.completed = false;
    }
    
    saveTasksForDate(dayTasks);
    renderTasks();
}

function deleteSubtask(taskIndex, subIndex) {
    const dayTasks = getTasksForDate();
    const task = dayTasks[taskIndex];
    task.subtasks.splice(subIndex, 1);
    
    if (task.subtasks.length === 0) {
        task.completed = false;
    }
    
    saveTasksForDate(dayTasks);
    renderTasks();
}

// ========== EXPORT FUNCTION ==========
function exportTasks() {
    const dayTasks = getTasksForDate();
    
    if (dayTasks.length === 0) {
        alert('No tasks to export for this day!');
        return;
    }
    
    const dateStr = selectedDate.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    let content = '';
    content += '==================================================\n';
    content += 'DIARY ENTRY - ' + dateStr + '\n';
    content += '==================================================\n\n';
    
    content += 'TASKS:\n';
    content += '--------------------------------------------------\n';
    
    let totalSubtasks = 0;
    let completedSubtasks = 0;
    let completedTasks = 0;
    
    dayTasks.forEach(function(task, index) {
        const subtasks = task.subtasks || [];
        const taskStatus = task.completed ? '[x]' : '[ ]';
        
        content += (index + 1) + '. ' + taskStatus + ' ' + task.text + '\n';
        
        if (subtasks.length > 0) {
            subtasks.forEach(function(sub) {
                const subStatus = sub.completed ? '[x]' : '[ ]';
                content += '   - ' + subStatus + ' ' + sub.text + '\n';
            });
            totalSubtasks += subtasks.length;
            completedSubtasks += subtasks.filter(function(s) { return s.completed; }).length;
        }
        
        if (task.completed) completedTasks++;
        content += '\n';
    });
    
    const totalTasks = dayTasks.length;
    const totalItems = totalTasks + totalSubtasks;
    const completedItems = completedTasks + completedSubtasks;
    const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    
    content += '==================================================\n';
    content += 'Total: ' + totalTasks + ' tasks | ' + totalSubtasks + ' sub-tasks\n';
    content += 'Completed: ' + completedTasks + ' tasks | ' + completedSubtasks + ' sub-tasks\n';
    content += 'Progress: ' + progress + '%\n';
    content += '==================================================\n';
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Diary-' + getDateKey(selectedDate) + '.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// ========== EVENT LISTENERS FOR TASKS ==========
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') addTask();
});

addSubtaskBtn.addEventListener('click', addSubtask);
subtaskInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') addSubtask();
});

cancelSubtaskBtn.addEventListener('click', function() {
    subtaskArea.style.display = 'none';
    subtaskInput.value = '';
    currentTaskId = null;
});

// ========== EXPORT EVENT LISTENER ==========
document.getElementById('exportBtn').addEventListener('click', exportTasks);

// ========== KEYBOARD SHORTCUTS ==========
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        if (todoContainer.style.display === 'flex') {
            closeTodoList();
        }
        if (subtaskArea.style.display === 'flex') {
            subtaskArea.style.display = 'none';
            subtaskInput.value = '';
        }
    }
});

// ========== DARK MODE TOGGLE ==========
document.addEventListener('dblclick', function(e) {
    if (e.target.closest('.date-corner')) {
        document.body.classList.toggle('dark-mode');
        if (document.body.classList.contains('dark-mode')) {
            localStorage.setItem('diaryDarkMode', 'enabled');
        } else {
            localStorage.setItem('diaryDarkMode', 'disabled');
        }
    }
});

// ========== LOAD DARK MODE PREFERENCE ==========
if (localStorage.getItem('diaryDarkMode') === 'enabled') {
    document.body.classList.add('dark-mode');
}

// ========== START APP ==========
openCalendar();
console.log('Diary To-Do App Loaded Successfully!');