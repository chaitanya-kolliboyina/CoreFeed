"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  EyeOff,
  Flame,
  Globe2,
  GraduationCap,
  Highlighter,
  Layers,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  MessageSquareText,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Terminal,
  ThumbsUp,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import { DOMAINS, PILLARS } from "@repo/db/taxonomy";
import ArticleCard from "@/components/feed/ArticleCard";
import ReaderDrawer from "@/components/feed/ReaderDrawer";
import ChannelDirectoryModal from "@/components/feed/ChannelDirectoryModal";
import {
  BookmarkFolder,
  CompanySource,
  CustomFeedItem,
  FeedFocus,
  FeedSort,
  FeedTab,
  HighlightItem,
  InsightThreadItem,
  LayoutMode,
  LeaderboardUser,
  MasterySummary,
  PostItem,
  SuggestedSource,
  UserStats,
  formatRelativeTime,
} from "@/components/feed/types";

const REGIONS = ["All", "India", "China & Asia", "Europe", "US", "Global"];

interface FeedViewProps {
  initialUser: UserStats;
  initialPosts?: PostItem[];
  initialNextCursor?: number | null;
  initialTodayReads?: number;
  initialLatestPostAt?: string | null;
  initialTab?: FeedTab;
  initialSearch?: string;
}

export default function FeedView({
  initialUser,
  initialPosts = [],
  initialNextCursor = null,
  initialTodayReads = 0,
  initialLatestPostAt = null,
  initialTab = "for-you",
  initialSearch = "",
}: FeedViewProps) {
  const [user, setUser] = useState<UserStats>(initialUser);
  const [posts, setPosts] = useState<PostItem[]>(initialPosts);
  const [cursor, setCursor] = useState<number | null>(initialNextCursor);
  const [loading, setLoading] = useState(initialPosts.length === 0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [latestPostAt, setLatestPostAt] = useState<string | null>(initialLatestPostAt);
  const [todayReads, setTodayReads] = useState(initialTodayReads);
  const [dailyGoal, setDailyGoal] = useState(initialUser.dailyGoal || 3);

  // Navigation & layout
  const [activeTab, setActiveTab] = useState<FeedTab>(initialTab);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(
    initialUser.layoutDensity === "compact" ? "list" : "grid"
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Filters, sorting & search
  const [searchInput, setSearchInput] = useState(initialSearch);
  const [activeSearch, setActiveSearch] = useState(initialSearch);
  const [selectedSource, setSelectedSource] = useState<CompanySource | null>(null);
  const [selectedDomain, setSelectedDomain] = useState<string>("");
  const [selectedRegion, setSelectedRegion] = useState<string>("All");
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [bookmarkFolders, setBookmarkFolders] = useState<BookmarkFolder[]>([]);
  const [feedSort, setFeedSort] = useState<FeedSort>("smart");
  const [feedFocus, setFeedFocus] = useState<FeedFocus>("all");
  const [shuffleSeed, setShuffleSeed] = useState<number>(1);
  const [hideRead, setHideRead] = useState<boolean>(false);
  const [totalMatches, setTotalMatches] = useState<number>(initialPosts.length);

  // Custom Feeds & Engineering Notebook Highlights
  const [customFeeds, setCustomFeeds] = useState<CustomFeedItem[]>([]);
  const [showSaveFeedInput, setShowSaveFeedInput] = useState(false);
  const [customFeedName, setCustomFeedName] = useState("");
  const [savingCustomFeed, setSavingCustomFeed] = useState(false);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [highlightsLoading, setHighlightsLoading] = useState(false);

  // Sources & suggestions
  const [allSources, setAllSources] = useState<CompanySource[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedSource[]>([]);
  const [showDirectory, setShowDirectory] = useState(false);
  const [dismissSuggestions, setDismissSuggestions] = useState(false);

  // Sub-views
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [discussions, setDiscussions] = useState<InsightThreadItem[]>([]);
  const [discussionsLoading, setDiscussionsLoading] = useState(false);
  const [discussionKind, setDiscussionKind] = useState<string>("");
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  // Mastery summary (Cross-Domain Career Resilience Map)
  const [mastery, setMastery] = useState<MasterySummary | null>(null);

  // Reader drawer
  const [activePost, setActivePost] = useState<PostItem | null>(null);
  const [focusComments, setFocusComments] = useState(false);

  // Header menus & sync
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showStatsPopover, setShowStatsPopover] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const feedCacheRef = useRef<
    Map<string, { posts: PostItem[]; nextCursor: number | null; totalCount: number }>
  >(
    initialPosts.length > 0
      ? new Map([
          [
            "for-you||||All||smart|all|1|false",
            {
              posts: initialPosts,
              nextCursor: initialNextCursor,
              totalCount: initialPosts.length,
            },
          ],
        ])
      : new Map()
  );
  const isFirstHydrationRef = useRef(
    initialPosts.length > 0 && initialTab === "for-you" && !initialSearch
  );
  const [prefetchedContent, setPrefetchedContent] = useState<Record<string, string | null>>({});
  const prefetchingIdsRef = useRef<Set<string>>(new Set());

  // Hover-to-prefetch full cleaned article HTML so opening ReaderDrawer feels instant (~0ms)
  const handlePrefetchPost = useCallback((postId: string) => {
    if (prefetchingIdsRef.current.has(postId)) return;
    prefetchingIdsRef.current.add(postId);

    fetch(`/api/posts/${postId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && "contentHtml" in data) {
          setPrefetchedContent((prev) => ({ ...prev, [postId]: data.contentHtml ?? null }));
        }
      })
      .catch(() => {
        prefetchingIdsRef.current.delete(postId);
      });
  }, []);

  // Power-user keyboard shortcuts: Cmd/Ctrl+K or / -> search, g -> Grid/List, 1-4 -> modes, Esc -> close popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (e.key === "Escape") {
        setShowProfileMenu(false);
        setShowStatsPopover(false);
        setMobileNavOpen(false);
        return;
      }

      if (isTyping || activePost || showDirectory) return;

      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === "g") {
        setLayoutMode((prev) => (prev === "grid" ? "list" : "grid"));
      } else if (e.key === "1") {
        setActiveTab("briefing");
      } else if (e.key === "2") {
        setActiveTab("for-you");
      } else if (e.key === "3") {
        setActiveTab("deep-dives");
      } else if (e.key === "4") {
        setActiveTab("discussions");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePost, showDirectory]);

  const fetchMastery = useCallback(async () => {
    try {
      const res = await fetch("/api/user/mastery");
      if (res.ok) {
        const data: MasterySummary = await res.json();
        setMastery(data);
        setTodayReads(data.todayReads);
        setDailyGoal(data.dailyGoal);
      }
    } catch (err) {
      console.error("Failed to fetch mastery:", err);
    }
  }, []);

  const fetchCompanyData = useCallback(async () => {
    try {
      const [sourcesRes, suggestionsRes, customFeedsRes] = await Promise.all([
        fetch("/api/sources"),
        fetch("/api/sources/suggestions"),
        fetch("/api/custom-feeds"),
      ]);
      if (sourcesRes.ok) setAllSources(await sourcesRes.json());
      if (suggestionsRes.ok) setSuggestions(await suggestionsRes.json());
      if (customFeedsRes.ok) setCustomFeeds(await customFeedsRes.json());
    } catch (err) {
      console.error("Failed to fetch sources:", err);
    }
  }, []);

  const fetchFeed = useCallback(
    async (opts: {
      tab: FeedTab;
      cursorVal: number;
      append: boolean;
      search: string;
      sourceId: string;
      domain: string;
      region: string;
      folder: string;
      kindFilter: string;
      sort: FeedSort;
      focus: FeedFocus;
      seed: number;
      hideRead: boolean;
    }) => {
      if (opts.tab === "notebook") {
        setHighlightsLoading(true);
        try {
          const qs = opts.search ? `?search=${encodeURIComponent(opts.search)}` : "";
          const res = await fetch(`/api/highlights${qs}`);
          if (res.ok) {
            const data: HighlightItem[] = await res.json();
            setHighlights(data);
            setTotalMatches(data.length);
          }
        } finally {
          setHighlightsLoading(false);
          setLoading(false);
        }
        return;
      }

      if (opts.tab === "leaderboard") {
        setLeaderboardLoading(true);
        try {
          const res = await fetch("/api/leaderboard");
          if (res.ok) {
            const data: LeaderboardUser[] = await res.json();
            const q = opts.search.trim().toLowerCase();
            const filtered = q
              ? data.filter((u) => (u.name || "Developer").toLowerCase().includes(q))
              : data;
            setLeaderboard(filtered);
            setTotalMatches(filtered.length);
          }
        } finally {
          setLeaderboardLoading(false);
          setLoading(false);
        }
        return;
      }

      if (opts.tab === "discussions") {
        setDiscussionsLoading(true);
        try {
          const params = new URLSearchParams();
          if (opts.kindFilter) params.set("kind", opts.kindFilter);
          if (opts.search) params.set("search", opts.search);
          const qs = params.toString() ? `?${params.toString()}` : "";
          const res = await fetch(`/api/threads${qs}`);
          if (res.ok) {
            const data: InsightThreadItem[] = await res.json();
            setDiscussions(data);
            setTotalMatches(data.length);
          }
        } finally {
          setDiscussionsLoading(false);
          setLoading(false);
        }
        return;
      }

      if (opts.tab === "history") {
        setLoading(true);
        try {
          const res = await fetch("/api/history");
          if (res.ok) {
            const data: PostItem[] = await res.json();
            const tokens = opts.search
              .trim()
              .toLowerCase()
              .split(/\s+/)
              .filter(Boolean);
            const filtered =
              tokens.length > 0
                ? data.filter((p) => {
                    const hay = `${p.title} ${p.excerpt || ""} ${p.source.name} ${p.tags
                      .map((t) => `${t.label} ${t.domain}`)
                      .join(" ")}`.toLowerCase();
                    return tokens.every((tok) => hay.includes(tok));
                  })
                : data;
            setPosts(filtered);
            setTotalMatches(filtered.length);
            setCursor(null);
          }
        } finally {
          setLoading(false);
        }
        return;
      }

      const cacheKey = `${opts.tab}|${opts.search}|${opts.sourceId}|${opts.domain}|${opts.region}|${opts.folder}|${opts.sort}|${opts.focus}|${opts.seed}|${opts.hideRead}`;

      if (opts.append) {
        setLoadingMore(true);
      } else {
        // Cancel any previous in-flight feed query to prevent stale race conditions
        abortRef.current?.abort();
        abortRef.current = new AbortController();

        const cached = feedCacheRef.current.get(cacheKey);
        if (cached) {
          // Paint cached tab instantly (0ms) while silently revalidating in background
          setPosts(cached.posts);
          setCursor(cached.nextCursor);
          setTotalMatches(cached.totalCount);
          setLoading(false);
        } else {
          setLoading(true);
        }
      }

      try {
        const params = new URLSearchParams({
          tab: opts.tab,
          cursor: String(opts.cursorVal),
          limit: "18",
          sort: opts.sort,
          focus: opts.focus,
          seed: String(opts.seed),
        });
        if (opts.hideRead) params.set("hideRead", "true");
        if (opts.search) params.set("search", opts.search);
        if (opts.sourceId) params.set("sourceId", opts.sourceId);
        if (opts.domain) params.set("domain", opts.domain);
        if (opts.region && opts.region !== "All") params.set("region", opts.region);
        if (opts.tab === "bookmarks" && opts.folder) params.set("folder", opts.folder);

        const res = await fetch(`/api/feed?${params.toString()}`, {
          signal: opts.append ? undefined : abortRef.current?.signal,
        });
        if (res.ok) {
          const data = await res.json();
          const count = typeof data.totalCount === "number" ? data.totalCount : data.posts.length;
          if (opts.append) {
            setPosts((prev) => [...prev, ...data.posts]);
          } else {
            setPosts(data.posts);
            feedCacheRef.current.set(cacheKey, {
              posts: data.posts,
              nextCursor: data.nextCursor,
              totalCount: count,
            });
          }
          setTotalMatches(count);
          setCursor(data.nextCursor);
          if (data.bookmarkFolders) setBookmarkFolders(data.bookmarkFolders);
          if (data.latestPostAt) setLatestPostAt(data.latestPostAt);
          if (typeof data.todayReads === "number") setTodayReads(data.todayReads);
          if (typeof data.dailyGoal === "number") setDailyGoal(data.dailyGoal);
        }
      } catch (err: unknown) {
        if ((err as Error)?.name !== "AbortError") {
          console.error("Failed to fetch feed:", err);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchCompanyData();
    fetchMastery();
  }, [fetchCompanyData, fetchMastery]);

  useEffect(() => {
    // Skip redundant initial mount fetch when SSR already hydrated the default For You feed
    if (
      isFirstHydrationRef.current &&
      activeTab === "for-you" &&
      !activeSearch &&
      !selectedSource &&
      !selectedDomain &&
      selectedRegion === "All" &&
      !selectedFolder &&
      feedSort === "smart" &&
      feedFocus === "all" &&
      shuffleSeed === 1 &&
      !hideRead
    ) {
      isFirstHydrationRef.current = false;
      return;
    }
    isFirstHydrationRef.current = false;

    fetchFeed({
      tab: activeTab,
      cursorVal: 0,
      append: false,
      search: activeSearch,
      sourceId: selectedSource?.id || "",
      domain: selectedDomain,
      region: selectedRegion,
      folder: selectedFolder,
      kindFilter: discussionKind,
      sort: feedSort,
      focus: feedFocus,
      seed: shuffleSeed,
      hideRead,
    });
  }, [
    activeTab,
    activeSearch,
    selectedSource,
    selectedDomain,
    selectedRegion,
    selectedFolder,
    discussionKind,
    feedSort,
    feedFocus,
    shuffleSeed,
    hideRead,
    fetchFeed,
  ]);

  // Smooth infinite scroll (triggers 400px before bottom)
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || cursor === null || loading || loadingMore) return;
    if (
      activeTab === "history" ||
      activeTab === "briefing" ||
      activeTab === "leaderboard" ||
      activeTab === "discussions" ||
      activeTab === "notebook"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loadingMore && cursor !== null) {
          fetchFeed({
            tab: activeTab,
            cursorVal: cursor,
            append: true,
            search: activeSearch,
            sourceId: selectedSource?.id || "",
            domain: selectedDomain,
            region: selectedRegion,
            folder: selectedFolder,
            kindFilter: discussionKind,
            sort: feedSort,
            focus: feedFocus,
            seed: shuffleSeed,
            hideRead,
          });
        }
      },
      { rootMargin: "400px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    cursor,
    loading,
    loadingMore,
    activeTab,
    activeSearch,
    selectedSource,
    selectedDomain,
    selectedRegion,
    selectedFolder,
    discussionKind,
    feedSort,
    feedFocus,
    shuffleSeed,
    hideRead,
    fetchFeed,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => setActiveSearch(searchInput.trim()), 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const showToast = (msg: string) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(null), 4500);
  };

  const handleSyncFeeds = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await fetch("/api/ingest?force=true", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        // Always clear stale client cache so fresh articles or rotated unread picks render immediately
        feedCacheRef.current.clear();

        if (data.postsCreated > 0) {
          showToast(
            `Checked ${data.sourcesSucceeded ?? 70} feeds · Pulled ${data.postsCreated} new article${
              data.postsCreated === 1 ? "" : "s"
            }`
          );
          if (feedSort !== "latest") {
            setFeedSort("latest");
          } else {
            fetchFeed({
              tab: activeTab,
              cursorVal: 0,
              append: false,
              search: activeSearch,
              sourceId: selectedSource?.id || "",
              domain: selectedDomain,
              region: selectedRegion,
              folder: selectedFolder,
              kindFilter: discussionKind,
              sort: "latest",
              focus: feedFocus,
              seed: shuffleSeed,
              hideRead,
            });
          }
        } else {
          // No brand-new RSS articles published in the last few minutes -> rotate fresh unread picks from DB
          const nextSeed = shuffleSeed + 1;
          setShuffleSeed(nextSeed);
          setFeedSort("shuffle");
          const total = data.totalPostsInDb ? ` (${data.totalPostsInDb} indexed)` : "";
          showToast(
            `Checked ${data.sourcesSucceeded ?? 70} feeds · Up to date${total} — refreshed with fresh unread picks`
          );
        }
      } else {
        showToast("Sync failed — try again");
      }
    } catch {
      showToast("Sync error");
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveCustomFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customFeedName.trim();
    if (!trimmed || savingCustomFeed) return;
    setSavingCustomFeed(true);
    try {
      const res = await fetch("/api/custom-feeds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          domain: selectedDomain || null,
          region: selectedRegion !== "All" ? selectedRegion : null,
          query: activeSearch || null,
        }),
      });
      if (res.ok) {
        const created: CustomFeedItem = await res.json();
        setCustomFeeds((prev) => [created, ...prev]);
        setCustomFeedName("");
        setShowSaveFeedInput(false);
        showToast(`Pinned "${created.name}" to your sidebar`);
      }
    } finally {
      setSavingCustomFeed(false);
    }
  };

  const handleApplyCustomFeed = (cf: CustomFeedItem) => {
    setActiveTab("for-you");
    setSelectedSource(null);
    setSelectedDomain(cf.domain || "");
    setSelectedRegion(cf.region || "All");
    setSearchInput(cf.query || "");
    setActiveSearch(cf.query || "");
    setMobileNavOpen(false);
  };

  const handleDeleteCustomFeed = async (id: string) => {
    setCustomFeeds((prev) => prev.filter((c) => c.id !== id));
    await fetch(`/api/custom-feeds/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const handleDeleteHighlight = async (id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
    await fetch(`/api/highlights/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const updatePostState = (postId: string, updater: (p: PostItem) => PostItem) => {
    setPosts((prev) => prev.map((p) => (p.id === postId ? updater(p) : p)));
    setActivePost((prev) => (prev && prev.id === postId ? updater(prev) : prev));
  };

  const handleMarkRead = async (post: PostItem) => {
    if (post.isRead) return;
    updatePostState(post.id, (p) => ({ ...p, isRead: true }));

    try {
      const res = await fetch(`/api/posts/${post.id}/read`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser((prev) => ({ ...prev, ...data.user }));
          setTodayReads((n) => n + 1);
          fetchMastery();
        }
      }
    } catch (err) {
      console.error("Failed to mark read:", err);
    }
  };

  const handleOpenReader = (post: PostItem, openOnComments = false) => {
    setFocusComments(openOnComments);
    setActivePost(post);
    handleMarkRead(post);
  };

  const handleLike = async (postId: string) => {
    updatePostState(postId, (p) => {
      const next = !p.isLiked;
      return { ...p, isLiked: next, likesCount: Math.max(0, p.likesCount + (next ? 1 : -1)) };
    });
    await fetch(`/api/posts/${postId}/like`, { method: "POST" }).catch(() => {});
  };

  const handleRepost = async (postId: string) => {
    updatePostState(postId, (p) => {
      const next = !p.isReposted;
      return {
        ...p,
        isReposted: next,
        repostsCount: Math.max(0, p.repostsCount + (next ? 1 : -1)),
      };
    });
    await fetch(`/api/posts/${postId}/repost`, { method: "POST" }).catch(() => {});
  };

  const handleSave = async (postId: string, label: string = "Reading List") => {
    try {
      const res = await fetch(`/api/posts/${postId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      });
      if (res.ok) {
        const data = await res.json();
        updatePostState(postId, (p) => ({
          ...p,
          isSaved: data.saved,
          bookmarkLabel: data.saved ? data.label || label : null,
        }));
      }
    } catch (err) {
      console.error("Failed to save post:", err);
    }
  };

  const handleThreadCreated = (
    postId: string,
    updatedUser?: Partial<UserStats>,
    xpGained?: number
  ) => {
    updatePostState(postId, (p) => ({ ...p, threadsCount: (p.threadsCount || 0) + 1 }));
    if (updatedUser) setUser((prev) => ({ ...prev, ...updatedUser }));
    if (xpGained) showToast(`+${xpGained} Mastery XP earned`);
    fetchMastery();
  };

  const handleDiscussionReply = async (e: React.FormEvent, threadId: string) => {
    e.preventDefault();
    if (replyDraft.trim().length < 15) return;
    const res = await fetch(`/api/threads/${threadId}/replies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: replyDraft.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setDiscussions((prev) =>
        prev.map((t) =>
          t.id === threadId ? { ...t, replies: [...t.replies, data.reply] } : t
        )
      );
      if (data.user) setUser((prev) => ({ ...prev, ...data.user }));
      showToast(`+${data.xpAwarded} Mastery XP earned`);
      setReplyDraft("");
      setReplyOpenId(null);
      fetchMastery();
    }
  };

  const handleDiscussionUpvote = async (threadId: string) => {
    setDiscussions((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        const next = !t.isUpvoted;
        return {
          ...t,
          isUpvoted: next,
          upvotesCount: Math.max(0, t.upvotesCount + (next ? 1 : -1)),
        };
      })
    );
    await fetch(`/api/threads/${threadId}/upvote`, { method: "POST" }).catch(() => {});
  };

  const handleToggleFollow = async (sourceId: string) => {
    setAllSources((prev) =>
      prev.map((src) =>
        src.id === sourceId ? { ...src, isFollowed: !src.isFollowed } : src
      )
    );
    setSuggestions((prev) => prev.filter((s) => s.id !== sourceId));

    const res = await fetch(`/api/sources/${sourceId}/follow`, { method: "POST" });
    if (res.ok) {
      const suggestionsRes = await fetch("/api/sources/suggestions");
      if (suggestionsRes.ok) setSuggestions(await suggestionsRes.json());
    }
  };

  const handleSourceSubmitted = (newSource: CompanySource) => {
    setAllSources((prev) => {
      const exists = prev.some((s) => s.id === newSource.id);
      return exists
        ? prev.map((s) => (s.id === newSource.id ? newSource : s))
        : [newSource, ...prev];
    });
    showToast(`Added ${newSource.name} to your channels`);
  };

  const selectTab = (tab: FeedTab) => {
    setActiveTab(tab);
    setSelectedSource(null);
    setSelectedFolder("");
    setMobileNavOpen(false);
  };

  const followedCompanies = allSources.filter((s) => s.isFollowed);
  const nextLevelXp = user.level * 100;
  const xpPercent = Math.min(100, Math.round((user.xp / nextLevelXp) * 100));
  const goalComplete = todayReads >= dailyGoal;

  const navItems: { id: FeedTab; label: string; icon: typeof Sparkles }[] = [
    { id: "briefing", label: "Daily Briefing", icon: Sun },
    { id: "for-you", label: "For You", icon: Sparkles },
    { id: "deep-dives", label: "Deep Dives", icon: BookOpen },
    { id: "discussions", label: "Discussions", icon: MessageSquareText },
    { id: "popular", label: "Popular", icon: Flame },
    { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
    { id: "notebook", label: "Notebook", icon: Highlighter },
    { id: "history", label: "History", icon: Clock },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  const pageHeading = selectedSource
    ? selectedSource.name
    : selectedDomain
    ? selectedDomain
    : activeTab === "briefing"
    ? "Daily Briefing"
    : activeTab === "for-you"
    ? "For You"
    : activeTab === "deep-dives"
    ? "Deep Dives"
    : activeTab === "discussions"
    ? "Insight Threads"
    : activeTab === "popular"
    ? "Popular"
    : activeTab === "bookmarks"
    ? "Bookmarks"
    : activeTab === "notebook"
    ? "Engineering Notebook"
    : activeTab === "history"
    ? "Reading History"
    : "Leaderboard";

  const pageSubtitle = selectedSource
    ? `${selectedSource.region || "Global"} channel · Newest articles first`
    : activeTab === "briefing"
    ? `Finite daily digest (${todayReads}/${dailyGoal} daily goal) · Stay sharp without doomscrolling`
    : activeTab === "for-you"
    ? latestPostAt
      ? `Tailored to your industry & learning goals · Latest post ${formatRelativeTime(latestPostAt)}`
      : "Tailored to your industry and the skills you're learning next"
    : activeTab === "deep-dives"
    ? "Substantive long-form engineering & scientific pieces (5m+ reads)"
    : activeTab === "discussions"
    ? "Think, analyze, ask questions, and earn Mastery XP by teaching others"
    : activeTab === "popular"
    ? "Most synthesized and discussed articles across CoreFeed"
    : activeTab === "bookmarks"
    ? "Saved articles organized in custom folders"
    : activeTab === "notebook"
    ? "Key passages & engineering notes captured inside the Reader"
    : activeTab === "history"
    ? "Articles you've opened and analyzed"
    : "Top builders ranked by active learning XP";

  const showArticleFilters =
    activeTab !== "leaderboard" &&
    activeTab !== "discussions" &&
    activeTab !== "history" &&
    activeTab !== "notebook";

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between py-4 px-3">
      <div className="space-y-6 overflow-y-auto pr-1">
        <nav className="space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Learn &amp; Discover
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && !selectedSource;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-indigo-500/15 text-indigo-300 font-semibold"
                    : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]"
                }`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Pinned Custom Feeds */}
        {customFeeds.length > 0 && (
          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Pinned Feeds
            </p>
            <div className="space-y-0.5">
              {customFeeds.map((cf) => {
                const isActive =
                  activeTab === "for-you" &&
                  !selectedSource &&
                  (cf.domain || "") === selectedDomain &&
                  (cf.region || "All") === selectedRegion &&
                  (cf.query || "") === activeSearch;
                return (
                  <div
                    key={cf.id}
                    className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-indigo-500/15 text-indigo-300"
                        : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleApplyCustomFeed(cf)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <Pin className="w-3 h-3 flex-shrink-0 text-indigo-400" />
                      <span className="truncate">{cf.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomFeed(cf.id)}
                      aria-label={`Remove ${cf.name}`}
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Followed Channels */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5 pb-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              My Channels
            </p>
            <button
              type="button"
              onClick={() => {
                setShowDirectory(true);
                setMobileNavOpen(false);
              }}
              aria-label="Explore global channels"
              className="text-slate-400 hover:text-indigo-400 p-0.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {followedCompanies.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                setShowDirectory(true);
                setMobileNavOpen(false);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs text-slate-400 hover:text-indigo-300 hover:bg-white/[0.04] border border-dashed border-[#252C3B] transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              Browse 70+ channels
            </button>
          ) : (
            <div className="space-y-0.5">
              {followedCompanies.map((company) => {
                const isSelected = selectedSource?.id === company.id;
                return (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => {
                      setActiveTab("for-you");
                      setSelectedSource(isSelected ? null : company);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                      isSelected
                        ? "bg-indigo-500/15 text-indigo-300"
                        : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]"
                    }`}
                  >
                    <span className="truncate">{company.name}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        isSelected ? "bg-indigo-400" : "bg-slate-600"
                      }`}
                    />
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setShowDirectory(true);
                  setMobileNavOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 mt-1 rounded-xl text-xs text-slate-500 hover:text-indigo-300 hover:bg-white/[0.04] transition-colors"
              >
                <Compass className="w-3.5 h-3.5" />
                Explore &amp; add RSS
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="pt-3 mt-3 border-t border-[#1E2430] space-y-0.5">
        <Link
          href="/onboarding"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-emerald-300/90 hover:text-emerald-200 hover:bg-emerald-500/10 transition-colors"
        >
          <GraduationCap className="w-4 h-4" />
          Learning Goals
        </Link>
        <Link
          href="/settings"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Sticky Top Header Bar */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B0E14]/90 backdrop-blur-md border-b border-[#1E2430] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              selectTab("for-you");
              setSelectedDomain("");
              setSelectedRegion("All");
            }}
            className="flex items-center gap-2 text-left group"
          >
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center group-hover:bg-indigo-500/25 transition-colors">
              <Terminal className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="font-bold text-sm tracking-wide text-white hidden sm:inline">
              CoreFeed
            </span>
          </button>
        </div>

        {/* Center Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setActiveSearch(searchInput.trim());
          }}
          className="flex-1 max-w-xl"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search articles, VLSI, RecSys, Energy, Dairy, Neuro... (Enter)"
              className="w-full bg-[#12161F] border border-[#1E2430] rounded-xl pl-9 pr-14 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setActiveSearch("");
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 bg-[#0B0E14] border border-[#1E2430] rounded">
                ⌘K
              </kbd>
            )}
          </div>
        </form>

        {/* Right: Sync + Mastery Popover + Avatar */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onClick={handleSyncFeeds}
            disabled={syncing}
            title="Fetch latest articles from global RSS feeds"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#12161F] border border-[#1E2430] hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-indigo-400" : ""}`} />
            <span className="hidden md:inline">{syncing ? "Syncing..." : "Sync"}</span>
          </button>

          {/* Mastery & Daily Goal Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowStatsPopover((prev) => !prev);
                setShowProfileMenu(false);
                fetchMastery();
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#12161F] border border-[#1E2430] hover:border-slate-600 text-xs font-semibold transition-colors"
            >
              <span className="inline-flex items-center gap-1 text-amber-400">
                <Flame className="w-3.5 h-3.5" />
                {user.currentStreak}
              </span>
              <span className="text-slate-600">|</span>
              <span className={goalComplete ? "text-emerald-400" : "text-indigo-300"}>
                {todayReads}/{dailyGoal}
              </span>
              <span className="hidden sm:inline text-slate-600">|</span>
              <span className="hidden sm:inline text-indigo-300">Lv.{user.level}</span>
            </button>

            {showStatsPopover && (
              <div className="absolute right-0 mt-2 w-80 bg-[#181D29] border border-[#252C3B] rounded-2xl p-4 shadow-2xl z-50 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">Career Resilience Mastery</p>
                    <p className="text-[11px] text-slate-400">
                      Level {user.level} · {user.xp}/{nextLevelXp} XP
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Weekend Grace On
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-[#0B0E14] overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>

                {/* Daily Goal & Active Synthesis Stats */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-2">
                    <p className="text-[10px] text-slate-400">Today</p>
                    <p className="text-sm font-bold text-emerald-400 mt-0.5">
                      {todayReads}/{dailyGoal}
                    </p>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-2">
                    <p className="text-[10px] text-slate-400">Threads</p>
                    <p className="text-sm font-bold text-indigo-300 mt-0.5">
                      {mastery?.totalThreads ?? 0}
                    </p>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2430] rounded-xl p-2">
                    <p className="text-[10px] text-slate-400">Domains</p>
                    <p className="text-sm font-bold text-sky-300 mt-0.5">
                      {mastery?.domainsExplored ?? 0}/20
                    </p>
                  </div>
                </div>

                {/* Per-Domain Mastery Tracks */}
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Top Domain Mastery Tracks
                  </p>
                  {mastery && mastery.mastery.length > 0 ? (
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {mastery.mastery.slice(0, 5).map((m) => (
                        <div key={m.domain} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-200 truncate max-w-[175px]">
                              {m.domain}
                            </span>
                            <span className="text-indigo-300 font-semibold">
                              Lv.{m.level} ({m.xp} XP)
                            </span>
                          </div>
                          <div className="w-full h-1 rounded-full bg-[#0B0E14] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                m.intent === "learning" ? "bg-emerald-500" : "bg-indigo-500"
                              }`}
                              style={{ width: `${Math.max(10, m.progressPct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Read articles &amp; post Insight Threads to build per-domain Mastery across all 20 fields.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    selectTab("leaderboard");
                    setShowStatsPopover(false);
                  }}
                  className="w-full py-1.5 rounded-xl bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 text-xs font-semibold transition-colors"
                >
                  View Global Leaderboard
                </button>
              </div>
            )}
          </div>

          {/* Avatar Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu((prev) => !prev);
                setShowStatsPopover(false);
              }}
              aria-label="Account menu"
              className="flex items-center rounded-full ring-1 ring-[#252C3B] hover:ring-indigo-500 transition-all"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  user.image ||
                  `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                    user.name || "Dev"
                  )}`
                }
                alt={user.name || "User"}
                className="w-8 h-8 rounded-full"
              />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-[#181D29] border border-[#252C3B] rounded-xl py-1.5 shadow-2xl z-50">
                <div className="px-3.5 py-2 border-b border-[#252C3B]">
                  <p className="text-xs font-semibold text-white truncate">
                    {user.name || "Developer"}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                </div>

                <Link
                  href="/onboarding"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-emerald-300 hover:bg-white/5"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Edit Core &amp; Learning Goals
                </Link>

                <Link
                  href="/settings"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Account Settings
                </Link>

                <Link
                  href="/changelog"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                  Release Notes
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setShowDirectory(true);
                    setShowProfileMenu(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5"
                >
                  <Compass className="w-3.5 h-3.5 text-slate-400" />
                  Explore &amp; Add RSS Feeds
                </button>

                <div className="border-t border-[#252C3B] mt-1 pt-1">
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/login" })}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs text-rose-400 hover:bg-rose-500/10"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {syncNotice && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#181D29] border border-indigo-500/30 text-indigo-200 text-xs font-medium px-4 py-2.5 rounded-xl shadow-2xl">
          {syncNotice}
        </div>
      )}

      {/* 2-Column Body Shell */}
      <div className="flex flex-1 max-w-[1440px] w-full mx-auto">
        <aside className="hidden lg:block w-56 flex-shrink-0 border-r border-[#1E2430] sticky top-14 h-[calc(100vh-3.5rem)]">
          {sidebarContent}
        </aside>

        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-black/70 backdrop-blur-sm flex"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-64 h-full bg-[#0B0E14] border-r border-[#1E2430]"
            >
              {sidebarContent}
            </div>
          </div>
        )}

        {/* Main Content Canvas */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-5">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                  {pageHeading}
                </h1>
                {(selectedSource || selectedDomain || selectedRegion !== "All") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSource(null);
                      setSelectedDomain("");
                      setSelectedRegion("All");
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 bg-[#12161F] border border-[#1E2430] hover:border-slate-500 px-2.5 py-0.5 rounded-full"
                  >
                    Reset filters
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">{pageSubtitle}</p>
            </div>

            {showArticleFilters && (
              <div className="inline-flex bg-[#12161F] border border-[#1E2430] p-1 rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setLayoutMode("grid")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    layoutMode === "grid"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode("list")}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    layoutMode === "list"
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  List
                </button>
              </div>
            )}
          </div>

          {/* Compact 20-Domain & Global Region Filter Bar */}
          {showArticleFilters && (
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Intent Focus Pill: All | Core Stack | Skills to Learn */}
              {!selectedSource && activeTab !== "bookmarks" && (
                <div className="inline-flex items-center bg-[#12161F] border border-[#1E2430] rounded-xl p-0.5">
                  {(
                    [
                      { id: "all", label: "All Domains" },
                      { id: "core", label: "Core Stack" },
                      { id: "learning", label: "Skills to Learn" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFeedFocus(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        feedFocus === opt.id
                          ? opt.id === "learning"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : opt.id === "core"
                            ? "bg-sky-500/20 text-sky-300"
                            : "bg-indigo-500/20 text-indigo-300"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="relative inline-flex items-center">
                <Layers className="w-3.5 h-3.5 text-indigo-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedDomain}
                  onChange={(e) => setSelectedDomain(e.target.value)}
                  aria-label="Filter by domain"
                  className="bg-[#12161F] border border-[#1E2430] hover:border-slate-600 rounded-xl pl-8 pr-7 py-1.5 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">All 20 Domains</option>
                  {PILLARS.map((pillar) => (
                    <optgroup key={pillar} label={pillar}>
                      {DOMAINS.filter((d) => d.pillar === pillar).map((d) => (
                        <option key={d.name} value={d.name}>
                          {d.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="relative inline-flex items-center">
                <Globe2 className="w-3.5 h-3.5 text-sky-400 absolute left-3 pointer-events-none" />
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  aria-label="Filter by region"
                  className="bg-[#12161F] border border-[#1E2430] hover:border-slate-600 rounded-xl pl-8 pr-6 py-1.5 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r === "All" ? "All Regions" : r}
                    </option>
                  ))}
                </select>
              </div>

              <Link
                href="/onboarding"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 hover:bg-emerald-500/15 text-xs font-medium transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Tune Goals
              </Link>

              {/* Sort Mode Selector: Smart | Latest | Fresh Shuffle */}
              {activeTab !== "briefing" && (
                <div className="inline-flex items-center bg-[#12161F] border border-[#1E2430] rounded-xl p-0.5">
                  {(
                    [
                      { id: "smart", label: "Smart" },
                      { id: "latest", label: "Latest" },
                      { id: "shuffle", label: "Shuffle" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (opt.id === "shuffle") {
                          setFeedSort("shuffle");
                          setShuffleSeed((s) => s + 1);
                        } else {
                          setFeedSort(opt.id);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                        feedSort === opt.id
                          ? "bg-indigo-500/20 text-indigo-300"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {opt.id === "shuffle" && <Shuffle className="w-3 h-3" />}
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Hide Read Toggle */}
              <button
                type="button"
                onClick={() => setHideRead((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                  hideRead
                    ? "bg-indigo-500/15 border-indigo-500/35 text-indigo-300"
                    : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                Hide Read
              </button>

              {/* Save Active Filter Combo as Pinned Custom Feed */}
              {(selectedDomain || selectedRegion !== "All" || activeSearch) &&
                (!showSaveFeedInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomFeedName(
                        [
                          selectedDomain ? selectedDomain.split(",")[0] : "",
                          selectedRegion !== "All" ? selectedRegion : "",
                          activeSearch ? `"${activeSearch}"` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")
                          .slice(0, 48)
                      );
                      setShowSaveFeedInput(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 hover:bg-indigo-500/20 text-xs font-medium transition-colors"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    Pin Feed
                  </button>
                ) : (
                  <form
                    onSubmit={handleSaveCustomFeed}
                    className="inline-flex items-center gap-1.5 bg-[#12161F] border border-indigo-500/40 rounded-xl p-1"
                  >
                    <input
                      type="text"
                      value={customFeedName}
                      onChange={(e) => setCustomFeedName(e.target.value)}
                      placeholder="Custom feed name..."
                      className="bg-transparent px-2 py-0.5 text-xs text-white placeholder-slate-500 focus:outline-none w-36"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={savingCustomFeed || !customFeedName.trim()}
                      className="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold disabled:opacity-40"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSaveFeedInput(false)}
                      className="p-0.5 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ))}
            </div>
          )}

          {/* Active Search Summary Banner */}
          {activeSearch && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs">
              <div className="flex items-center gap-2 text-indigo-200">
                <Search className="w-3.5 h-3.5 text-indigo-400" />
                <span>
                  {loading
                    ? `Searching for "${activeSearch}"...`
                    : `Found ${totalMatches} match${totalMatches === 1 ? "" : "es"} for "${activeSearch}"`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {(selectedDomain || selectedRegion !== "All" || selectedSource) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDomain("");
                      setSelectedRegion("All");
                      setSelectedSource(null);
                    }}
                    className="text-[11px] font-semibold text-indigo-300 hover:text-white underline"
                  >
                    Search across all 20 domains
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setActiveSearch("");
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0B0E14] border border-[#1E2430] text-slate-300 hover:text-white text-[11px]"
                >
                  Clear <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Daily Briefing Goal Banner (Anti-Doomscroll Closure) */}
          {activeTab === "briefing" && (
            <div
              className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                goalComplete
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-[#12161F] border-[#1E2430]"
              }`}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2
                  className={`w-5 h-5 flex-shrink-0 ${
                    goalComplete ? "text-emerald-400" : "text-indigo-400"
                  }`}
                />
                <div>
                  <p className="text-xs font-bold text-white">
                    {goalComplete
                      ? `Daily Goal Complete (${todayReads}/${dailyGoal}) — You're caught up!`
                      : `Today's Intentional Briefing: ${todayReads} of ${dailyGoal} articles read`}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {goalComplete
                      ? "Consider publishing 1 Insight Thread (+25 Mastery XP) or closing the app guilt-free."
                      : "Curated top 8 unread articles tuned to your Learning Goals. Open any card to read and synthesize."}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bookmark Folder Pills */}
          {activeTab === "bookmarks" && bookmarkFolders.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedFolder("")}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  selectedFolder === ""
                    ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300"
                    : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                }`}
              >
                All Saved
              </button>
              {bookmarkFolders.map((folder) => (
                <button
                  key={folder.label}
                  type="button"
                  onClick={() => setSelectedFolder(folder.label)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    selectedFolder === folder.label
                      ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-300"
                      : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                  }`}
                >
                  <span>{folder.label}</span>
                  <span className="text-[10px] text-slate-500">{folder.count}</span>
                </button>
              ))}
            </div>
          )}

          {/* Dismissible Recommended Channels Strip */}
          {activeTab === "for-you" &&
            !selectedSource &&
            !dismissSuggestions &&
            followedCompanies.length < 3 &&
            suggestions.length > 0 && (
              <div className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                    <Compass className="w-4 h-4 text-indigo-400" />
                    Recommended channels for your topics
                  </div>
                  <button
                    type="button"
                    onClick={() => setDismissSuggestions(true)}
                    aria-label="Dismiss recommendations"
                    className="text-slate-500 hover:text-slate-300 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 5).map((source) => (
                    <button
                      key={source.id}
                      type="button"
                      onClick={() => handleToggleFollow(source.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B0E14] border border-[#1E2430] hover:border-indigo-500/50 text-xs text-slate-200 hover:text-indigo-300 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-400" />
                      {source.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setShowDirectory(true)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    Browse 70+ global channels →
                  </button>
                </div>
              </div>
            )}

          {/* View Body: Notebook | Discussions | Leaderboard | Article Feed */}
          {activeTab === "notebook" ? (
            <div className="space-y-4 max-w-4xl">
              {highlightsLoading ? (
                <div className="flex justify-center py-16">
                  <div className="w-7 h-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : highlights.length === 0 ? (
                <div className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-10 text-center space-y-2.5">
                  <Highlighter className="w-8 h-8 text-amber-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">
                    {activeSearch ? `No highlights matching "${activeSearch}"` : "Your Engineering Notebook is empty"}
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    Open any article in the Reader Drawer and highlight text (or click &ldquo;Highlight&rdquo;) to save key quotes &amp; personal takeaways here (+10–15 XP each).
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {highlights.map((h) => (
                    <article
                      key={h.id}
                      className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 space-y-3 hover:border-amber-500/30 transition-colors"
                    >
                      <blockquote className="text-sm text-slate-100 leading-relaxed border-l-2 border-amber-400 pl-3.5">
                        &ldquo;{h.quote}&rdquo;
                      </blockquote>
                      {h.note && (
                        <p className="text-xs text-amber-200/90 bg-amber-500/5 border border-amber-500/15 rounded-xl px-3.5 py-2 leading-relaxed">
                          <span className="font-semibold text-amber-300">Note:</span> {h.note}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                        <div className="flex items-center flex-wrap gap-2 min-w-0">
                          <a
                            href={h.post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-semibold text-indigo-300 hover:underline truncate max-w-md"
                          >
                            {h.post.title}
                            <ExternalLink className="w-3 h-3 flex-shrink-0" />
                          </a>
                          <span className="text-slate-500">· {h.post.sourceName}</span>
                          {h.post.domains.slice(0, 2).map((d) => (
                            <span
                              key={d}
                              className="text-[10px] px-2 py-0.5 rounded bg-[#0B0E14] border border-[#1E2430] text-slate-400"
                            >
                              {d}
                            </span>
                          ))}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500">
                          <span>{formatRelativeTime(h.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteHighlight(h.id)}
                            aria-label="Delete highlight"
                            className="text-slate-500 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "discussions" ? (
            <div className="space-y-4 max-w-4xl">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "", label: "All Threads" },
                  { id: "analysis", label: "Analyses" },
                  { id: "application", label: "Applications" },
                  { id: "question", label: "Open Questions (+25 XP to answer)" },
                  { id: "debate", label: "Debates" },
                ].map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setDiscussionKind(k.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      discussionKind === k.id
                        ? "bg-indigo-600 border-indigo-500 text-white"
                        : "bg-[#12161F] border-[#1E2430] text-slate-400 hover:text-white"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>

              {discussionsLoading ? (
                <div className="flex justify-center py-16">
                  <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : discussions.length === 0 ? (
                <div className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-10 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">No insight threads yet</p>
                  <p className="text-xs text-slate-400">
                    Open any article in your feed and answer its critical thinking prompt to start a thread and earn +25 Mastery XP.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {discussions.map((thread) => (
                    <div
                      key={thread.id}
                      className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center flex-wrap gap-2 text-xs">
                            <span className="font-semibold text-white">
                              {thread.user.name || "Engineer"}
                            </span>
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                              {thread.kind}
                            </span>
                            <span className="text-slate-500">
                              {formatRelativeTime(thread.createdAt)}
                            </span>
                          </div>
                          <a
                            href={thread.post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-indigo-300 hover:underline block"
                          >
                            On: {thread.post.title} ({thread.post.sourceName})
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDiscussionUpvote(thread.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                            thread.isUpvoted
                              ? "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
                              : "border-[#1E2430] text-slate-400 hover:text-white"
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          {thread.upvotesCount}
                        </button>
                      </div>

                      <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                        {thread.body}
                      </p>

                      {thread.replies.length > 0 && (
                        <div className="pl-3.5 border-l-2 border-[#1E2430] space-y-2 pt-1">
                          {thread.replies.map((rep) => (
                            <div key={rep.id} className="text-xs space-y-0.5">
                              <span className="font-semibold text-slate-200">
                                {rep.user.name || "Engineer"}
                              </span>
                              <span className="text-slate-500 ml-2 text-[10px]">
                                {formatRelativeTime(rep.createdAt)}
                              </span>
                              <p className="text-slate-400 leading-relaxed">{rep.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyOpenId === thread.id ? (
                        <form
                          onSubmit={(e) => handleDiscussionReply(e, thread.id)}
                          className="flex gap-2 pt-1"
                        >
                          <input
                            type="text"
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            placeholder="Write your answer or perspective (min 15 chars)..."
                            className="flex-1 bg-[#0B0E14] border border-[#1E2430] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            type="submit"
                            disabled={replyDraft.trim().length < 15}
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold"
                          >
                            Send
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyOpenId(thread.id);
                            setReplyDraft("");
                          }}
                          className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                        >
                          {thread.kind === "question"
                            ? "Answer this question (+25 XP)"
                            : "Reply to thread (+15 XP)"}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "leaderboard" ? (
            leaderboardLoading ? (
              <div className="flex justify-center py-20">
                <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="bg-[#12161F] border border-[#1E2430] rounded-2xl overflow-hidden max-w-3xl">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#0B0E14] text-[11px] uppercase tracking-wider text-slate-400 border-b border-[#1E2430]">
                    <tr>
                      <th className="px-5 py-3.5">Rank</th>
                      <th className="px-5 py-3.5">Builder</th>
                      <th className="px-5 py-3.5 text-center">Level</th>
                      <th className="px-5 py-3.5 text-right">Total XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2430]">
                    {leaderboard.map((entry, idx) => (
                      <tr
                        key={entry.id}
                        className={`hover:bg-white/[0.02] transition-colors ${
                          entry.id === user.id ? "bg-indigo-500/[0.06]" : ""
                        }`}
                      >
                        <td className="px-5 py-3.5 font-semibold text-slate-400">#{idx + 1}</td>
                        <td className="px-5 py-3.5 flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={
                              entry.image ||
                              `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
                                entry.name || "Dev"
                              )}`
                            }
                            alt=""
                            className="w-7 h-7 rounded-full border border-[#1E2430]"
                          />
                          <span className="font-medium text-white">
                            {entry.name || "Developer"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center font-semibold text-indigo-400">
                          Lv.{entry.level}
                        </td>
                        <td className="px-5 py-3.5 text-right font-medium text-slate-300">
                          {(entry.level - 1) * entry.level * 50 + entry.xp} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : loading ? (
            <div
              className={
                layoutMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                  : "flex flex-col gap-3 max-w-4xl"
              }
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-[#12161F] border border-[#1E2430] rounded-2xl overflow-hidden animate-pulse"
                >
                  {layoutMode === "grid" && <div className="h-40 bg-[#181D29]" />}
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-1/3 bg-[#181D29] rounded" />
                    <div className="h-4 w-5/6 bg-[#181D29] rounded" />
                    <div className="h-3 w-2/3 bg-[#181D29] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-[#12161F] border border-[#1E2430] rounded-2xl p-12 text-center max-w-xl mx-auto space-y-3">
              <p className="text-base font-semibold text-white">No articles found</p>
              <p className="text-xs text-slate-400">
                Try clearing your domain/region filter or click Sync to pull fresh posts from all 70+ global feeds.
              </p>
              <button
                type="button"
                onClick={handleSyncFeeds}
                disabled={syncing}
                className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                Sync Global Feeds
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div
                className={
                  layoutMode === "grid"
                    ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
                    : "flex flex-col gap-3 max-w-4xl"
                }
              >
                {posts.map((post) => (
                  <ArticleCard
                    key={post.id}
                    post={post}
                    layout={layoutMode}
                    existingFolders={bookmarkFolders.map((f) => f.label)}
                    onOpenReader={(p) => handleOpenReader(p, false)}
                    onPrefetch={handlePrefetchPost}
                    onOpenComments={(p) => handleOpenReader(p, true)}
                    onLike={handleLike}
                    onRepost={handleRepost}
                    onSave={handleSave}
                  />
                ))}
              </div>

              {cursor !== null && activeTab !== "history" && activeTab !== "briefing" && (
                <div ref={loadMoreRef} className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      fetchFeed({
                        tab: activeTab,
                        cursorVal: cursor,
                        append: true,
                        search: activeSearch,
                        sourceId: selectedSource?.id || "",
                        domain: selectedDomain,
                        region: selectedRegion,
                        folder: selectedFolder,
                        kindFilter: discussionKind,
                        sort: feedSort,
                        focus: feedFocus,
                        seed: shuffleSeed,
                        hideRead,
                      })
                    }
                    disabled={loadingMore}
                    className="px-6 py-2.5 rounded-xl bg-[#12161F] hover:bg-[#181D29] border border-[#1E2430] text-slate-300 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
                  >
                    {loadingMore ? "Loading more..." : "Load more articles"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile PWA Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0B0E14]/95 backdrop-blur-md border-t border-[#1E2430] grid grid-cols-5 px-1"
      >
        {[
          { id: "briefing" as FeedTab, label: "Briefing", icon: Sun },
          { id: "for-you" as FeedTab, label: "For You", icon: Sparkles },
          { id: "discussions" as FeedTab, label: "Discuss", icon: MessageSquareText },
          { id: "bookmarks" as FeedTab, label: "Saved", icon: Bookmark },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? "text-indigo-400" : "text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setShowDirectory(true)}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-slate-400 hover:text-indigo-400 transition-colors"
        >
          <Compass className="w-4 h-4" />
          <span>Channels</span>
        </button>
      </nav>

      {/* Slide-Over Reader Drawer with Active Learning Threads & Connected Reading */}
      <ReaderDrawer
        post={activePost}
        focusComments={focusComments}
        prefetchedContent={prefetchedContent}
        onClose={() => setActivePost(null)}
        onSelectRelatedPost={(related) => handleOpenReader(related, false)}
        onLike={handleLike}
        onRepost={handleRepost}
        onSave={handleSave}
        onThreadCreated={handleThreadCreated}
      />

      {/* Global Channels Directory + Submit Feed Modal */}
      <ChannelDirectoryModal
        open={showDirectory}
        sources={allSources}
        onClose={() => setShowDirectory(false)}
        onToggleFollow={handleToggleFollow}
        onSourceSubmitted={handleSourceSubmitted}
      />
    </div>
  );
}
