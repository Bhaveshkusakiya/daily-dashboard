// Initialize the dashboard
document.addEventListener('DOMContentLoaded', function() {
    updateDateTime();
    updateGreeting();
    loadTasks();
    loadNotes();
    loadHabits();
    loadReminders();
    updateStats();
    getWeather();
    loadSettings();
    renderGoals();
    renderWaterTracker();
    setInterval(updateDateTime, 1000);
    setInterval(checkReminders, 60000);
    
    // Reset daily data at midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    setTimeout(() => {
        resetDailyData();
        setInterval(resetDailyData, 24 * 60 * 60 * 1000); // Reset every 24 hours
    }, msUntilMidnight);
});

// Reset daily data function
function resetDailyData() {
    // Reset habit completion status
    habits = habits.map(habit => ({ ...habit, completed: false }));
    saveHabits();
    renderHabits();
    
    // Reset focus time
    localStorage.setItem('focusTime', '0');
    
    // Reset water intake
    waterIntake = 0;
    localStorage.setItem('waterIntake', '0');
    renderWaterTracker();
    
    // Reset goals current progress
    goals = goals.map(goal => ({ ...goal, current: 0 }));
    localStorage.setItem('dailyGoals', JSON.stringify(goals));
    renderGoals();
    
    // Update stats
    updateStats();
    
    console.log('Daily data reset for new day!');
}

// Update date and time
function updateDateTime() {
    const now = new Date();
    const dateOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    const timeOptions = { 
        hour: '2-digit', 
        minute: '2-digit'
    };
    
    document.getElementById('current-date').textContent = now.toLocaleDateString('en-US', dateOptions);
    document.getElementById('current-time').textContent = now.toLocaleTimeString('en-US', timeOptions);
}

// Update greeting based on time
function updateGreeting() {
    const hour = new Date().getHours();
    let greeting = '';
    
    if (hour < 12) greeting = 'Good morning! Ready to conquer the day?';
    else if (hour < 17) greeting = 'Good afternoon! Keep up the great work!';
    else greeting = 'Good evening! Time to wind down.';
    
    document.getElementById('greeting').textContent = greeting;
}

// Weather functionality
async function getWeather() {
    try {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                
                // Using OpenWeatherMap API (free)
                const API_KEY = 'demo'; // Replace with actual API key
                const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`);
                
                if (response.ok) {
                    const data = await response.json();
                    updateWeatherDisplay(data);
                } else {
                    showDefaultWeather();
                }
            }, showDefaultWeather);
        } else {
            showDefaultWeather();
        }
    } catch (error) {
        showDefaultWeather();
    }
}

function showDefaultWeather() {
    document.getElementById('temperature').textContent = '22°';
    document.getElementById('location').textContent = 'Your Location';
}

function updateWeatherDisplay(data) {
    document.getElementById('temperature').textContent = `${Math.round(data.main.temp)}°`;
    document.getElementById('location').textContent = data.name;
    
    const weatherIcon = document.querySelector('.weather-icon i');
    const condition = data.weather[0].main.toLowerCase();
    
    if (condition.includes('rain')) weatherIcon.className = 'fas fa-cloud-rain';
    else if (condition.includes('cloud')) weatherIcon.className = 'fas fa-cloud';
    else if (condition.includes('snow')) weatherIcon.className = 'fas fa-snowflake';
    else weatherIcon.className = 'fas fa-sun';
}

// Task Management with Priority
let tasks = JSON.parse(localStorage.getItem('dailyTasks')) || [];

function addTask() {
    document.getElementById('task-input').style.display = 'block';
    document.getElementById('new-task').focus();
}

function saveTask() {
    const taskText = document.getElementById('new-task').value.trim();
    const priority = document.getElementById('task-priority').value;
    const time = document.getElementById('task-time').value;
    
    if (taskText) {
        const task = {
            id: Date.now(),
            text: taskText,
            priority: priority,
            time: time,
            completed: false,
            createdAt: new Date().toISOString()
        };
        tasks.push(task);
        saveTasks();
        renderTasks();
        cancelTask();
        updateStats();
    }
}

function cancelTask() {
    document.getElementById('task-input').style.display = 'none';
    document.getElementById('new-task').value = '';
    document.getElementById('task-time').value = '';
}

function toggleTask(id) {
    tasks = tasks.map(task => 
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    saveTasks();
    renderTasks();
    updateStats();
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
    updateStats();
}

function filterTasks() {
    const filter = document.getElementById('task-filter').value;
    renderTasks(filter);
}

function saveTasks() {
    localStorage.setItem('dailyTasks', JSON.stringify(tasks));
}

function loadTasks() {
    renderTasks();
}

function renderTasks(filter = 'all') {
    const taskList = document.getElementById('task-list');
    taskList.innerHTML = '';
    
    let filteredTasks = tasks;
    if (filter === 'pending') filteredTasks = tasks.filter(task => !task.completed);
    if (filter === 'completed') filteredTasks = tasks.filter(task => task.completed);
    
    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''} ${task.priority}-priority`;
        li.innerHTML = `
            <div class="task-content">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                     onclick="toggleTask(${task.id})">
                    ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <div>
                    <div>${task.text}</div>
                    ${task.time ? `<small style="color: #718096;">⏰ ${task.time}</small>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="delete-btn" onclick="deleteTask(${task.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        taskList.appendChild(li);
    });
}

// Habit Tracking
let habits = JSON.parse(localStorage.getItem('dailyHabits')) || [
    { id: 1, name: 'Water', icon: '💧', completed: false, streak: 0 },
    { id: 2, name: 'Exercise', icon: '🏃', completed: false, streak: 0 },
    { id: 3, name: 'Read', icon: '📚', completed: false, streak: 0 },
    { id: 4, name: 'Meditate', icon: '🧘', completed: false, streak: 0 }
];

function addHabit() {
    const name = prompt('Habit name:');
    const icon = prompt('Emoji icon:') || '⭐';
    
    if (name) {
        const habit = {
            id: Date.now(),
            name: name,
            icon: icon,
            completed: false,
            streak: 0
        };
        habits.push(habit);
        saveHabits();
        renderHabits();
    }
}

function toggleHabit(id) {
    habits = habits.map(habit => {
        if (habit.id === id) {
            const newCompleted = !habit.completed;
            return {
                ...habit,
                completed: newCompleted,
                streak: newCompleted ? habit.streak + 1 : Math.max(0, habit.streak - 1)
            };
        }
        return habit;
    });
    saveHabits();
    renderHabits();
    updateStats();
}

function saveHabits() {
    localStorage.setItem('dailyHabits', JSON.stringify(habits));
}

function loadHabits() {
    renderHabits();
}

function renderHabits() {
    const habitsGrid = document.getElementById('habits-grid');
    habitsGrid.innerHTML = '';
    
    habits.forEach(habit => {
        const div = document.createElement('div');
        div.className = `habit-item ${habit.completed ? 'completed' : ''}`;
        div.onclick = () => toggleHabit(habit.id);
        div.innerHTML = `
            <div class="habit-icon">${habit.icon}</div>
            <div class="habit-name">${habit.name}</div>
            <div class="habit-streak">${habit.streak} day streak</div>
        `;
        habitsGrid.appendChild(div);
    });
}

// Note Management
let notes = JSON.parse(localStorage.getItem('dailyNotes')) || [];

function addNote() {
    const noteInput = document.createElement('div');
    noteInput.className = 'note-input';
    noteInput.innerHTML = `
        <textarea placeholder="Write your note here..." id="new-note"></textarea>
        <div class="input-actions">
            <button onclick="saveNote()"><i class="fas fa-check"></i></button>
            <button onclick="cancelNote()"><i class="fas fa-times"></i></button>
        </div>
    `;
    
    const container = document.getElementById('notes-container');
    container.insertBefore(noteInput, container.firstChild);
    document.getElementById('new-note').focus();
}

function saveNote() {
    const noteText = document.getElementById('new-note').value.trim();
    if (noteText) {
        const note = {
            id: Date.now(),
            text: noteText,
            createdAt: new Date().toISOString()
        };
        notes.unshift(note);
        saveNotes();
        renderNotes();
    }
}

function cancelNote() {
    const noteInput = document.querySelector('.note-input');
    if (noteInput) noteInput.remove();
}

function deleteNote(id) {
    notes = notes.filter(note => note.id !== id);
    saveNotes();
    renderNotes();
}

function saveNotes() {
    localStorage.setItem('dailyNotes', JSON.stringify(notes));
}

function loadNotes() {
    renderNotes();
}

function renderNotes() {
    const container = document.getElementById('notes-container');
    const existingNotes = container.querySelectorAll('.note-item');
    existingNotes.forEach(note => note.remove());
    
    notes.forEach(note => {
        const noteDiv = document.createElement('div');
        noteDiv.className = 'note-item';
        noteDiv.innerHTML = `
            <div class="note-content">${note.text}</div>
            <div class="note-actions">
                <button class="delete-btn" onclick="deleteNote(${note.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        container.appendChild(noteDiv);
    });
}

// Reminders
let reminders = JSON.parse(localStorage.getItem('dailyReminders')) || [];

function addReminder() {
    const text = prompt('Reminder text:');
    const time = prompt('Time (HH:MM):');
    
    if (text && time) {
        const reminder = {
            id: Date.now(),
            text: text,
            time: time,
            active: true
        };
        reminders.push(reminder);
        saveReminders();
        renderReminders();
    }
}

function deleteReminder(id) {
    reminders = reminders.filter(reminder => reminder.id !== id);
    saveReminders();
    renderReminders();
}

function saveReminders() {
    localStorage.setItem('dailyReminders', JSON.stringify(reminders));
}

function loadReminders() {
    renderReminders();
}

function renderReminders() {
    const container = document.getElementById('reminders-list');
    container.innerHTML = '';
    
    reminders.forEach(reminder => {
        const div = document.createElement('div');
        div.className = 'reminder-item';
        div.innerHTML = `
            <div class="reminder-content">
                <div class="reminder-text">${reminder.text}</div>
                <div class="reminder-time">⏰ ${reminder.time}</div>
            </div>
            <button class="delete-btn" onclick="deleteReminder(${reminder.id})">
                <i class="fas fa-trash"></i>
            </button>
        `;
        container.appendChild(div);
    });
}

function checkReminders() {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    reminders.forEach(reminder => {
        if (reminder.time === currentTime && reminder.active) {
            if (Notification.permission === 'granted') {
                new Notification('Reminder', { body: reminder.text });
            } else {
                alert(`Reminder: ${reminder.text}`);
            }
            reminder.active = false;
        }
    });
    saveReminders();
}

// Request notification permission
if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
    Notification.requestPermission();
}

// Statistics
function updateStats() {
    const completedTasks = tasks.filter(task => task.completed).length;
    const totalStreak = habits.reduce((sum, habit) => sum + habit.streak, 0);
    
    document.getElementById('completed-tasks').textContent = completedTasks;
    document.getElementById('streak-count').textContent = Math.floor(totalStreak / habits.length);
    document.getElementById('focus-time').textContent = localStorage.getItem('focusTime') || '0h';
}

// Enhanced Pomodoro Timer
let timerInterval;
let timerMinutes = 25;
let timerSeconds = 0;
let totalTimerMinutes = 25;
let isTimerRunning = false;
let currentTimerType = 'focus';

function startPomodoro() {
    document.getElementById('pomodoro-modal').classList.add('active');
    resetTimerUI();
}

function setTimerMinutes(minutes) {
    timerMinutes = minutes;
    totalTimerMinutes = minutes;
    timerSeconds = 0;
    document.getElementById('custom-minutes').value = minutes;
    
    // Update active preset button
    document.querySelectorAll('.preset-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    updateTimerDisplay();
}

function setCustomTimer() {
    const minutes = parseInt(document.getElementById('custom-minutes').value);
    if (minutes >= 1 && minutes <= 180) {
        setTimerMinutes(minutes);
        document.querySelectorAll('.preset-btn').forEach(btn => btn.classList.remove('active'));
    }
}

function startTimerSession() {
    currentTimerType = document.getElementById('timer-type').value;
    const typeLabels = {
        focus: '🎯 Focus Session',
        break: '☕ Break Time',
        study: '📚 Study Session',
        work: '💼 Work Block'
    };
    
    document.getElementById('timer-label').textContent = typeLabels[currentTimerType];
    document.getElementById('timer-setup').style.display = 'none';
    document.getElementById('timer-display-section').style.display = 'block';
    document.getElementById('timer-btn').style.display = 'inline-block';
    document.querySelector('[onclick="resetTimer()"]').style.display = 'inline-block';
    document.getElementById('start-session-btn').style.display = 'none';
    
    updateTimerDisplay();
    updateProgressBar();
}

function toggleTimer() {
    if (isTimerRunning) {
        clearInterval(timerInterval);
        document.getElementById('timer-btn').textContent = 'Resume';
        isTimerRunning = false;
    } else {
        timerInterval = setInterval(updateTimer, 1000);
        document.getElementById('timer-btn').textContent = 'Pause';
        isTimerRunning = true;
    }
}

function updateTimer() {
    if (timerSeconds === 0) {
        if (timerMinutes === 0) {
            clearInterval(timerInterval);
            completeTimerSession();
            return;
        }
        timerMinutes--;
        timerSeconds = 59;
    } else {
        timerSeconds--;
    }
    
    updateTimerDisplay();
    updateProgressBar();
}

function updateTimerDisplay() {
    document.getElementById('timer-display').textContent = 
        `${timerMinutes.toString().padStart(2, '0')}:${timerSeconds.toString().padStart(2, '0')}`;
}

function updateProgressBar() {
    const totalSeconds = totalTimerMinutes * 60;
    const remainingSeconds = timerMinutes * 60 + timerSeconds;
    const progress = ((totalSeconds - remainingSeconds) / totalSeconds) * 100;
    document.getElementById('progress-fill').style.width = `${progress}%`;
}

function completeTimerSession() {
    playNotificationSound();
    
    const sessionTypes = {
        focus: 'Focus session complete! Great job staying focused! 🎯',
        break: 'Break time is over! Ready to get back to work? ☕',
        study: 'Study session complete! You\'re making great progress! 📚',
        work: 'Work block finished! Time for a well-deserved break! 💼'
    };
    
    if (Notification.permission === 'granted') {
        new Notification('Timer Complete!', {
            body: sessionTypes[currentTimerType],
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⏰</text></svg>'
        });
    } else {
        alert(sessionTypes[currentTimerType]);
    }
    
    if (currentTimerType === 'focus' || currentTimerType === 'study' || currentTimerType === 'work') {
        updateFocusTime();
    }
    
    resetTimer();
}

function resetTimer() {
    clearInterval(timerInterval);
    isTimerRunning = false;
    resetTimerUI();
}

function resetTimerUI() {
    document.getElementById('timer-setup').style.display = 'block';
    document.getElementById('timer-display-section').style.display = 'none';
    document.getElementById('timer-btn').style.display = 'none';
    document.querySelector('[onclick="resetTimer()"]').style.display = 'none';
    document.getElementById('start-session-btn').style.display = 'inline-block';
    document.getElementById('progress-fill').style.width = '0%';
    
    timerMinutes = totalTimerMinutes;
    timerSeconds = 0;
    updateTimerDisplay();
}

function updateFocusTime() {
    const currentFocus = parseInt(localStorage.getItem('focusTime') || '0');
    localStorage.setItem('focusTime', (currentFocus + 0.5).toString());
    updateStats();
}

// Calculator
let calcDisplay = '0';
let calcOperator = null;
let calcPrevious = null;

function openCalculator() {
    document.getElementById('calculator-modal').classList.add('active');
}

function calcInput(value) {
    if (calcDisplay === '0') {
        calcDisplay = value;
    } else {
        calcDisplay += value;
    }
    document.getElementById('calc-display').textContent = calcDisplay;
}

function clearCalc() {
    calcDisplay = '0';
    calcOperator = null;
    calcPrevious = null;
    document.getElementById('calc-display').textContent = calcDisplay;
}

function deleteLast() {
    calcDisplay = calcDisplay.slice(0, -1) || '0';
    document.getElementById('calc-display').textContent = calcDisplay;
}

function calculateResult() {
    try {
        const result = eval(calcDisplay.replace('×', '*').replace('÷', '/'));
        calcDisplay = result.toString();
        document.getElementById('calc-display').textContent = calcDisplay;
    } catch (error) {
        calcDisplay = 'Error';
        document.getElementById('calc-display').textContent = calcDisplay;
    }
}

// Quick notepad
function openNotepad() {
    const note = prompt('Quick note:');
    if (note) {
        const quickNote = {
            id: Date.now(),
            text: note,
            createdAt: new Date().toISOString()
        };
        notes.unshift(quickNote);
        saveNotes();
        renderNotes();
    }
}

// Modal management
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && e.target.id === 'new-task') {
        saveTask();
    }
    if (e.key === 'Escape') {
        cancelTask();
        cancelNote();
        closeModal('pomodoro-modal');
        closeModal('calculator-modal');
    }
    if (e.ctrlKey && e.key === 't') {
        e.preventDefault();
        addTask();
    }
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        addNote();
    }
    if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        addReminder();
    }
});

// About Modal
function openAbout() {
    document.getElementById('about-modal').classList.add('active');
}

// Support Modal and Email Functionality
function openSupport() {
    document.getElementById('support-modal').classList.add('active');
}

function sendSupport(event) {
    event.preventDefault();
    
    const type = document.getElementById('support-type').value;
    const email = document.getElementById('support-email').value;
    const message = document.getElementById('support-message').value;
    
    const subject = `Daily Hub ${type.charAt(0).toUpperCase() + type.slice(1)}: Support Request`;
    const body = `Message Type: ${type}\n\nUser Email: ${email || 'Not provided'}\n\nMessage:\n${message}\n\n---\nSent from Daily Hub Dashboard`;
    
    const mailtoLink = `mailto:bhaveshkusakiya2811@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    window.location.href = mailtoLink;
    
    // Show success message
    const successMsg = document.createElement('div');
    successMsg.className = 'success-message';
    successMsg.innerHTML = '<i class="fas fa-check-circle"></i> Email client opened! Your message is ready to send.';
    
    const form = document.querySelector('.support-form');
    form.parentNode.insertBefore(successMsg, form);
    
    // Clear form
    document.getElementById('support-type').value = '';
    document.getElementById('support-email').value = '';
    document.getElementById('support-message').value = '';
    
    setTimeout(() => {
        if (successMsg.parentNode) {
            successMsg.remove();
        }
    }, 5000);
}

// Settings Modal
function openSettings() {
    document.getElementById('settings-modal').classList.add('active');
}

function changeTheme() {
    const theme = document.getElementById('theme-select').value;
    
    // Remove all existing theme classes
    document.body.classList.remove('theme-purple', 'theme-green', 'theme-orange');
    
    // Add new theme class if not default
    if (theme !== 'default') {
        document.body.classList.add(`theme-${theme}`);
    }
    
    localStorage.setItem('selectedTheme', theme);
}

function toggleAnimations() {
    const enabled = document.getElementById('animations-toggle').checked;
    document.body.style.transition = enabled ? 'all 0.3s ease' : 'none';
    localStorage.setItem('animationsEnabled', enabled);
}

function requestNotifications() {
    if ('Notification' in window) {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                new Notification('Daily Hub', {
                    body: 'Notifications enabled successfully!',
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🏠</text></svg>'
                });
            }
        });
    } else {
        alert('Your browser does not support notifications.');
    }
}

function toggleSound() {
    const enabled = document.getElementById('sound-toggle').checked;
    localStorage.setItem('soundEnabled', enabled);
}

function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        localStorage.clear();
        location.reload();
    }
}

function exportData() {
    const data = {
        tasks: JSON.parse(localStorage.getItem('dailyTasks') || '[]'),
        habits: JSON.parse(localStorage.getItem('dailyHabits') || '[]'),
        notes: JSON.parse(localStorage.getItem('dailyNotes') || '[]'),
        reminders: JSON.parse(localStorage.getItem('dailyReminders') || '[]'),
        settings: {
            theme: localStorage.getItem('selectedTheme') || 'default',
            animations: localStorage.getItem('animationsEnabled') !== 'false',
            sound: localStorage.getItem('soundEnabled') !== 'false'
        },
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daily-hub-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    if (data.tasks) localStorage.setItem('dailyTasks', JSON.stringify(data.tasks));
                    if (data.habits) localStorage.setItem('dailyHabits', JSON.stringify(data.habits));
                    if (data.notes) localStorage.setItem('dailyNotes', JSON.stringify(data.notes));
                    if (data.reminders) localStorage.setItem('dailyReminders', JSON.stringify(data.reminders));
                    
                    if (data.settings) {
                        localStorage.setItem('selectedTheme', data.settings.theme || 'default');
                        localStorage.setItem('animationsEnabled', data.settings.animations);
                        localStorage.setItem('soundEnabled', data.settings.sound);
                    }
                    
                    alert('Data imported successfully! Refreshing page...');
                    location.reload();
                } catch (error) {
                    alert('Error importing data. Please check the file format.');
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

// Load saved settings on startup
function loadSettings() {
    const theme = localStorage.getItem('selectedTheme') || 'default';
    
    // Remove all theme classes first
    document.body.classList.remove('theme-purple', 'theme-green', 'theme-orange');
    
    // Apply saved theme
    if (theme !== 'default') {
        document.body.classList.add(`theme-${theme}`);
    }
    
    // Set theme selector value
    if (document.getElementById('theme-select')) {
        document.getElementById('theme-select').value = theme;
    }
    
    const animations = localStorage.getItem('animationsEnabled') !== 'false';
    if (document.getElementById('animations-toggle')) {
        document.getElementById('animations-toggle').checked = animations;
    }
    if (!animations) {
        document.body.style.transition = 'none';
    }
    
    const sound = localStorage.getItem('soundEnabled') !== 'false';
    if (document.getElementById('sound-toggle')) {
        document.getElementById('sound-toggle').checked = sound;
    }
}

// Enhanced reminder notifications with sound
function playNotificationSound() {
    if (localStorage.getItem('soundEnabled') !== 'false') {
        // Create a simple beep sound using Web Audio API
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.log('Audio not supported');
        }
    }
}

// Enhanced checkReminders with sound
function checkReminders() {
    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    reminders.forEach(reminder => {
        if (reminder.time === currentTime && reminder.active) {
            playNotificationSound();
            
            if (Notification.permission === 'granted') {
                new Notification('Daily Hub Reminder', { 
                    body: reminder.text,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🔔</text></svg>'
                });
            } else {
                alert(`🔔 Reminder: ${reminder.text}`);
            }
            reminder.active = false;
        }
    });
    saveReminders();
}

// Enhanced focus time tracking
function updateFocusTime() {
    const currentFocus = parseFloat(localStorage.getItem('focusTime') || '0');
    const newFocus = (currentFocus + 0.5).toFixed(1);
    localStorage.setItem('focusTime', newFocus);
    
    // Update streak if it's a new day
    const lastFocusDate = localStorage.getItem('lastFocusDate');
    const today = new Date().toDateString();
    
    if (lastFocusDate !== today) {
        const currentStreak = parseInt(localStorage.getItem('focusStreak') || '0');
        localStorage.setItem('focusStreak', (currentStreak + 1).toString());
        localStorage.setItem('lastFocusDate', today);
    }
    
    updateStats();
    playNotificationSound();
    
    if (Notification.permission === 'granted') {
        new Notification('Focus Session Complete!', {
            body: `Great job! You've completed a 25-minute focus session. Total today: ${newFocus}h`,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🎯</text></svg>'
        });
    }
}

// Enhanced statistics with more data
function updateStats() {
    const completedTasks = tasks.filter(task => task.completed).length;
    const completedHabits = habits.filter(habit => habit.completed).length;
    const totalStreak = habits.reduce((sum, habit) => sum + habit.streak, 0);
    const avgStreak = habits.length > 0 ? Math.floor(totalStreak / habits.length) : 0;
    const focusTime = localStorage.getItem('focusTime') || '0';
    
    document.getElementById('completed-tasks').textContent = completedTasks;
    document.getElementById('streak-count').textContent = avgStreak;
    document.getElementById('focus-time').textContent = `${focusTime}h`;
}

// Initialize settings on page load
document.addEventListener('DOMContentLoaded', function() {
    loadSettings();
});

// Click outside modal to close
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// Mood Tracker
let moods = JSON.parse(localStorage.getItem('dailyMoods')) || [];
let selectedMood = null;

function openMoodTracker() {
    document.getElementById('mood-modal').classList.add('active');
    renderMoodHistory();
}

function setMood(mood, emoji) {
    selectedMood = { mood, emoji };
    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));
    event.target.closest('.mood-btn').classList.add('selected');
}

function saveMood() {
    if (!selectedMood) {
        alert('Please select a mood first!');
        return;
    }
    
    const note = document.getElementById('mood-note').value.trim();
    const moodEntry = {
        ...selectedMood,
        note: note,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    
    moods.unshift(moodEntry);
    if (moods.length > 30) moods = moods.slice(0, 30); // Keep last 30 entries
    
    localStorage.setItem('dailyMoods', JSON.stringify(moods));
    
    // Reset form
    selectedMood = null;
    document.getElementById('mood-note').value = '';
    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('selected'));
    
    renderMoodHistory();
    
    // Show success message
    alert(`Mood saved! ${selectedMood?.emoji} Thanks for sharing how you feel.`);
}

function renderMoodHistory() {
    const timeline = document.getElementById('mood-timeline');
    timeline.innerHTML = '';
    
    moods.slice(0, 10).forEach(mood => {
        const entry = document.createElement('div');
        entry.className = 'mood-entry';
        entry.innerHTML = `
            <div class="mood-entry-emoji">${mood.emoji}</div>
            <div class="mood-entry-info">
                <div><strong>${mood.mood}</strong></div>
                <div class="mood-entry-date">${new Date(mood.date).toLocaleDateString()}</div>
                ${mood.note ? `<div style="font-size: 0.9rem; color: #4a5568; margin-top: 5px;">${mood.note}</div>` : ''}
            </div>
        `;
        timeline.appendChild(entry);
    });
}

// Quick Links
let quickLinks = JSON.parse(localStorage.getItem('quickLinks')) || [];

function openQuickLinks() {
    document.getElementById('links-modal').classList.add('active');
    renderQuickLinks();
}

function addQuickLink() {
    const name = document.getElementById('link-name').value.trim();
    const url = document.getElementById('link-url').value.trim();
    
    if (!name || !url) {
        alert('Please enter both name and URL!');
        return;
    }
    
    const link = {
        id: Date.now(),
        name: name,
        url: url.startsWith('http') ? url : `https://${url}`
    };
    
    quickLinks.push(link);
    localStorage.setItem('quickLinks', JSON.stringify(quickLinks));
    
    document.getElementById('link-name').value = '';
    document.getElementById('link-url').value = '';
    
    renderQuickLinks();
}

function renderQuickLinks() {
    const grid = document.getElementById('links-grid');
    grid.innerHTML = '';
    
    quickLinks.forEach(link => {
        const item = document.createElement('div');
        item.className = 'link-item';
        item.innerHTML = `
            <div class="link-info">
                <div class="link-name">${link.name}</div>
                <div class="link-url">${link.url}</div>
            </div>
            <div class="link-actions">
                <button class="visit-btn" onclick="window.open('${link.url}', '_blank')">
                    <i class="fas fa-external-link-alt"></i>
                </button>
                <button class="delete-btn" onclick="deleteQuickLink(${link.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        grid.appendChild(item);
    });
}

function deleteQuickLink(id) {
    quickLinks = quickLinks.filter(link => link.id !== id);
    localStorage.setItem('quickLinks', JSON.stringify(quickLinks));
    renderQuickLinks();
}

// Goals Tracker
let goals = JSON.parse(localStorage.getItem('dailyGoals')) || [];

function addGoal() {
    const title = prompt('Goal title:');
    const target = prompt('Target (e.g., 10 for "Read 10 pages"):');
    
    if (title && target) {
        const goal = {
            id: Date.now(),
            title: title,
            target: parseInt(target),
            current: 0,
            createdAt: new Date().toISOString()
        };
        
        goals.push(goal);
        localStorage.setItem('dailyGoals', JSON.stringify(goals));
        renderGoals();
    }
}

function updateGoalProgress(id, increment = 1) {
    goals = goals.map(goal => {
        if (goal.id === id) {
            return { ...goal, current: Math.min(goal.current + increment, goal.target) };
        }
        return goal;
    });
    localStorage.setItem('dailyGoals', JSON.stringify(goals));
    renderGoals();
}

function deleteGoal(id) {
    goals = goals.filter(goal => goal.id !== id);
    localStorage.setItem('dailyGoals', JSON.stringify(goals));
    renderGoals();
}

function renderGoals() {
    const container = document.getElementById('goals-container');
    container.innerHTML = '';
    
    goals.forEach(goal => {
        const progress = (goal.current / goal.target) * 100;
        const item = document.createElement('div');
        item.className = 'goal-item';
        item.innerHTML = `
            <div class="goal-header">
                <div class="goal-title">${goal.title}</div>
                <div class="goal-actions">
                    <button onclick="updateGoalProgress(${goal.id})" style="background: #48bb78; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer; margin-right: 5px;">+1</button>
                    <button onclick="deleteGoal(${goal.id})" style="background: #f56565; color: white; border: none; padding: 5px 8px; border-radius: 5px; cursor: pointer;"><i class="fas fa-trash"></i></button>
                </div>
            </div>
            <div class="goal-progress">
                <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                    <span>${goal.current}/${goal.target}</span>
                    <span>${Math.round(progress)}%</span>
                </div>
                <div class="goal-bar">
                    <div class="goal-fill" style="width: ${progress}%"></div>
                </div>
            </div>
        `;
        container.appendChild(item);
    });
}

// Water Intake Tracker
let waterIntake = parseInt(localStorage.getItem('waterIntake')) || 0;
const dailyWaterGoal = 8;

function addWater() {
    if (waterIntake < dailyWaterGoal) {
        waterIntake++;
        localStorage.setItem('waterIntake', waterIntake.toString());
        renderWaterTracker();
        
        if (waterIntake === dailyWaterGoal) {
            playNotificationSound();
            if (Notification.permission === 'granted') {
                new Notification('Hydration Goal Complete!', {
                    body: '🎉 Congratulations! You\'ve reached your daily water intake goal!',
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">💧</text></svg>'
                });
            }
        }
    }
}

function renderWaterTracker() {
    const glassesContainer = document.getElementById('water-glasses');
    const countElement = document.getElementById('water-count');
    const fillElement = document.getElementById('water-fill');
    
    glassesContainer.innerHTML = '';
    
    for (let i = 0; i < dailyWaterGoal; i++) {
        const glass = document.createElement('div');
        glass.className = `water-glass ${i < waterIntake ? 'filled' : ''}`;
        glass.onclick = () => {
            if (i < waterIntake) {
                waterIntake = i;
                localStorage.setItem('waterIntake', waterIntake.toString());
                renderWaterTracker();
            }
        };
        glassesContainer.appendChild(glass);
    }
    
    countElement.textContent = `${waterIntake}/${dailyWaterGoal} glasses`;
    fillElement.style.width = `${(waterIntake / dailyWaterGoal) * 100}%`;
}

// Initialize new features
document.addEventListener('DOMContentLoaded', function() {
    renderGoals();
    renderWaterTracker();
});

// Enhanced keyboard shortcuts
document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && e.target.id === 'new-task') {
        saveTask();
    }
    if (e.key === 'Escape') {
        cancelTask();
        cancelNote();
        closeModal('pomodoro-modal');
        closeModal('calculator-modal');
        closeModal('about-modal');
        closeModal('support-modal');
        closeModal('settings-modal');
        closeModal('mood-modal');
        closeModal('links-modal');
    }
    if (e.ctrlKey && e.key === 't') {
        e.preventDefault();
        addTask();
    }
    if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        addNote();
    }
    if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        addReminder();
    }
    if (e.ctrlKey && e.key === 'h') {
        e.preventDefault();
        addHabit();
    }
    if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        startPomodoro();
    }
    if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        exportData();
    }
    if (e.ctrlKey && e.key === 'm') {
        e.preventDefault();
        openMoodTracker();
    }
    if (e.ctrlKey && e.key === 'l') {
        e.preventDefault();
        openQuickLinks();
    }
});