/**
 * ============================================================================
 * SKILLBRIDGE — RULE-BASED SMART SKILL MATCHING ENGINE
 * ============================================================================
 * Important Note on Transparency:
 * This is a deterministic, rule-based JavaScript matching algorithm.
 * It evaluates skill overlap, experience synergy, learning mode, and
 * availability preferences — it does not make any fake AI claims.
 */

const MatchingEngine = {
  /**
   * Normalizes a skill string for case-insensitive comparison.
   */
  normalize(skill) {
    return String(skill || "").trim().toLowerCase();
  },

  /**
   * Checks if two skill lists overlap and returns matched skill names (preserving original casing).
   */
  intersectSkills(offeredList, wantedList) {
    const wantedNorms = new Set((wantedList || []).map(s => this.normalize(s)));
    const matches = [];
    (offeredList || []).forEach(skill => {
      const norm = this.normalize(skill);
      if (wantedNorms.has(norm)) {
        matches.push(skill);
      }
    });
    return matches;
  },

  /**
   * Calculates compatibility score (0–100) and human-readable explanation
   * between the current user and another platform member.
   */
  calculateMatch(currentUser, candidate) {
    // Skills candidate can teach that currentUser wants to learn
    const theyTeachMe = this.intersectSkills(candidate.skillsTeach, currentUser.skillsLearn);
    // Skills currentUser can teach that candidate wants to learn
    const iTeachThem = this.intersectSkills(currentUser.skillsTeach, candidate.skillsLearn);

    const isMutual = theyTeachMe.length > 0 && iTeachThem.length > 0;
    const isOneWay = !isMutual && (theyTeachMe.length > 0 || iTeachThem.length > 0);

    // 1. Skill Compatibility (max 60 points)
    let skillScore = 0;
    if (isMutual) {
      const totalPairs = theyTeachMe.length + iTeachThem.length;
      skillScore = Math.min(60, 50 + totalPairs * 2.5); // 2 matched skills -> 55 pts
      skillScore = Math.round(skillScore);
    } else if (isOneWay) {
      skillScore = 30;
    }

    // 2. Experience Level Synergy (max 15 points)
    const levels = { Beginner: 1, Intermediate: 2, Advanced: 3 };
    const diff = Math.abs((levels[currentUser.experienceLevel] || 2) - (levels[candidate.experienceLevel] || 2));
    const experienceScore = diff === 0 ? 15 : diff === 1 ? 11 : 7;

    // 3. Learning Mode Alignment (max 15 points)
    let modeScore = 5;
    if (
      currentUser.learningMode === candidate.learningMode ||
      currentUser.learningMode === "Hybrid" ||
      candidate.learningMode === "Hybrid"
    ) {
      modeScore = 15;
    }

    // 4. Availability Alignment (max 10 points)
    let availabilityScore = 4;
    if (
      currentUser.availability === candidate.availability ||
      currentUser.availability === "Flexible" ||
      candidate.availability === "Flexible"
    ) {
      availabilityScore = 10;
    }

    // If zero skill overlap at all, keep total score low so non-matches stay clearly ranked below
    const rawTotal = skillScore + experienceScore + modeScore + availabilityScore;
    const totalScore = (isMutual || isOneWay) ? Math.min(100, rawTotal) : Math.min(25, Math.round(rawTotal * 0.5));

    // Build clear, factual explanation
    let explanation = "";
    if (isMutual) {
      explanation = `${totalScore}% compatible: You can teach ${iTeachThem.join(", ")}, which ${candidate.name.split(" ")[0]} wants to learn, and ${candidate.name.split(" ")[0]} can teach ${theyTeachMe.join(", ")}, which you want to learn.`;
    } else if (theyTeachMe.length > 0) {
      explanation = `${totalScore}% compatible (One-way Mentor): ${candidate.name.split(" ")[0]} teaches ${theyTeachMe.join(", ")}, which is on your learning wishlist.`;
    } else if (iTeachThem.length > 0) {
      explanation = `${totalScore}% compatible (Teaching Opportunity): You can teach ${iTeachThem.join(", ")}, which ${candidate.name.split(" ")[0]} wants to learn.`;
    } else {
      explanation = `Low direct skill overlap right now, though you share ${candidate.learningMode} learning preferences.`;
    }

    return {
      user: candidate,
      score: totalScore,
      isMutual,
      isOneWay,
      theyTeachMe,
      iTeachThem,
      breakdown: {
        skillScore,
        experienceScore,
        modeScore,
        availabilityScore
      },
      explanation
    };
  },

  /**
   * Returns all other users ranked by compatibility score (mutual matches first).
   */
  getRankedMatches(currentUser, allUsers) {
    return allUsers
      .filter(u => u.id !== currentUser.id)
      .map(candidate => this.calculateMatch(currentUser, candidate))
      .sort((a, b) => {
        if (a.isMutual !== b.isMutual) return a.isMutual ? -1 : 1;
        return b.score - a.score;
      });
  },

  /**
   * INNOVATION FEATURE: 3-Way Circular Skill Exchange Finder.
   * Finds triangles where:
   *   CurrentUser --(teaches skill1)--> UserB --(teaches skill2)--> UserC --(teaches skill3)--> CurrentUser
   * This unlocks learning even when no direct 2-person swap exists!
   */
  findCircularExchanges(currentUser, allUsers) {
    const others = allUsers.filter(u => u.id !== currentUser.id);
    const cycles = [];
    const seenKeys = new Set();

    others.forEach(userB => {
      const meToB = this.intersectSkills(currentUser.skillsTeach, userB.skillsLearn);
      if (meToB.length === 0) return;

      others.forEach(userC => {
        if (userC.id === userB.id) return;
        const bToC = this.intersectSkills(userB.skillsTeach, userC.skillsLearn);
        const cToMe = this.intersectSkills(userC.skillsTeach, currentUser.skillsLearn);

        if (bToC.length > 0 && cToMe.length > 0) {
          const key = `${userB.id}->${userC.id}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            cycles.push({
              id: `cycle_${currentUser.id}_${userB.id}_${userC.id}`,
              steps: [
                { from: currentUser, to: userB, skill: meToB[0] },
                { from: userB, to: userC, skill: bToC[0] },
                { from: userC, to: currentUser, skill: cToMe[0] }
              ]
            });
          }
        }
      });
    });

    return cycles;
  }
};
