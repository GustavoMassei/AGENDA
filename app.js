/* ==========================================================================
   APP CONTROLLER - PLANIFY PREMIUM AGENDA
   ========================================================================== */

// 1. Initial State Definitions
let state = {
  events: [],
  goals: [],
  meetings: [],
  settings: {
    userName: "Seu Nome/Empresa",
    mode: "personal", // 'personal' or 'business'
    theme: "dark",    // 'dark' or 'light'
    color: "teal",    // 'teal', 'violet', 'sunset', 'emerald', 'rose', 'blue'
    font: "outfit",   // 'outfit' or 'inter'
    radius: "rounded" // 'sharp' or 'rounded'
  },
  currentDate: new Date(), // Selected date in calendar
  calendarView: "month",   // 'month' or 'week'
  goalsFilter: "all",      // 'all', 'pending', 'completed'
  selectedMeetingId: null  // Meeting currently previewed
};

// SVG Circle Constants for Goals Gauge
const RING_CIRCUMFERENCE = 314.16; // 2 * Math.PI * 50

// Quotes database for personal and business modes
const quotes = {
  personal: [
    { text: "O sucesso é a soma de pequenos esforços repetidos dia após dia.", author: "Robert Collier" },
    { text: "Cuide de seu corpo; é o único lugar que você tem para viver.", author: "Jim Rohn" },
    { text: "Sua vida não melhora por acaso, melhora por mudança.", author: "Jim Rohn" },
    { text: "Não conte os dias, faça os dias contarem.", author: "Muhammad Ali" },
    { text: "A melhor maneira de prever o futuro é criá-lo.", author: "Peter Drucker" }
  ],
  business: [
    { text: "Produtividade nunca é um acidente. É sempre o resultado de compromisso com a excelência.", author: "Paul J. Meyer" },
    { text: "Reunir-se é um começo, permanecer juntos é progresso, trabalhar juntos é sucesso.", author: "Henry Ford" },
    { text: "Foco é dizer não a centenas de outras boas ideias.", author: "Steve Jobs" },
    { text: "Tempo não é dinheiro. Tempo é vida.", author: "Alan Lakein" },
    { text: "O talento vence jogos, mas o trabalho em equipe ganha campeonatos.", author: "Michael Jordan" }
  ]
};

// ==========================================================================
// 2. Local Storage Persistence & Initialization
// ==========================================================================

function initApp() {
  loadDataFromStorage();
  
  // Set up clock
  setInterval(updateClock, 1000);
  updateClock();

  // Load custom CSS variables based on settings
  applyThemeStyles();

  // Setup UI elements
  setupEventListeners();
  
  // Initial Rendering
  renderAll();
  
  // Select initial random quote
  selectRandomQuote();

  // Register PWA Service Worker for offline capabilities
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('Service Worker registrado com sucesso:', reg.scope))
        .catch(err => console.error('Falha ao registrar o Service Worker:', err));
    });
  }
}

function loadDataFromStorage() {
  const savedState = localStorage.getItem("planify_premium_state_v1");
  if (savedState) {
    try {
      const parsed = JSON.parse(savedState);
      state.events = parsed.events || [];
      state.goals = parsed.goals || [];
      state.meetings = parsed.meetings || [];
      state.settings = { ...state.settings, ...parsed.settings };
      
      // Ensure current dates are objects
      state.currentDate = new Date();
    } catch (e) {
      console.error("Error parsing saved state. Initializing with mock data.");
      loadMockData();
    }
  } else {
    // If no storage, load premium mock data to amaze the user
    loadMockData();
    saveDataToStorage();
  }
}

function saveDataToStorage() {
  const stateToSave = {
    events: state.events,
    goals: state.goals,
    meetings: state.meetings,
    settings: state.settings
  };
  localStorage.setItem("planify_premium_state_v1", JSON.stringify(stateToSave));
}

function loadMockData() {
  const todayStr = getLocalDateString(new Date());
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = getLocalDateString(tomorrow);
  
  // 1. Mock Events
  state.events = [
    {
      id: "evt-1",
      title: "Café de Planejamento Estratégico ☕",
      date: todayStr,
      category: "work",
      timeStart: "09:00",
      timeEnd: "10:30",
      description: "Rever os objetivos semanais e organizar a pauta do time de design.",
      completed: true
    },
    {
      id: "evt-2",
      title: "Treino Funcional Completo 🏃‍♂️",
      date: todayStr,
      category: "health",
      timeStart: "18:30",
      timeEnd: "19:30",
      description: "Exercício físico focado em fortalecimento e cardio. Hidratação importante!",
      completed: false
    },
    {
      id: "evt-3",
      title: "Sessão de Feedback - Projeto Alfa",
      date: tomorrowStr,
      category: "meeting",
      timeStart: "14:00",
      timeEnd: "15:00",
      description: "Apresentar telas novas do app e colher observações finais do cliente.",
      completed: false
    },
    {
      id: "evt-4",
      title: "Comprar suprimentos urgentes",
      date: todayStr,
      category: "urgent",
      timeStart: "11:30",
      timeEnd: "12:00",
      description: "Fazer as compras semanais de escritório/casa.",
      completed: false
    }
  ];

  // 2. Mock Goals
  state.goals = [
    { id: "goal-1", title: "Finalizar relatório estratégico financeiro", priority: "high", completed: false },
    { id: "goal-2", title: "Beber 2.5L de água todos os dias", priority: "medium", completed: true },
    { id: "goal-3", title: "Ler 40 páginas do livro atual", priority: "low", completed: false }
  ];

  // 3. Mock Meetings
  state.meetings = [
    {
      id: "meet-1",
      title: "Apresentação Geral de Resultados Q2 📊",
      date: todayStr,
      time: "14:00",
      platform: "Google Meet",
      link: "https://meet.google.com/abc-defg-hij",
      agenda: "1. Indicadores Financeiros da equipe\n2. Novidades no Design System\n3. Metas para o trimestre subsequente."
    }
  ];

  state.selectedMeetingId = "meet-1";
}

// ==========================================================================
// 3. Styling Engine & Clock
// ==========================================================================

function applyThemeStyles() {
  const html = document.documentElement;
  const sets = state.settings;

  // Set top-level datasets
  html.setAttribute("data-theme", sets.theme);
  html.setAttribute("data-mode", sets.mode);
  html.setAttribute("data-color", sets.color);
  html.setAttribute("data-font", sets.font);
  html.setAttribute("data-radius", sets.radius);

  // Set theme meta-color
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute("content", sets.theme === "dark" ? "#070b13" : "#f1f5f9");
  }

  // Update layout representations
  document.getElementById("user-role-badge").textContent = sets.mode === "personal" ? "Modo Pessoal" : "Modo Corporativo";
  document.getElementById("mode-hint-text").textContent = sets.mode === "personal" ? "Foco em Bem-Estar" : "Foco em Resultados";
  document.getElementById("mode-explanation").textContent = sets.mode === "personal" 
    ? "O modo pessoal foca em objetivos de vida, tarefas flexíveis, saúde e cores harmônicas da rotina individual." 
    : "O modo corporativo destaca metas organizacionais, reuniões de equipes, prazos com clientes e produtividade empresarial.";
  
  // Set user display name
  document.getElementById("user-display-name").textContent = sets.userName;
  document.getElementById("user-initials").textContent = sets.userName ? sets.userName.charAt(0).toUpperCase() : "P";
}

function updateClock() {
  const clockElement = document.getElementById("digital-clock");
  if (!clockElement) return;

  const now = new Date();
  const hrs = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  const secs = String(now.getSeconds()).padStart(2, "0");

  clockElement.textContent = `${hrs}:${mins}:${secs}`;
}

function updateGreeting() {
  const now = new Date();
  const hour = now.getHours();
  let salutation = "Olá";

  if (hour >= 6 && hour < 12) salutation = "Bom dia";
  else if (hour >= 12 && hour < 18) salutation = "Boa tarde";
  else salutation = "Boa noite";

  const welcomeTitle = document.getElementById("welcome-title");
  welcomeTitle.textContent = `${salutation}, ${state.settings.userName}!`;

  // Standard date formatting
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById("current-full-date").textContent = now.toLocaleDateString('pt-BR', options);
}

function selectRandomQuote() {
  const modeQuotes = quotes[state.settings.mode];
  const randomIndex = Math.floor(Math.random() * modeQuotes.length);
  const quote = modeQuotes[randomIndex];

  document.getElementById("motivational-quote").textContent = `"${quote.text}"`;
  document.getElementById("quote-author").textContent = `— ${quote.author}`;
}

// ==========================================================================
// 4. State Rendering Engines
// ==========================================================================

function renderAll() {
  updateGreeting();
  renderDashboard();
  renderCalendar();
  renderGoals();
  renderMeetings();
  renderSettings();
  
  // Refresh icons
  lucide.createIcons();
}

/* --- DASHBOARD TAB --- */
function renderDashboard() {
  // 1. Quick Stats
  const todayStr = getLocalDateString(new Date());
  const todayEvents = state.events.filter(e => e.date === todayStr);
  const completedToday = todayEvents.filter(e => e.completed).length;

  document.getElementById("dash-tasks-count").textContent = `${completedToday} / ${todayEvents.length}`;
  
  const todayMeetings = todayEvents.filter(e => e.category === "meeting").length;
  document.getElementById("dash-meetings-count").textContent = `${todayMeetings} ${todayMeetings === 1 ? 'reunião' : 'reuniões'}`;

  // Productivity index calculation
  let prodPercent = 100;
  if (todayEvents.length > 0) {
    prodPercent = Math.round((completedToday / todayEvents.length) * 100);
  }
  document.getElementById("dash-productivity").textContent = `${prodPercent}%`;

  // 2. Today's Timeline
  const timeline = document.getElementById("dashboard-timeline");
  timeline.innerHTML = "";

  if (todayEvents.length === 0) {
    timeline.innerHTML = `
      <div class="empty-state">
        <i data-lucide="calendar-heart"></i>
        <p>Nenhum compromisso agendado para hoje. Aproveite o dia!</p>
      </div>`;
  } else {
    // Sort events by starting time
    const sortedEvents = [...todayEvents].sort((a, b) => a.timeStart.localeCompare(b.timeStart));
    
    sortedEvents.forEach(evt => {
      const item = document.createElement("div");
      item.className = `timeline-item ${evt.completed ? 'completed' : ''}`;
      item.style.borderLeftColor = `var(--color-${evt.category})`;
      item.setAttribute("data-id", evt.id);

      item.innerHTML = `
        <div class="item-left">
          <div class="timeline-checkbox" onclick="toggleEventCompleted('${evt.id}', event)" role="checkbox" aria-checked="${evt.completed}">
            <i data-lucide="check"></i>
          </div>
          <div class="item-details" onclick="openEditEventModal('${evt.id}')">
            <span class="item-title">${evt.title}</span>
            <div class="item-time-cat">
              <i data-lucide="clock" style="width: 12px; height: 12px;"></i>
              <span>${evt.timeStart} - ${evt.timeEnd}</span>
              <span class="cat-dot cat-${evt.category}"></span>
              <span style="text-transform: capitalize;">${getCategoryName(evt.category)}</span>
            </div>
          </div>
        </div>
        <button class="btn-circle btn-text" onclick="openEditEventModal('${evt.id}')" title="Editar compromisso">
          <i data-lucide="edit-3" style="width: 16px; height: 16px;"></i>
        </button>
      `;
      timeline.appendChild(item);
    });
  }

  // 3. Compact Goals (Sidebar/Widget)
  const dashboardGoals = document.getElementById("dashboard-goals-list");
  dashboardGoals.innerHTML = "";

  const activeGoals = state.goals.slice(0, 3); // Display up to 3
  if (activeGoals.length === 0) {
    dashboardGoals.innerHTML = `
      <div class="empty-state" style="padding: 10px 0;">
        <p>Nenhuma meta ativa cadastrada para esta semana.</p>
      </div>`;
  } else {
    activeGoals.forEach(g => {
      const item = document.createElement("div");
      item.className = `goal-item-compact ${g.completed ? 'completed' : ''}`;
      item.innerHTML = `
        <div class="goal-checkbox" style="width:16px; height:16px;" onclick="toggleGoalCompleted('${g.id}', event)">
          <i data-lucide="check" style="width:10px; height:10px;"></i>
        </div>
        <span style="font-size:13px;">${g.title}</span>
      `;
      dashboardGoals.appendChild(item);
    });
  }

  // 4. Left Sidebar Progress Fill
  const weeklyGoals = state.goals;
  const completedGoalsCount = weeklyGoals.filter(g => g.completed).length;
  let progressPct = 0;
  if (weeklyGoals.length > 0) {
    progressPct = Math.round((completedGoalsCount / weeklyGoals.length) * 100);
  }
  document.getElementById("sidebar-progress-percent").textContent = `${progressPct}%`;
  document.getElementById("sidebar-progress-fill").style.width = `${progressPct}%`;
}

/* --- CALENDAR TAB --- */
function renderCalendar() {
  const activeDate = state.currentDate;
  const viewMode = state.calendarView;

  // Render correct title (Month Year)
  const monthName = activeDate.toLocaleDateString("pt-BR", { month: "long" });
  const yearName = activeDate.getFullYear();
  document.getElementById("calendar-month-year-title").textContent = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${yearName}`;

  // Mini Stats update
  const currentMonthEvents = state.events.filter(evt => {
    const d = parseLocalDate(evt.date);
    return d.getMonth() === activeDate.getMonth() && d.getFullYear() === activeDate.getFullYear();
  });
  document.getElementById("stats-total-events").textContent = currentMonthEvents.length;
  document.getElementById("stats-completed-events").textContent = currentMonthEvents.filter(e => e.completed).length;

  if (viewMode === "month") {
    document.getElementById("month-grid-view").classList.remove("hidden");
    document.getElementById("week-grid-view").classList.add("hidden");
    renderMonthView();
  } else {
    document.getElementById("month-grid-view").classList.add("hidden");
    document.getElementById("week-grid-view").classList.remove("hidden");
    renderWeekView();
  }
}

function renderMonthView() {
  const daysGrid = document.getElementById("calendar-days-grid");
  daysGrid.innerHTML = "";

  const activeDate = state.currentDate;
  const currentYear = activeDate.getFullYear();
  const currentMonth = activeDate.getMonth();

  // First day of current month
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 (Sun) - 6 (Sat)

  // Total days of current month
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  // Total days of previous month
  const totalDaysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  // 1. Fill previous month's overlapping days
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayNum = totalDaysInPrevMonth - i;
    const prevMonthDate = new Date(currentYear, currentMonth - 1, dayNum);
    createDayCell(daysGrid, dayNum, prevMonthDate, true);
  }

  // 2. Fill current month's days
  const today = new Date();
  for (let d = 1; d <= totalDaysInMonth; d++) {
    const thisDate = new Date(currentYear, currentMonth, d);
    const isToday = thisDate.getDate() === today.getDate() &&
                    thisDate.getMonth() === today.getMonth() &&
                    thisDate.getFullYear() === today.getFullYear();
    createDayCell(daysGrid, d, thisDate, false, isToday);
  }

  // 3. Fill next month's overlapping days to complete the 42 grids (6 weeks)
  const totalGridsFilled = startDayOfWeek + totalDaysInMonth;
  const remainingGrids = 42 - totalGridsFilled;
  for (let n = 1; n <= remainingGrids; n++) {
    const nextMonthDate = new Date(currentYear, currentMonth + 1, n);
    createDayCell(daysGrid, n, nextMonthDate, true);
  }
}

function createDayCell(container, dayNumber, dateObj, isOutside, isToday = false) {
  const cell = document.createElement("div");
  cell.className = `calendar-day-cell ${isOutside ? 'outside-month' : ''} ${isToday ? 'today' : ''}`;
  
  const dateStr = getLocalDateString(dateObj);
  cell.setAttribute("data-date", dateStr);

  // Allow clicking on cell to quickly create a new event on this date
  cell.onclick = (e) => {
    // Only trigger if we aren't clicking directly on an event pill
    if (e.target.classList.contains("event-pill")) return;
    openAddEventModal(dateStr);
  };

  cell.innerHTML = `<span class="day-number-badge">${dayNumber}</span>`;

  // Render events container inside this day
  const eventsContainer = document.createElement("div");
  eventsContainer.className = "calendar-events-container";

  // Filter events matching this date and active category filters
  const dayEvents = state.events.filter(evt => {
    if (evt.date !== dateStr) return false;
    // Check if category filter checkbox is checked
    const checkbox = document.querySelector(`.category-checkbox[data-category="${evt.category}"]`);
    return checkbox ? checkbox.checked : true;
  });

  // Sort by starting time
  const sorted = [...dayEvents].sort((a, b) => a.timeStart.localeCompare(b.timeStart));
  
  // Show first 3 events, cap after
  sorted.slice(0, 3).forEach(evt => {
    const pill = document.createElement("div");
    pill.className = `event-pill pill-${evt.category} ${evt.completed ? 'completed' : ''}`;
    pill.textContent = `${evt.timeStart} ${evt.title}`;
    pill.onclick = (e) => {
      e.stopPropagation(); // Avoid triggering cell click
      openEditEventModal(evt.id);
    };
    eventsContainer.appendChild(pill);
  });

  if (sorted.length > 3) {
    const excess = document.createElement("div");
    excess.className = "event-pill";
    excess.style.backgroundColor = "rgba(255, 255, 255, 0.05)";
    excess.style.color = "var(--text-muted)";
    excess.style.fontSize = "9px";
    excess.style.textAlign = "center";
    excess.textContent = `+ ${sorted.length - 3} mais`;
    eventsContainer.appendChild(excess);
  }

  cell.appendChild(eventsContainer);
  container.appendChild(cell);
}

function renderWeekView() {
  const headerCols = document.getElementById("week-header-cols");
  const timelineGrid = document.getElementById("week-timeline-events-grid");
  headerCols.innerHTML = "";
  timelineGrid.innerHTML = "";

  const activeDate = state.currentDate;
  // Get start of the current week (Sunday)
  const startOfWeek = new Date(activeDate);
  startOfWeek.setDate(activeDate.getDate() - activeDate.getDay());

  const weekdaysShort = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const today = new Date();

  // Create columns for the 7 weekdays
  for (let i = 0; i < 7; i++) {
    const thisDate = new Date(startOfWeek);
    thisDate.setDate(startOfWeek.getDate() + i);
    const dateStr = getLocalDateString(thisDate);

    const isToday = thisDate.getDate() === today.getDate() &&
                    thisDate.getMonth() === today.getMonth() &&
                    thisDate.getFullYear() === today.getFullYear();

    // 1. Render column header
    const colHeader = document.createElement("div");
    colHeader.className = `week-col-header-day ${isToday ? 'today' : ''}`;
    colHeader.innerHTML = `
      <span class="week-col-dayname">${weekdaysShort[i]}</span>
      <span class="week-col-daynumber">${thisDate.getDate()}</span>
    `;
    headerCols.appendChild(colHeader);

    // 2. Render column timeline body
    const colBody = document.createElement("div");
    colBody.className = "week-timeline-column";
    colBody.onclick = () => openAddEventModal(dateStr);

    // Mobile day indicator inside the column (hidden by default on desktop)
    const mobileDayIndicator = document.createElement("div");
    mobileDayIndicator.className = `week-mobile-day-indicator ${isToday ? 'today' : ''}`;
    mobileDayIndicator.innerHTML = `<span>${weekdaysShort[i]}, ${thisDate.getDate()}</span>`;
    colBody.appendChild(mobileDayIndicator);

    // Query events for this date
    const dayEvents = state.events.filter(evt => {
      if (evt.date !== dateStr) return false;
      const checkbox = document.querySelector(`.category-checkbox[data-category="${evt.category}"]`);
      return checkbox ? checkbox.checked : true;
    });

    const sorted = [...dayEvents].sort((a, b) => a.timeStart.localeCompare(b.timeStart));
    
    if (sorted.length === 0) {
      const emptySpan = document.createElement("span");
      emptySpan.className = "week-empty-text";
      emptySpan.textContent = "Sem eventos";
      colBody.appendChild(emptySpan);
    } else {
      sorted.forEach(evt => {
        const card = document.createElement("div");
        card.className = `week-event-card ${evt.completed ? 'completed' : ''}`;
        card.style.backgroundColor = `var(--color-${evt.category})`;
        card.style.borderLeft = "4px solid rgba(0, 0, 0, 0.2)";
        card.onclick = (e) => {
          e.stopPropagation();
          openEditEventModal(evt.id);
        };

        card.innerHTML = `
          <div class="week-event-title">${evt.title}</div>
          <div class="week-event-time">${evt.timeStart} - ${evt.timeEnd}</div>
        `;
        colBody.appendChild(card);
      });
    }

    timelineGrid.appendChild(colBody);
  }
}

/* --- GOALS TAB --- */
function renderGoals() {
  const container = document.getElementById("goals-list-container");
  container.innerHTML = "";

  const filter = state.goalsFilter;
  let filteredGoals = state.goals;

  if (filter === "pending") {
    filteredGoals = state.goals.filter(g => !g.completed);
  } else if (filter === "completed") {
    filteredGoals = state.goals.filter(g => g.completed);
  }

  // Update Ratio Text and Circular Ring Gauge
  const totalGoals = state.goals.length;
  const completedGoals = state.goals.filter(g => g.completed).length;
  let percentage = 0;
  
  if (totalGoals > 0) {
    percentage = Math.round((completedGoals / totalGoals) * 100);
  }

  document.getElementById("goal-gauge-percent").textContent = `${percentage}%`;
  document.getElementById("goal-gauge-ratio").textContent = `${completedGoals} de ${totalGoals} metas concluídas`;

  // SVG dashOffset math
  const strokeCircle = document.getElementById("goal-gauge-fill");
  const dashOffset = RING_CIRCUMFERENCE - (percentage / 100) * RING_CIRCUMFERENCE;
  strokeCircle.style.strokeDashoffset = dashOffset;

  if (filteredGoals.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="target"></i>
        <p>Nenhuma meta semanal cadastrada nesta categoria. Crie uma meta!</p>
      </div>`;
    lucide.createIcons();
    return;
  }

  filteredGoals.forEach(g => {
    const card = document.createElement("div");
    card.className = `goal-card-item ${g.completed ? 'completed' : ''}`;
    card.innerHTML = `
      <div class="goal-card-left">
        <div class="goal-checkbox" onclick="toggleGoalCompleted('${g.id}', event)">
          <i data-lucide="check"></i>
        </div>
        <div class="goal-card-details">
          <span class="goal-card-title">${g.title}</span>
          <div class="goal-card-meta">
            <span class="badge badge-${g.priority}">${getPriorityName(g.priority)}</span>
          </div>
        </div>
      </div>
      <button class="goal-delete-btn" onclick="deleteGoal('${g.id}', event)" title="Excluir meta">
        <i data-lucide="trash-2"></i>
      </button>
    `;
    container.appendChild(card);
  });
}

/* --- MEETINGS TAB --- */
function renderMeetings() {
  const container = document.getElementById("saved-meetings-list");
  container.innerHTML = "";

  const savedMeetings = state.meetings;
  if (savedMeetings.length === 0) {
    container.innerHTML = `<span style="font-size:12px; color:var(--text-muted); font-style:italic;">Nenhuma reunião agendada.</span>`;
    
    // Disable invitation actions
    document.getElementById("btn-copy-invite").disabled = true;
    document.getElementById("btn-whatsapp-share").disabled = true;
    
    // Clear preview invite content
    document.getElementById("preview-meet-title").textContent = "Nenhuma reunião cadastrada";
    document.getElementById("preview-meet-date").textContent = "--/--/----";
    document.getElementById("preview-meet-time").textContent = "--:--";
    document.getElementById("preview-meet-link").textContent = "Nenhum informado";
    document.getElementById("preview-meet-agenda").textContent = "Por favor, crie uma reunião para gerar a pauta e o convite inteligente.";
    document.getElementById("meet-badge-platform").textContent = "Plataforma";
    
    return;
  }

  // Render Saved Meetings List
  savedMeetings.forEach(meet => {
    const isSelected = state.selectedMeetingId === meet.id;
    const item = document.createElement("div");
    item.className = `meeting-list-item ${isSelected ? 'selected' : ''}`;
    item.onclick = () => selectMeeting(meet.id);

    // Format dates
    const displayDate = formatDateString(meet.date);

    item.innerHTML = `
      <div class="meet-item-info">
        <h5>${meet.title}</h5>
        <p>${displayDate} às ${meet.time} • ${meet.platform}</p>
      </div>
      <div class="meet-item-actions">
        <button class="meet-item-delete" onclick="deleteMeeting('${meet.id}', event)" title="Excluir reunião">
          <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
        </button>
      </div>
    `;
    container.appendChild(item);
  });

  // Render Selected Meeting Invite Preview
  const selectedMeet = savedMeetings.find(m => m.id === state.selectedMeetingId) || savedMeetings[0];
  if (selectedMeet) {
    state.selectedMeetingId = selectedMeet.id; // Fallback to first if selected was deleted

    document.getElementById("preview-meet-title").textContent = selectedMeet.title;
    document.getElementById("preview-meet-date").textContent = formatDateString(selectedMeet.date);
    document.getElementById("preview-meet-time").textContent = selectedMeet.time;
    document.getElementById("preview-meet-link").textContent = selectedMeet.link || "Sem link de acesso direto";
    document.getElementById("preview-meet-agenda").textContent = selectedMeet.agenda || "Sem pauta informada.";
    document.getElementById("meet-badge-platform").textContent = selectedMeet.platform;

    // Enable invite actions
    document.getElementById("btn-copy-invite").disabled = false;
    document.getElementById("btn-whatsapp-share").disabled = false;
  }
}

function selectMeeting(id) {
  state.selectedMeetingId = id;
  renderMeetings();
  lucide.createIcons();
}

/* --- SETTINGS PANEL --- */
function renderSettings() {
  const sets = state.settings;

  // Profile
  document.getElementById("setting-user-name").value = sets.userName;

  // Theme Active buttons
  document.querySelectorAll(".theme-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-theme-select") === sets.theme) {
      btn.classList.add("active");
    }
  });

  // Operations Mode active buttons
  document.querySelectorAll(".mode-select-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-mode-select") === sets.mode) {
      btn.classList.add("active");
    }
  });

  // Color dots active
  document.querySelectorAll(".color-dot").forEach(dot => {
    dot.classList.remove("active");
    if (dot.getAttribute("data-color") === sets.color) {
      dot.classList.add("active");
    }
  });

  // Font active buttons
  document.querySelectorAll(".font-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-font-select") === sets.font) {
      btn.classList.add("active");
    }
  });

  // Border radius active buttons
  document.querySelectorAll(".radius-btn").forEach(btn => {
    btn.classList.remove("active");
    if (btn.getAttribute("data-radius-select") === sets.radius) {
      btn.classList.add("active");
    }
  });
}

// ==========================================================================
// 5. Actions, Forms & Interactions Handlers
// ==========================================================================

function setupEventListeners() {
  // Navigation Tabs Switching
  document.querySelectorAll(".sidebar-nav .nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sidebar-nav .nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));

      btn.classList.add("active");
      const tabId = btn.getAttribute("data-tab");
      const panel = document.getElementById(`tab-${tabId}`);
      if (panel) {
        panel.classList.add("active");
      }

      // Close mobile sidebar automatically
      document.getElementById("main-sidebar").classList.remove("open");
    });
  });

  // Dashboard shortcut buttons
  document.getElementById("view-full-agenda-btn").addEventListener("click", () => {
    document.getElementById("nav-btn-calendar").click();
  });
  document.getElementById("go-to-goals-btn").addEventListener("click", () => {
    document.getElementById("nav-btn-goals").click();
  });

  // Mobile menu buttons
  document.getElementById("mobile-sidebar-toggle").addEventListener("click", () => {
    document.getElementById("main-sidebar").classList.add("open");
  });
  document.getElementById("mobile-sidebar-close").addEventListener("click", () => {
    document.getElementById("main-sidebar").classList.remove("open");
  });

  // Settings Drawer Toggle Drawer
  const drawer = document.getElementById("settings-drawer");
  document.getElementById("theme-settings-toggle").addEventListener("click", () => {
    drawer.classList.add("open");
  });
  document.getElementById("settings-drawer-close").addEventListener("click", () => {
    drawer.classList.remove("open");
  });

  // Settings Inputs and Buttons Listeners
  document.getElementById("setting-user-name").addEventListener("input", (e) => {
    state.settings.userName = e.target.value || "Seu Nome/Empresa";
    applyThemeStyles();
    saveDataToStorage();
    updateGreeting();
  });

  // Mode Selection
  document.querySelectorAll(".mode-select-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.settings.mode = btn.getAttribute("data-mode-select");
      applyThemeStyles();
      selectRandomQuote();
      saveDataToStorage();
      renderAll();
    });
  });

  // Theme dual selectors
  document.querySelectorAll(".theme-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.settings.theme = btn.getAttribute("data-theme-select");
      applyThemeStyles();
      saveDataToStorage();
      renderAll();
    });
  });

  // Accent Colors dots selector
  document.querySelectorAll(".color-dot").forEach(dot => {
    dot.addEventListener("click", () => {
      state.settings.color = dot.getAttribute("data-color");
      applyThemeStyles();
      saveDataToStorage();
      renderAll();
    });
  });

  // Font selectors
  document.querySelectorAll(".font-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.settings.font = btn.getAttribute("data-font-select");
      applyThemeStyles();
      saveDataToStorage();
      renderAll();
    });
  });

  // Border radius styles selection
  document.querySelectorAll(".radius-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.settings.radius = btn.getAttribute("data-radius-select");
      applyThemeStyles();
      saveDataToStorage();
      renderAll();
    });
  });

  // Calendar prev/next month navigations
  document.getElementById("cal-prev-btn").addEventListener("click", () => {
    const cur = state.currentDate;
    if (state.calendarView === "month") {
      state.currentDate = new Date(cur.getFullYear(), cur.getMonth() - 1, 1);
    } else {
      // Go back 7 days
      state.currentDate.setDate(cur.getDate() - 7);
    }
    renderCalendar();
    lucide.createIcons();
  });

  document.getElementById("cal-next-btn").addEventListener("click", () => {
    const cur = state.currentDate;
    if (state.calendarView === "month") {
      state.currentDate = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    } else {
      // Forward 7 days
      state.currentDate.setDate(cur.getDate() + 7);
    }
    renderCalendar();
    lucide.createIcons();
  });

  // Switch month/week view modes
  document.getElementById("btn-view-month").addEventListener("click", (e) => {
    document.getElementById("btn-view-month").classList.add("active");
    document.getElementById("btn-view-week").classList.remove("active");
    state.calendarView = "month";
    renderCalendar();
    lucide.createIcons();
  });

  document.getElementById("btn-view-week").addEventListener("click", (e) => {
    document.getElementById("btn-view-week").classList.add("active");
    document.getElementById("btn-view-month").classList.remove("active");
    state.calendarView = "week";
    renderCalendar();
    lucide.createIcons();
  });

  // Category filters checkbox changes
  document.querySelectorAll(".category-checkbox").forEach(chk => {
    chk.addEventListener("change", () => {
      renderCalendar();
    });
  });

  // Open Event Modal Actions
  document.getElementById("header-quick-add-btn").addEventListener("click", () => {
    openAddEventModal();
  });
  document.getElementById("calendar-add-event-btn").addEventListener("click", () => {
    openAddEventModal();
  });

  // Modal Cancel & Close button
  document.getElementById("modal-close-btn").addEventListener("click", closeEventModal);
  document.getElementById("modal-cancel-btn").addEventListener("click", closeEventModal);

  // Form submission: Create or Edit Event
  document.getElementById("event-form").addEventListener("submit", handleEventFormSubmit);

  // Modal Delete event
  document.getElementById("modal-delete-btn").addEventListener("click", handleEventDelete);

  // Goals Tab Filters switching
  document.querySelectorAll(".goals-filters button").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".goals-filters button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.goalsFilter = btn.getAttribute("data-filter");
      renderGoals();
      lucide.createIcons();
    });
  });

  // Goals Form Submit adding goal
  document.getElementById("new-goal-form").addEventListener("submit", handleGoalFormSubmit);

  // Meetings Form Submit adding meeting
  document.getElementById("meeting-quick-form").addEventListener("submit", handleMeetingFormSubmit);

  // Meeting Invite Sharing & Actions
  document.getElementById("btn-copy-invite").addEventListener("click", handleCopyInviteText);
  document.getElementById("btn-whatsapp-share").addEventListener("click", handleWhatsAppShare);

  // Clear all data
  document.getElementById("btn-clear-data").addEventListener("click", handleClearAllData);
}

/* --- ADD / EDIT EVENT MODAL ACTIONS --- */
function openAddEventModal(dateStr = "") {
  const modal = document.getElementById("event-modal");
  const form = document.getElementById("event-form");
  form.reset();

  document.getElementById("event-id").value = "";
  document.getElementById("modal-title").textContent = "Novo Compromisso";
  document.getElementById("modal-submit-btn").textContent = "Salvar";
  document.getElementById("modal-delete-btn").classList.add("hidden");

  // Autofill current/selected date
  const targetDateInput = document.getElementById("event-date");
  if (dateStr) {
    targetDateInput.value = dateStr;
  } else {
    targetDateInput.value = getLocalDateString(new Date());
  }

  // Pre-fill decent hours
  const now = new Date();
  const hr = String(now.getHours()).padStart(2, "0");
  const nextHr = String((now.getHours() + 1) % 24).padStart(2, "0");
  document.getElementById("event-time-start").value = `${hr}:00`;
  document.getElementById("event-time-end").value = `${nextHr}:00`;

  modal.classList.remove("hidden");
  lucide.createIcons();
}

function openEditEventModal(eventId) {
  const evt = state.events.find(e => e.id === eventId);
  if (!evt) return;

  const modal = document.getElementById("event-modal");
  
  document.getElementById("event-id").value = evt.id;
  document.getElementById("modal-title").textContent = "Editar Compromisso";
  document.getElementById("modal-submit-btn").textContent = "Atualizar";
  
  // Show delete button inside modal for existing items
  document.getElementById("modal-delete-btn").classList.remove("hidden");

  document.getElementById("event-title").value = evt.title;
  document.getElementById("event-date").value = evt.date;
  document.getElementById("event-category").value = evt.category;
  document.getElementById("event-time-start").value = evt.timeStart;
  document.getElementById("event-time-end").value = evt.timeEnd;
  document.getElementById("event-description").value = evt.description || "";
  document.getElementById("event-completed").checked = evt.completed;

  modal.classList.remove("hidden");
  lucide.createIcons();
}

function closeEventModal() {
  document.getElementById("event-modal").classList.add("hidden");
}

function handleEventFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById("event-id").value;
  const title = document.getElementById("event-title").value.trim();
  const date = document.getElementById("event-date").value;
  const category = document.getElementById("event-category").value;
  const timeStart = document.getElementById("event-time-start").value;
  const timeEnd = document.getElementById("event-time-end").value;
  const description = document.getElementById("event-description").value.trim();
  const completed = document.getElementById("event-completed").checked;

  if (id) {
    // Edit existing
    const evtIndex = state.events.findIndex(evt => evt.id === id);
    if (evtIndex !== -1) {
      state.events[evtIndex] = { ...state.events[evtIndex], title, date, category, timeStart, timeEnd, description, completed };
    }
  } else {
    // Create new event
    const newEvt = {
      id: "evt-" + Date.now(),
      title, date, category, timeStart, timeEnd, description, completed
    };
    state.events.push(newEvt);
  }

  saveDataToStorage();
  closeEventModal();
  renderAll();
}

function handleEventDelete() {
  const id = document.getElementById("event-id").value;
  if (!id) return;

  if (confirm("Tem certeza que deseja excluir este compromisso?")) {
    state.events = state.events.filter(evt => evt.id !== id);
    saveDataToStorage();
    closeEventModal();
    renderAll();
  }
}

function toggleEventCompleted(id, e) {
  if (e) e.stopPropagation();

  const evt = state.events.find(evt => evt.id === id);
  if (evt) {
    evt.completed = !evt.completed;
    saveDataToStorage();
    renderAll();
  }
}

/* --- GOALS LIST ACTIONS --- */
function handleGoalFormSubmit(e) {
  e.preventDefault();

  const titleInput = document.getElementById("goal-input-title");
  const prioritySelect = document.getElementById("goal-priority-select");
  const title = titleInput.value.trim();
  const priority = prioritySelect.value;

  if (!title) return;

  const newGoal = {
    id: "goal-" + Date.now(),
    title,
    priority,
    completed: false
  };

  state.goals.push(newGoal);
  saveDataToStorage();
  
  titleInput.value = "";
  prioritySelect.value = "medium";
  
  renderAll();
}

function toggleGoalCompleted(id, e) {
  if (e) e.stopPropagation();

  const goal = state.goals.find(g => g.id === id);
  if (goal) {
    goal.completed = !goal.completed;
    saveDataToStorage();
    renderAll();
  }
}

function deleteGoal(id, e) {
  if (e) e.stopPropagation();

  if (confirm("Tem certeza que deseja excluir esta meta?")) {
    state.goals = state.goals.filter(g => g.id !== id);
    saveDataToStorage();
    renderAll();
  }
}

/* --- MEETINGS CONVITES ACTIONS --- */
function handleMeetingFormSubmit(e) {
  e.preventDefault();

  const title = document.getElementById("meet-title").value.trim();
  const date = document.getElementById("meet-date").value;
  const time = document.getElementById("meet-time").value;
  const platform = document.getElementById("meet-platform").value;
  const link = document.getElementById("meet-link").value.trim();
  const agenda = document.getElementById("meet-agenda").value.trim();

  const meetId = "meet-" + Date.now();
  const newMeet = {
    id: meetId,
    title, date, time, platform, link, agenda
  };

  state.meetings.push(newMeet);
  state.selectedMeetingId = meetId; // Auto select newly created meeting

  // Create corresponding calendar event to appear in scheduler automatically!
  const targetEndTime = addOneHour(time);
  const calendarEvent = {
    id: "evt-meet-" + Date.now(),
    title: `Reunião: ${title} 👥`,
    date,
    category: "meeting",
    timeStart: time,
    timeEnd: targetEndTime,
    description: `Plataforma: ${platform}\nLink: ${link || 'Não informado'}\n\nPauta:\n${agenda || 'Não informada.'}`,
    completed: false
  };
  state.events.push(calendarEvent);

  saveDataToStorage();

  // Reset form
  document.getElementById("meeting-quick-form").reset();

  renderAll();
  alert("Reunião agendada com sucesso! Um compromisso correspondente foi adicionado na sua agenda.");
}

function deleteMeeting(id, e) {
  if (e) e.stopPropagation();

  if (confirm("Deseja excluir esta reunião de sua lista?")) {
    state.meetings = state.meetings.filter(m => m.id !== id);
    if (state.selectedMeetingId === id) {
      state.selectedMeetingId = state.meetings.length > 0 ? state.meetings[0].id : null;
    }
    
    // Optional: filter out corresponding event
    // state.events = state.events.filter(evt => evt.id !== `evt-meet-${id.split('-')[1]}`);
    
    saveDataToStorage();
    renderAll();
  }
}

function getInviteMessage() {
  const currentMeeting = state.meetings.find(m => m.id === state.selectedMeetingId);
  if (!currentMeeting) return "";

  const displayDate = formatDateString(currentMeeting.date);
  const linkText = currentMeeting.link ? currentMeeting.link : "A combinar / Local presencial";
  const pautaText = currentMeeting.agenda ? currentMeeting.agenda : "A pauta será compartilhada na sala de reunião.";

  return `🔔 *CONVITE DE REUNIÃO* 🔔

📌 *Assunto:* ${currentMeeting.title}
📅 *Data:* ${displayDate}
⏰ *Horário:* ${currentMeeting.time}
💻 *Plataforma:* ${currentMeeting.platform}
🔗 *Link/Local:* ${linkText}

📝 *Pauta Principal:*
${pautaText}

_Por favor, confirme sua presença salvando este horário em sua agenda._
_Gerado automaticamente com Planify Premium._`;
}

function handleCopyInviteText() {
  const text = getInviteMessage();
  if (!text) return;

  navigator.clipboard.writeText(text)
    .then(() => {
      alert("Texto do convite copiado para a área de transferência! Prontinho para colar no Teams, Slack ou E-mail.");
    })
    .catch(err => {
      console.error("Erro ao copiar texto: ", err);
    });
}

function handleWhatsAppShare() {
  const text = getInviteMessage();
  if (!text) return;

  const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

/* --- SYSTEM SETTINGS --- */
function handleClearAllData() {
  if (confirm("ATENÇÃO: Isso excluirá permanentemente todos os seus compromissos, reuniões e metas! Deseja mesmo prosseguir?")) {
    localStorage.removeItem("planify_premium_state_v1");
    
    // Reset state to empty but standard settings
    state.events = [];
    state.goals = [];
    state.meetings = [];
    state.selectedMeetingId = null;
    state.settings = {
      userName: "Usuário",
      mode: "personal",
      theme: "dark",
      color: "teal",
      font: "outfit",
      radius: "rounded"
    };

    saveDataToStorage();
    applyThemeStyles();
    renderAll();
    
    alert("Todos os dados foram resetados com sucesso.");
  }
}

// ==========================================================================
// 6. Utility Functions helper
// ==========================================================================

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateStr) {
  const parts = dateStr.split("-");
  // Month is 0-indexed in JS dates
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDateString(dateStr) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length < 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getCategoryName(cat) {
  const names = {
    work: "trabalho",
    personal: "pessoal",
    meeting: "reunião",
    urgent: "urgente",
    health: "saúde"
  };
  return names[cat] || cat;
}

function getPriorityName(prio) {
  const names = {
    high: "Alta",
    medium: "Média",
    low: "Baixa"
  };
  return names[prio] || prio;
}

function addOneHour(timeStr) {
  const parts = timeStr.split(":");
  let hr = parseInt(parts[0], 10);
  let min = parts[1];
  
  hr = (hr + 1) % 24;
  return `${String(hr).padStart(2, "0")}:${min}`;
}

// Initialize the whole SPA engine at launch!
window.onload = initApp;
