/**
 * PORTFOLIO CONFIG — TAILORED FOR VAIBHAV BHAGAT
 * Swap any URLs (LinkedIn, Spotify, Newsletter, or MP4/WebM video links)
 * right here before deploying to GitHub Pages.
 */

export const SITE_CONFIG = {
  // Hero identity
  firstName: "VAIBHAV",
  lastName: "BHAGAT",
  heroTagline: "WHO AM I ?",
  meLabel: "ME",

  // Hidden message revealed when dragging across the crimson canvas
  revealText: [
    "MBA MARKETING",
    "SALES & STRATEGY",
    "14% → 21% GROWTH",
  ],

  // Drawer bio section
  bio: {
    heading: "SUP, I'M VAIBHAV, MBA (MARKETING) AT SIBM NAGPUR.",
    paragraphs: [
      "I bring 3 years of hands-on experience across sales, retail launches, and business operations—scaling McCafé's regional contribution from 14% to 21%, hitting ₹49 lakh in individual sales at BlueStone, and helping launch 4 Aukera stores across Hyderabad.",
      "I blend consumer behaviour, neuromarketing curiosity, and data tools (Excel, Power BI, SQL) to drive sharper brand decisions, store performance, and measurable revenue growth.",
      "Off the clock, I write The 5-Minute Edge marketing newsletter (106K+ impressions), host the Wait, Why? Spotify podcast (1.1K+ listening hours), and geek out over storytelling & consumer psychology."
    ],
    links: [
      {
        label: "LINKEDIN",
        url: "https://www.linkedin.com/", // TODO: Paste your exact LinkedIn profile URL
        external: true,
      },
      {
        label: "CALL +91 91758 54520",
        url: "tel:+919175854520",
        external: false,
      },
    ],
    email: "VAIBHAV.BHAGAT2028@SIBMNAGPUR.EDU.IN",
  },

  // 2-Column Leader-Line Project List (7 left column, 3 right column on desktop)
  // Action types: "VISIT", "CASE", or "WATCH" (WATCH opens the fullscreen video modal)
  projects: [
    // Left column (items 1-7)
    {
      title: "AUKERA · 4 STORE LAUNCHES",
      meta: "STORE MANAGER / LOCAL GTM - HYDERABAD (AUG'24–JAN'25)",
      action: "CASE",
      url: "https://www.linkedin.com/",
    },
    {
      title: "BLUESTONE · ₹49L SALES",
      meta: "ASST. STORE MANAGER - #1 IN HYDERABAD (SEP'23–AUG'24)",
      action: "CASE",
      url: "https://www.linkedin.com/",
    },
    {
      title: "MCCAFÉ · 14% → 21% GROWTH",
      meta: "ASST. MANAGER - MCDONALD'S REGIONAL (JUL'22–SEP'23)",
      action: "CASE",
      url: "https://www.linkedin.com/",
    },
    {
      title: "WAIT, WHY? PODCAST",
      meta: "1.1K+ HRS · 39% RETENTION - SPOTIFY (APR'26–PRESENT)",
      action: "WATCH",
      url: "#wait-why",
      videoUrl: "",
      videoSubtitle: "1.1K+ LISTENING HRS · 33% COMPLETION",
      reelStickers: ["WAIT, WHY?", "1.1K+ HRS", "39% RETAIN", "SPOTIFY"],
    },
    {
      title: "THE 5-MINUTE EDGE",
      meta: "106K+ IMPRESSIONS · 420+ SUBS - NEWSLETTER (MAY'25–PRESENT)",
      action: "VISIT",
      url: "https://www.linkedin.com/",
    },
    {
      title: "ANALYTICA COMMITTEE",
      meta: "YUKTI · PEOPLEPULSE · NEXHUM - SIBM NAGPUR",
      action: "WATCH",
      url: "#analytica",
      videoUrl: "",
      videoSubtitle: "EXCEL, POWER BI & SQL PEER-LEARNING",
      reelStickers: ["YUKTI", "POWER BI", "SQL", "SIBM"],
    },
    {
      title: "TOMILLO.IN B2B STRATEGY",
      meta: "MANAGEMENT INTERN - PROCUREMENT & RESEARCH (DEC'25–MAY'26)",
      action: "CASE",
      url: "https://www.linkedin.com/",
    },
    // Right column (items 8-10)
    {
      title: "GO TO CHEF · 590+ REVIEWS",
      meta: "120,000+ USERS REACHED - PRODUCT STORYTELLING (2020)",
      action: "VISIT",
      url: "https://www.linkedin.com/",
    },
    {
      title: "CONSUMER NEUROSCIENCE",
      meta: "NEUROMARKETING & SENSORY MARKETING CERT. (OCT'26)",
      action: "WATCH",
      url: "#neuromarketing",
      videoUrl: "",
      videoSubtitle: "BEHAVIORAL DECISION-MAKING & BRANDS",
      reelStickers: ["BRAND", "SENSORY", "BRAIN", "BEHAVIOR"],
    },
    {
      title: "EXCEL · POWER BI · SQL",
      meta: "PIVOT TABLES, DASHBOARDS & DATA CLEANING - TOOLKIT",
      action: "CASE",
      url: "https://www.linkedin.com/",
    },
  ],

  // Physics & canvas interaction tuning
  physics: {
    springStiffness: 0.14,
    springDamping: 0.72,
    maxDragDistance: 240,
    pullThresholdRatio: 0.17, // fraction of viewport width to drag the hand
    pullThresholdMin: 115,
    pullThresholdMax: 230,
  },

  // Scratch / tile reveal tuning
  tiles: {
    size: 28,
    brushRadius: 96,
    holdMs: 3600,
    fadeSpeed: 0.012,
  },

  // Visual theme tokens (keep matched with css/styles.css)
  theme: {
    crimson: "#FA1428",
    maroon: "#7B0712",
    ink: "#000000",
    paper: "#FFFFFF",
  },
};
