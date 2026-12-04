/**
 * ============================================================================
 * SKILLBRIDGE — LOCALSTORAGE PERSISTENCE & DATA ACCESS LAYER
 * ============================================================================
 * Designed as an abstraction layer ("StorageService").
 * Currently persists everything in browser LocalStorage.
 *
 * FIREBASE MIGRATION READY:
 * To connect Firebase later, replace the methods inside StorageService with
 * Firebase Auth (signIn/register/logout) and Cloud Firestore queries
 * (collection('users'), collection('requests'), collection('messages'), etc.)
 * without changing the UI rendering code in app.js!
 */

const STORAGE_KEY = "skillbridge_app_state_v1";

const StorageService = {
  /**
   * Loads the entire application state from LocalStorage.
   * Seeds initial demo data if storage is empty or corrupted.
   */
  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = getInitialDemoData();
        this.saveState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.users)) {
        const seed = getInitialDemoData();
        this.saveState(seed);
        return seed;
      }
      return parsed;
    } catch (err) {
      console.error("Failed to read LocalStorage, restoring demo state:", err);
      const seed = getInitialDemoData();
      this.saveState(seed);
      return seed;
    }
  },

  /**
   * Saves state safely to LocalStorage.
   */
  saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error("Failed to write LocalStorage:", err);
      return false;
    }
  },

  /**
   * Resets all data back to the initial demonstration seed.
   */
  resetDemoData(keepCurrentUser = false) {
    const prev = this.loadState();
    const fresh = getInitialDemoData();
    if (keepCurrentUser && prev.currentUserId) {
      const stillExists = fresh.users.some(u => u.id === prev.currentUserId);
      fresh.currentUserId = stillExists ? prev.currentUserId : "u_rahul";
    }
    this.saveState(fresh);
    return fresh;
  },

  /**
   * Returns the currently logged-in user object, or null.
   */
  getCurrentUser(state) {
    if (!state.currentUserId) return null;
    return state.users.find(u => u.id === state.currentUserId) || null;
  },

  /**
   * Simulated demo authentication: validates email & password.
   * Note: Plaintext password comparison is strictly for this local prototype.
   */
  login(email, password) {
    const state = this.loadState();
    const cleanEmail = (email || "").trim().toLowerCase();
    const user = state.users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      return { ok: false, error: "No account found with that email address." };
    }
    if (user.password !== password) {
      return { ok: false, error: "Incorrect demo password. Try 'demo123' for sample users." };
    }
    state.currentUserId = user.id;
    this.saveState(state);
    return { ok: true, user, state };
  },

  /**
   * Quick demo login by user ID.
   */
  loginAsDemo(userId) {
    const state = this.loadState();
    const user = state.users.find(u => u.id === userId);
    if (!user) return { ok: false, error: "Demo user not found." };
    state.currentUserId = user.id;
    this.saveState(state);
    return { ok: true, user, state };
  },

  /**
   * Logs out current user.
   */
  logout() {
    const state = this.loadState();
    state.currentUserId = null;
    this.saveState(state);
  },

  /**
   * Registers a new user with validation & duplicate email check.
   */
  register(payload) {
    const state = this.loadState();
    const email = (payload.email || "").trim().toLowerCase();
    if (!payload.name || !email || !payload.password) {
      return { ok: false, error: "Please fill in all required fields." };
    }
    if (state.users.some(u => u.email.toLowerCase() === email)) {
      return { ok: false, error: "An account with this email already exists." };
    }
    const skillsTeach = parseSkillList(payload.skillsTeach);
    const skillsLearn = parseSkillList(payload.skillsLearn);
    if (skillsTeach.length === 0 || skillsLearn.length === 0) {
      return { ok: false, error: "Add at least one skill to teach and one skill to learn." };
    }

    const skillsProgress = {};
    skillsLearn.forEach(sk => { skillsProgress[sk] = 10; });

    const newUser = {
      id: "u_" + Date.now(),
      name: payload.name.trim(),
      email,
      password: payload.password,
      avatar: payload.avatar || AVATAR_PRESETS[0].url,
      location: (payload.location || "").trim(),
      bio: (payload.bio || "").trim(),
      skillsTeach,
      skillsLearn,
      experienceLevel: payload.experienceLevel || "Intermediate",
      learningMode: payload.learningMode || "Online",
      availability: payload.availability || "Flexible",
      xp: 50,
      streak: 1,
      hoursLearned: 0,
      hoursTaught: 0,
      skillsProgress,
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [0, 0, 0, 0, 0, 0, 0],
        taught: [0, 0, 0, 0, 0, 0, 0]
      },
      badges: ["first_step"],
      isDemo: false,
      joinedAt: new Date().toISOString().slice(0, 10)
    };

    state.users.push(newUser);
    state.currentUserId = newUser.id;
    state.notifications.unshift({
      id: "n_" + Date.now(),
      userId: newUser.id,
      text: "Welcome to SkillBridge! You earned +50 XP and the SkillBridge Pioneer badge.",
      targetView: "matches",
      read: false,
      createdAt: new Date().toISOString()
    });
    this.saveState(state);
    return { ok: true, user: newUser, state };
  },

  /**
   * Computes average rating & review count for any user.
   */
  getUserRatingStats(state, userId) {
    const userReviews = state.reviews.filter(r => r.targetUserId === userId);
    if (userReviews.length === 0) {
      return { average: 0, count: 0, reviews: [] };
    }
    const sum = userReviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return {
      average: Number((sum / userReviews.length).toFixed(1)),
      count: userReviews.length,
      reviews: userReviews
    };
  },

  /**
   * Checks if an active (Pending or Accepted) request already exists between two users
   * so duplicate requests are prevented.
   */
  getActiveRequestBetween(state, userA, userB) {
    return state.requests.find(r =>
      ((r.fromId === userA && r.toId === userB) || (r.fromId === userB && r.toId === userA)) &&
      (r.status === "Pending" || r.status === "Accepted")
    );
  },

  /**
   * Awards XP and automatically unlocks milestone badges when thresholds are met.
   */
  awardXpAndCheckBadges(state, userId, xpAmount) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return;
    user.xp = (user.xp || 0) + xpAmount;
    if (!Array.isArray(user.badges)) user.badges = ["first_step"];

    const completedCount = state.requests.filter(
      r => (r.fromId === userId || r.toId === userId) && r.status === "Completed"
    ).length;

    if (completedCount >= 1 && !user.badges.includes("first_exchange")) {
      user.badges.push("first_exchange");
    }
    if ((user.hoursTaught || 0) >= 5 && !user.badges.includes("mentor_spark")) {
      user.badges.push("mentor_spark");
    }
    if ((user.streak || 0) >= 5 && !user.badges.includes("streak_5")) {
      user.badges.push("streak_5");
    }
    if (state.posts.some(p => p.authorId === userId) && !user.badges.includes("community_voice")) {
      user.badges.push("community_voice");
    }
    const ratingStats = this.getUserRatingStats(state, userId);
    if (ratingStats.count >= 1 && ratingStats.average >= 4.8 && !user.badges.includes("top_rated")) {
      user.badges.push("top_rated");
    }
  },

  /**
   * Helper to add a notification for a specific user.
   */
  pushNotification(state, userId, text, targetView = "dashboard") {
    state.notifications.unshift({
      id: "n_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      userId,
      text,
      targetView,
      read: false,
      createdAt: new Date().toISOString()
    });
  }
};

/**
 * Splits a comma-separated string or array into clean, unique, non-empty skill names.
 */
function parseSkillList(input) {
  const arr = Array.isArray(input) ? input : String(input || "").split(",");
  const seen = new Set();
  const result = [];
  arr.forEach(item => {
    const clean = item.trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  });
  return result;
}
