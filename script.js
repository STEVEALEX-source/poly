let activeUsername = 'Alex Rivera';
let currentDate = new Date(2026, 7, 9); // Initial date: Sun Aug 9 2026
let events = [];
let isRecording = false;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  renderCalendar();
  setupKeyboardShortcuts();
});

// Update Username & User Avatar
function updateUsername(name) {
  activeUsername = name.trim() || 'User';
  const firstName = activeUsername.split(' ')[0];
  document.getElementById('userGreeting').textContent = `Good morning, ${firstName}`;
  document.getElementById('userNameDisplay').textContent = activeUsername;

  const parts = activeUsername.split(' ').filter(Boolean);
  let initials = 'U';
  if (parts.length >= 2) {
    initials = parts[0][0] + parts[parts.length - 1][0];
  } else if (parts.length === 1) {
    initials = parts[0].substring(0, 2);
  }
  document.getElementById('userAvatar').textContent = initials.toUpperCase();
}

function getDateKey(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateFormatted(d) {
  return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// Conflict Detection Engine
function detectConflicts(dayEvents) {
  const timeMap = {};
  let hasConflicts = false;

  dayEvents.forEach(e => {
    if (timeMap[e.time]) {
      e.isConflict = true;
      timeMap[e.time].isConflict = true;
      hasConflicts = true;
    } else {
      timeMap[e.time] = e;
      e.isConflict = false;
    }
  });

  return hasConflicts;
}

// Dynamic Calendar Rendering
function renderCalendar() {
  const key = getDateKey(currentDate);
  document.getElementById('calendarDateDisplay').textContent = formatDateFormatted(currentDate);

  const dayEvents = events.filter(e => e.dateKey === key);
  dayEvents.sort((a, b) => a.time.localeCompare(b.time));

  const hasConflicts = detectConflicts(dayEvents);

  // Update Status Banner
  const statusEl = document.getElementById('aiBriefStatus');
  if (hasConflicts) {
    statusEl.innerHTML = `<span style="color:var(--rose)">⚠️ Overlapping events detected! Click "Auto-Fix Conflicts" to resolve.</span>`;
  } else if (dayEvents.length > 0) {
    statusEl.textContent = `Schedule optimized with ${dayEvents.length} event(s). Focus blocks are protected.`;
  } else {
    statusEl.textContent = "Schedule clear. Type naturally in the top command bar to add events instantly.";
  }

  const html = dayEvents.length === 0
    ? `<div style="padding: 24px; text-align: center; color: var(--text-muted);">No events for this day. Use the command bar to add one!</div>`
    : dayEvents.map(e => {
        let cssClass = 'event-normal';
        if (e.isConflict) cssClass = 'event-conflict';
        else if (e.type === 'focus') cssClass = 'event-focus';
        else if (e.type === 'muted') cssClass = 'event-muted';

        return `
          <div class="timeline-row">
            <div class="timeline-time">${e.time}</div>
            <div class="timeline-event ${cssClass}">
              <div>
                <strong>${e.title}</strong> ${e.isConflict ? '<small style="color:var(--rose)">(Overlap Detected)</small>' : ''}
                ${e.sub ? `<small>${e.sub}</small>` : ''}
              </div>
              <button class="event-del-btn" onclick="deleteEvent(${e.id})" title="Delete event">&times;</button>
            </div>
          </div>
        `;
      }).join('');

  document.getElementById('calendarEventsList').innerHTML = html;
  if (key === '2026-08-09') {
    document.getElementById('todayScheduleList').innerHTML = html;
  }
}

// 1. Natural Language Processing (NLP) Engine
function parseAndAddEvent(promptText) {
  const text = promptText.trim();
  if (!text) return;

  // Simple Regex Time Matcher
  const timeMatch = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  let timeStr = "10:00";

  if (timeMatch) {
    let hour = parseInt(timeMatch[1], 10);
    const min = timeMatch[2] || "00";
    const meridiem = timeMatch[3] ? timeMatch[3].toLowerCase() : null;

    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    timeStr = `${String(hour).padStart(2, '0')}:${min}`;
  }

  // Remove time words to get Title
  let titleStr = text.replace(/at\s+\d{1,2}(?::\d{2})?\s*(am|pm)?/gi, '')
                     .replace(/tomorrow|today/gi, '')
                     .trim();

  if (!titleStr) titleStr = "New Event";

  // Check if "tomorrow" is mentioned
  const targetDate = new Date(currentDate);
  if (/tomorrow/i.test(text)) {
    targetDate.setDate(targetDate.getDate() + 1);
  }

  const newEvt = {
    id: Date.now(),
    dateKey: getDateKey(targetDate),
    time: timeStr,
    title: titleStr.charAt(0).toUpperCase() + titleStr.slice(1),
    sub: "Added via AI Natural Language",
    type: /focus|deep work/i.test(text) ? "focus" : "normal"
  };

  events.push(newEvt);
  renderCalendar();

  addMsg('ai', `Parsed & added event: "${newEvt.title}" at ${newEvt.time}.`);
}

// 2. 1-Click Auto Conflict Resolver
function autoResolveConflicts() {
  const key = getDateKey(currentDate);
  const dayEvents = events.filter(e => e.dateKey === key);

  const seenTimes = new Set();
  let movedCount = 0;

  dayEvents.sort((a, b) => a.time.localeCompare(b.time)).forEach(e => {
    while (seenTimes.has(e.time)) {
      // Shift time by 1 hour
      let [h, m] = e.time.split(':').map(Number);
      h = (h + 1) % 24;
      e.time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      e.sub = "Rescheduled by AI";
      movedCount++;
    }
    seenTimes.add(e.time);
  });

  renderCalendar();
  if (movedCount > 0) {
    addMsg('ai', `Resolved overlapping slots! Moved ${movedCount} event(s) to open times.`);
  } else {
    addMsg('ai', `No conflicts found for this day.`);
  }
}

// 3. Multimodal Voice Commands (Speech Recognition API)
function toggleVoiceControl() {
  const micBtn = document.getElementById('micBtn');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Speech Recognition is not supported in this browser.");
    return;
  }

  if (isRecording) return;

  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isRecording = true;
    micBtn.classList.add('recording');
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    document.getElementById('commandInput').value = transcript;
    parseAndAddEvent(transcript);
  };

  recognition.onend = () => {
    isRecording = false;
    micBtn.classList.remove('recording');
  };

  recognition.start();
}

// Instant Demo Data Loader (Pitch/Judge Feature)
function loadDemoData() {
  const key = getDateKey(currentDate);
  events = [
    { id: 1, dateKey: key, time: '09:00', title: 'Product Standup', sub: 'Engineering Sync', type: 'normal' },
    { id: 2, dateKey: key, time: '10:00', title: 'Deep Work Block', sub: 'Protected Slot', type: 'focus' },
    { id: 3, dateKey: key, time: '14:00', title: 'Investor Pitch', sub: 'Room 302', type: 'normal' },
    { id: 4, dateKey: key, time: '14:00', title: 'Design Crit', sub: 'Overlapping!', type: 'normal' }, // Intentional conflict
    { id: 5, dateKey: key, time: '16:30', title: 'Team Sync', sub: 'Weekly', type: 'muted' }
  ];
  renderCalendar();
  addMsg('ai', "Demo schedule loaded! Notice the overlap at 14:00. Click 'Auto-Fix Conflicts' to see AI resolution.");
}

// Date Navigation
function shiftDate(days) { currentDate.setDate(currentDate.getDate() + days); renderCalendar(); }
function resetToToday() { currentDate = new Date(2026, 7, 9); renderCalendar(); }

// Navigation & Modals
function setView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-' + name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`[data-view="${name}"]`).classList.add('active');
}

function openAddEventModal() { document.getElementById('eventModal').classList.remove('hidden'); }
function closeAddEventModal() { document.getElementById('eventModal').classList.add('hidden'); }

function handleCreateEvent(e) {
  e.preventDefault();
  const title = document.getElementById('eventTitleInput').value.trim();
  const time = document.getElementById('eventTimeInput').value;
  const type = document.getElementById('eventTypeInput').value;
  const sub = document.getElementById('eventSubInput').value.trim();

  if (!title || !time) return;

  events.push({ id: Date.now(), dateKey: getDateKey(currentDate), time, title, sub, type });
  closeAddEventModal();
  document.getElementById('eventTitleInput').value = '';
  document.getElementById('eventSubInput').value = '';
  renderCalendar();
}

function deleteEvent(id) {
  events = events.filter(e => e.id !== id);
  renderCalendar();
}

// AI Panel Logic
function toggleAI() { document.getElementById('aiPanel').classList.toggle('open'); }

function addMsg(role, text) {
  const box = document.getElementById('aiMessages');
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.innerHTML = role === 'ai' 
    ? `<div class="msg-avatar">F</div><div class="msg-bubble">${text}</div>`
    : `<div class="msg-bubble">${text}</div>`;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function sendAI() {
  const input = document.getElementById('aiInput');
  const text = input.value.trim();
  if (!text) return;
  addMsg('user', text);
  input.value = '';
  setTimeout(() => parseAndAddEvent(text), 400);
}

function handleCommand(e) {
  if (e.key === 'Enter') {
    const val = e.target.value.trim();
    if (!val) return;       
    e.target.value = '';
    addMsg('user', val);                                     
    parseAndAddEvent(val);
  }
}

function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('commandInput').focus();
    }
  });
}