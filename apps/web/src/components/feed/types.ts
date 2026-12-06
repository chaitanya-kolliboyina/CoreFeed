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
  source: {
    id?: string;
    name: string;
    siteUrl: string;
  };
  tags: {
    id: string;
    slug: string;
    label: string;
  }[];
  isLiked: boolean;
  isSaved: boolean;
  bookmarkLabel: string | null;
  isReposted: boolean;
  isRead: boolean;
  likesCount: number;
  commentsCount: number;
  repostsCount: number;
}

export interface CompanySource {
  id: string;
  name: string;
  siteUrl: string;
  tags: {
    id: string;
    slug: string;
    label: string;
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

export type FeedTab = "for-you" | "popular" | "bookmarks" | "history" | "leaderboard";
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
