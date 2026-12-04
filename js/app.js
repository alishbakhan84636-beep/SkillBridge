/**
 * ============================================================================
 * SKILLBRIDGE — MAIN APPLICATION CONTROLLER & UI RENDERER
 * ============================================================================
 * Coordinates state, navigation, modals, forms, and all 9 platform views.
 * Written in clean, beginner-friendly Vanilla JavaScript.
 */

const App = {
  state: null,
  currentView: "dashboard",
  selectedAvatar: AVATAR_PRESETS[0].url,
  exploreFilters: {
    query: "",
    category: "All",
    level: "All",
    mode: "All",
    mutualOnly: false
  },
  requestsTab: "received",
  activeChatRequestId: null,
  communityFilter: "All",

  init() {
    this.state = StorageService.loadState();
    this.bindGlobalEvents();
    this.renderAuthQuickPills();
    this.renderAvatarPicker("reg-avatar-picker", this.selectedAvatar, url => {
      this.selectedAvatar = url;
    });
    this.syncUI();
  },

  /* ==========================================================================
     GLOBAL EVENT LISTENERS
     ========================================================================== */
  bindGlobalEvents() {
    // Auth Tabs
    document.querySelectorAll(".auth-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.authTab;
        document.querySelectorAll(".auth-tab").forEach(b => b.classList.toggle("active", b === btn));
        document.getElementById("login-form").classList.toggle("hidden", tab !== "login");
        document.getElementById("register-form").classList.toggle("hidden", tab !== "register");
      });
    });

    // Auto-fill demo credentials
    document.getElementById("fill-demo-btn").addEventListener("click", () => {
      document.getElementById("login-email").value = "rahul@skillbridge.demo";
      document.getElementById("login-password").value = "demo123";
    });

    // Login Form Submit
    document.getElementById("login-form").addEventListener("submit", e => {
      e.preventDefault();
      const email = document.getElementById("login-email").value;
      const password = document.getElementById("login-password").value;
      const res = StorageService.login(email, password);
      if (!res.ok) return this.toast(res.error, "error");
      this.state = res.state;
      this.currentView = "dashboard";
      this.toast(`Welcome back, ${res.user.name}!`, "success");
      this.syncUI();
    });

    // Register Form Submit
    document.getElementById("register-form").addEventListener("submit", e => {
      e.preventDefault();
      const res = StorageService.register({
        name: document.getElementById("reg-name").value,
        location: document.getElementById("reg-location").value,
        email: document.getElementById("reg-email").value,
        password: document.getElementById("reg-password").value,
        avatar: this.selectedAvatar,
        skillsTeach: document.getElementById("reg-teach").value,
        skillsLearn: document.getElementById("reg-learn").value,
        experienceLevel: document.getElementById("reg-level").value,
        learningMode: document.getElementById("reg-mode").value,
        bio: document.getElementById("reg-bio").value
      });
      if (!res.ok) return this.toast(res.error, "error");
      this.state = res.state;
      this.currentView = "dashboard";
      e.target.reset();
      this.toast(`Account created! Welcome to SkillBridge, ${res.user.name}.`, "success");
      this.syncUI();
    });

    // Sidebar Navigation
    document.querySelectorAll(".nav-item[data-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.navigate(btn.dataset.view);
        this.closeMobileSidebar();
      });
    });

    // Logout
    document.getElementById("logout-btn").addEventListener("click", () => {
      StorageService.logout();
      this.state = StorageService.loadState();
      this.activeChatRequestId = null;
      FeaturesHelper.destroyCharts();
      this.toast("You have been logged out.", "info");
      this.syncUI();
    });

    // Mobile Menu Drawer
    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.add("open");
      document.getElementById("sidebar-backdrop").classList.remove("hidden");
    });
    document.getElementById("sidebar-close-btn").addEventListener("click", () => this.closeMobileSidebar());
    document.getElementById("sidebar-backdrop").addEventListener("click", () => this.closeMobileSidebar());

    // Topbar Quick Search -> jumps to Explore Skills
    document.getElementById("global-search-input").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        this.exploreFilters.query = e.target.value.trim();
        this.navigate("explore");
      }
    });

    // Topbar Quick Schedule Session Button
    document.getElementById("schedule-quick-btn").addEventListener("click", () => {
      this.openScheduleSessionModal();
    });

    // Topbar User Avatar -> Profile
    document.getElementById("topbar-user-btn").addEventListener("click", () => {
      this.navigate("profile");
    });

    // Notifications Dropdown Toggle
    const notifBtn = document.getElementById("notifications-btn");
    const notifDropdown = document.getElementById("notifications-dropdown");
    notifBtn.addEventListener("click", e => {
      e.stopPropagation();
      notifDropdown.classList.toggle("hidden");
    });
    document.addEventListener("click", e => {
      if (!notifDropdown.contains(e.target) && !notifBtn.contains(e.target)) {
        notifDropdown.classList.add("hidden");
      }
    });
    document.getElementById("clear-notifs-btn").addEventListener("click", () => {
      const user = this.currentUser();
      if (!user) return;
      this.state.notifications.forEach(n => {
        if (n.userId === user.id) n.read = true;
      });
      StorageService.saveState(this.state);
      this.renderNotifications();
    });

    // Modal Close
    document.getElementById("modal-close-btn").addEventListener("click", () => this.closeModal());
    document.getElementById("modal-overlay").addEventListener("click", e => {
      if (e.target.id === "modal-overlay") this.closeModal();
    });
  },

  closeMobileSidebar() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-backdrop").classList.add("hidden");
  },

  currentUser() {
    return StorageService.getCurrentUser(this.state);
  },

  navigate(view) {
    this.currentView = view;
    this.syncUI();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  /* ==========================================================================
     SYNC SHELL & RENDER ACTIVE VIEW
     ========================================================================== */
  syncUI() {
    const user = this.currentUser();
    const authView = document.getElementById("auth-view");
    const appShell = document.getElementById("app-shell");

    if (!user) {
      authView.classList.remove("hidden");
      appShell.classList.add("hidden");
      return;
    }

    authView.classList.add("hidden");
    appShell.classList.remove("hidden");

    this.updateChrome(user);
    this.renderCurrentView(user);
  },

  updateChrome(user) {
    // Active Nav Item
    document.querySelectorAll(".nav-item[data-view]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === this.currentView);
    });

    // Page Title & Subtitle
    const titles = {
      dashboard: ["Dashboard", `Welcome back, ${user.name.split(" ")[0]}! Here's your peer learning overview.`],
      explore: ["Explore Skills", "Discover peers across 9 skill categories and request exchanges."],
      matches: ["Smart Matches", "Rule-based reciprocal & circular skill compatibility recommendations."],
      requests: ["Exchange Requests", "Manage incoming, sent, accepted, and completed swaps."],
      messages: ["Messages", "Simulated local chat for accepted skill exchange partners."],
      learning: ["My Learning & Progress", "Analytics, learning goals, session scheduler & XP leaderboard."],
      community: ["Community Hub", "Ask questions, share learning resources, and help fellow peers."],
      profile: ["My Profile", "Manage your bio, skills, preferences, and verified reviews."],
      settings: ["Settings & Prototype Info", "LocalStorage controls, demo account switcher & architecture."]
    };
    const [title, subtitle] = titles[this.currentView] || titles.dashboard;
    document.getElementById("page-title").textContent = title;
    document.getElementById("page-subtitle").textContent = subtitle;

    // Topbar user chip
    document.getElementById("topbar-avatar").src = user.avatar;
    document.getElementById("topbar-name").textContent = user.name;
    document.getElementById("topbar-streak").innerHTML = `<i class="fa-solid fa-fire"></i> ${user.streak || 0}d streak`;

    // Sidebar XP Card
    const levelInfo = FeaturesHelper.getUserLevelInfo(user.xp || 0);
    document.getElementById("sidebar-level-pill").textContent = `Lvl ${levelInfo.level} · ${levelInfo.title}`;
    document.getElementById("sidebar-xp-text").textContent = `${levelInfo.xp} XP`;
    document.getElementById("sidebar-xp-bar").style.width = `${levelInfo.progressPercent}%`;
    document.getElementById("sidebar-xp-caption").textContent =
      levelInfo.xpToNext > 0 ? `${levelInfo.xpToNext} XP to ${levelInfo.nextTitle}` : "Top rank achieved!";

    // Sidebar Badges
    const mutualCount = MatchingEngine.getRankedMatches(user, this.state.users).filter(m => m.isMutual).length;
    document.getElementById("nav-badge-matches").textContent = mutualCount;

    const pendingReceived = this.state.requests.filter(r => r.toId === user.id && r.status === "Pending").length;
    const reqBadge = document.getElementById("nav-badge-requests");
    reqBadge.textContent = pendingReceived;
    reqBadge.classList.toggle("hidden", pendingReceived === 0);

    const unreadMsgs = this.state.messages.filter(m => m.receiverId === user.id && !m.read).length;
    const msgBadge = document.getElementById("nav-badge-messages");
    msgBadge.textContent = unreadMsgs;
    msgBadge.classList.toggle("hidden", unreadMsgs === 0);

    this.renderNotifications();
  },

  renderNotifications() {
    const user = this.currentUser();
    if (!user) return;
    const myNotifs = this.state.notifications.filter(n => n.userId === user.id).slice(0, 12);
    const unread = myNotifs.some(n => !n.read);
    document.getElementById("notif-dot").classList.toggle("hidden", !unread);

    const listEl = document.getElementById("notifications-list");
    if (myNotifs.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="padding:22px;"><p>All caught up! No notifications.</p></div>`;
      return;
    }

    listEl.innerHTML = myNotifs.map(n => `
      <div class="notif-item ${n.read ? "" : "unread"}" data-notif-id="${n.id}" data-target="${n.targetView || "dashboard"}">
        <i class="fa-solid fa-circle-dot" style="color:var(--indigo-600); margin-top:3px; font-size:0.7rem;"></i>
        <div>
          <div>${this.escapeHtml(n.text)}</div>
          <small style="color:var(--slate-400);">${this.formatShortDate(n.createdAt)}</small>
        </div>
      </div>
    `).join("");

    listEl.querySelectorAll(".notif-item").forEach(item => {
      item.addEventListener("click", () => {
        const nid = item.dataset.notifId;
        const notif = this.state.notifications.find(x => x.id === nid);
        if (notif) notif.read = true;
        StorageService.saveState(this.state);
        document.getElementById("notifications-dropdown").classList.add("hidden");
        this.navigate(item.dataset.target || "dashboard");
      });
    });
  },

  renderAuthQuickPills() {
    const container = document.getElementById("demo-quick-pills");
    const demos = this.state.users.filter(u => u.isDemo).slice(0, 5);
    container.innerHTML = demos.map(u => `
      <button type="button" class="demo-pill" data-demo-id="${u.id}">
        <img src="${u.avatar}" alt="${this.escapeHtml(u.name)}" />
        <span>${this.escapeHtml(u.name.split(" ")[0])}</span>
      </button>
    `).join("");

    container.querySelectorAll(".demo-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        const res = StorageService.loginAsDemo(btn.dataset.demoId);
        if (res.ok) {
          this.state = res.state;
          this.currentView = "dashboard";
          this.toast(`Signed in as demo user ${res.user.name}`, "success");
          this.syncUI();
        }
      });
    });
  },

  renderAvatarPicker(containerId, selectedUrl, onSelect) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = AVATAR_PRESETS.map(av => `
      <button type="button" class="avatar-option ${av.url === selectedUrl ? "selected" : ""}" data-avatar-url="${av.url}" title="${av.label}">
        <img src="${av.url}" alt="${av.label}" />
      </button>
    `).join("");

    el.querySelectorAll(".avatar-option").forEach(btn => {
      btn.addEventListener("click", () => {
        el.querySelectorAll(".avatar-option").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        onSelect(btn.dataset.avatarUrl);
      });
    });
  },

  /* ==========================================================================
     VIEW ROUTER
     ========================================================================== */
  renderCurrentView(user) {
    FeaturesHelper.destroyCharts();
    const container = document.getElementById("main-content");

    switch (this.currentView) {
      case "dashboard":
        this.renderDashboard(container, user);
        break;
      case "explore":
        this.renderExplore(container, user);
        break;
      case "matches":
        this.renderMatches(container, user);
        break;
      case "requests":
        this.renderRequests(container, user);
        break;
      case "messages":
        this.renderMessages(container, user);
        break;
      case "learning":
        this.renderLearning(container, user);
        break;
      case "community":
        this.renderCommunity(container, user);
        break;
      case "profile":
        this.renderProfile(container, user);
        break;
      case "settings":
        this.renderSettings(container, user);
        break;
      default:
        this.renderDashboard(container, user);
    }
  },

  /* ==========================================================================
     1. DASHBOARD VIEW
     ========================================================================== */
  renderDashboard(container, user) {
    const allSkills = new Set();
    this.state.users.forEach(u => u.skillsTeach.forEach(s => allSkills.add(s)));

    const rankedMatches = MatchingEngine.getRankedMatches(user, this.state.users);
    const potentialMatches = rankedMatches.filter(m => m.isMutual || m.isOneWay);
    const activeExchanges = this.state.requests.filter(
      r => (r.fromId === user.id || r.toId === user.id) && r.status === "Accepted"
    );
    const completedSessions = this.state.sessions.filter(
      s => (s.hostId === user.id || s.partnerId === user.id) && s.status === "Completed"
    );
    const upcomingSessions = this.state.sessions.filter(
      s => (s.hostId === user.id || s.partnerId === user.id) && s.status === "Upcoming"
    );
    const recentRequests = this.state.requests
      .filter(r => r.fromId === user.id || r.toId === user.id)
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 3);

    const avgSkillProgress = (() => {
      const vals = Object.values(user.skillsProgress || {});
      if (vals.length === 0) return 0;
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    })();

    const earnedBadges = BADGE_DEFINITIONS.filter(b => (user.badges || []).includes(b.id));

    container.innerHTML = `
      <div class="hero-banner">
        <div>
          <h2>Welcome back, ${this.escapeHtml(user.name)}! 👋</h2>
          <p>
            You teach <strong>${this.escapeHtml(user.skillsTeach.join(", "))}</strong> and want to learn
            <strong>${this.escapeHtml(user.skillsLearn.join(", "))}</strong>.
            ${potentialMatches.length > 0
              ? `We found <strong>${potentialMatches.length}</strong> compatible peer${potentialMatches.length > 1 ? "s" : ""} ready to swap!`
              : "Explore the marketplace to find your first learning partner."}
          </p>
        </div>
        <div class="banner-actions">
          <button class="btn btn-primary" data-go="matches"><i class="fa-solid fa-wand-magic-sparkles"></i> View Smart Matches</button>
          <button class="btn btn-outline" data-go="explore"><i class="fa-solid fa-compass"></i> Explore Skills</button>
        </div>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon indigo"><i class="fa-solid fa-layer-group"></i></div>
          <div>
            <div class="stat-value">${allSkills.size}</div>
            <div class="stat-label">Available Skills</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon emerald"><i class="fa-solid fa-arrows-rotate"></i></div>
          <div>
            <div class="stat-value">${potentialMatches.length}</div>
            <div class="stat-label">Potential Matches</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple"><i class="fa-solid fa-handshake"></i></div>
          <div>
            <div class="stat-value">${activeExchanges.length}</div>
            <div class="stat-label">Active Exchanges</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue"><i class="fa-solid fa-circle-check"></i></div>
          <div>
            <div class="stat-value">${completedSessions.length}</div>
            <div class="stat-label">Completed Sessions</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber"><i class="fa-solid fa-chart-simple"></i></div>
          <div>
            <div class="stat-value">${avgSkillProgress}%</div>
            <div class="stat-label">Learning Progress</div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid">
        <!-- Left Column: Recommended Users + Recent Requests -->
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="fa-solid fa-sparkles"></i> Recommended Learning Partners</h3>
              <button class="link-btn" data-go="matches">See all matches →</button>
            </div>
            <div style="display:grid; gap:14px;">
              ${rankedMatches.slice(0, 3).map(m => this.renderMiniMatchRow(user, m)).join("")}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="fa-solid fa-paper-plane"></i> Recent Exchange Requests</h3>
              <button class="link-btn" data-go="requests">Manage all →</button>
            </div>
            ${recentRequests.length === 0
              ? `<div class="empty-state" style="padding:20px;"><p>No exchange requests yet. Explore skills to send your first request!</p></div>`
              : `<div style="display:grid; gap:10px;">
                  ${recentRequests.map(r => this.renderCompactRequestRow(user, r)).join("")}
                </div>`
            }
          </div>
        </div>

        <!-- Right Column: Upcoming Sessions + Progress + Achievements -->
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="fa-solid fa-calendar-days"></i> Upcoming Sessions</h3>
              <button class="btn btn-secondary btn-sm" id="dash-schedule-btn"><i class="fa-solid fa-plus"></i> Book</button>
            </div>
            ${upcomingSessions.length === 0
              ? `<div class="empty-state" style="padding:18px;"><p>No upcoming sessions scheduled.</p></div>`
              : upcomingSessions.map(s => this.renderSessionRow(user, s)).join("")
            }
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="fa-solid fa-trophy"></i> Recent Achievements</h3>
              <button class="link-btn" data-go="learning">My Learning →</button>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
              ${earnedBadges.map(b => `
                <span class="skill-tag teach" title="${this.escapeHtml(b.desc)}">
                  <i class="fa-solid ${b.icon}"></i> ${this.escapeHtml(b.title)}
                </span>
              `).join("")}
            </div>
            <div class="skill-group-label">Overall Goal & Skill Mastery (${avgSkillProgress}%)</div>
            <div class="progress-track light">
              <div class="progress-fill indigo" style="width:${avgSkillProgress}%"></div>
            </div>
            <p style="font-size:0.8rem; color:var(--slate-500); margin-top:8px;">
              <strong>${user.hoursLearned || 0} hrs</strong> learned · <strong>${user.hoursTaught || 0} hrs</strong> taught · <strong>${user.xp || 0} XP</strong>
            </p>
          </div>
        </div>
      </div>
    `;

    // Bind dashboard buttons
    container.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => this.navigate(btn.dataset.go));
    });
    const schedBtn = document.getElementById("dash-schedule-btn");
    if (schedBtn) schedBtn.addEventListener("click", () => this.openScheduleSessionModal());

    this.bindUserActionButtons(container);
    this.bindSessionActionButtons(container);
  },

  renderMiniMatchRow(currentUser, match) {
    const partner = match.user;
    const rating = StorageService.getUserRatingStats(this.state, partner.id);
    const activeReq = StorageService.getActiveRequestBetween(this.state, currentUser.id, partner.id);
    return `
      <div style="border:1px solid var(--slate-200); border-radius:12px; padding:14px; display:flex; flex-direction:column; gap:10px;">
        <div style="display:flex; align-items:center; gap:12px; justify-content:space-between; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px;">
            <img src="${partner.avatar}" alt="${this.escapeHtml(partner.name)}" class="user-avatar" style="width:46px; height:46px;" />
            <div>
              <div class="user-name-row">
                <strong>${this.escapeHtml(partner.name)}</strong>
                ${match.isMutual ? `<span class="badge badge-mutual">Mutual Match</span>` : ""}
                ${partner.isDemo ? `<span class="badge badge-demo">Demo</span>` : ""}
              </div>
              <div style="font-size:0.78rem; color:var(--slate-500);">
                Teaches: <strong>${this.escapeHtml(partner.skillsTeach.join(", "))}</strong>
                ${rating.count > 0 ? ` · <span class="rating-chip"><i class="fa-solid fa-star"></i> ${rating.average}</span>` : ""}
              </div>
            </div>
          </div>
          <span class="compat-pill ${match.score >= 80 ? "high" : ""}">${match.score}% Match</span>
        </div>
        <p style="font-size:0.82rem; color:var(--slate-600);">${this.escapeHtml(match.explanation)}</p>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-outline btn-sm" data-view-profile="${partner.id}">View Profile</button>
          ${activeReq
            ? `<button class="btn btn-secondary btn-sm" data-go-requests="1">${activeReq.status === "Accepted" ? "Connected" : "Request Pending"}</button>`
            : `<button class="btn btn-primary btn-sm" data-request-user="${partner.id}">Request Exchange</button>`
          }
        </div>
      </div>
    `;
  },

  renderCompactRequestRow(currentUser, req) {
    const isIncoming = req.toId === currentUser.id;
    const otherId = isIncoming ? req.fromId : req.toId;
    const other = this.state.users.find(u => u.id === otherId);
    if (!other) return "";
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border:1px solid var(--slate-200); border-radius:10px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:10px;">
          <img src="${other.avatar}" alt="${this.escapeHtml(other.name)}" style="width:36px; height:36px; border-radius:50%;" />
          <div>
            <div style="font-size:0.86rem; font-weight:600;">
              ${isIncoming ? "From" : "To"} ${this.escapeHtml(other.name)}
            </div>
            <div style="font-size:0.76rem; color:var(--slate-500);">
              ${this.escapeHtml(req.teachSkill)} ↔ ${this.escapeHtml(req.learnSkill)}
            </div>
          </div>
        </div>
        <span class="badge badge-${req.status.toLowerCase()}">${req.status}</span>
      </div>
    `;
  },

  /* ==========================================================================
     2. EXPLORE SKILLS MARKETPLACE
     ========================================================================== */
  renderExplore(container, user) {
    const others = this.state.users.filter(u => u.id !== user.id);

    const filtered = others
      .map(candidate => ({
        candidate,
        match: MatchingEngine.calculateMatch(user, candidate),
        rating: StorageService.getUserRatingStats(this.state, candidate.id)
      }))
      .filter(({ candidate, match }) => {
        const q = this.exploreFilters.query.toLowerCase();
        if (q) {
          const hay = [
            candidate.name,
            candidate.location,
            candidate.bio,
            ...candidate.skillsTeach,
            ...candidate.skillsLearn
          ].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (this.exploreFilters.category !== "All") {
          const cats = candidate.skillsTeach.map(inferSkillCategory);
          if (!cats.includes(this.exploreFilters.category)) return false;
        }
        if (this.exploreFilters.level !== "All" && candidate.experienceLevel !== this.exploreFilters.level) {
          return false;
        }
        if (this.exploreFilters.mode !== "All" && candidate.learningMode !== this.exploreFilters.mode) {
          return false;
        }
        if (this.exploreFilters.mutualOnly && !match.isMutual) {
          return false;
        }
        return true;
      });

    container.innerHTML = `
      <div class="filter-bar">
        <div class="filter-controls">
          <div class="search-input-wrap">
            <i class="fa-solid fa-magnifying-glass"></i>
            <input type="text" id="explore-search" placeholder="Search skills, names, or locations..." value="${this.escapeHtml(this.exploreFilters.query)}" />
          </div>

          <select id="explore-level">
            <option value="All">All Experience Levels</option>
            <option value="Beginner" ${this.exploreFilters.level === "Beginner" ? "selected" : ""}>Beginner</option>
            <option value="Intermediate" ${this.exploreFilters.level === "Intermediate" ? "selected" : ""}>Intermediate</option>
            <option value="Advanced" ${this.exploreFilters.level === "Advanced" ? "selected" : ""}>Advanced</option>
          </select>

          <select id="explore-mode">
            <option value="All">All Learning Modes</option>
            <option value="Online" ${this.exploreFilters.mode === "Online" ? "selected" : ""}>Online</option>
            <option value="In-Person" ${this.exploreFilters.mode === "In-Person" ? "selected" : ""}>In-Person</option>
            <option value="Hybrid" ${this.exploreFilters.mode === "Hybrid" ? "selected" : ""}>Hybrid</option>
          </select>

          <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.84rem; font-weight:600; cursor:pointer;">
            <input type="checkbox" id="explore-mutual-only" ${this.exploreFilters.mutualOnly ? "checked" : ""} />
            Mutual Matches Only
          </label>
        </div>

        <div class="category-pills">
          ${SKILL_CATEGORIES.map(cat => `
            <button type="button" class="cat-pill ${this.exploreFilters.category === cat ? "active" : ""}" data-cat="${cat}">
              ${cat}
            </button>
          `).join("")}
        </div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <span style="font-size:0.88rem; color:var(--slate-600);">
          Showing <strong>${filtered.length}</strong> peer${filtered.length === 1 ? "" : "s"}
        </span>
        ${(this.exploreFilters.query || this.exploreFilters.category !== "All" || this.exploreFilters.level !== "All" || this.exploreFilters.mode !== "All" || this.exploreFilters.mutualOnly)
          ? `<button class="link-btn" id="reset-explore-filters">Clear all filters</button>`
          : ""
        }
      </div>

      ${filtered.length === 0
        ? `<div class="card empty-state">
             <i class="fa-solid fa-magnifying-glass"></i>
             <h4>No matching peers found</h4>
             <p>Try clearing some filters or searching for another skill keyword.</p>
           </div>`
        : `<div class="cards-grid">
             ${filtered.map(({ candidate, match, rating }) => this.renderUserCard(user, candidate, match, rating)).join("")}
           </div>`
      }
    `;

    // Bind Explore filter controls
    const searchInput = document.getElementById("explore-search");
    searchInput.addEventListener("input", e => {
      this.exploreFilters.query = e.target.value;
      this.renderExplore(container, user);
      const ref = document.getElementById("explore-search");
      if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
    });

    document.getElementById("explore-level").addEventListener("change", e => {
      this.exploreFilters.level = e.target.value;
      this.renderExplore(container, user);
    });
    document.getElementById("explore-mode").addEventListener("change", e => {
      this.exploreFilters.mode = e.target.value;
      this.renderExplore(container, user);
    });
    document.getElementById("explore-mutual-only").addEventListener("change", e => {
      this.exploreFilters.mutualOnly = e.target.checked;
      this.renderExplore(container, user);
    });
    container.querySelectorAll(".cat-pill").forEach(pill => {
      pill.addEventListener("click", () => {
        this.exploreFilters.category = pill.dataset.cat;
        this.renderExplore(container, user);
      });
    });
    const resetBtn = document.getElementById("reset-explore-filters");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.exploreFilters = { query: "", category: "All", level: "All", mode: "All", mutualOnly: false };
        this.renderExplore(container, user);
      });
    }

    this.bindUserActionButtons(container);
  },

  renderUserCard(currentUser, candidate, match, rating) {
    const activeReq = StorageService.getActiveRequestBetween(this.state, currentUser.id, candidate.id);
    return `
      <article class="user-card">
        <div class="user-card-top">
          <img src="${candidate.avatar}" alt="${this.escapeHtml(candidate.name)}" class="user-avatar" />
          <div class="user-meta">
            <div class="user-name-row">
              <h4>${this.escapeHtml(candidate.name)}</h4>
              ${candidate.isDemo ? `<span class="badge badge-demo">Demo</span>` : ""}
            </div>
            <div class="user-submeta">
              <span><i class="fa-solid fa-signal"></i> ${this.escapeHtml(candidate.experienceLevel)}</span>
              <span><i class="fa-solid fa-laptop"></i> ${this.escapeHtml(candidate.learningMode)}</span>
              ${rating.count > 0
                ? `<span class="rating-chip"><i class="fa-solid fa-star"></i> ${rating.average} (${rating.count})</span>`
                : `<span>New member</span>`
              }
            </div>
          </div>
          <span class="compat-pill ${match.score >= 80 ? "high" : ""}">${match.score}%</span>
        </div>

        <p class="user-bio">${this.escapeHtml(candidate.bio)}</p>

        <div>
          <div class="skill-group-label">Can Teach</div>
          <div class="tag-list">
            ${candidate.skillsTeach.map(s => `<span class="skill-tag teach">${this.escapeHtml(s)}</span>`).join("")}
          </div>
        </div>

        <div>
          <div class="skill-group-label">Wants to Learn</div>
          <div class="tag-list">
            ${candidate.skillsLearn.map(s => `<span class="skill-tag learn">${this.escapeHtml(s)}</span>`).join("")}
          </div>
        </div>

        <div class="user-card-actions">
          <button class="btn btn-outline btn-sm" data-view-profile="${candidate.id}">
            <i class="fa-regular fa-id-card"></i> View Profile
          </button>
          ${activeReq
            ? `<button class="btn btn-secondary btn-sm" data-go-requests="1">
                 <i class="fa-solid fa-check"></i> ${activeReq.status}
               </button>`
            : `<button class="btn btn-primary btn-sm" data-request-user="${candidate.id}">
                 <i class="fa-solid fa-paper-plane"></i> Request Exchange
               </button>`
          }
        </div>
      </article>
    `;
  },

  /* ==========================================================================
     3. SMART SKILL MATCHING & CIRCULAR EXCHANGE VIEW
     ========================================================================== */
  renderMatches(container, user) {
    const ranked = MatchingEngine.getRankedMatches(user, this.state.users);
    const mutualMatches = ranked.filter(m => m.isMutual);
    const partialMatches = ranked.filter(m => !m.isMutual && m.isOneWay);
    const cycles = MatchingEngine.findCircularExchanges(user, this.state.users);

    container.innerHTML = `
      <div class="algorithm-banner">
        <i class="fa-solid fa-gears"></i>
        <div>
          <h4 style="margin-bottom:4px;">Transparent Rule-Based Compatibility Engine</h4>
          <p style="font-size:0.86rem; color:var(--slate-700);">
            SkillBridge computes a <strong>0–100% compatibility score</strong> using deterministic rules:
            <strong>60 pts</strong> for reciprocal/one-way skill overlap, <strong>15 pts</strong> for experience level synergy,
            <strong>15 pts</strong> for learning mode alignment, and <strong>10 pts</strong> for schedule availability.
            <em>(No fake AI claims — pure verifiable matching logic!)</em>
          </p>
        </div>
      </div>

      <h3 style="margin-bottom:14px; display:flex; align-items:center; gap:8px;">
        <i class="fa-solid fa-arrows-rotate" style="color:var(--emerald-600);"></i>
        Mutual Two-Way Matches (${mutualMatches.length})
      </h3>
      ${mutualMatches.length === 0
        ? `<div class="card empty-state" style="margin-bottom:24px;">
             <i class="fa-solid fa-puzzle-piece"></i>
             <h4>No direct 2-way matches yet</h4>
             <p>Check the 3-Way Circular Exchanges below or add more skills to your profile!</p>
           </div>`
        : `<div class="cards-grid" style="margin-bottom:28px;">
             ${mutualMatches.map(m => this.renderSmartMatchCard(user, m)).join("")}
           </div>`
      }

      <h3 style="margin-bottom:14px; display:flex; align-items:center; gap:8px;">
        <i class="fa-solid fa-diagram-project" style="color:var(--purple-600);"></i>
        Circular 3-Way Skill Exchanges (${cycles.length})
      </h3>
      <p style="font-size:0.86rem; color:var(--slate-600); margin-bottom:14px;">
        Innovation Highlight: Even when two people don't have an exact 1-on-1 match, SkillBridge discovers 3-person learning loops where everyone teaches and everyone learns!
      </p>
      ${cycles.length === 0
        ? `<div class="card empty-state" style="margin-bottom:28px;">
             <p>No 3-way circular loops found for your current skill set yet.</p>
           </div>`
        : `<div class="cycle-grid" style="margin-bottom:28px;">
             ${cycles.map(c => this.renderCycleCard(user, c)).join("")}
           </div>`
      }

      <h3 style="margin-bottom:14px; display:flex; align-items:center; gap:8px;">
        <i class="fa-solid fa-lightbulb" style="color:var(--indigo-600);"></i>
        One-Way Mentors & Teaching Opportunities (${partialMatches.length})
      </h3>
      ${partialMatches.length === 0
        ? `<div class="card empty-state"><p>No additional one-way matches found.</p></div>`
        : `<div class="cards-grid">
             ${partialMatches.map(m => this.renderSmartMatchCard(user, m)).join("")}
           </div>`
      }
    `;

    this.bindUserActionButtons(container);
  },

  renderSmartMatchCard(currentUser, match) {
    const partner = match.user;
    const activeReq = StorageService.getActiveRequestBetween(this.state, currentUser.id, partner.id);
    const rating = StorageService.getUserRatingStats(this.state, partner.id);

    return `
      <div class="match-card ${match.isMutual ? "mutual" : ""}">
        <div class="user-card-top">
          <img src="${partner.avatar}" alt="${this.escapeHtml(partner.name)}" class="user-avatar" />
          <div class="user-meta">
            <div class="user-name-row">
              <h4>${this.escapeHtml(partner.name)}</h4>
              <span class="badge ${match.isMutual ? "badge-mutual" : "badge-partial"}">
                ${match.isMutual ? "Mutual Swap" : "One-Way"}
              </span>
            </div>
            <div class="user-submeta">
              <span>${this.escapeHtml(partner.experienceLevel)} · ${this.escapeHtml(partner.learningMode)}</span>
              ${rating.count > 0 ? `<span class="rating-chip"><i class="fa-solid fa-star"></i> ${rating.average}</span>` : ""}
            </div>
          </div>
          <span class="compat-pill ${match.score >= 80 ? "high" : ""}">${match.score}%</span>
        </div>

        <div class="match-reason-box">
          ${this.escapeHtml(match.explanation)}
        </div>

        <div class="score-breakdown">
          <div class="score-mini"><strong>${match.breakdown.skillScore}/60</strong>Skills</div>
          <div class="score-mini"><strong>${match.breakdown.experienceScore}/15</strong>Level</div>
          <div class="score-mini"><strong>${match.breakdown.modeScore}/15</strong>Mode</div>
          <div class="score-mini"><strong>${match.breakdown.availabilityScore}/10</strong>Schedule</div>
        </div>

        <div class="user-card-actions">
          <button class="btn btn-outline btn-sm" data-view-profile="${partner.id}">View Profile</button>
          ${activeReq
            ? `<button class="btn btn-secondary btn-sm" data-go-requests="1">${activeReq.status}</button>`
            : `<button class="btn btn-primary btn-sm" data-request-user="${partner.id}">Request Exchange</button>`
          }
        </div>
      </div>
    `;
  },

  renderCycleCard(currentUser, cycle) {
    const firstStep = cycle.steps[0];
    const thirdStep = cycle.steps[2];
    const activeReq = StorageService.getActiveRequestBetween(this.state, currentUser.id, firstStep.to.id);
    return `
      <div class="cycle-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span class="badge badge-completed"><i class="fa-solid fa-rotate"></i> 3-Person Learning Loop</span>
          <small style="color:var(--slate-500);">Everyone teaches & learns</small>
        </div>
        <div class="cycle-chain">
          ${cycle.steps.map(step => `
            <div class="cycle-node">
              <img src="${step.from.avatar}" alt="${this.escapeHtml(step.from.name)}" />
              <strong>${step.from.id === currentUser.id ? "You" : this.escapeHtml(step.from.name.split(" ")[0])}</strong>
              <small>Teaches ${this.escapeHtml(step.skill)}</small>
            </div>
            <i class="fa-solid fa-arrow-right cycle-arrow"></i>
          `).join("")}
          <div class="cycle-node" style="border-color:var(--indigo-400); background:var(--indigo-50);">
            <img src="${currentUser.avatar}" alt="You" />
            <strong>You Learn</strong>
            <small>${this.escapeHtml(thirdStep.skill)}</small>
          </div>
        </div>
        <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <span style="font-size:0.8rem; color:var(--slate-600);">
            Start by teaching <strong>${this.escapeHtml(firstStep.skill)}</strong> to <strong>${this.escapeHtml(firstStep.to.name)}</strong>.
          </span>
          ${activeReq
            ? `<button class="btn btn-secondary btn-sm" data-go-requests="1">Request ${activeReq.status}</button>`
            : `<button class="btn btn-primary btn-sm" data-request-user="${firstStep.to.id}">Connect with ${this.escapeHtml(firstStep.to.name.split(" ")[0])}</button>`
          }
        </div>
      </div>
    `;
  },

  /* ==========================================================================
     4. EXCHANGE REQUEST MANAGEMENT
     ========================================================================== */
  renderRequests(container, user) {
    const received = this.state.requests.filter(r => r.toId === user.id && r.status === "Pending");
    const sent = this.state.requests.filter(r => r.fromId === user.id && r.status === "Pending");
    const history = this.state.requests.filter(
      r => (r.fromId === user.id || r.toId === user.id) && r.status !== "Pending"
    );

    const activeList = this.requestsTab === "received"
      ? received
      : this.requestsTab === "sent"
        ? sent
        : history;

    container.innerHTML = `
      <div class="tabs-bar">
        <button class="tab-btn ${this.requestsTab === "received" ? "active" : ""}" data-req-tab="received">
          Received Pending (${received.length})
        </button>
        <button class="tab-btn ${this.requestsTab === "sent" ? "active" : ""}" data-req-tab="sent">
          Sent Pending (${sent.length})
        </button>
        <button class="tab-btn ${this.requestsTab === "history" ? "active" : ""}" data-req-tab="history">
          Accepted & History (${history.length})
        </button>
      </div>

      ${activeList.length === 0
        ? `<div class="card empty-state">
             <i class="fa-solid fa-inbox"></i>
             <h4>Nothing in this tab yet</h4>
             <p>Explore peers or check Smart Matches to send new skill exchange requests.</p>
             <button class="btn btn-primary" style="margin-top:14px;" id="req-empty-explore">Explore Skills</button>
           </div>`
        : `<div class="request-list">
             ${activeList.map(r => this.renderRequestCard(user, r)).join("")}
           </div>`
      }
    `;

    container.querySelectorAll("[data-req-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.requestsTab = btn.dataset.reqTab;
        this.renderRequests(container, user);
      });
    });

    const emptyBtn = document.getElementById("req-empty-explore");
    if (emptyBtn) emptyBtn.addEventListener("click", () => this.navigate("explore"));

    // Request action handlers
    container.querySelectorAll("[data-req-action]").forEach(btn => {
      btn.addEventListener("click", () => {
        const reqId = btn.dataset.reqId;
        const action = btn.dataset.reqAction;
        this.handleRequestAction(reqId, action);
      });
    });
  },

  renderRequestCard(user, req) {
    const isIncoming = req.toId === user.id;
    const otherId = isIncoming ? req.fromId : req.toId;
    const partner = this.state.users.find(u => u.id === otherId);
    if (!partner) return "";

    const alreadyReviewed = this.state.reviews.some(
      rev => rev.exchangeId === req.id && rev.reviewerId === user.id
    );

    return `
      <div class="request-item">
        <div class="request-left">
          <img src="${partner.avatar}" alt="${this.escapeHtml(partner.name)}" class="user-avatar" style="width:48px; height:48px;" />
          <div>
            <div class="user-name-row">
              <strong>${this.escapeHtml(partner.name)}</strong>
              <span class="badge badge-${req.status.toLowerCase()}">${req.status}</span>
              <small style="color:var(--slate-400);">${this.formatShortDate(req.createdAt)}</small>
            </div>
            <div style="font-size:0.84rem; color:var(--slate-600); margin-top:3px;">
              ${isIncoming
                ? `Offers <strong>${this.escapeHtml(req.teachSkill)}</strong> ↔ Wants <strong>${this.escapeHtml(req.learnSkill)}</strong>`
                : `You offer <strong>${this.escapeHtml(req.teachSkill)}</strong> ↔ Want <strong>${this.escapeHtml(req.learnSkill)}</strong>`
              }
            </div>
            <div class="request-message">"${this.escapeHtml(req.message)}"</div>
          </div>
        </div>

        <div class="request-actions">
          ${req.status === "Pending" && isIncoming ? `
            <button class="btn btn-success btn-sm" data-req-id="${req.id}" data-req-action="accept">
              <i class="fa-solid fa-check"></i> Accept
            </button>
            <button class="btn btn-danger btn-sm" data-req-id="${req.id}" data-req-action="reject">
              <i class="fa-solid fa-xmark"></i> Reject
            </button>
          ` : ""}

          ${req.status === "Pending" && !isIncoming ? `
            <button class="btn btn-danger btn-sm" data-req-id="${req.id}" data-req-action="cancel">
              <i class="fa-solid fa-ban"></i> Cancel Request
            </button>
          ` : ""}

          ${req.status === "Accepted" ? `
            <button class="btn btn-secondary btn-sm" data-req-id="${req.id}" data-req-action="chat">
              <i class="fa-solid fa-comments"></i> Chat
            </button>
            <button class="btn btn-outline btn-sm" data-req-id="${req.id}" data-req-action="schedule">
              <i class="fa-solid fa-calendar-plus"></i> Schedule
            </button>
            <button class="btn btn-primary btn-sm" data-req-id="${req.id}" data-req-action="complete">
              <i class="fa-solid fa-flag-checkered"></i> Mark Completed
            </button>
          ` : ""}

          ${req.status === "Completed" ? `
            <button class="btn btn-secondary btn-sm" data-req-id="${req.id}" data-req-action="chat">
              <i class="fa-solid fa-comments"></i> Chat History
            </button>
            ${alreadyReviewed
              ? `<span class="badge badge-verified"><i class="fa-solid fa-circle-check"></i> Review Submitted</span>`
              : `<button class="btn btn-primary btn-sm" data-req-id="${req.id}" data-req-action="review">
                   <i class="fa-solid fa-star"></i> Rate & Review
                 </button>`
            }
          ` : ""}
        </div>
      </div>
    `;
  },

  handleRequestAction(reqId, action) {
    const user = this.currentUser();
    const req = this.state.requests.find(r => r.id === reqId);
    if (!req) return;

    const partnerId = req.fromId === user.id ? req.toId : req.fromId;
    const partner = this.state.users.find(u => u.id === partnerId);

    if (action === "accept") {
      req.status = "Accepted";
      req.updatedAt = new Date().toISOString();
      StorageService.awardXpAndCheckBadges(this.state, user.id, 30);
      StorageService.pushNotification(
        this.state,
        partnerId,
        `${user.name} accepted your exchange request! You can now chat and schedule sessions.`,
        "messages"
      );
      this.toast(`Exchange accepted! Chat unlocked with ${partner ? partner.name : "partner"}.`, "success");
    } else if (action === "reject") {
      req.status = "Rejected";
      req.updatedAt = new Date().toISOString();
      this.toast("Request rejected.", "info");
    } else if (action === "cancel") {
      req.status = "Cancelled";
      req.updatedAt = new Date().toISOString();
      this.toast("Pending request cancelled.", "info");
    } else if (action === "chat") {
      this.activeChatRequestId = req.id;
      this.navigate("messages");
      return;
    } else if (action === "schedule") {
      this.openScheduleSessionModal(req.id);
      return;
    } else if (action === "complete") {
      req.status = "Completed";
      req.updatedAt = new Date().toISOString();
      // Update progress and XP for both users
      [req.fromId, req.toId].forEach(uid => {
        const u = this.state.users.find(x => x.id === uid);
        if (u) {
          u.hoursLearned = Number(((u.hoursLearned || 0) + 1.5).toFixed(1));
          u.hoursTaught = Number(((u.hoursTaught || 0) + 1.5).toFixed(1));
          u.skillsProgress = u.skillsProgress || {};
          u.skillsLearn.forEach(sk => {
            u.skillsProgress[sk] = Math.min(100, (u.skillsProgress[sk] || 20) + 20);
          });
          StorageService.awardXpAndCheckBadges(this.state, uid, 100);
        }
      });
      StorageService.pushNotification(
        this.state,
        partnerId,
        `Your exchange with ${user.name} is marked Completed! Leave a verified review.`,
        "requests"
      );
      StorageService.saveState(this.state);
      this.toast("Exchange completed! +100 XP earned. Share a verified review!", "success");
      this.syncUI();
      this.openReviewModal(req);
      return;
    } else if (action === "review") {
      this.openReviewModal(req);
      return;
    }

    StorageService.saveState(this.state);
    this.syncUI();
  },

  /* ==========================================================================
     5. CHAT & COMMUNICATION (SIMULATED LOCAL CHAT)
     ========================================================================== */
  renderMessages(container, user) {
    const unlockedExchanges = this.state.requests.filter(
      r => (r.fromId === user.id || r.toId === user.id) && (r.status === "Accepted" || r.status === "Completed")
    );

    if (unlockedExchanges.length === 0) {
      container.innerHTML = `
        <div class="prototype-notice" style="margin-bottom:18px;">
          <i class="fa-solid fa-circle-info"></i>
          <span><strong>Simulated Local Chat:</strong> Conversations are saved in your browser's LocalStorage for demonstration (no real-time multi-device server).</span>
        </div>
        <div class="card empty-state">
          <i class="fa-solid fa-comments"></i>
          <h4>No unlocked conversations yet</h4>
          <p>Accept an exchange request or wait for a peer to accept yours to start chatting.</p>
          <button class="btn btn-primary" style="margin-top:14px;" id="msg-empty-req">View Exchange Requests</button>
        </div>
      `;
      document.getElementById("msg-empty-req").addEventListener("click", () => this.navigate("requests"));
      return;
    }

    if (!this.activeChatRequestId || !unlockedExchanges.some(r => r.id === this.activeChatRequestId)) {
      this.activeChatRequestId = unlockedExchanges[0].id;
    }

    // Mark active conversation messages as read
    let readChanged = false;
    this.state.messages.forEach(m => {
      if (m.requestId === this.activeChatRequestId && m.receiverId === user.id && !m.read) {
        m.read = true;
        readChanged = true;
      }
    });
    if (readChanged) {
      StorageService.saveState(this.state);
      // Update unread badge without infinite recursion
      const unreadMsgs = this.state.messages.filter(m => m.receiverId === user.id && !m.read).length;
      const msgBadge = document.getElementById("nav-badge-messages");
      msgBadge.textContent = unreadMsgs;
      msgBadge.classList.toggle("hidden", unreadMsgs === 0);
    }

    const activeReq = unlockedExchanges.find(r => r.id === this.activeChatRequestId);
    const activePartnerId = activeReq.fromId === user.id ? activeReq.toId : activeReq.fromId;
    const activePartner = this.state.users.find(u => u.id === activePartnerId);
    const thread = this.state.messages
      .filter(m => m.requestId === this.activeChatRequestId)
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    container.innerHTML = `
      <div class="prototype-notice" style="margin-bottom:16px;">
        <i class="fa-solid fa-circle-info"></i>
        <span>
          <strong>Simulated Local Chat:</strong> Messages persist locally in <code>LocalStorage</code>.
          This demonstrates the messaging UX without a live multi-device WebSocket backend.
        </span>
      </div>

      <div class="chat-layout">
        <div class="chat-sidebar">
          <div class="chat-sidebar-header">Conversations (${unlockedExchanges.length})</div>
          <div class="convo-list">
            ${unlockedExchanges.map(req => {
              const pId = req.fromId === user.id ? req.toId : req.fromId;
              const partner = this.state.users.find(u => u.id === pId);
              const msgs = this.state.messages.filter(m => m.requestId === req.id);
              const lastMsg = msgs[msgs.length - 1];
              const unreadCount = msgs.filter(m => m.receiverId === user.id && !m.read).length;
              return `
                <button class="convo-item ${req.id === this.activeChatRequestId ? "active" : ""}" data-convo-req="${req.id}">
                  <img src="${partner.avatar}" alt="${this.escapeHtml(partner.name)}" />
                  <div class="convo-meta">
                    <div class="convo-top">
                      <span>${this.escapeHtml(partner.name)}</span>
                      ${unreadCount > 0 ? `<span class="unread-pill">${unreadCount}</span>` : ""}
                    </div>
                    <div class="convo-preview">
                      ${lastMsg ? this.escapeHtml(lastMsg.text) : `${this.escapeHtml(req.teachSkill)} ↔ ${this.escapeHtml(req.learnSkill)}`}
                    </div>
                  </div>
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <div class="chat-window">
          <div class="chat-header">
            <div style="display:flex; align-items:center; gap:12px;">
              <img src="${activePartner.avatar}" alt="${this.escapeHtml(activePartner.name)}" style="width:40px; height:40px; border-radius:50%;" />
              <div>
                <strong>${this.escapeHtml(activePartner.name)}</strong>
                <div style="font-size:0.76rem; color:var(--slate-500);">
                  ${this.escapeHtml(activeReq.teachSkill)} ↔ ${this.escapeHtml(activeReq.learnSkill)} · ${activeReq.status}
                </div>
              </div>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-outline btn-sm" id="chat-schedule-btn">
                <i class="fa-solid fa-calendar-plus"></i> Schedule
              </button>
              <button class="btn btn-outline btn-sm" data-view-profile="${activePartner.id}">
                Profile
              </button>
            </div>
          </div>

          <div class="chat-messages" id="chat-messages-scroll">
            ${thread.length === 0
              ? `<div class="empty-state"><i class="fa-regular fa-paper-plane"></i><p>Say hello and plan your first skill exchange session!</p></div>`
              : thread.map(m => `
                  <div class="msg-bubble ${m.senderId === user.id ? "me" : "them"}">
                    <div>${this.escapeHtml(m.text)}</div>
                    <span class="msg-time">${this.formatTime(m.timestamp)}</span>
                  </div>
                `).join("")
            }
          </div>

          <form class="chat-input-bar" id="chat-send-form">
            <input type="text" id="chat-message-input" placeholder="Write a message to ${this.escapeHtml(activePartner.name.split(" ")[0])}..." required />
            <button type="submit" class="btn btn-primary btn-sm">
              <i class="fa-solid fa-paper-plane"></i> Send
            </button>
          </form>
        </div>
      </div>
    `;

    // Scroll to bottom of chat
    const scrollEl = document.getElementById("chat-messages-scroll");
    if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;

    container.querySelectorAll("[data-convo-req]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.activeChatRequestId = btn.dataset.convoReq;
        this.renderMessages(container, user);
      });
    });

    document.getElementById("chat-schedule-btn").addEventListener("click", () => {
      this.openScheduleSessionModal(activeReq.id);
    });

    document.getElementById("chat-send-form").addEventListener("submit", e => {
      e.preventDefault();
      const input = document.getElementById("chat-message-input");
      const text = input.value.trim();
      if (!text) return;

      this.state.messages.push({
        id: "msg_" + Date.now(),
        requestId: activeReq.id,
        senderId: user.id,
        receiverId: activePartner.id,
        text,
        timestamp: new Date().toISOString(),
        read: false
      });
      StorageService.pushNotification(
        this.state,
        activePartner.id,
        `${user.name} sent you a message: "${text.slice(0, 40)}${text.length > 40 ? "..." : ""}"`,
        "messages"
      );
      StorageService.saveState(this.state);
      this.renderMessages(container, user);
    });

    this.bindUserActionButtons(container);
  },

  /* ==========================================================================
     6. MY LEARNING, ANALYTICS, SESSIONS & GAMIFICATION
     ========================================================================== */
  renderLearning(container, user) {
    const completedExchanges = this.state.requests.filter(
      r => (r.fromId === user.id || r.toId === user.id) && r.status === "Completed"
    ).length;
    const totalHours = Number(((user.hoursLearned || 0) + (user.hoursTaught || 0)).toFixed(1));
    const mySessions = this.state.sessions.filter(s => s.hostId === user.id || s.partnerId === user.id);
    const leaderboard = FeaturesHelper.getLeaderboard(this.state);

    container.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon indigo"><i class="fa-solid fa-book-open"></i></div>
          <div>
            <div class="stat-value">${user.skillsLearn.length}</div>
            <div class="stat-label">Skills Learning</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon purple"><i class="fa-solid fa-chalkboard-user"></i></div>
          <div>
            <div class="stat-value">${user.skillsTeach.length}</div>
            <div class="stat-label">Skills Teaching</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon emerald"><i class="fa-solid fa-handshake"></i></div>
          <div>
            <div class="stat-value">${completedExchanges}</div>
            <div class="stat-label">Completed Exchanges</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue"><i class="fa-solid fa-clock"></i></div>
          <div>
            <div class="stat-value">${totalHours}h</div>
            <div class="stat-label">Total Exchange Hours</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon amber"><i class="fa-solid fa-fire"></i></div>
          <div>
            <div class="stat-value">${user.streak || 0} days</div>
            <div class="stat-label">Learning Streak</div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-chart-column"></i> Weekly Learning & Teaching Activity</h3>
          </div>
          <div class="chart-box">
            <canvas id="weekly-activity-chart"></canvas>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-chart-pie"></i> Teaching vs Learning Balance</h3>
          </div>
          <div class="chart-box">
            <canvas id="teach-learn-chart"></canvas>
          </div>
        </div>
      </div>

      <div class="dashboard-grid" style="margin-bottom:22px;">
        <!-- Skill-wise Progress -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-bars-progress"></i> Skill-Wise Progress</h3>
          </div>
          <div style="display:grid; gap:14px;">
            ${[...user.skillsLearn, ...user.skillsTeach].map(skill => {
              const pct = (user.skillsProgress && user.skillsProgress[skill]) || 25;
              const isTeaching = user.skillsTeach.includes(skill);
              return `
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:0.86rem;">
                    <span><strong>${this.escapeHtml(skill)}</strong> <small style="color:var(--slate-500);">(${isTeaching ? "Teaching" : "Learning"})</small></span>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <strong>${pct}%</strong>
                      <button class="btn btn-outline btn-sm" style="padding:3px 8px; font-size:0.74rem;" data-bump-skill="${this.escapeHtml(skill)}">+10% Log</button>
                    </div>
                  </div>
                  <div class="progress-track light">
                    <div class="progress-fill indigo" style="width:${pct}%"></div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <!-- Active Learning Goals -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-bullseye"></i> Active Learning Goals</h3>
          </div>
          <form id="add-goal-form" style="display:flex; gap:8px; margin-bottom:14px;">
            <input type="text" id="new-goal-input" placeholder="Add a learning milestone..." style="flex:1; padding:9px 12px; border:1px solid var(--slate-200); border-radius:8px;" required />
            <button type="submit" class="btn btn-primary btn-sm">Add</button>
          </form>
          ${(user.goals || []).length === 0
            ? `<p style="font-size:0.85rem; color:var(--slate-500);">No active goals yet. Add one above!</p>`
            : `<div style="display:grid; gap:8px;">
                ${user.goals.map(g => `
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:9px 12px; border:1px solid var(--slate-200); border-radius:8px;">
                    <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:0.86rem; ${g.done ? "text-decoration:line-through; color:var(--slate-400);" : ""}">
                      <input type="checkbox" data-toggle-goal="${g.id}" ${g.done ? "checked" : ""} />
                      ${this.escapeHtml(g.text)}
                    </label>
                    <button class="icon-btn" style="width:28px; height:28px;" data-del-goal="${g.id}" title="Remove goal">
                      <i class="fa-solid fa-trash" style="font-size:0.75rem;"></i>
                    </button>
                  </div>
                `).join("")}
              </div>`
          }
        </div>
      </div>

      <!-- Session Scheduler -->
      <div class="card" style="margin-bottom:22px;">
        <div class="card-header">
          <h3 class="card-title"><i class="fa-solid fa-calendar-check"></i> Learning Session Scheduler</h3>
          <button class="btn btn-primary btn-sm" id="learning-schedule-btn">
            <i class="fa-solid fa-calendar-plus"></i> Schedule New Session
          </button>
        </div>
        ${mySessions.length === 0
          ? `<div class="empty-state" style="padding:20px;"><p>No sessions scheduled yet. Accept an exchange request and book your first session!</p></div>`
          : mySessions.map(s => this.renderSessionRow(user, s)).join("")
        }
      </div>

      <!-- Gamification: Badges & Leaderboard -->
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-award"></i> Achievement Badges</h3>
          </div>
          <div class="badges-grid">
            ${BADGE_DEFINITIONS.map(b => {
              const unlocked = (user.badges || []).includes(b.id);
              return `
                <div class="badge-card ${unlocked ? "" : "locked"}">
                  <div class="badge-icon"><i class="fa-solid ${b.icon}"></i></div>
                  <h4 style="font-size:0.86rem; margin-bottom:4px;">${this.escapeHtml(b.title)}</h4>
                  <p style="font-size:0.74rem; color:var(--slate-500);">${this.escapeHtml(b.desc)}</p>
                  <small style="display:block; margin-top:6px; font-weight:700; color:var(--indigo-600);">
                    ${unlocked ? "Unlocked" : "Locked"} · +${b.xp} XP
                  </small>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-ranking-star"></i> Community XP Leaderboard</h3>
          </div>
          <div>
            ${leaderboard.slice(0, 6).map((u, idx) => `
              <div class="leaderboard-row ${u.id === user.id ? "current" : ""}">
                <span class="rank-num ${idx === 0 ? "top1" : idx === 1 ? "top2" : idx === 2 ? "top3" : ""}">${idx + 1}</span>
                <img src="${u.avatar}" alt="${this.escapeHtml(u.name)}" style="width:34px; height:34px; border-radius:50%;" />
                <div style="flex:1;">
                  <div style="font-size:0.86rem; font-weight:700;">${this.escapeHtml(u.name)} ${u.id === user.id ? "(You)" : ""}</div>
                  <div style="font-size:0.74rem; color:var(--slate-500);">Lvl ${u.levelInfo.level} · ${u.completedExchanges} swaps</div>
                </div>
                <strong style="color:var(--indigo-600); font-size:0.86rem;">${u.xp} XP</strong>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    // Render Chart.js charts
    FeaturesHelper.renderLearningCharts(user);

    // Skill progress bump
    container.querySelectorAll("[data-bump-skill]").forEach(btn => {
      btn.addEventListener("click", () => {
        const sk = btn.dataset.bumpSkill;
        user.skillsProgress = user.skillsProgress || {};
        user.skillsProgress[sk] = Math.min(100, (user.skillsProgress[sk] || 20) + 10);
        StorageService.awardXpAndCheckBadges(this.state, user.id, 15);
        StorageService.saveState(this.state);
        this.toast(`Logged practice for ${sk}! +15 XP`, "success");
        this.syncUI();
      });
    });

    // Goals handlers
    document.getElementById("add-goal-form").addEventListener("submit", e => {
      e.preventDefault();
      const input = document.getElementById("new-goal-input");
      const text = input.value.trim();
      if (!text) return;
      user.goals = user.goals || [];
      user.goals.push({ id: "g_" + Date.now(), text, done: false });
      StorageService.saveState(this.state);
      this.renderLearning(container, user);
    });
    container.querySelectorAll("[data-toggle-goal]").forEach(cb => {
      cb.addEventListener("change", () => {
        const goal = (user.goals || []).find(g => g.id === cb.dataset.toggleGoal);
        if (goal) goal.done = cb.checked;
        if (cb.checked) StorageService.awardXpAndCheckBadges(this.state, user.id, 20);
        StorageService.saveState(this.state);
        this.syncUI();
      });
    });
    container.querySelectorAll("[data-del-goal]").forEach(btn => {
      btn.addEventListener("click", () => {
        user.goals = (user.goals || []).filter(g => g.id !== btn.dataset.delGoal);
        StorageService.saveState(this.state);
        this.renderLearning(container, user);
      });
    });

    document.getElementById("learning-schedule-btn").addEventListener("click", () => {
      this.openScheduleSessionModal();
    });
    this.bindSessionActionButtons(container);
  },

  renderSessionRow(user, session) {
    const partnerId = session.hostId === user.id ? session.partnerId : session.hostId;
    const partner = this.state.users.find(u => u.id === partnerId);
    return `
      <div class="session-item">
        <div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong>${this.escapeHtml(session.skillTopic)}</strong>
            <span class="badge ${session.status === "Completed" ? "badge-completed" : session.status === "Cancelled" ? "badge-cancelled" : "badge-accepted"}">
              ${session.status}
            </span>
          </div>
          <div style="font-size:0.8rem; color:var(--slate-500); margin-top:3px;">
            With <strong>${partner ? this.escapeHtml(partner.name) : "Peer"}</strong> · ${session.date} at ${session.time} · ${session.mode} (${session.durationHours}h)
          </div>
        </div>
        ${session.status === "Upcoming" ? `
          <div style="display:flex; gap:8px;">
            <button class="btn btn-success btn-sm" data-session-complete="${session.id}">
              <i class="fa-solid fa-check"></i> Complete
            </button>
            <button class="btn btn-danger btn-sm" data-session-cancel="${session.id}">Cancel</button>
          </div>
        ` : ""}
      </div>
    `;
  },

  bindSessionActionButtons(container) {
    const user = this.currentUser();
    container.querySelectorAll("[data-session-complete]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (FeaturesHelper.completeSession(this.state, btn.dataset.sessionComplete, user.id)) {
          StorageService.saveState(this.state);
          this.toast("Session completed! Progress, streak & +75 XP updated.", "success");
          this.syncUI();
        }
      });
    });
    container.querySelectorAll("[data-session-cancel]").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = this.state.sessions.find(x => x.id === btn.dataset.sessionCancel);
        if (s) s.status = "Cancelled";
        StorageService.saveState(this.state);
        this.toast("Session cancelled.", "info");
        this.syncUI();
      });
    });
  },

  /* ==========================================================================
     7. COMMUNITY DISCUSSION VIEW
     ========================================================================== */
  renderCommunity(container, user) {
    const posts = this.state.posts
      .filter(p => this.communityFilter === "All" || p.category === this.communityFilter)
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    container.innerHTML = `
      <div class="dashboard-grid" style="align-items:start;">
        <div>
          <div class="tabs-bar">
            ${["All", "Question", "Resource", "Tip"].map(cat => `
              <button class="tab-btn ${this.communityFilter === cat ? "active" : ""}" data-comm-cat="${cat}">
                ${cat === "All" ? "All Discussions" : cat + "s"}
              </button>
            `).join("")}
          </div>

          ${posts.length === 0
            ? `<div class="card empty-state"><p>No posts in this category yet.</p></div>`
            : posts.map(p => this.renderCommunityPost(user, p)).join("")
          }
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-pen-to-square"></i> Share with Community</h3>
          </div>
          <form id="new-post-form">
            <div class="form-group">
              <label for="post-category">Category</label>
              <select id="post-category">
                <option value="Question">Question</option>
                <option value="Resource">Learning Resource</option>
                <option value="Tip">Educational Tip</option>
              </select>
            </div>
            <div class="form-group">
              <label for="post-title">Title</label>
              <input type="text" id="post-title" placeholder="e.g., Great free Python practice exercises" required />
            </div>
            <div class="form-group">
              <label for="post-body">Details</label>
              <textarea id="post-body" rows="4" placeholder="Write your question, resource link, or learning tip..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-full">
              <i class="fa-solid fa-paper-plane"></i> Publish Post (+25 XP)
            </button>
          </form>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-comm-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        this.communityFilter = btn.dataset.commCat;
        this.renderCommunity(container, user);
      });
    });

    document.getElementById("new-post-form").addEventListener("submit", e => {
      e.preventDefault();
      this.state.posts.unshift({
        id: "post_" + Date.now(),
        authorId: user.id,
        category: document.getElementById("post-category").value,
        title: document.getElementById("post-title").value.trim(),
        body: document.getElementById("post-body").value.trim(),
        likes: [],
        createdAt: new Date().toISOString().slice(0, 10),
        comments: []
      });
      StorageService.awardXpAndCheckBadges(this.state, user.id, 25);
      StorageService.saveState(this.state);
      this.toast("Post published! +25 XP earned.", "success");
      this.syncUI();
    });

    container.querySelectorAll("[data-like-post]").forEach(btn => {
      btn.addEventListener("click", () => {
        const post = this.state.posts.find(p => p.id === btn.dataset.likePost);
        if (!post) return;
        post.likes = post.likes || [];
        if (post.likes.includes(user.id)) {
          post.likes = post.likes.filter(id => id !== user.id);
        } else {
          post.likes.push(user.id);
        }
        StorageService.saveState(this.state);
        this.renderCommunity(container, user);
      });
    });

    container.querySelectorAll("[data-comment-form]").forEach(form => {
      form.addEventListener("submit", e => {
        e.preventDefault();
        const post = this.state.posts.find(p => p.id === form.dataset.commentForm);
        const input = form.querySelector("input");
        const text = input.value.trim();
        if (!post || !text) return;
        post.comments.push({
          id: "c_" + Date.now(),
          authorId: user.id,
          text,
          createdAt: new Date().toISOString().slice(0, 10)
        });
        StorageService.awardXpAndCheckBadges(this.state, user.id, 10);
        StorageService.saveState(this.state);
        this.toast("Comment added! +10 XP", "success");
        this.syncUI();
      });
    });
  },

  renderCommunityPost(user, post) {
    const author = this.state.users.find(u => u.id === post.authorId);
    const liked = (post.likes || []).includes(user.id);
    return `
      <article class="community-post">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <img src="${author ? author.avatar : AVATAR_PRESETS[0].url}" alt="" style="width:36px; height:36px; border-radius:50%;" />
            <div>
              <strong style="font-size:0.9rem;">${author ? this.escapeHtml(author.name) : "Member"}</strong>
              <div style="font-size:0.75rem; color:var(--slate-400);">${post.createdAt}</div>
            </div>
          </div>
          <span class="badge badge-completed">${this.escapeHtml(post.category)}</span>
        </div>

        <h4 style="margin-bottom:6px;">${this.escapeHtml(post.title)}</h4>
        <p style="font-size:0.9rem; color:var(--slate-700); margin-bottom:12px;">${this.escapeHtml(post.body)}</p>

        <div style="display:flex; gap:10px; align-items:center;">
          <button class="btn ${liked ? "btn-secondary" : "btn-outline"} btn-sm" data-like-post="${post.id}">
            <i class="fa-solid fa-thumbs-up"></i> Helpful (${(post.likes || []).length})
          </button>
          <span style="font-size:0.8rem; color:var(--slate-500);">
            <i class="fa-regular fa-comment"></i> ${post.comments.length} comment${post.comments.length === 1 ? "" : "s"}
          </span>
        </div>

        <div class="comment-box">
          ${post.comments.map(c => {
            const cAuthor = this.state.users.find(u => u.id === c.authorId);
            return `
              <div class="comment-item">
                <strong>${cAuthor ? this.escapeHtml(cAuthor.name) : "Member"}:</strong>
                ${this.escapeHtml(c.text)}
              </div>
            `;
          }).join("")}
          <form data-comment-form="${post.id}" style="display:flex; gap:8px; margin-top:4px;">
            <input type="text" placeholder="Write a helpful comment..." style="flex:1; padding:7px 11px; border:1px solid var(--slate-200); border-radius:8px; font-size:0.84rem;" required />
            <button type="submit" class="btn btn-secondary btn-sm">Reply</button>
          </form>
        </div>
      </article>
    `;
  },

  /* ==========================================================================
     8. MY PROFILE & EDITING VIEW
     ========================================================================== */
  renderProfile(container, user) {
    const rating = StorageService.getUserRatingStats(this.state, user.id);
    const levelInfo = FeaturesHelper.getUserLevelInfo(user.xp || 0);
    let editAvatar = user.avatar;

    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-user-pen"></i> Edit Profile & Skills</h3>
          </div>
          <form id="edit-profile-form">
            <div class="form-row">
              <div class="form-group">
                <label for="prof-name">Full Name</label>
                <input type="text" id="prof-name" value="${this.escapeHtml(user.name)}" required />
              </div>
              <div class="form-group">
                <label for="prof-location">Location</label>
                <input type="text" id="prof-location" value="${this.escapeHtml(user.location || "")}" placeholder="City, Country" />
              </div>
            </div>

            <div class="form-group">
              <label>Profile Avatar</label>
              <div id="prof-avatar-picker" class="avatar-picker"></div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="prof-teach">Skills You Can Teach <small>(comma-separated)</small></label>
                <input type="text" id="prof-teach" value="${this.escapeHtml(user.skillsTeach.join(", "))}" required />
              </div>
              <div class="form-group">
                <label for="prof-learn">Skills You Want to Learn <small>(comma-separated)</small></label>
                <input type="text" id="prof-learn" value="${this.escapeHtml(user.skillsLearn.join(", "))}" required />
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="prof-level">Experience Level</label>
                <select id="prof-level">
                  <option value="Beginner" ${user.experienceLevel === "Beginner" ? "selected" : ""}>Beginner</option>
                  <option value="Intermediate" ${user.experienceLevel === "Intermediate" ? "selected" : ""}>Intermediate</option>
                  <option value="Advanced" ${user.experienceLevel === "Advanced" ? "selected" : ""}>Advanced</option>
                </select>
              </div>
              <div class="form-group">
                <label for="prof-mode">Preferred Learning Mode</label>
                <select id="prof-mode">
                  <option value="Online" ${user.learningMode === "Online" ? "selected" : ""}>Online</option>
                  <option value="In-Person" ${user.learningMode === "In-Person" ? "selected" : ""}>In-Person</option>
                  <option value="Hybrid" ${user.learningMode === "Hybrid" ? "selected" : ""}>Hybrid</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="prof-avail">Availability Preference</label>
              <select id="prof-avail">
                <option value="Weekdays" ${user.availability === "Weekdays" ? "selected" : ""}>Weekdays</option>
                <option value="Weekends" ${user.availability === "Weekends" ? "selected" : ""}>Weekends</option>
                <option value="Flexible" ${user.availability === "Flexible" ? "selected" : ""}>Flexible</option>
              </select>
            </div>

            <div class="form-group">
              <label for="prof-bio">Short Biography</label>
              <textarea id="prof-bio" rows="3" required>${this.escapeHtml(user.bio)}</textarea>
            </div>

            <button type="submit" class="btn btn-primary">
              <i class="fa-solid fa-floppy-disk"></i> Save Profile Changes
            </button>
          </form>
        </div>

        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="card">
            <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
              <img src="${user.avatar}" alt="${this.escapeHtml(user.name)}" class="user-avatar" style="width:68px; height:68px;" />
              <div>
                <h3>${this.escapeHtml(user.name)}</h3>
                <p style="font-size:0.84rem; color:var(--slate-500);">
                  Lvl ${levelInfo.level} · ${levelInfo.title} · ${user.xp || 0} XP
                </p>
                <div class="rating-chip" style="margin-top:4px;">
                  <i class="fa-solid fa-star"></i>
                  ${rating.count > 0 ? `${rating.average} / 5 (${rating.count} verified reviews)` : "No reviews yet"}
                </div>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; text-align:center;">
              <div style="background:var(--slate-50); padding:12px; border-radius:10px;">
                <strong style="font-size:1.2rem;">${user.hoursLearned || 0}h</strong>
                <div style="font-size:0.78rem; color:var(--slate-500);">Hours Learned</div>
              </div>
              <div style="background:var(--slate-50); padding:12px; border-radius:10px;">
                <strong style="font-size:1.2rem;">${user.hoursTaught || 0}h</strong>
                <div style="font-size:0.78rem; color:var(--slate-500);">Hours Taught</div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i class="fa-solid fa-star"></i> Reviews Received</h3>
            </div>
            ${rating.reviews.length === 0
              ? `<p style="font-size:0.86rem; color:var(--slate-500);">Complete skill exchanges to receive verified reviews from partners.</p>`
              : rating.reviews.map(rev => this.renderReviewItem(rev)).join("")
            }
          </div>
        </div>
      </div>
    `;

    this.renderAvatarPicker("prof-avatar-picker", editAvatar, url => {
      editAvatar = url;
    });

    document.getElementById("edit-profile-form").addEventListener("submit", e => {
      e.preventDefault();
      const teach = parseSkillList(document.getElementById("prof-teach").value);
      const learn = parseSkillList(document.getElementById("prof-learn").value);
      if (teach.length === 0 || learn.length === 0) {
        return this.toast("Please specify at least one skill to teach and one to learn.", "error");
      }

      user.name = document.getElementById("prof-name").value.trim();
      user.location = document.getElementById("prof-location").value.trim();
      user.avatar = editAvatar;
      user.skillsTeach = teach;
      user.skillsLearn = learn;
      user.experienceLevel = document.getElementById("prof-level").value;
      user.learningMode = document.getElementById("prof-mode").value;
      user.availability = document.getElementById("prof-avail").value;
      user.bio = document.getElementById("prof-bio").value.trim();

      user.skillsProgress = user.skillsProgress || {};
      learn.forEach(sk => {
        if (!user.skillsProgress[sk]) user.skillsProgress[sk] = 15;
      });

      StorageService.saveState(this.state);
      this.toast("Profile & skills updated! Smart Matches recalculated.", "success");
      this.syncUI();
    });
  },

  /* ==========================================================================
     9. SETTINGS, DEMO SWITCHER & DATA MANAGEMENT VIEW
     ========================================================================== */
  renderSettings(container, user) {
    const demos = this.state.users.filter(u => u.isDemo);
    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-database"></i> LocalStorage & Demo Data Controls</h3>
          </div>
          <p style="font-size:0.9rem; color:var(--slate-600); margin-bottom:14px;">
            All SkillBridge profiles, exchange requests, simulated chat messages, sessions, reviews, and XP are persisted locally in your browser's <code>LocalStorage</code>.
          </p>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-bottom:18px; text-align:center;">
            <div style="background:var(--slate-50); padding:12px; border-radius:10px;">
              <strong>${this.state.users.length}</strong><div style="font-size:0.76rem; color:var(--slate-500);">Users</div>
            </div>
            <div style="background:var(--slate-50); padding:12px; border-radius:10px;">
              <strong>${this.state.requests.length}</strong><div style="font-size:0.76rem; color:var(--slate-500);">Requests</div>
            </div>
            <div style="background:var(--slate-50); padding:12px; border-radius:10px;">
              <strong>${this.state.messages.length}</strong><div style="font-size:0.76rem; color:var(--slate-500);">Messages</div>
            </div>
          </div>

          <button class="btn btn-danger" id="reset-demo-btn">
            <i class="fa-solid fa-rotate-left"></i> Reset All Demo Data
          </button>

          <hr style="border:none; border-top:1px solid var(--slate-200); margin:20px 0;" />

          <h4 style="margin-bottom:8px;">Prototype & Architecture Transparency</h4>
          <ul style="font-size:0.86rem; color:var(--slate-600); padding-left:18px; display:grid; gap:6px;">
            <li><strong>Simulated Auth:</strong> Login/registration uses LocalStorage and is not secure production authentication.</li>
            <li><strong>Simulated Chat:</strong> Messaging persists locally on this device rather than via a real-time cloud socket.</li>
            <li><strong>Rule-Based Matching:</strong> Compatibility percentages are calculated deterministically in <code>js/matching.js</code>.</li>
            <li><strong>Firebase-Ready Structure:</strong> All persistence is isolated inside <code>StorageService</code> (<code>js/storage.js</code>) for easy migration to Firebase Auth + Firestore.</li>
          </ul>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i class="fa-solid fa-users-gear"></i> Switch Demo Persona</h3>
          </div>
          <p style="font-size:0.86rem; color:var(--slate-600); margin-bottom:14px;">
            Test reciprocal matching, incoming requests, and chat from different perspectives during your demo:
          </p>
          <div style="display:grid; gap:10px;">
            ${demos.map(d => `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border:1px solid var(--slate-200); border-radius:10px;">
                <div style="display:flex; align-items:center; gap:10px;">
                  <img src="${d.avatar}" alt="${this.escapeHtml(d.name)}" style="width:36px; height:36px; border-radius:50%;" />
                  <div>
                    <strong style="font-size:0.88rem;">${this.escapeHtml(d.name)}</strong>
                    <div style="font-size:0.75rem; color:var(--slate-500);">
                      Teaches: ${this.escapeHtml(d.skillsTeach.join(", "))} · Wants: ${this.escapeHtml(d.skillsLearn.join(", "))}
                    </div>
                  </div>
                </div>
                ${d.id === user.id
                  ? `<span class="badge badge-accepted">Active</span>`
                  : `<button class="btn btn-outline btn-sm" data-switch-demo="${d.id}">Switch</button>`
                }
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    document.getElementById("reset-demo-btn").addEventListener("click", () => {
      this.openModal("Reset Demo Data?", `
        <p style="color:var(--slate-600); margin-bottom:18px;">
          This will restore the original preloaded demo users, sample requests, chats, sessions, and reviews. Any custom registrations or edits will be cleared.
        </p>
        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button class="btn btn-outline" id="cancel-reset-btn">Cancel</button>
          <button class="btn btn-danger" id="confirm-reset-btn">Yes, Reset Data</button>
        </div>
      `);
      document.getElementById("cancel-reset-btn").addEventListener("click", () => this.closeModal());
      document.getElementById("confirm-reset-btn").addEventListener("click", () => {
        this.state = StorageService.resetDemoData(true);
        this.closeModal();
        this.toast("Demo data restored to initial state!", "success");
        this.syncUI();
      });
    });

    container.querySelectorAll("[data-switch-demo]").forEach(btn => {
      btn.addEventListener("click", () => {
        const res = StorageService.loginAsDemo(btn.dataset.switchDemo);
        if (res.ok) {
          this.state = res.state;
          this.activeChatRequestId = null;
          this.toast(`Switched to demo user ${res.user.name}`, "info");
          this.navigate("dashboard");
        }
      });
    });
  },

  /* ==========================================================================
     MODALS: VIEW PROFILE, REQUEST EXCHANGE, SCHEDULE SESSION, RATE & REVIEW
     ========================================================================== */
  bindUserActionButtons(container) {
    container.querySelectorAll("[data-view-profile]").forEach(btn => {
      btn.addEventListener("click", () => this.openProfileModal(btn.dataset.viewProfile));
    });
    container.querySelectorAll("[data-request-user]").forEach(btn => {
      btn.addEventListener("click", () => this.openRequestModal(btn.dataset.requestUser));
    });
    container.querySelectorAll("[data-go-requests]").forEach(btn => {
      btn.addEventListener("click", () => this.navigate("requests"));
    });
  },

  openProfileModal(userId) {
    const me = this.currentUser();
    const target = this.state.users.find(u => u.id === userId);
    if (!target) return;

    const match = MatchingEngine.calculateMatch(me, target);
    const rating = StorageService.getUserRatingStats(this.state, target.id);
    const activeReq = StorageService.getActiveRequestBetween(this.state, me.id, target.id);

    this.openModal(`${target.name}'s Profile`, `
      <div style="display:flex; align-items:center; gap:14px; margin-bottom:16px;">
        <img src="${target.avatar}" alt="${this.escapeHtml(target.name)}" class="user-avatar" style="width:64px; height:64px;" />
        <div>
          <div class="user-name-row">
            <h3>${this.escapeHtml(target.name)}</h3>
            ${target.isDemo ? `<span class="badge badge-demo">Demo Profile</span>` : ""}
          </div>
          <div class="user-submeta">
            <span>${this.escapeHtml(target.location || "Remote")}</span>
            <span>· ${this.escapeHtml(target.experienceLevel)}</span>
            <span>· ${this.escapeHtml(target.learningMode)}</span>
          </div>
          <div style="margin-top:5px; display:flex; gap:10px; align-items:center;">
            <span class="compat-pill ${match.score >= 80 ? "high" : ""}">${match.score}% Compatible</span>
            ${rating.count > 0 ? `<span class="rating-chip"><i class="fa-solid fa-star"></i> ${rating.average} (${rating.count} reviews)</span>` : ""}
          </div>
        </div>
      </div>

      <p style="font-size:0.9rem; color:var(--slate-700); margin-bottom:14px;">${this.escapeHtml(target.bio)}</p>

      <div class="match-reason-box" style="margin-bottom:14px;">
        <strong>Compatibility Insight:</strong> ${this.escapeHtml(match.explanation)}
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:16px;">
        <div>
          <div class="skill-group-label">Teaches</div>
          <div class="tag-list">${target.skillsTeach.map(s => `<span class="skill-tag teach">${this.escapeHtml(s)}</span>`).join("")}</div>
        </div>
        <div>
          <div class="skill-group-label">Wants to Learn</div>
          <div class="tag-list">${target.skillsLearn.map(s => `<span class="skill-tag learn">${this.escapeHtml(s)}</span>`).join("")}</div>
        </div>
      </div>

      <h4 style="margin-bottom:8px;">Verified Reviews (${rating.reviews.length})</h4>
      ${rating.reviews.length === 0
        ? `<p style="font-size:0.84rem; color:var(--slate-500); margin-bottom:16px;">No reviews yet.</p>`
        : `<div style="display:grid; gap:8px; margin-bottom:16px;">
             ${rating.reviews.map(rev => this.renderReviewItem(rev)).join("")}
           </div>`
      }

      <div style="display:flex; justify-content:flex-end; gap:10px;">
        <button class="btn btn-outline" id="modal-cancel-profile">Close</button>
        ${activeReq
          ? `<button class="btn btn-secondary" id="modal-go-req">Request ${activeReq.status}</button>`
          : `<button class="btn btn-primary" id="modal-send-req">Request Skill Exchange</button>`
        }
      </div>
    `);

    document.getElementById("modal-cancel-profile").addEventListener("click", () => this.closeModal());
    const goReq = document.getElementById("modal-go-req");
    if (goReq) goReq.addEventListener("click", () => { this.closeModal(); this.navigate("requests"); });
    const sendReq = document.getElementById("modal-send-req");
    if (sendReq) sendReq.addEventListener("click", () => this.openRequestModal(target.id));
  },

  openRequestModal(targetUserId) {
    const me = this.currentUser();
    const target = this.state.users.find(u => u.id === targetUserId);
    if (!target) return;

    const existing = StorageService.getActiveRequestBetween(this.state, me.id, target.id);
    if (existing) {
      this.toast(`An active (${existing.status}) request already exists with ${target.name}.`, "info");
      return;
    }

    const match = MatchingEngine.calculateMatch(me, target);
    const defaultTeach = match.iTeachThem[0] || me.skillsTeach[0];
    const defaultLearn = match.theyTeachMe[0] || target.skillsTeach[0];

    this.openModal(`Request Exchange with ${target.name}`, `
      <form id="send-request-form">
        <div class="form-row">
          <div class="form-group">
            <label for="req-teach-select">Skill You Will Teach</label>
            <select id="req-teach-select">
              ${me.skillsTeach.map(s => `<option value="${this.escapeHtml(s)}" ${s === defaultTeach ? "selected" : ""}>${this.escapeHtml(s)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="req-learn-select">Skill You Want to Learn</label>
            <select id="req-learn-select">
              ${target.skillsTeach.map(s => `<option value="${this.escapeHtml(s)}" ${s === defaultLearn ? "selected" : ""}>${this.escapeHtml(s)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label for="req-message-input">Personal Message</label>
          <textarea id="req-message-input" rows="3" required>Hi ${this.escapeHtml(target.name.split(" ")[0])}! I'd love to teach you ${this.escapeHtml(defaultTeach)} in exchange for learning ${this.escapeHtml(defaultLearn)}. Let's connect!</textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn btn-outline" id="cancel-req-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-paper-plane"></i> Send Request
          </button>
        </div>
      </form>
    `);

    document.getElementById("cancel-req-modal").addEventListener("click", () => this.closeModal());
    document.getElementById("send-request-form").addEventListener("submit", e => {
      e.preventDefault();
      // Double-check duplicate protection
      if (StorageService.getActiveRequestBetween(this.state, me.id, target.id)) {
        this.toast("Duplicate request prevented: an active request already exists.", "error");
        this.closeModal();
        return;
      }

      const teachSkill = document.getElementById("req-teach-select").value;
      const learnSkill = document.getElementById("req-learn-select").value;
      const message = document.getElementById("req-message-input").value.trim();

      this.state.requests.unshift({
        id: "req_" + Date.now(),
        fromId: me.id,
        toId: target.id,
        teachSkill,
        learnSkill,
        message,
        status: "Pending",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      StorageService.pushNotification(
        this.state,
        target.id,
        `${me.name} sent you an exchange request: ${teachSkill} ↔ ${learnSkill}.`,
        "requests"
      );
      StorageService.awardXpAndCheckBadges(this.state, me.id, 15);
      StorageService.saveState(this.state);

      this.closeModal();
      this.toast(`Exchange request sent to ${target.name}! (+15 XP)`, "success");
      this.syncUI();
    });
  },

  openScheduleSessionModal(preselectedReqId = null) {
    const me = this.currentUser();
    const accepted = this.state.requests.filter(
      r => (r.fromId === me.id || r.toId === me.id) && r.status === "Accepted"
    );

    if (accepted.length === 0) {
      this.openModal("Schedule Learning Session", `
        <div class="empty-state" style="padding:18px;">
          <i class="fa-solid fa-calendar-xmark"></i>
          <h4>No accepted exchanges yet</h4>
          <p>Accept an exchange request first, then you can schedule online or in-person sessions with your partner.</p>
          <button class="btn btn-primary" style="margin-top:14px;" id="sched-go-req">Go to Exchange Requests</button>
        </div>
      `);
      document.getElementById("sched-go-req").addEventListener("click", () => {
        this.closeModal();
        this.navigate("requests");
      });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    this.openModal("Schedule Learning Session", `
      <form id="schedule-session-form">
        <div class="form-group">
          <label for="sched-req-select">Exchange Partner</label>
          <select id="sched-req-select">
            ${accepted.map(r => {
              const pId = r.fromId === me.id ? r.toId : r.fromId;
              const p = this.state.users.find(u => u.id === pId);
              return `<option value="${r.id}" ${r.id === preselectedReqId ? "selected" : ""}>${this.escapeHtml(p.name)} (${this.escapeHtml(r.teachSkill)} ↔ ${this.escapeHtml(r.learnSkill)})</option>`;
            }).join("")}
          </select>
        </div>

        <div class="form-group">
          <label for="sched-topic">Session Topic</label>
          <input type="text" id="sched-topic" placeholder="e.g., Python Functions & Portfolio Critique" required />
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="sched-date">Date</label>
            <input type="date" id="sched-date" min="${today}" value="${today}" required />
          </div>
          <div class="form-group">
            <label for="sched-time">Time</label>
            <input type="time" id="sched-time" value="17:00" required />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="sched-mode">Learning Mode</label>
            <select id="sched-mode">
              <option value="Online">Online (Video Call)</option>
              <option value="In-Person">Offline / In-Person</option>
            </select>
          </div>
          <div class="form-group">
            <label for="sched-duration">Duration (hours)</label>
            <select id="sched-duration">
              <option value="1">1 Hour</option>
              <option value="1.5" selected>1.5 Hours</option>
              <option value="2">2 Hours</option>
            </select>
          </div>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn btn-outline" id="cancel-sched-modal">Cancel</button>
          <button type="submit" class="btn btn-primary">
            <i class="fa-solid fa-calendar-check"></i> Confirm Session
          </button>
        </div>
      </form>
    `);

    document.getElementById("cancel-sched-modal").addEventListener("click", () => this.closeModal());
    document.getElementById("schedule-session-form").addEventListener("submit", e => {
      e.preventDefault();
      const reqId = document.getElementById("sched-req-select").value;
      const req = accepted.find(r => r.id === reqId);
      const partnerId = req.fromId === me.id ? req.toId : req.fromId;
      const topic = document.getElementById("sched-topic").value.trim();

      this.state.sessions.unshift({
        id: "ses_" + Date.now(),
        requestId: req.id,
        hostId: me.id,
        partnerId,
        skillTopic: topic,
        date: document.getElementById("sched-date").value,
        time: document.getElementById("sched-time").value,
        mode: document.getElementById("sched-mode").value,
        durationHours: Number(document.getElementById("sched-duration").value),
        status: "Upcoming"
      });

      StorageService.pushNotification(
        this.state,
        partnerId,
        `${me.name} scheduled a session: "${topic}" on ${document.getElementById("sched-date").value}.`,
        "learning"
      );
      StorageService.saveState(this.state);
      this.closeModal();
      this.toast("Learning session scheduled!", "success");
      this.syncUI();
    });
  },

  openReviewModal(req) {
    const me = this.currentUser();
    if (!req || req.status !== "Completed") {
      this.toast("Reviews are only allowed for completed exchanges.", "error");
      return;
    }

    const partnerId = req.fromId === me.id ? req.toId : req.fromId;
    const partner = this.state.users.find(u => u.id === partnerId);
    let selectedStars = 5;

    this.openModal(`Rate & Review ${partner ? partner.name : "Partner"}`, `
      <form id="submit-review-form">
        <div class="badge badge-verified" style="margin-bottom:12px;">
          <i class="fa-solid fa-shield-check"></i> Verified Completed Exchange
        </div>
        <p style="font-size:0.86rem; color:var(--slate-600); margin-bottom:10px;">
          Exchange: <strong>${this.escapeHtml(req.teachSkill)} ↔ ${this.escapeHtml(req.learnSkill)}</strong>
        </p>

        <label style="font-size:0.84rem; font-weight:600;">Star Rating</label>
        <div class="star-picker" id="star-picker">
          ${[1, 2, 3, 4, 5].map(n => `
            <button type="button" class="active" data-star="${n}" aria-label="${n} stars">
              <i class="fa-solid fa-star"></i>
            </button>
          `).join("")}
        </div>

        <div class="form-group">
          <label for="review-comment">Your Feedback</label>
          <textarea id="review-comment" rows="3" placeholder="Share what you learned and how helpful your partner was..." required></textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:10px;">
          <button type="button" class="btn btn-outline" id="cancel-rev-modal">Skip for now</button>
          <button type="submit" class="btn btn-primary">Submit Verified Review</button>
        </div>
      </form>
    `);

    const stars = document.querySelectorAll("#star-picker button");
    stars.forEach(btn => {
      btn.addEventListener("click", () => {
        selectedStars = Number(btn.dataset.star);
        stars.forEach(s => s.classList.toggle("active", Number(s.dataset.star) <= selectedStars));
      });
    });

    document.getElementById("cancel-rev-modal").addEventListener("click", () => this.closeModal());
    document.getElementById("submit-review-form").addEventListener("submit", e => {
      e.preventDefault();
      this.state.reviews.unshift({
        id: "rev_" + Date.now(),
        exchangeId: req.id,
        reviewerId: me.id,
        targetUserId: partnerId,
        rating: selectedStars,
        comment: document.getElementById("review-comment").value.trim(),
        verified: true,
        createdAt: new Date().toISOString().slice(0, 10)
      });
      StorageService.awardXpAndCheckBadges(this.state, me.id, 30);
      StorageService.awardXpAndCheckBadges(this.state, partnerId, 30);
      StorageService.pushNotification(
        this.state,
        partnerId,
        `${me.name} left you a ${selectedStars}-star verified review!`,
        "profile"
      );
      StorageService.saveState(this.state);
      this.closeModal();
      this.toast("Verified review submitted! +30 XP", "success");
      this.syncUI();
    });
  },

  renderReviewItem(rev) {
    const reviewer = this.state.users.find(u => u.id === rev.reviewerId);
    return `
      <div style="padding:10px 12px; border:1px solid var(--slate-200); border-radius:10px; background:var(--slate-50);">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
          <strong style="font-size:0.84rem;">${reviewer ? this.escapeHtml(reviewer.name) : "Peer"}</strong>
          <div style="display:flex; align-items:center; gap:8px;">
            ${rev.verified ? `<span class="badge badge-verified"><i class="fa-solid fa-check"></i> Verified Exchange</span>` : ""}
            <span class="rating-chip">${"★".repeat(rev.rating)}</span>
          </div>
        </div>
        <p style="font-size:0.84rem; color:var(--slate-700);">${this.escapeHtml(rev.comment)}</p>
        <small style="color:var(--slate-400);">${rev.createdAt}</small>
      </div>
    `;
  },

  /* ==========================================================================
     UI UTILITIES: MODAL, TOASTS, ESCAPING, DATE FORMATTING
     ========================================================================== */
  openModal(title, htmlContent) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = htmlContent;
    document.getElementById("modal-overlay").classList.remove("hidden");
  },

  closeModal() {
    document.getElementById("modal-overlay").classList.add("hidden");
  },

  toast(message, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    const icon = type === "success" ? "fa-circle-check" : type === "error" ? "fa-circle-exclamation" : "fa-circle-info";
    el.innerHTML = `<i class="fa-solid ${icon}"></i><span>${this.escapeHtml(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateX(20px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 3400);
  },

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  formatShortDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return iso;
    }
  },

  formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  }
};

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
