/**
 * ============================================================================
 * SKILLBRIDGE — DATA LAYER & INITIAL DEMO SEED
 * ============================================================================
 * Contains:
 * 1. Skill categories & helper keyword mapper
 * 2. Offline-safe SVG Avatar generator (zero external image dependencies)
 * 3. Gamification badges & XP level definitions
 * 4. Realistic preloaded demo users, requests, chats, sessions, reviews & posts
 */

const SKILL_CATEGORIES = [
  "All",
  "Programming",
  "Graphic Design",
  "Photography",
  "Communication",
  "Marketing",
  "Business",
  "Languages",
  "Music",
  "Video Editing"
];

/**
 * Maps common skill names to one of the 9 SkillBridge categories.
 * Beginner-friendly lookup so category filtering works for custom user skills too.
 */
function inferSkillCategory(skillName) {
  const s = (skillName || "").toLowerCase();
  if (/python|javascript|java|c\+\+|html|css|react|node|coding|web|sql|data|programming|git/.test(s)) return "Programming";
  if (/graphic|photoshop|illustrator|ui\/ux|ui|ux|figma|brand|logo|design|canva/.test(s)) return "Graphic Design";
  if (/photo|lightroom|camera|portrait|DSLR|photography/.test(s)) return "Photography";
  if (/speaking|communication|presentation|interview|debate|writing/.test(s)) return "Communication";
  if (/marketing|seo|social media|content|ads|growth|copywriting/.test(s)) return "Marketing";
  if (/business|startup|finance|excel|management|pitch|strategy|product/.test(s)) return "Business";
  if (/english|spanish|french|hindi|german|japanese|language|ielts/.test(s)) return "Languages";
  if (/music|guitar|piano|singing|vocal|flute|audio|production/.test(s)) return "Music";
  if (/video|premiere|after effects|editing|reels|davinci|filmmaking/.test(s)) return "Video Editing";
  return "Programming";
}

/**
 * Creates a clean, crisp SVG Data URI avatar with initials & soft gradient.
 * Works 100% offline with no external image URLs.
 */
function createAvatarSvg(initials, bgStart, bgEnd) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#g)"/>
    <circle cx="60" cy="44" r="18" fill="rgba(255,255,255,0.2)"/>
    <text x="60" y="72" text-anchor="middle" fill="#ffffff" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="40" font-weight="700">${initials}</text>
  </svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

const AVATAR_PRESETS = [
  { id: "av1", label: "Indigo", url: createAvatarSvg("SB", "#4f46e5", "#7c3aed") },
  { id: "av2", label: "Ocean", url: createAvatarSvg("LR", "#0284c7", "#4f46e5") },
  { id: "av3", label: "Emerald", url: createAvatarSvg("GR", "#059669", "#0d9488") },
  { id: "av4", label: "Violet", url: createAvatarSvg("CR", "#7c3aed", "#c026d3") },
  { id: "av5", label: "Navy", url: createAvatarSvg("PR", "#1e1b4b", "#4338ca") },
  { id: "av6", label: "Sunset", url: createAvatarSvg("SK", "#db2777", "#7c3aed") }
];

const BADGE_DEFINITIONS = [
  { id: "first_step", title: "SkillBridge Pioneer", desc: "Joined the peer-to-peer community", icon: "fa-rocket", xp: 50 },
  { id: "first_exchange", title: "First Exchange", desc: "Completed your first verified skill exchange", icon: "fa-handshake", xp: 120 },
  { id: "mentor_spark", title: "Helpful Mentor", desc: "Taught 5+ hours to fellow learners", icon: "fa-chalkboard-user", xp: 150 },
  { id: "streak_5", title: "Streak Keeper", desc: "Maintained a 5+ day learning streak", icon: "fa-fire", xp: 100 },
  { id: "community_voice", title: "Community Helper", desc: "Shared a resource or tip in Community", icon: "fa-comments", xp: 60 },
  { id: "top_rated", title: "5-Star Partner", desc: "Earned an average rating of 4.8 or higher", icon: "fa-star", xp: 150 }
];

const XP_LEVELS = [
  { level: 1, title: "Seed Learner", minXp: 0 },
  { level: 2, title: "Skill Explorer", minXp: 200 },
  { level: 3, title: "Peer Mentor", minXp: 450 },
  { level: 4, title: "Bridge Builder", minXp: 800 },
  { level: 5, title: "Master Catalyst", minXp: 1300 }
];

/**
 * Generates a fresh copy of the initial demo dataset.
 * Clearly flagged with isDemo: true so users know it is sample data.
 */
function getInitialDemoData() {
  const users = [
    {
      id: "u_rahul",
      name: "Rahul Verma",
      email: "rahul@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("RV", "#4f46e5", "#7c3aed"),
      location: "Bengaluru, India",
      bio: "CS undergrad who loves building Python automation scripts and web apps. Looking to learn visual design to make my side projects shine!",
      skillsTeach: ["Python", "JavaScript"],
      skillsLearn: ["Graphic Design"],
      experienceLevel: "Intermediate",
      learningMode: "Online",
      availability: "Weekends",
      xp: 480,
      streak: 6,
      hoursLearned: 11,
      hoursTaught: 14,
      skillsProgress: { "Graphic Design": 65, "Python": 90, "JavaScript": 82 },
      goals: [
        { id: "g1", text: "Design a clean portfolio poster in Figma/Illustrator", done: true },
        { id: "g2", text: "Complete 2 Graphic Design exchange sessions this week", done: false }
      ],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1.5, 1.0, 2.0, 0.5, 1.5, 2.5, 2.0],
        taught: [1.0, 2.0, 1.5, 1.0, 2.0, 3.0, 3.5]
      },
      badges: ["first_step", "first_exchange", "mentor_spark", "streak_5"],
      isDemo: true,
      joinedAt: "2026-11-12"
    },
    {
      id: "u_priya",
      name: "Priya Nair",
      email: "priya@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("PN", "#7c3aed", "#db2777"),
      location: "Kochi, India",
      bio: "Visual designer & typography nerd. I help students master Graphic Design and branding while learning Python for creative coding.",
      skillsTeach: ["Graphic Design", "Brand Identity"],
      skillsLearn: ["Python"],
      experienceLevel: "Intermediate",
      learningMode: "Online",
      availability: "Weekends",
      xp: 540,
      streak: 7,
      hoursLearned: 12,
      hoursTaught: 16,
      skillsProgress: { "Python": 55, "Graphic Design": 95 },
      goals: [
        { id: "g3", text: "Build my first Python data parser", done: false }
      ],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 1.5, 1, 2, 1, 2.5, 3],
        taught: [2, 1, 2.5, 2, 1.5, 3, 4]
      },
      badges: ["first_step", "first_exchange", "mentor_spark", "streak_5", "top_rated"],
      isDemo: true,
      joinedAt: "2026-11-10"
    },
    {
      id: "u_aman",
      name: "Aman Gupta",
      email: "aman@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("AG", "#0284c7", "#4f46e5"),
      location: "Delhi, India",
      bio: "Debate society president & English communication coach. Excited to transition into frontend web development with JavaScript.",
      skillsTeach: ["English", "Public Speaking"],
      skillsLearn: ["JavaScript"],
      experienceLevel: "Beginner",
      learningMode: "Online",
      availability: "Flexible",
      xp: 310,
      streak: 4,
      hoursLearned: 7,
      hoursTaught: 9,
      skillsProgress: { "JavaScript": 40, "English": 92 },
      goals: [
        { id: "g4", text: "Understand DOM manipulation & async JS", done: false }
      ],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 1, 0.5, 1, 1.5, 1, 1],
        taught: [1, 1.5, 1, 1, 1.5, 1.5, 1.5]
      },
      badges: ["first_step", "first_exchange"],
      isDemo: true,
      joinedAt: "2026-11-15"
    },
    {
      id: "u_sneha",
      name: "Sneha Iyer",
      email: "sneha@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("SI", "#059669", "#0ea5e9"),
      location: "Pune, India",
      bio: "Product design enthusiast crafting user-centered mobile interfaces in Figma. Looking to grow my Digital Marketing skills for startup launches.",
      skillsTeach: ["UI/UX Design", "Figma"],
      skillsLearn: ["Digital Marketing"],
      experienceLevel: "Advanced",
      learningMode: "Hybrid",
      availability: "Weekdays",
      xp: 620,
      streak: 8,
      hoursLearned: 10,
      hoursTaught: 18,
      skillsProgress: { "Digital Marketing": 50, "UI/UX Design": 96 },
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 2, 1.5, 1.5, 1, 1.5, 1.5],
        taught: [2.5, 2, 3, 2.5, 3, 2.5, 2.5]
      },
      badges: ["first_step", "first_exchange", "mentor_spark", "streak_5", "top_rated"],
      isDemo: true,
      joinedAt: "2026-11-08"
    },
    {
      id: "u_arjun",
      name: "Arjun Mehta",
      email: "arjun@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("AM", "#d97706", "#ea580c"),
      location: "Mumbai, India",
      bio: "Growth marketer running campus campaigns & SEO experiments. Want to learn DSLR & portrait Photography for brand storytelling.",
      skillsTeach: ["Digital Marketing", "SEO"],
      skillsLearn: ["Photography"],
      experienceLevel: "Intermediate",
      learningMode: "Hybrid",
      availability: "Weekends",
      xp: 390,
      streak: 5,
      hoursLearned: 8,
      hoursTaught: 11,
      skillsProgress: { "Photography": 45, "Digital Marketing": 88 },
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 0.5, 1, 1.5, 1, 1.5, 1.5],
        taught: [1.5, 1.5, 2, 1, 1.5, 2, 1.5]
      },
      badges: ["first_step", "first_exchange", "streak_5"],
      isDemo: true,
      joinedAt: "2026-11-14"
    },
    {
      id: "u_vikram",
      name: "Vikram Joshi",
      email: "vikram@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("VJ", "#1e1b4b", "#4f46e5"),
      location: "Jaipur, India",
      bio: "Freelance motion designer & Premiere Pro editor. Teaching Graphic Design & Video Editing while polishing my spoken English.",
      skillsTeach: ["Graphic Design", "Video Editing"],
      skillsLearn: ["English"],
      experienceLevel: "Intermediate",
      learningMode: "Online",
      availability: "Weekends",
      xp: 410,
      streak: 3,
      hoursLearned: 9,
      hoursTaught: 12,
      skillsProgress: { "English": 60, "Video Editing": 89 },
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 1, 1.5, 1, 1.5, 1.5, 1.5],
        taught: [2, 1.5, 2, 1.5, 1.5, 2, 1.5]
      },
      badges: ["first_step", "first_exchange", "mentor_spark"],
      isDemo: true,
      joinedAt: "2026-11-11"
    },
    {
      id: "u_meera",
      name: "Meera Kapoor",
      email: "meera@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("MK", "#be185d", "#7c3aed"),
      location: "Chandigarh, India",
      bio: "Campus club photographer & Lightroom wizard. Eager to learn UI/UX Design so I can build interactive photo journals.",
      skillsTeach: ["Photography", "Lightroom"],
      skillsLearn: ["UI/UX Design"],
      experienceLevel: "Intermediate",
      learningMode: "Hybrid",
      availability: "Weekdays",
      xp: 350,
      streak: 4,
      hoursLearned: 6,
      hoursTaught: 10,
      skillsProgress: { "UI/UX Design": 35, "Photography": 91 },
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1, 0.5, 1, 1, 0.5, 1, 1],
        taught: [1.5, 1.5, 1, 1.5, 1.5, 1.5, 1.5]
      },
      badges: ["first_step", "first_exchange"],
      isDemo: true,
      joinedAt: "2026-11-16"
    },
    {
      id: "u_kabir",
      name: "Kabir Rao",
      email: "kabir@skillbridge.demo",
      password: "demo123",
      avatar: createAvatarSvg("KR", "#0f766e", "#2563eb"),
      location: "Hyderabad, India",
      bio: "Acoustic guitarist & entrepreneurship cell lead. Happy to teach Guitar or Business Strategy in exchange for Python or Communication.",
      skillsTeach: ["Guitar", "Business Strategy"],
      skillsLearn: ["Python", "Communication"],
      experienceLevel: "Advanced",
      learningMode: "Online",
      availability: "Flexible",
      xp: 495,
      streak: 5,
      hoursLearned: 9,
      hoursTaught: 15,
      skillsProgress: { "Python": 50, "Guitar": 94 },
      goals: [],
      weeklyActivity: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        learned: [1.5, 1, 1, 1.5, 1, 1.5, 1.5],
        taught: [2, 2, 2.5, 2, 2, 2.5, 2]
      },
      badges: ["first_step", "first_exchange", "mentor_spark", "streak_5"],
      isDemo: true,
      joinedAt: "2026-11-09"
    }
  ];

  const requests = [
    {
      id: "req_1",
      fromId: "u_priya",
      toId: "u_rahul",
      teachSkill: "Graphic Design",
      learnSkill: "Python",
      message: "Hi Rahul! I'd love to trade Graphic Design & layout fundamentals for beginner-friendly Python sessions.",
      status: "Accepted",
      createdAt: "2026-12-01T10:30:00Z",
      updatedAt: "2026-12-01T12:15:00Z"
    },
    {
      id: "req_2",
      fromId: "u_aman",
      toId: "u_rahul",
      teachSkill: "English",
      learnSkill: "JavaScript",
      message: "Hey Rahul! Can we exchange spoken English & presentation tips for core JavaScript DOM lessons?",
      status: "Pending",
      createdAt: "2026-12-03T15:20:00Z",
      updatedAt: "2026-12-03T15:20:00Z"
    },
    {
      id: "req_3",
      fromId: "u_rahul",
      toId: "u_vikram",
      teachSkill: "JavaScript",
      learnSkill: "Graphic Design",
      message: "Thanks for the awesome poster critique session, Vikram! Let's keep practicing.",
      status: "Completed",
      createdAt: "2026-11-24T09:00:00Z",
      updatedAt: "2026-11-28T18:00:00Z"
    }
  ];

  const messages = [
    {
      id: "msg_1",
      requestId: "req_1",
      senderId: "u_priya",
      receiverId: "u_rahul",
      text: "Hey Rahul! Excited to start our Python <-> Graphic Design swap!",
      timestamp: "2026-12-01T12:20:00Z",
      read: true
    },
    {
      id: "msg_2",
      requestId: "req_1",
      senderId: "u_rahul",
      receiverId: "u_priya",
      text: "Same here Priya! I prepared a small Python basics notebook for our Saturday session.",
      timestamp: "2026-12-01T12:35:00Z",
      read: true
    },
    {
      id: "msg_3",
      requestId: "req_1",
      senderId: "u_priya",
      receiverId: "u_rahul",
      text: "Awesome! Bring any UI/poster idea you want feedback on and we'll break down color & hierarchy together.",
      timestamp: "2026-12-04T09:10:00Z",
      read: false
    }
  ];

  const sessions = [
    {
      id: "ses_1",
      requestId: "req_1",
      hostId: "u_rahul",
      partnerId: "u_priya",
      skillTopic: "Python Basics & Color Theory Swap",
      date: "2026-12-06",
      time: "17:00",
      mode: "Online",
      durationHours: 1.5,
      status: "Upcoming"
    },
    {
      id: "ses_2",
      requestId: "req_3",
      hostId: "u_rahul",
      partnerId: "u_vikram",
      skillTopic: "Typography & Grid Systems",
      date: "2026-11-28",
      time: "16:00",
      mode: "Online",
      durationHours: 1.5,
      status: "Completed"
    }
  ];

  const reviews = [
    {
      id: "rev_1",
      exchangeId: "req_3",
      reviewerId: "u_vikram",
      targetUserId: "u_rahul",
      rating: 5,
      comment: "Rahul explained JavaScript functions and event listeners so clearly! Super patient and well-prepared.",
      verified: true,
      createdAt: "2026-11-29"
    },
    {
      id: "rev_2",
      exchangeId: "demo_verified_1",
      reviewerId: "u_sneha",
      targetUserId: "u_priya",
      rating: 5,
      comment: "Priya's eye for typography and composition transformed my hackathon deck.",
      verified: true,
      createdAt: "2026-11-25"
    },
    {
      id: "rev_3",
      exchangeId: "demo_verified_2",
      reviewerId: "u_arjun",
      targetUserId: "u_sneha",
      rating: 5,
      comment: "Sneha walked me through Figma auto-layout in 45 minutes. Worth every minute!",
      verified: true,
      createdAt: "2026-11-26"
    },
    {
      id: "rev_4",
      exchangeId: "demo_verified_3",
      reviewerId: "u_kabir",
      targetUserId: "u_aman",
      rating: 4,
      comment: "Great structured speaking exercises and actionable feedback on vocal pacing.",
      verified: true,
      createdAt: "2026-11-27"
    }
  ];

  const posts = [
    {
      id: "post_1",
      authorId: "u_priya",
      category: "Tip",
      title: "3 Visual Hierarchy Rules Every Developer Should Know",
      body: "Use at most 2 font families, keep body text around 15–16px with 1.5 line height, and reserve your boldest accent color strictly for primary actions!",
      likes: ["u_rahul", "u_sneha"],
      createdAt: "2026-12-02",
      comments: [
        { id: "c1", authorId: "u_rahul", text: "Applied this to my latest portfolio project and it looks 10x cleaner!", createdAt: "2026-12-02" }
      ]
    },
    {
      id: "post_2",
      authorId: "u_aman",
      category: "Question",
      title: "Best beginner mini-project to practice JavaScript DOM events?",
      body: "I just started learning JS this week through a skill swap. What small project helped you build real confidence without getting overwhelmed?",
      likes: ["u_rahul"],
      createdAt: "2026-12-03",
      comments: [
        { id: "c2", authorId: "u_rahul", text: "Try building a Pomodoro timer or an interactive quiz card—teaches timers, state, and click handlers!", createdAt: "2026-12-03" }
      ]
    },
    {
      id: "post_3",
      authorId: "u_sneha",
      category: "Resource",
      title: "Free Figma Component Kit for Student Hackathons",
      body: "Sharing a lightweight wireframe kit with cards, navbars, and badges so learners can focus on UX flow before polishing visuals.",
      likes: ["u_priya", "u_meera"],
      createdAt: "2026-12-04",
      comments: []
    }
  ];

  return {
    version: 1,
    currentUserId: null,
    users,
    requests,
    messages,
    sessions,
    reviews,
    posts,
    notifications: [
      {
        id: "n1",
        userId: "u_rahul",
        text: "Priya Nair sent you a new message in Python ↔ Graphic Design.",
        targetView: "messages",
        read: false,
        createdAt: "2026-12-04T09:10:00Z"
      },
      {
        id: "n2",
        userId: "u_rahul",
        text: "Aman Gupta requested an exchange: English ↔ JavaScript.",
        targetView: "requests",
        read: false,
        createdAt: "2026-12-03T15:20:00Z"
      }
    ]
  };
}
