export const profile = {
  name: 'Khush Sonani',
  role: 'Full-stack developer',
  heroLine: 'I build real-time apps and AI tools, from live ride tracking to video search.',
  bio: 'I study computer science at Nirma University. I led Null Pointers to a win at the CodeAdda Premier League. These days I split my time between competitive programming and building full-stack apps.',
  experience:
    'At Empiric Infotech, I worked on Nexus, building dashboards and defining what each user role could see and do.',
  email: 'khushsonani2005@gmail.com',
  resumeUrl: '/Khush_Sonani_Resume.pdf',
  handles: {
    github: 'KhushSonani',
    leetcode: 'KD39',
    codeforces: 'K-D-2005',
    codechef: 'kd_sonani',
    geeksforgeeks: 'khushson5cn7',
    codolio: 'K-D-2005',
    linkedin: 'khush-sonani',
  },
}
export const verifiedOn = '2026-12-18'
export const lastKnown = {
  github: {
    publicRepos: 9,
    followers: 14,
    contributions: 117,
    streak: 0,
    heatmap: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    ],
    languages: ['JavaScript', 'TypeScript', 'Python'],
    latest: { name: 'KhushSonani', date: '2026-12-12' },
  },
  leetcode: {
    rating: 2138,
    maxRating: 2170,
    globalRank: 11282,
    topPercent: 1.31,
    contests: 60,
    solved: 1324,
    easy: 356,
    medium: 753,
    hard: 215,
    history: [
      1475, 1411, 1442, 1538, 1587, 1618, 1606, 1649, 1638, 1626, 1645, 1723, 1725, 1795, 1813,
      1848, 1884, 1901, 1906, 1901, 1895, 1940, 1944, 1930, 1937, 1928, 1958, 1953, 1984, 1987,
      2013, 2016, 2025, 2019, 2018, 2006, 2026, 2050, 2034, 2060, 2068, 2040, 2047, 2022, 2050,
      2068, 2067, 2040, 2062, 2082, 2072, 2085, 2093, 2111, 2120, 2120, 2149, 2152, 2170, 2138,
    ],
  },
  codeforces: {
    rating: 1334,
    maxRating: 1454,
    rank: 'pupil',
    maxRank: 'specialist',
    contests: 78,
    history: [
      369, 595, 748, 919, 995, 1013, 1056, 1069, 1044, 1063, 1041, 985, 993, 1050, 1132, 1105, 1162,
      1174, 1192, 1165, 1139, 1180, 1226, 1188, 1179, 1233, 1252, 1184, 1129, 1145, 1179, 1312,
      1264, 1215, 1231, 1261, 1269, 1219, 1247, 1350, 1340, 1341, 1403, 1408, 1454, 1413, 1369,
      1345, 1396, 1365, 1351, 1373, 1370, 1321, 1377, 1291, 1267, 1272, 1248, 1327, 1297, 1336,
      1360, 1313, 1262, 1226, 1196, 1253, 1282, 1280, 1324, 1304, 1340, 1371, 1338, 1332, 1356,
      1334,
    ],
  },
  codechef: { rating: 1708, maxRating: 1708, stars: 3, globalRank: 6886, countryRank: 6286 },
  geeksforgeeks: { score: 230, solved: 85, instituteRank: 516, streak: 0 },
}
export type Stats = typeof lastKnown
export type Source = keyof Stats
export const sources = Object.keys(lastKnown) as Source[]
const h = profile.handles
export const vitals = {
  title: 'Vitals',
  cta: 'View profile',
  peak: 'At peak',
  codolio: 'All my profiles',
  codolioUrl: 'https://codolio.com/profile/' + h.codolio,
  github: {
    title: 'GitHub',
    url: 'https://github.com/' + h.github,
    bio: profile.heroLine,
    highlights: ['RideSync', 'YouTube-RAG-Assistant'],
  },
  leetcode: {
    title: 'LeetCode',
    url: 'https://leetcode.com/u/' + h.leetcode + '/',
    badge: 'Guardian',
    highlights: ['Weekly Contest 514 · #564 · Top 1.22%', 'Contest 462 · #668'],
  },
  codeforces: {
    title: 'Codeforces',
    url: 'https://codeforces.com/profile/' + h.codeforces,
    highlights: ['Round 1050 · #828'],
  },
  codechef: {
    title: 'CodeChef',
    url: 'https://www.codechef.com/users/' + h.codechef,
    history: [1623, 1471, 1574, 1638, 1650, 1625, 1648, 1684, 1708],
    highlights: ['Beginner Contest · #148'],
  },
  geeksforgeeks: {
    title: 'GeeksforGeeks',
    url: 'https://www.geeksforgeeks.org/profile/' + h.geeksforgeeks + '/',
    highlights: [],
  },
  linkedin: {
    title: 'LinkedIn',
    url: 'https://www.linkedin.com/in/' + h.linkedin + '/',
    headline: 'Full-stack developer',
    highlights: [
      'B.Tech CSE · Nirma University',
      'Full Stack Developer Intern · Empiric Infotech LLP',
      'Led Null Pointers to victory in the CodeAdda Premier League',
    ],
  },
  labels: {
    stars: 'Stars',
    publicRepos: 'Public repos',
    followers: 'Followers',
    contributions: 'This year',
    streak: 'Day streak',
    latest: 'Latest push',
    rating: 'Current',
    maxRating: 'Max',
    globalRank: 'Global rank',
    topPercent: 'Top',
    contests: 'Contests',
    solved: 'Solved',
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
    rank: 'Rank',
    maxRank: 'Max rank',
    countryRank: 'Country rank',
    score: 'Coding score',
    instituteRank: 'Institute rank',
    history: 'Rating history',
    asOf: 'As of',
  },
}

export const thoughts: {label:string; title:string; text:string; stage?:string}[] = [
 {label:'Nirma',title:'Nirma University',text:'B.Tech in Computer Science and Engineering, 2023–2027. CGPA 8.55.'},
 {label:'CodeAdda',title:'CodeAdda Premier League',text:'I led team Null Pointers to victory in the league.'},
 {label:'Guardian',title:'Competitive programming',text:'LeetCode Guardian with 3,000+ problems solved across platforms.'},
 {label:'Rank 564',title:'LeetCode Weekly Contest 514',text:'I ranked 564th globally out of 48,162 competitors.'},
 {label:'Nexus',title:'Empiric Infotech',text:'I built the client-engagement module in Nexus with three-tier role-based access control and JWT-protected APIs.'},
 {label:'RideSync',title:'RideSync',text:'Real-time ride-hailing with live updates over Socket.IO.',stage:'ridesync'},
 {label:'Video Q&A',title:'YouTube-RAG-Assistant',text:'AI answers questions about videos and cites the relevant timestamps.',stage:'youtube-rag'}
]
