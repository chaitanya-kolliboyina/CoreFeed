export interface UserStats {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  layoutDensity?: string;
  dailyGoal?: number;
}

export interface PostItem {
  id: string;
  title: string;
  url: string;
  author?: string | null;
  excerpt: string | null;
  contentHtml?: string | null;
  imageUrl?: string | null;
  publishedAt: string;
  wordCount: number | null;
  reflectionPrompt?: string | null;
  attentionScore?: number;
  relationType?: "update" | "predecessor" | "bridge" | null;
  deltaDays?: number | null;
  bridgeDomain?: string | null;
  source: {
    id?: string;
    name: string;
    siteUrl: string;
    region?: string;
    contentPolicy?: "open" | "excerpt_only" | string;
  };
  tags: {
    id: string;
    slug: string;
    label: string;
    domain?: string;
    weight?: number;
  }[];
  domains?: string[];
  matchesCoreGoal?: boolean;
  matchesLearningGoal?: boolean;
  isLiked: boolean;
  isSaved: boolean;
  bookmarkLabel: string | null;
  isReposted: boolean;
  isRead: boolean;
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
  threadsCount?: number;
}

export interface CompanySource {
  id: string;
  name: string;
  siteUrl: string;
  region?: string;
  tags: {
    id: string;
    slug: string;
    label: string;
    domain?: string;
  }[];
  isFollowed: boolean;
}

export interface SuggestedSource {
  id: string;
  name: string;
  siteUrl: string;
  tags: {
    id: string;
    slug: string;
    label: string;
  }[];
  score: number;
}

export interface CommentItem {
  id: string;
  body: string;
  createdAt: string;
  user: {
    name: string | null;
    image: string | null;
  };
}

export interface ThreadReplyItem {
  id: string;
  body: string;
  isHelpful: boolean;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    level: number;
  };
}

export interface InsightThreadItem {
  id: string;
  postId: string;
  kind: "analysis" | "application" | "question" | "debate" | string;
  body: string;
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
    level: number;
  };
  post: {
    id: string;
    title: string;
    url: string;
    sourceName: string;
    domains: string[];
  };
  upvotesCount: number;
  isUpvoted: boolean;
  replies: ThreadReplyItem[];
}

export interface DomainMasteryItem {
  domain: string;
  pillar: string;
  xp: number;
  level: number;
  progressPct: number;
  reads: number;
  threads: number;
  replies: number;
  intent: "learning" | "core" | "explored";
}

export interface MasterySummary {
  dailyGoal: number;
  todayReads: number;
  weekendGrace: boolean;
  totalReads: number;
  totalThreads: number;
  totalReplies: number;
  domainsExplored: number;
  mastery: DomainMasteryItem[];
}

export interface LeaderboardUser {
  id: string;
  name: string | null;
  image: string | null;
  level: number;
  xp: number;
}

export interface BookmarkFolder {
  label: string;
  count: number;
}

export interface HighlightItem {
  id: string;
  postId: string;
  quote: string;
  note: string | null;
  createdAt: string;
  post: {
    id: string;
    title: string;
    url: string;
    sourceName: string;
    domains: string[];
  };
}

export interface CustomFeedItem {
  id: string;
  name: string;
  domain: string | null;
  region: string | null;
  query: string | null;
  createdAt: string;
}

export type FeedSort = "smart" | "latest" | "shuffle";

export type FeedFocus = "all" | "core" | "learning";

export type FeedTab =
  | "briefing"
  | "for-you"
  | "deep-dives"
  | "discussions"
  | "notebook"
  | "popular"
  | "bookmarks"
  | "history"
  | "leaderboard";

export type LayoutMode = "grid" | "list";

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 2) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function getReadMinutes(wordCount: number | null): string {
  if (!wordCount) return "2m read";
  const mins = Math.max(1, Math.ceil(wordCount / 220));
  return `${mins}m read`;
}

export function getSourceAccent(name: string): string {
  const palettes = [
    "from-indigo-500/20 via-slate-900 to-[#12161F]",
    "from-sky-500/20 via-slate-900 to-[#12161F]",
    "from-emerald-500/20 via-slate-900 to-[#12161F]",
    "from-violet-500/20 via-slate-900 to-[#12161F]",
    "from-amber-500/20 via-slate-900 to-[#12161F]",
    "from-rose-500/20 via-slate-900 to-[#12161F]",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return palettes[Math.abs(hash) % palettes.length];
}
