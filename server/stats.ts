import type { ServerResponse } from 'node:http'
import { profile, type Source } from '../src/data/profile.ts'
import { fields } from '../src/data/stats.ts'

const h = profile.handles
async function request(url: string, options: RequestInit = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error('Provider unavailable')
  return response
}
function series(values: number[]) {
  if (values.length <= 130) return values
  const peak = values.indexOf(Math.max(...values))
  return values.filter(
    (_, i) => i === peak || i === values.length - 1 || i % Math.ceil(values.length / 128) === 0,
  )
}
async function github(token = process.env.GITHUB_TOKEN) {
  if (!token) throw new Error('Missing GitHub token')
  const query = `query($login:String!,$from:DateTime!){
 user(login:$login){followers{totalCount}
 repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){
 totalCount nodes{name pushedAt primaryLanguage{name}}}
 year:contributionsCollection(from:$from){contributionCalendar{totalContributions}}
 contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}
 }}`
  const today = new Date().toISOString().slice(0, 10)
  const response = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      variables: { login: h.github, from: today.slice(0, 4) + '-01-01T00:00:00Z' },
    }),
  })
  const user = (await response.json()).data?.user
  const repos = user?.repositories?.nodes || []
  const counts = new Map<string, number>()
  for (const repo of repos) {
    const lang = repo.primaryLanguage?.name
    if (lang) counts.set(lang, (counts.get(lang) || 0) + 1)
  }
  const days: { date: string; contributionCount: number }[] =
    user?.contributionsCollection?.contributionCalendar?.weeks.flatMap(
      (w: { contributionDays: unknown[] }) => w.contributionDays,
    ) || []
  const all = days.filter((d) => d.date <= today).map((d) => d.contributionCount)
  let i = all.length - 1
  if (all[i] === 0) i--
  let streak = 0
  while (i >= 0 && all[i--] > 0) streak++
  return {
    followers: user?.followers?.totalCount,
    publicRepos: user?.repositories?.totalCount,
    contributions: user?.year?.contributionCalendar?.totalContributions,
    streak: all.length ? streak : undefined,
    heatmap: all.slice(-112),
    languages: [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map((v) => v[0]),
    latest: { name: repos[0]?.name, date: repos[0]?.pushedAt?.slice(0, 10) },
  }
}
async function leetcode() {
  const query =
    'query($username:String!){userContestRanking(username:$username){rating globalRanking topPercentage attendedContestsCount} userContestRankingHistory(username:$username){attended rating} matchedUser(username:$username){submitStatsGlobal{acSubmissionNum{difficulty count}}}}'
  const response = await request('https://leetcode.com/graphql/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Referer: 'https://leetcode.com/u/' + h.leetcode + '/',
    },
    body: JSON.stringify({ query, variables: { username: h.leetcode } }),
  })
  const data = (await response.json()).data
  const r = data.userContestRanking
  const history: number[] = (data.userContestRankingHistory || [])
    .filter((c: { attended: boolean; rating: number }) => c.attended && Number.isFinite(c.rating))
    .map((c: { rating: number }) => Math.round(c.rating))
  const solved = Object.fromEntries(
    (data.matchedUser?.submitStatsGlobal?.acSubmissionNum || []).map(
      (row: { difficulty: string; count: number }) => [row.difficulty, row.count],
    ),
  )
  return {
    rating: typeof r?.rating === 'number' ? Math.round(r.rating) : undefined,
    maxRating: Math.max(...history),
    history: series(history),
    globalRank: r?.globalRanking,
    topPercent: r?.topPercentage,
    contests: r?.attendedContestsCount,
    solved: solved.All,
    easy: solved.Easy,
    medium: solved.Medium,
    hard: solved.Hard,
  }
}
async function codeforces() {
  const get = async (path: string) =>
    (await (await request('https://codeforces.com/api/user.' + path + '=' + h.codeforces)).json())
      .result
  const info = await get('info?handles').catch(() => undefined)
  const user = info?.[0]
  await new Promise((resolve) => setTimeout(resolve, 2100))
  const contests = await get('rating?handle').catch(() => undefined)
  return {
    rating: user?.rating,
    maxRating: user?.maxRating,
    rank: user?.rank,
    maxRank: user?.maxRank,
    contests: contests?.length,
    history: series((contests || []).map((c: { newRating: number }) => c.newRating)),
  }
}
async function codechef() {
  const page = (await (await request('https://www.codechef.com/users/' + h.codechef)).text()).split(
    'rating-block-dsa-monday',
  )[0]
  const ranks = [
    ...page.matchAll(/<strong>\s*([\d,]+)\s*<\/strong>\s*<\/a>\s*(Global|Country) Rank/gi),
  ]
  const rank = (label: string) => Number(ranks.find((m) => m[2] === label)?.[1].replaceAll(',', ''))
  return {
    rating: Number(page.match(/class="rating-number">\s*(\d+)/)?.[1]),
    maxRating: Number(page.match(/Highest Rating\s+(\d+)/)?.[1]),
    stars: page.match(/class="rating-star">([\s\S]*?)<\/div>/)?.[1].match(/&#9733;|★/g)?.length,
    globalRank: rank('Global'),
    countryRank: rank('Country'),
  }
}
async function geeksforgeeks() {
  const page = (
    await (await request('https://www.geeksforgeeks.org/profile/' + h.geeksforgeeks)).text()
  ).replaceAll('\\"', '"')
  const number = (name: string) => Number(page.match(new RegExp('"' + name + '":\\s*(\\d+)'))?.[1])
  return {
    score: number('score'),
    solved: number('total_problems_solved'),
    instituteRank: number('institute_rank'),
    streak: number('pod_solved_current_streak'),
  }
}
const providers = { github, leetcode, codeforces, codechef, geeksforgeeks }
export async function fetchStats(id: Source, token?: string) {
  const result = fields(id, await providers[id](token))
  if (!Object.keys(result).length) throw new Error('No profile fields')
  return result
}
export function endpoint(id: Source, token?: string) {
  return async (_req: unknown, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/json')
    try {
      const data = await fetchStats(id, token)
      res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
      res.end(JSON.stringify(data))
    } catch {
      res.statusCode = 503
      res.setHeader('Cache-Control', 'no-store')
      res.end('{}')
    }
  }
}
