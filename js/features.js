/**
 * ============================================================================
 * SKILLBRIDGE — ANALYTICS, GAMIFICATION, SESSIONS & COMMUNITY HELPERS
 * ============================================================================
 */

const FeaturesHelper = {
  // Keep references to active Chart.js instances so we can destroy them cleanly on re-render
  activeCharts: [],

  /**
   * Computes a user's current level, title, and progress toward next level.
   */
  getUserLevelInfo(xp = 0) {
    let current = XP_LEVELS[0];
    let next = XP_LEVELS[1];

    for (let i = 0; i < XP_LEVELS.length; i++) {
      if (xp >= XP_LEVELS[i].minXp) {
        current = XP_LEVELS[i];
        next = XP_LEVELS[i + 1] || null;
      }
    }

    let progressPercent = 100;
    let xpToNext = 0;
    if (next) {
      const span = next.minXp - current.minXp;
      const gained = xp - current.minXp;
      progressPercent = Math.min(100, Math.max(5, Math.round((gained / span) * 100)));
      xpToNext = next.minXp - xp;
    }

    return {
      level: current.level,
      title: current.title,
      xp,
      progressPercent,
      xpToNext,
      nextTitle: next ? next.title : "Max Level Reached"
    };
  },

  /**
   * Builds sorted leaderboard ranked by XP and completed exchanges.
   */
  getLeaderboard(state) {
    return [...state.users]
      .map(u => {
        const completed = state.requests.filter(
          r => (r.fromId === u.id || r.toId === u.id) && r.status === "Completed"
        ).length;
        const rating = StorageService.getUserRatingStats(state, u.id);
        return {
          ...u,
          completedExchanges: completed,
          avgRating: rating.average,
          levelInfo: this.getUserLevelInfo(u.xp || 0)
        };
      })
      .sort((a, b) => (b.xp || 0) - (a.xp || 0));
  },

  /**
   * Destroys previous Chart.js charts before rendering fresh ones.
   */
  destroyCharts() {
    this.activeCharts.forEach(chart => {
      try { chart.destroy(); } catch (e) { /* ignore */ }
    });
    this.activeCharts = [];
  },

  /**
   * Renders Chart.js visualizations on the "My Learning" analytics page.
   */
  renderLearningCharts(user) {
    this.destroyCharts();
    if (typeof Chart === "undefined") {
      return false;
    }

    const weeklyCanvas = document.getElementById("weekly-activity-chart");
    const splitCanvas = document.getElementById("teach-learn-chart");
    if (!weeklyCanvas || !splitCanvas) return false;

    const activity = user.weeklyActivity || {
      labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      learned: [0, 0, 0, 0, 0, 0, 0],
      taught: [0, 0, 0, 0, 0, 0, 0]
    };

    const chart1 = new Chart(weeklyCanvas, {
      type: "bar",
      data: {
        labels: activity.labels,
        datasets: [
          {
            label: "Hours Learned",
            data: activity.learned,
            backgroundColor: "rgba(79, 70, 229, 0.85)",
            borderRadius: 6
          },
          {
            label: "Hours Taught",
            data: activity.taught,
            backgroundColor: "rgba(124, 58, 237, 0.72)",
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "rgba(148, 163, 184, 0.16)" }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });

    const learnedTotal = user.hoursLearned || 0;
    const taughtTotal = user.hoursTaught || 0;
    const hasHours = learnedTotal + taughtTotal > 0;

    const chart2 = new Chart(splitCanvas, {
      type: "doughnut",
      data: {
        labels: hasHours ? ["Hours Learned", "Hours Taught"] : ["No Sessions Logged Yet"],
        datasets: [
          {
            data: hasHours ? [learnedTotal, taughtTotal] : [1],
            backgroundColor: hasHours ? ["#4f46e5", "#10b981"] : ["#e2e8f0"],
            borderWidth: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: { position: "bottom" }
        }
      }
    });

    this.activeCharts.push(chart1, chart2);
    return true;
  },

  /**
   * Marks a scheduled learning session as complete and updates user analytics,
   * skill progress, streak, XP, and badges.
   */
  completeSession(state, sessionId, actorUserId) {
    const session = state.sessions.find(s => s.id === sessionId);
    if (!session || session.status === "Completed") return false;

    session.status = "Completed";
    const hours = Number(session.durationHours || 1);

    const participantIds = [session.hostId, session.partnerId];
    const dayIndex = (new Date().getDay() + 6) % 7; // Mon=0 ... Sun=6

    participantIds.forEach(uid => {
      const u = state.users.find(x => x.id === uid);
      if (!u) return;
      u.hoursLearned = Number(((u.hoursLearned || 0) + hours * 0.5).toFixed(1));
      u.hoursTaught = Number(((u.hoursTaught || 0) + hours * 0.5).toFixed(1));
      u.streak = (u.streak || 0) + 1;

      if (u.weeklyActivity) {
        u.weeklyActivity.learned[dayIndex] = Number((u.weeklyActivity.learned[dayIndex] + hours * 0.5).toFixed(1));
        u.weeklyActivity.taught[dayIndex] = Number((u.weeklyActivity.taught[dayIndex] + hours * 0.5).toFixed(1));
      }

      // Bump progress for the user's wanted skills
      u.skillsProgress = u.skillsProgress || {};
      u.skillsLearn.forEach(sk => {
        const cur = u.skillsProgress[sk] || 15;
        u.skillsProgress[sk] = Math.min(100, cur + 15);
      });

      StorageService.awardXpAndCheckBadges(state, uid, 75);
    });

    StorageService.pushNotification(
      state,
      actorUserId,
      `Session "${session.skillTopic}" marked complete! +75 XP earned.`,
      "learning"
    );
    return true;
  }
};
