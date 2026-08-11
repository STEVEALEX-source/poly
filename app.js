// --- Initial State & Persistence ---
const DEFAULT_EVENTS = [];

let events = JSON.parse(localStorage.getItem('poly_events')) || DEFAULT_EVENTS;
let activeCategory = 'all';
let activeView = 'day';
let is24Hour = false;
let selectedDate = '2026-08-11';

function saveState() {
  localStorage.setItem('poly_events', JSON.stringify(events));
}

function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

function formatHour(hour) {
  if (is24Hour) return `${hour.toString().padStart(2, '0')}:00`;
  const period = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:00 ${period}`;
}

// --- Render Schedule ---
function renderEvents() {
  const container = document.getElementById('event-list');
  container.innerHTML = '';

  let filtered = events;

  if (activeCategory !== 'all') {
    filtered = filtered.filter(e => e.category.toLowerCase() === activeCategory.toLowerCase());
  }

  if (activeView === 'day') {
    filtered = filtered.filter(e => e.date === selectedDate);
  } else if (activeView === 'work-week' || activeView === 'agenda') {
    filtered = filtered.sort((a, b) => a.time - b.time);
  }

  if (filtered.length === 0) {
    container.innerHTML = `<p style="color: var(--text-dark); text-align: center; padding: 40px; animation: slideUp 0.3s ease;">No events scheduled.</p>`;
    return;
  }

  filtered.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = `event-card ${item.completed ? 'completed' : ''}`;
    card.style.animationDelay = `${index * 0.04}s`;
    
    const borderColors = { Work: '#6366f1', Personal: '#22c55e', Focus: '#f59e0b' };
    card.style.borderLeftColor = borderColors[item.category] || '#6366f1';

    card.innerHTML = `
      <div class="event-details">
        <strong>${item.title} <span class="event-tag">${item.category}</span></strong>
        <span>${activeView === 'agenda' ? item.date + ' | ' : ''}${formatHour(item.time)} - ${formatHour(item.time + item.duration)}</span>
      </div>
      <div class="event-actions">
        <input type="checkbox" ${item.completed ? 'checked' : ''} onchange="toggleComplete(${item.id})">
        <button class="del-btn" onclick="deleteEvent(${item.id})">✕</button>
      </div>
    `;
    container.appendChild(card);
  });
}

// --- Action Handlers ---
function toggleComplete(id) {
  events = events.map(e => e.id === id ? { ...e, completed: !e.completed } : e);
  saveState();
  renderEvents();
}

function deleteEvent(id) {
  events = events.filter(e => e.id !== id);
  saveState();
  renderEvents();
  showToast('Event deleted');
}

// --- Add Work Modal Engine ---
const modal = document.getElementById('work-modal');
const openModalBtn = document.getElementById('open-work-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const workForm = document.getElementById('work-form');

function openModal() {
  modal.classList.remove('hidden');
  document.getElementById('work-title').focus();
}

function closeModal() {
  modal.classList.add('hidden');
  workForm.reset();
}

openModalBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
cancelModalBtn.addEventListener('click', closeModal);

workForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('work-title').value.trim();
  const time = parseInt(document.getElementById('work-time').value);
  const duration = parseInt(document.getElementById('work-duration').value);

  if (title) {
    events.push({
      id: Date.now(),
      title: title,
      time: time,
      duration: duration,
      category: 'Work',
      completed: false,
      date: selectedDate
    });

    saveState();
    renderEvents();
    closeModal();
    showToast('Work event added');
  }
});

// --- Command Bar Parser ---
const cmdInput = document.getElementById('cmd-input');
const previewTitle = document.getElementById('preview-title');
const previewTime = document.getElementById('preview-time');

cmdInput.addEventListener('input', (e) => {
  const text = e.target.value;
  if (!text.trim()) {
    previewTitle.textContent = '—';
    previewTime.textContent = '—';
    return;
  }
  const timeMatch = text.match(/at\s+(\d{1,2})(pm|am)?/i);
  let timeVal = 9;
  if (timeMatch) {
    timeVal = parseInt(timeMatch[1]);
    if (timeMatch[2] && timeMatch[2].toLowerCase() === 'pm' && timeVal < 12) timeVal += 12;
  }
  const catMatch = text.match(/\[(Work|Personal|Focus)\]/i);
  const category = catMatch ? catMatch[1] : 'Work';
  const title = text.replace(/at\s+\d+(pm|am)?/i, '').replace(/\[.*?\]/g, '').trim();

  previewTitle.textContent = title || 'New Event';
  previewTime.textContent = `${formatHour(timeVal)} [${category}]`;
});

cmdInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter' && cmdInput.value.trim()) {
    const text = cmdInput.value;
    const timeMatch = text.match(/at\s+(\d{1,2})(pm|am)?/i);
    let timeVal = 9;
    if (timeMatch) {
      timeVal = parseInt(timeMatch[1]);
      if (timeMatch[2] && timeMatch[2].toLowerCase() === 'pm' && timeVal < 12) timeVal += 12;
    }
    const catMatch = text.match(/\[(Work|Personal|Focus)\]/i);
    const category = catMatch ? catMatch[1] : 'Work';
    const title = text.replace(/at\s+\d+(pm|am)?/i, '').replace(/\[.*?\]/g, '').trim();

    events.push({
      id: Date.now(),
      title: title || 'Untitled Event',
      time: timeVal,
      duration: 1,
      category: category,
      completed: false,
      date: selectedDate
    });

    saveState();
    renderEvents();
    cmdInput.value = '';
    previewTitle.textContent = '—';
    previewTime.textContent = '—';
    showToast('Event created');
  }
});

// --- Category Filter Handler ---
document.querySelectorAll('.cat-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCategory = btn.dataset.cat;
    renderEvents();
  });
});

// --- View Switcher Tabs ---
document.querySelectorAll('.view-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.view-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeView = tab.dataset.view;
    renderEvents();
  });
});

// --- Mini Month Interactivity ---
document.querySelectorAll('.day-num').forEach(day => {
  day.addEventListener('click', () => {
    document.querySelectorAll('.day-num').forEach(d => d.classList.remove('active'));
    day.classList.add('active');
    const dayNumStr = day.textContent.padStart(2, '0');
    selectedDate = `2026-08-${dayNumStr}`;
    showToast(`Switched view to August ${day.textContent}`);
    renderEvents();
  });
});

// --- Time Format Toggle ---
document.getElementById('time-toggle-btn').addEventListener('click', (e) => {
  is24Hour = !is24Hour;
  e.target.textContent = is24Hour ? '24h Format' : '12h Format';
  renderEvents();
});

// --- Export & Reset Tools ---
document.getElementById('export-btn').addEventListener('click', () => {
  if (events.length === 0) {
    showToast('No events to export');
    return;
  }
  let icsData = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Poly Calendar//EN'];
  events.forEach(e => {
    const startHour = e.time.toString().padStart(2, '0');
    const endHour = (e.time + e.duration).toString().padStart(2, '0');
    icsData.push('BEGIN:VEVENT');
    icsData.push(`SUMMARY:${e.title} [${e.category}]`);
    icsData.push(`DTSTART:${e.date.replace(/-/g,'')}T${startHour}0000Z`);
    icsData.push(`DTEND:${e.date.replace(/-/g,'')}T${endHour}0000Z`);
    icsData.push('END:VEVENT');
  });
  icsData.push('END:VCALENDAR');

  const blob = new Blob([icsData.join('\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'poly-schedule.ics';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported as .ics');
});

document.getElementById('reset-demo-btn').addEventListener('click', () => {
  events = [];
  saveState();
  renderEvents();
  showToast('Calendar reset');
});

document.getElementById('clear-all-btn').addEventListener('click', () => {
  events = [];
  saveState();
  renderEvents();
  showToast('All events cleared');
});

// Initial Render
renderEvents();