// Text for the public landing page. Describes only what LearnLens does today:
// feedback comes from test results (rule-based) until AI feedback is built.

export const landingLanguages = [
  "Python",
  "Java",
  "C++",
  "JavaScript",
  "HTML",
  "CSS",
];

export const landingFeatures = [
  {
    symbol: "✓",
    title: "Feedback right after you submit",
    text: "See which tests passed and failed, and get a hint for what to try next, without being handed the answer.",
  },
  {
    symbol: "◎",
    title: "Code runs safely",
    text: "Every attempt runs in its own isolated container with time and memory limits, against your teacher's tests.",
  },
  {
    symbol: "↻",
    title: "Learn by revising",
    text: "Every attempt is kept. Compare it with the last one to see exactly which tests you fixed.",
  },
  {
    symbol: "★",
    title: "Teachers stay in control",
    text: "Points are only suggestions until your teacher reviews the attempt and approves the grade.",
  },
];

export const landingSteps = [
  {
    title: "Your teacher sets the task",
    text: "An assignment with instructions, a rubric and automatic tests.",
  },
  {
    title: "You write and submit code",
    text: "In a real code editor, in one of six languages.",
  },
  {
    title: "LearnLens checks it",
    text: "Your code runs safely against the tests and you get feedback in seconds.",
  },
  {
    title: "Improve and try again",
    text: "Fix what failed, submit again, and watch your progress grow.",
  },
];

export const landingAudiences = [
  {
    who: "For students",
    points: [
      "Know right away what works and what to fix",
      "Keep every attempt and compare them",
      "Track daily practice and upcoming deadlines",
    ],
  },
  {
    who: "For teachers",
    points: [
      "Create assignments with rubrics and tests",
      "See every student's attempts in one gradebook",
      "Approve or adjust suggested points, with reasons kept",
    ],
  },
];
