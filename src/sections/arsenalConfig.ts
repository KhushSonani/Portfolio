export const arsenal = {
  gems: ['#c576ff', '#409fff', '#ff862b', '#ffdf54', '#24ef8c', '#ff394f'],
  panelChipPx: 14,
} as const
// Centres of the original coloured gems, as percentages of the transparent cutout.
export const groups = [
  { name: 'Languages', x: 8.25, y: 31.65, items: ['C++', 'Python', 'C', 'JavaScript'] },
  {
    name: 'Frameworks & Libraries',
    x: 21,
    y: 15,
    items: [
      'React.js',
      'React Native',
      'Express.js',
      'LangChain',
      'Socket.IO',
      'Tailwind CSS',
      'FAISS',
    ],
  },
  { name: 'Databases', x: 36.9, y: 11.2, items: ['MongoDB', 'MySQL / RDBMS'] },
  {
    name: 'Concepts',
    x: 68.9,
    y: 11.2,
    items: ['RESTful API design', 'JWT auth & RBAC', 'RAG / LLM integration'],
  },
  { name: 'Tools & Platforms', x: 83.75, y: 16.3, items: ['Git', 'GitHub', 'Postman'] },
  {
    name: 'Competitive programming',
    x: 94.5,
    y: 31.25,
    items: [
      '3,000+ problems',
      'LeetCode Weekly 514 · #564',
      'Codeforces Round 1050 · #828',
      'CodeChef Beginner Contest · #148',
    ],
  },
]
