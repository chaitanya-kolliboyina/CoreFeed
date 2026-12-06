"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  Bookmark,
  Clock,
  Compass,
  Flame,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";
import ArticleCard from "@/components/feed/ArticleCard";
import ReaderDrawer from "@/components/feed/ReaderDrawer";
import ChannelDirectoryModal from "@/components/feed/ChannelDirectoryModal";
import {
  BookmarkFolder,
  CompanySource,
  FeedTab,
  LayoutMode,
  LeaderboardUser,
  PostItem,
  SuggestedSource,
  UserStats,
  formatRelativeTime,
} from "@/components/feed/types";

export default function FeedView({ initialUser }: { initialUser: UserStats }) {
  const [user, setUser] = useState<UserStats>(initialUser);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [latestPostAt, setLatestPostAt] = useState<string | null>(null);

  // Navigation & layout
  const [activeTab, setActiveTab] = useState<FeedTab>("for-you");
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(
    initialUser.layoutDensity === "compact" ? "list" : "grid"
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Filters & search
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [selectedSource, setSelectedSource] = useState<CompanySource | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string>("");
  const [bookmarkFolders, setBookmarkFolders] = useState<BookmarkFolder[]>([]);

  // Sources & suggestions
  const [allSources, setAllSources] = useState<CompanySource[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedSource[]>([]);
  const [showDirectory, setShowDirectory] = useState(false);
  const [dismissSuggestions, setDismissSuggestions] = useState(false);

  // Sub-views
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // Reader drawer
  const [activePost, setActivePost] = useState<PostItem | null>(null);
  const [focusComments, setFocusComments] = useState(false);

  // Header menus & sync
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showStatsPopover, setShowStatsPopover] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  // Cmd/Ctrl + K focuses search bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fetchCompanyData = useCallback(async () => {
    try {
      const [sourcesRes, suggestionsRes] = await Promise.all([
        fetch("/api/sources"),
        fetch("/api/sources/suggestions"),
      ]);
      if (sourcesRes.ok) {
        setAllSources(await sourcesRes.json());
      }
      if (suggestionsRes.ok) {
        setSuggestions(await suggestionsRes.json());
      }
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
      folder: string;
    }) => {
      if (opts.tab === "leaderboard") {
        setLeaderboardLoading(true);
        try {
          const res = await fetch("/api/leaderboard");
          if (res.ok) {
            setLeaderboard(await res.json());
          }
        } catch (err) {
          console.error("Failed to fetch leaderboard:", err);
        } finally {
          setLeaderboardLoading(false);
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
            const q = opts.search.trim().toLowerCase();
            const filtered = q
              ? data.filter(
                  (p) =>
                    p.title.toLowerCase().includes(q) ||
                    p.source.name.toLowerCase().includes(q)
                )
              : data;
            setPosts(filtered);
            setCursor(null);
          }
        } catch (err) {
          console.error("Failed to fetch history:", err);
        } finally {
          setLoading(false);
        }
        return;
      }

      if (opts.append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const params = new URLSearchParams({
          tab: opts.tab,
          cursor: String(opts.cursorVal),
          limit: "18",
        });
        if (opts.search) params.set("search", opts.search);
        if (opts.sourceId) params.set("sourceId", opts.sourceId);
        if (opts.tab === "bookmarks" && opts.folder) params.set("folder", opts.folder);

        const res = await fetch(`/api/feed?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (opts.append) {
            setPosts((prev) => [...prev, ...data.posts]);
          } else {
            setPosts(data.posts);
          }
          setCursor(data.nextCursor);
          if (data.bookmarkFolders) setBookmarkFolders(data.bookmarkFolders);
          if (data.latestPostAt) setLatestPostAt(data.latestPostAt);
        }
      } catch (err) {
        console.error("Failed to fetch feed:", err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchCompanyData();
  }, [fetchCompanyData]);

  useEffect(() => {
    fetchFeed({
      tab: activeTab,
      cursorVal: 0,
      append: false,
      search: activeSearch,
      sourceId: selectedSource?.id || "",
      folder: selectedFolder,
    });
  }, [activeTab, activeSearch, selectedSource, selectedFolder, fetchFeed]);

  // Debounce search typing smoothly
  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleSyncFeeds = async () => {
    if (syncing) return;
    setSyncing(true);
    setSyncNotice(null);

    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.cached) {
          setSyncNotice("Already synced recently");
        } else if (data.postsCreated > 0) {
          setSyncNotice(`Pulled ${data.postsCreated} new article${data.postsCreated === 1 ? "" : "s"}`);
          fetchFeed({
            tab: activeTab,
            cursorVal: 0,
            append: false,
            search: activeSearch,
            sourceId: selectedSource?.id || "",
            folder: selectedFolder,
          });
        } else {
          setSyncNotice("Feed is up to date");
        }
      } else {
        setSyncNotice("Sync failed — try again");
      }
    } catch {
      setSyncNotice("Sync error");
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncNotice(null), 4000);
    }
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
    try {
      await fetch(`/api/posts/${postId}/like`, { method: "POST" });
    } catch (err) {
      console.error("Failed to toggle like:", err);
    }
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
    try {
      await fetch(`/api/posts/${postId}/repost`, { method: "POST" });
    } catch (err) {
      console.error("Failed to toggle repost:", err);
    }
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
        if (activeTab === "bookmarks") {
          fetchFeed({
            tab: "bookmarks",
            cursorVal: 0,
            append: false,
            search: activeSearch,
            sourceId: "",
            folder: selectedFolder,
          });
        }
      }
    } catch (err) {
      console.error("Failed to save post:", err);
    }
  };

  const handleCommentAdded = (postId: string) => {
    updatePostState(postId, (p) => ({ ...p, commentsCount: p.commentsCount + 1 }));
  };

  const handleToggleFollow = async (sourceId: string) => {
    setAllSources((prev) =>
      prev.map((src) =>
        src.id === sourceId ? { ...src, isFollowed: !src.isFollowed } : src
      )
    );
    setSuggestions((prev) => prev.filter((s) => s.id !== sourceId));

    try {
      const res = await fetch(`/api/sources/${sourceId}/follow`, { method: "POST" });
      if (res.ok) {
        const suggestionsRes = await fetch("/api/sources/suggestions");
        if (suggestionsRes.ok) setSuggestions(await suggestionsRes.json());
        if (activeTab === "for-you") {
          fetchFeed({
            tab: "for-you",
            cursorVal: 0,
            append: false,
            search: activeSearch,
            sourceId: selectedSource?.id || "",
            folder: "",
          });
        }
      }
    } catch (err) {
      console.error("Failed to follow source:", err);
    }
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

  const navItems: { id: FeedTab; label: string; icon: typeof Sparkles }[] = [
    { id: "for-you", label: "For You", icon: Sparkles },
    { id: "popular", label: "Popular", icon: Flame },
    { id: "bookmarks", label: "Bookmarks", icon: Bookmark },
    { id: "history", label: "History", icon: Clock },
    { id: "leaderboard", label: "Leaderboard", icon: Trophy },
  ];

  const pageHeading = selectedSource
    ? selectedSource.name
    : activeTab === "for-you"
    ? "For You"
    : activeTab === "popular"
    ? "Popular"
    : activeTab === "bookmarks"
    ? "Bookmarks"
    : activeTab === "history"
    ? "Reading History"
    : "Leaderboard";

  const pageSubtitle = selectedSource
    ? "Latest engineering posts from this channel"
    : activeTab === "for-you"
    ? latestPostAt
      ? `Fresh engineering & deep-tech picks · Latest post ${formatRelativeTime(latestPostAt)}`
      : "Ranked by freshness, topics, and followed channels"
    : activeTab === "popular"
    ? "Most upvoted and discussed posts across CoreFeed"
    : activeTab === "bookmarks"
    ? "Saved articles organized in your custom folders"
    : activeTab === "history"
    ? "Articles you've opened and earned XP from"
    : "Top readers ranked by level and total XP";

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between py-4 px-3">
      <div className="space-y-6 overflow-y-auto pr-1">
        {/* Primary Navigation */}
        <nav className="space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Discover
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
              aria-label="Explore channels"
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
              Follow channels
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
                Explore all channels
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Settings Link */}
      <div className="pt-3 mt-3 border-t border-[#1E2430] space-y-0.5">
        <Link
          href="/settings"
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings &amp; Topics
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Sticky Top Header Bar */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B0E14]/90 backdrop-blur-md border-b border-[#1E2430] px-4 flex items-center justify-between gap-3">
        {/* Left: Menu + Brand */}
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
            onClick={() => selectTab("for-you")}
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

        {/* Center: Unified Global Search */}
        <div className="flex-1 max-w-xl">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search articles, channels, or topics..."
              className="w-full bg-[#12161F] border border-[#1E2430] rounded-xl pl-9 pr-14 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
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
        </div>

        {/* Right: Sync + XP Pill + Avatar Menu */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Live Feed Sync Button */}
          <button
            type="button"
            onClick={handleSyncFeeds}
            disabled={syncing}
            title="Fetch latest articles from RSS feeds"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#12161F] border border-[#1E2430] hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin text-indigo-400" : ""}`} />
            <span className="hidden md:inline">{syncing ? "Syncing..." : "Sync"}</span>
          </button>

          {/* Compact XP & Streak Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowStatsPopover((prev) => !prev);
                setShowProfileMenu(false);
              }}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#12161F] border border-[#1E2430] hover:border-slate-600 text-xs font-semibold transition-colors"
            >
              <span className="inline-flex items-center gap-1 text-amber-400">
                <Flame className="w-3.5 h-3.5" />
                {user.currentStreak}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-indigo-300">Lv.{user.level}</span>
            </button>

            {showStatsPopover && (
              <div className="absolute right-0 mt-2 w-64 bg-[#181D29] border border-[#252C3B] rounded-xl p-4 shadow-2xl z-50 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">Level {user.level}</span>
                  <span className="text-slate-400">
                    {user.xp} / {nextLevelXp} XP
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#0B0E14] overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1 text-center">
                  <div className="bg-[#0B0E14] border border-[#1E2430] rounded-lg p-2">
                    <p className="text-[10px] text-slate-400">Current Streak</p>
                    <p className="text-sm font-bold text-amber-400 mt-0.5">
                      {user.currentStreak}d
                    </p>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2430] rounded-lg p-2">
                    <p className="text-[10px] text-slate-400">Longest</p>
                    <p className="text-sm font-bold text-indigo-300 mt-0.5">
                      {user.longestStreak}d
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectTab("leaderboard");
                    setShowStatsPopover(false);
                  }}
                  className="w-full py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25 text-xs font-semibold transition-colors"
                >
                  View Leaderboard
                </button>
              </div>
            )}
          </div>

          {/* Profile Avatar Menu */}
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
                    {user.name || "Dev Sandbox"}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                </div>

                <Link
                  href="/settings"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400" />
                  Account Settings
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
                  Explore Channels
                </button>

                <Link
                  href="/onboarding"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  Edit Topics
                </Link>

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

      {/* Subtle Sync Toast */}
      {syncNotice && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#181D29] border border-indigo-500/30 text-indigo-200 text-xs font-medium px-4 py-2.5 rounded-xl shadow-2xl">
          {syncNotice}
        </div>
      )}

      {/* 2-Column Body Shell */}
      <div className="flex flex-1 max-w-[1440px] w-full mx-auto">
        {/* Desktop Slim Left Sidebar */}
        <aside className="hidden lg:block w-56 flex-shrink-0 border-r border-[#1E2430] sticky top-14 h-[calc(100vh-3.5rem)]">
          {sidebarContent}
        </aside>

        {/* Mobile Slide-Over Sidebar */}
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

        {/* Focused Main Content Area */}
        <div className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Clean View Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                  {pageHeading}
                </h1>
                {selectedSource && (
                  <button
                    type="button"
                    onClick={() => setSelectedSource(null)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 bg-[#12161F] border border-[#1E2430] hover:border-slate-500 px-2 py-0.5 rounded-full"
                  >
                    Clear filter
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-1">{pageSubtitle}</p>
            </div>

            {activeTab !== "leaderboard" && (
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="inline-flex bg-[#12161F] border border-[#1E2430] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setLayoutMode("grid")}
                    aria-label="Grid layout"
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
                    aria-label="List layout"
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
              </div>
            )}
          </div>

          {/* Bookmark Folder Pills (inline, zero extra wall) */}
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

          {/* Compact Dismissible Recommended Channels Strip (only when < 3 followed) */}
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
                    Browse all →
                  </button>
                </div>
              </div>
            )}

          {/* Active View Body */}
          {activeTab === "leaderboard" ? (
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
                      <th className="px-5 py-3.5">Reader</th>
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
                        <td className="px-5 py-3.5 font-semibold text-slate-400">
                          #{idx + 1}
                        </td>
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
                {activeTab === "bookmarks"
                  ? "Bookmark articles from your feed to organize them into folders here."
                  : activeTab === "history"
                  ? "Open any article in your feed to start building your reading history and streak."
                  : "Try clearing your search filter or clicking Sync to pull fresh posts."}
              </p>
              {activeTab === "for-you" && (
                <button
                  type="button"
                  onClick={handleSyncFeeds}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
                  Sync Live Feeds
                </button>
              )}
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
                    onOpenComments={(p) => handleOpenReader(p, true)}
                    onLike={handleLike}
                    onRepost={handleRepost}
                    onSave={handleSave}
                  />
                ))}
              </div>

              {cursor !== null && activeTab !== "history" && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      fetchFeed({
                        tab: activeTab,
                        cursorVal: cursor,
                        append: true,
                        search: activeSearch,
                        sourceId: selectedSource?.id || "",
                        folder: selectedFolder,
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

      {/* Slide-Over In-App Reader & Comments Drawer */}
      <ReaderDrawer
        post={activePost}
        focusComments={focusComments}
        onClose={() => setActivePost(null)}
        onLike={handleLike}
        onRepost={handleRepost}
        onSave={handleSave}
        onCommentAdded={handleCommentAdded}
      />

      {/* Company Channels Directory Modal */}
      <ChannelDirectoryModal
        open={showDirectory}
        sources={allSources}
        onClose={() => setShowDirectory(false)}
        onToggleFollow={handleToggleFollow}
      />
    </div>
  );
}
