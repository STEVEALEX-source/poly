document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('quick-input');
  const feed = document.getElementById('event-feed');
  const addBtn = document.getElementById('add-work-btn');

  // Load schedule from Chrome extension storage
  function loadEvents() {
    chrome.storage.sync.get(['poly_events'], (result) => {
      const events = result.poly_events || [];
      renderFeed(events);
    });
  }

  function saveEvents(events) {
    chrome.storage.sync.set({ poly_events: events }, () => {
      renderFeed(events);
    });
  }

  function formatHour(hour) {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    return `${displayHour}:00 ${period}`;
  }

  function renderFeed(events) {
    feed.innerHTML = '';
    if (events.length === 0) {
      feed.innerHTML = `<p style="color:var(--text-dark); text-align:center; padding:12px;">No events scheduled.</p>`;
      return;
    }

    events.forEach(item => {
      const card = document.createElement('div');
      card.className = 'ext-event';
      const colors = { Work: '#6366f1', Personal: '#22c55e', Focus: '#f59e0b' };
      card.style.borderLeftColor = colors[item.category] || '#6366f1';

      card.innerHTML = `
        <div>
          <strong>${item.title}</strong>
          <span>${formatHour(item.time)}</span>
        </div>
        <button class="ext-del" data-id="${item.id}">✕</button>
      `;

      card.querySelector('.ext-del').addEventListener('click', () => {
        const updated = events.filter(e => e.id !== item.id);
        saveEvents(updated);
      });

      feed.appendChild(card);
    });
  }

  function createEvent() {
    const text = input.value.trim();
    if (!text) return;

    const timeMatch = text.match(/at\s+(\d{1,2})(pm|am)?/i);
    let timeVal = 9;
    if (timeMatch) {
      timeVal = parseInt(timeMatch[1]);
      if (timeMatch[2] && timeMatch[2].toLowerCase() === 'pm' && timeVal < 12) timeVal += 12;
    }

    const catMatch = text.match(/\[(Work|Personal|Focus)\]/i);
    const category = catMatch ? catMatch[1] : 'Work';
    const title = text.replace(/at\s+\d+(pm|am)?/i, '').replace(/\[.*?\]/g, '').trim();

    chrome.storage.sync.get(['poly_events'], (result) => {
      const events = result.poly_events || [];
      events.push({
        id: Date.now(),
        title: title || 'Quick Work Item',
        time: timeVal,
        duration: 1,
        category: category,
        completed: false,
        date: '2026-08-11'
      });
      saveEvents(events);
      input.value = '';
    });
  }

  addBtn.addEventListener('click', createEvent);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') createEvent();
  });

  loadEvents();
});