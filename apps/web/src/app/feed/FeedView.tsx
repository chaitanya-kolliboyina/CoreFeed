"use client";

import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";

interface UserStats {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  xp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
}

interface PostItem {
  id: string;
  title: string;
  url: string;
  excerpt: string | null;
  publishedAt: string;
  wordCount: number | null;
  source: {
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

interface CompanySource {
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

interface SuggestedSource {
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

interface CommentItem {
  id: string;
  body: string;
  createdAt: string;
  user: {
    name: string | null;
    image: string | null;
  };
}

interface LeaderboardUser {
  id: string;
  name: string | null;
  image: string | null;
  level: number;
  xp: number;
}

export default function FeedView({ initialUser }: { initialUser: UserStats }) {
  const [user, setUser] = useState<UserStats>(initialUser);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [cursor, setCursor] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Tabs navigation: 'feed', 'popular', 'bookmarks', 'history', 'leaderboard'
  const [activeTab, setActiveTab] = useState<string>("feed");
  const [layoutMode, setLayoutMode] = useState<"grid" | "list">("list");

  // Search & Navigation
  const [feedSearch, setFeedSearch] = useState("");

  // Company management states
  const [allSources, setAllSources] = useState<CompanySource[]>([]);
  const [suggestions, setSuggestions] = useState<SuggestedSource[]>([]);
  const [showDirectory, setShowDirectory] = useState(false);
  const [directorySearchQuery, setDirectorySearchQuery] = useState("");
  const [selectedSourceFilter, setSelectedSourceFilter] = useState<string | null>(null);

  // Bookmark management states
  const [bookmarkPickerPostId, setBookmarkPickerPostId] = useState<string | null>(null);
  const [bookmarkLabelText, setBookmarkLabelText] = useState("");
  const [selectedBookmarkFolder, setSelectedBookmarkFolder] = useState<string | null>(null);

  // Comments states
  const [activeCommentsPostId, setActiveCommentsPostId] = useState<string | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  // History state
  const [historyPosts, setHistoryPosts] = useState<PostItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Fetch initial posts and company details on load
  useEffect(() => {
    fetchPosts(0, false, feedSearch);
    fetchCompanyData();
  }, []);

  // Sync actions on tab change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSelectedSourceFilter(null);
    setSelectedBookmarkFolder(null);

    if (tab === "leaderboard") {
      fetchLeaderboard();
    } else if (tab === "history") {
      fetchHistory();
    } else {
      fetchPosts(0, false, feedSearch);
    }
  };

  const fetchLeaderboard = async () => {
    setLeaderboardLoading(true);
    try {
      const res = await fetch("/api/leaderboard");
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data);
      }
    } catch (err) {
      console.error("Failed to fetch leaderboard:", err);
    } finally {
      setLeaderboardLoading(false);
    }
  };

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/history");
      if (res.ok) {
        const data = await res.json();
        setHistoryPosts(data);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Trigger search on debounce or press enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "history") {
      // client-side history search
    } else {
      fetchPosts(0, false, feedSearch);
    }
  };

  const fetchCompanyData = async () => {
    try {
      const [sourcesRes, suggestionsRes] = await Promise.all([
        fetch("/api/sources"),
        fetch("/api/sources/suggestions"),
      ]);

      if (sourcesRes.ok) {
        const data = await sourcesRes.json();
        setAllSources(data);
      }
      if (suggestionsRes.ok) {
        const data = await suggestionsRes.json();
        setSuggestions(data);
      }
    } catch (err) {
      console.error("Failed to load company sources data:", err);
    }
  };

  const fetchPosts = async (currentCursor: number, append: boolean, searchQuery: string = "") => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch(
        `/api/feed?cursor=${currentCursor}&limit=10&search=${encodeURIComponent(searchQuery)}`
      );
      if (res.ok) {
        const data = await res.json();
        if (append) {
          setPosts((prev) => [...prev, ...data.posts]);
        } else {
          setPosts(data.posts);
        }
        setCursor(data.nextCursor);
      }
    } catch (err) {
      console.error("Failed to fetch feed:", err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const updatePostInLists = (
    postId: string,
    updater: (post: PostItem) => PostItem
  ) => {
    setPosts((prev) => prev.map((post) => (post.id === postId ? updater(post) : post)));
    setHistoryPosts((prev) => prev.map((post) => (post.id === postId ? updater(post) : post)));
  };

  const handleLike = async (postId: string) => {
    updatePostInLists(postId, (post) => {
      const isLiked = !post.isLiked;
      return {
        ...post,
        isLiked,
        likesCount: Math.max(0, post.likesCount + (isLiked ? 1 : -1)),
      };
    });

    try {
      await fetch(`/api/posts/${postId}/like`, { method: "POST" });
    } catch (err) {
      console.error("Failed to toggle like:", err);
    }
  };

  const handleRepost = async (postId: string) => {
    updatePostInLists(postId, (post) => {
      const isReposted = !post.isReposted;
      return {
        ...post,
        isReposted,
        repostsCount: Math.max(0, post.repostsCount + (isReposted ? 1 : -1)),
      };
    });

    try {
      await fetch(`/api/posts/${postId}/repost`, { method: "POST" });
    } catch (err) {
      console.error("Failed to toggle repost:", err);
    }
  };

  const handleSaveToggle = async (postId: string, label: string = "Default") => {
    try {
      const res = await fetch(`/api/posts/${postId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label }),
      });
      if (res.ok) {
        const data = await res.json();
        updatePostInLists(postId, (post) => ({
          ...post,
          isSaved: data.saved,
          bookmarkLabel: data.saved ? data.label || label : null,
        }));
        setBookmarkPickerPostId(null);
        setBookmarkLabelText("");
      }
    } catch (err) {
      console.error("Failed to toggle save:", err);
    }
  };

  const handleRead = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post || post.isRead) return;

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isRead: true } : p))
    );

    try {
      const res = await fetch(`/api/posts/${postId}/read`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        }
      }
    } catch (err) {
      console.error("Failed to log read event:", err);
    }
  };

  const handleFollowSource = async (sourceId: string) => {
    setAllSources((prev) =>
      prev.map((src) =>
        src.id === sourceId ? { ...src, isFollowed: !src.isFollowed } : src
      )
    );
    setSuggestions((prev) => prev.filter((s) => s.id !== sourceId));

    try {
      const res = await fetch(`/api/sources/${sourceId}/follow`, {
        method: "POST",
      });
      if (res.ok) {
        fetchPosts(0, false, feedSearch);
        const suggestionsRes = await fetch("/api/sources/suggestions");
        if (suggestionsRes.ok) {
          const data = await suggestionsRes.json();
          setSuggestions(data);
        }
      }
    } catch (err) {
      console.error("Failed to follow source:", err);
    }
  };

  // Comments Actions
  const toggleComments = async (postId: string) => {
    if (activeCommentsPostId === postId) {
      setActiveCommentsPostId(null);
      setComments([]);
      return;
    }

    setActiveCommentsPostId(postId);
    setCommentsLoading(true);
    try {
      const res = await fetch(`/api/posts/[id]/comments`.replace("[id]", postId));
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error("Failed to load comments:", err);
    } finally {
      setCommentsLoading(false);
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!newCommentText.trim()) return;

    try {
      const res = await fetch(`/api/posts/[id]/comments`.replace("[id]", postId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newCommentText }),
      });
      if (res.ok) {
        const newComment = await res.json();
        setComments((prev) => [...prev, newComment]);
        setNewCommentText("");
        updatePostInLists(postId, (post) => ({
          ...post,
          commentsCount: post.commentsCount + 1,
        }));
      }
    } catch (err) {
      console.error("Failed to post comment:", err);
    }
  };

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const getEstimatedReadTime = (wordCount: number | null) => {
    if (!wordCount) return "1 min read";
    const mins = Math.ceil(wordCount / 200);
    return `${mins} min read`;
  };

  // Filter posts based on active filters
  const followedCompanies = allSources.filter((s) => s.isFollowed);

  // Compute posts to display based on tab
  let displayPosts = [...posts];
  if (activeTab === "popular") {
    displayPosts = [...posts].sort(
      (a, b) => b.likesCount + b.commentsCount - (a.likesCount + a.commentsCount)
    );
  } else if (activeTab === "bookmarks") {
    displayPosts = posts.filter((p) => p.isSaved);
  } else if (activeTab === "history") {
    displayPosts = [...historyPosts];
  }

  // Filter by sidebar channel selection
  if (selectedSourceFilter) {
    displayPosts = displayPosts.filter((p) => p.source.name === selectedSourceFilter);
  }

  // Group bookmarks by label
  const bookmarksByFolder: Record<string, PostItem[]> = {};
  posts
    .filter((p) => p.isSaved)
    .forEach((p) => {
      const folder = p.bookmarkLabel || "Default";
      if (!bookmarksByFolder[folder]) {
        bookmarksByFolder[folder] = [];
      }
      bookmarksByFolder[folder].push(p);
    });

  if (activeTab === "bookmarks" && selectedBookmarkFolder) {
    displayPosts = bookmarksByFolder[selectedBookmarkFolder] || [];
  }

  // Client side search filter for history and bookmarks
  if (feedSearch && (activeTab === "history" || activeTab === "bookmarks")) {
    displayPosts = displayPosts.filter(
      (p) =>
        p.title.toLowerCase().includes(feedSearch.toLowerCase()) ||
        p.source.name.toLowerCase().includes(feedSearch.toLowerCase())
    );
  }

  const nextLevelXp = user.level * 100;
  const xpPercentage = Math.min(100, Math.floor((user.xp / nextLevelXp) * 100));

  const filteredSources = allSources.filter((source) =>
    source.name.toLowerCase().includes(directorySearchQuery.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 lg:py-12 grid grid-cols-12 gap-6 items-start">
      {/* Left persistent sidebar navigation */}
      <aside className="col-span-12 md:col-span-3 lg:col-span-2 flex flex-col gap-6 md:sticky md:top-8">
        <div className="flex flex-col gap-1.5">
          <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-widest px-3 mb-1">
            Navigation
          </span>
          <button
            onClick={() => handleTabChange("feed")}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
              activeTab === "feed" && !selectedSourceFilter
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:text-white hover:bg-[#161b22]"
            }`}
          >
            <span>🏠</span> My Feed
          </button>
          <button
            onClick={() => handleTabChange("popular")}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
              activeTab === "popular"
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:text-white hover:bg-[#161b22]"
            }`}
          >
            <span>🔥</span> Popular
          </button>
          <button
            onClick={() => handleTabChange("bookmarks")}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
              activeTab === "bookmarks"
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:text-white hover:bg-[#161b22]"
            }`}
          >
            <span>🔖</span> Bookmarks
          </button>
          <button
            onClick={() => handleTabChange("history")}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
              activeTab === "history"
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:text-white hover:bg-[#161b22]"
            }`}
          >
            <span>📜</span> History
          </button>
          <button
            onClick={() => handleTabChange("leaderboard")}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
              activeTab === "leaderboard"
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                : "text-gray-400 hover:text-white hover:bg-[#161b22]"
            }`}
          >
            <span>🏆</span> Leaderboard
          </button>
          <a
            href="/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:bg-[#161b22] transition-all text-left"
          >
            <span>⚙️</span> Settings
          </a>
        </div>

        {/* Followed Company Channels */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-widest px-3 mb-1">
            My Channels
          </span>
          {followedCompanies.length === 0 ? (
            <span className="text-[10px] text-gray-500 italic px-3">
              No channels followed yet.
            </span>
          ) : (
            <div className="flex flex-col gap-1">
              {followedCompanies.map((company) => (
                <button
                  key={company.id}
                  onClick={() => {
                    setActiveTab("feed");
                    setSelectedSourceFilter(
                      selectedSourceFilter === company.name ? null : company.name
                    );
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left truncate ${
                    selectedSourceFilter === company.name
                      ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/20"
                      : "text-gray-400 hover:text-white hover:bg-[#161b22]"
                  }`}
                >
                  <span className="truncate">{company.name}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0 ml-1.5"></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>

      {/* Center Main Content Dashboard */}
      <section className="col-span-12 md:col-span-6 lg:col-span-7 flex flex-col gap-6">
        {/* Dynamic header and layout switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#21262d] pb-4 gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-extrabold text-white tracking-wide capitalize">
              {selectedSourceFilter ? `${selectedSourceFilter}` : activeTab === "feed" ? "My Feed" : activeTab}
            </h2>
            <span className="text-xs text-gray-400 font-medium">
              {activeTab === "feed" && "Relevance scoring based on interests"}
              {activeTab === "popular" && "Trending posts in the community"}
              {activeTab === "bookmarks" && "Your custom categorized folders"}
              {activeTab === "history" && "Articles completed"}
              {activeTab === "leaderboard" && "Ranked developers XP leaderboard"}
            </span>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Search Input */}
            {activeTab !== "leaderboard" && (
              <form onSubmit={handleSearchSubmit} className="relative flex-1 md:w-48">
                <input
                  type="text"
                  value={feedSearch}
                  onChange={(e) => setFeedSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full bg-[#161b22] border border-[#21262d] rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="absolute left-3 top-2 text-gray-500 text-xs">🔍</span>
              </form>
            )}

            {/* Density Layout Switcher */}
            {activeTab !== "leaderboard" && (
              <div className="flex bg-[#161b22] border border-[#21262d] p-1 rounded-xl">
                <button
                  onClick={() => setLayoutMode("list")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    layoutMode === "list"
                      ? "bg-indigo-600 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  List
                </button>
                <button
                  onClick={() => setLayoutMode("grid")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                    layoutMode === "grid"
                      ? "bg-indigo-600 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  Grid
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic sub-view rendering */}
        {activeTab === "leaderboard" ? (
          leaderboardLoading ? (
            <div className="flex justify-center py-20">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="bg-[#161b22] border border-[#21262d] rounded-2xl overflow-hidden shadow-xl">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-[#0d1117] text-xs font-bold text-gray-400 border-b border-[#21262d]">
                  <tr>
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">Developer</th>
                    <th className="px-6 py-4 text-center">Level</th>
                    <th className="px-6 py-4 text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {leaderboard.map((u, index) => (
                    <tr key={u.id} className="hover:bg-[#1f242c] transition-colors">
                      <td className="px-6 py-4 font-bold text-gray-400">
                        {index === 0 && "🥇"}
                        {index === 1 && "🥈"}
                        {index === 2 && "🥉"}
                        {index > 2 && `#${index + 1}`}
                      </td>
                      <td className="px-6 py-4 flex items-center gap-3">
                        <img
                          src={u.image || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.name || "User"}`}
                          alt={u.name || "User"}
                          className="w-7 h-7 rounded-full border border-indigo-500/30"
                        />
                        <span className="font-bold text-white">{u.name || "Dev Sandbox"}</span>
                      </td>
                      <td className="px-6 py-4 text-center font-extrabold text-indigo-400">
                        {u.level}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-gray-300">
                        {((u.level - 1) * u.level * 50) + u.xp} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === "bookmarks" && !selectedBookmarkFolder ? (
          /* Bookmarks Folder View */
          Object.keys(bookmarksByFolder).length === 0 ? (
            <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-12 text-center flex flex-col items-center gap-4">
              <span className="text-4xl">📂</span>
              <h4 className="text-lg font-bold text-white">No bookmarked folders</h4>
              <p className="text-gray-400 text-sm">Save posts and categorize them into custom collections.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(bookmarksByFolder).map(([folder, folderPosts]) => (
                <div
                  key={folder}
                  onClick={() => setSelectedBookmarkFolder(folder)}
                  className="bg-[#161b22] border border-[#21262d] hover:border-indigo-500/50 p-6 rounded-2xl cursor-pointer shadow-lg hover:translate-y-[-2px] transition-all flex flex-col gap-2"
                >
                  <span className="text-3xl">📁</span>
                  <h4 className="font-extrabold text-white text-base mt-2">{folder}</h4>
                  <span className="text-xs text-indigo-400 font-semibold">
                    {folderPosts.length} article{folderPosts.length !== 1 ? "s" : ""}
                  </span>
                </div>
              ))}
            </div>
          )
        ) : (
          /* Feed Views (Personalized Feed / History / Bookmarks Folder list / Popular) */
          loading || historyLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-gray-400 text-sm">Assembling feed content...</p>
            </div>
          ) : displayPosts.length === 0 ? (
            <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-12 text-center flex flex-col items-center gap-4">
              <span className="text-4xl">📭</span>
              <h4 className="text-lg font-bold text-white">Empty View</h4>
              <p className="text-gray-400 text-sm max-w-sm">
                No articles were found matching this section or search filter.
              </p>
              {selectedBookmarkFolder && (
                <button
                  onClick={() => setSelectedBookmarkFolder(null)}
                  className="text-xs font-bold text-indigo-400 hover:underline"
                >
                  ← Back to Folders
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Back to folders button if in folder */}
              {activeTab === "bookmarks" && selectedBookmarkFolder && (
                <button
                  onClick={() => setSelectedBookmarkFolder(null)}
                  className="self-start text-xs font-bold text-indigo-400 hover:underline flex items-center gap-1"
                >
                  ← Back to Bookmark Folders
                </button>
              )}

              {/* Responsive grid vs list switcher layout */}
              <div className={layoutMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 gap-4" : "flex flex-col gap-4"}>
                {displayPosts.map((post) => (
                  <article
                    key={post.id}
                    onClick={() => handleRead(post.id)}
                    className={`bg-[#161b22] border rounded-2xl p-5 flex flex-col gap-3 shadow-lg hover:shadow-xl hover:translate-y-[-2px] transition-all duration-300 relative group cursor-pointer ${
                      post.isRead ? "border-[#21262d] opacity-75" : "border-[#30363d] hover:border-indigo-500/50"
                    }`}
                  >
                    {/* Bookmark Label */}
                    {post.isSaved && post.bookmarkLabel && (
                      <span className="absolute top-4 right-4 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[9px] font-bold px-2 py-0.5 rounded-full">
                        📂 {post.bookmarkLabel}
                      </span>
                    )}

                    <div className="flex items-center justify-between gap-2 text-[10px] text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-indigo-400 hover:underline">
                          {post.source.name}
                        </span>
                        <span>•</span>
                        <span>{formatRelativeTime(post.publishedAt)}</span>
                        <span>•</span>
                        <span>{getEstimatedReadTime(post.wordCount)}</span>
                      </div>
                      <span className="bg-[#21262d] text-gray-300 px-2 py-0.5 rounded-full text-[9px]">
                        {post.tags[0]?.label || "Engineering"}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRead(post.id);
                        }}
                        className="text-base font-extrabold text-white hover:text-indigo-400 transition-colors leading-snug outline-none"
                      >
                        {post.title}
                      </a>
                      {post.excerpt && layoutMode === "list" && (
                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                          {post.excerpt}
                        </p>
                      )}
                    </div>

                    {/* Custom Bookmark Tag Dialog Box */}
                    {bookmarkPickerPostId === post.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-[#0d1117] border border-[#21262d] p-3 rounded-xl flex flex-col gap-2 mt-1"
                      >
                        <span className="text-[10px] font-bold text-gray-300">Folder Name:</span>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={bookmarkLabelText}
                            onChange={(e) => setBookmarkLabelText(e.target.value)}
                            placeholder="e.g. Space Science, Work..."
                            className="flex-1 bg-[#161b22] border border-[#30363d] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                          />
                          <button
                            onClick={() => handleSaveToggle(post.id, bookmarkLabelText || "Default")}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1 rounded-lg transition-all"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Social interaction tray */}
                    <div className="flex items-center justify-between border-t border-[#21262d] pt-2.5 mt-1">
                      <div className="flex gap-2">
                        {/* Like */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLike(post.id);
                          }}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                            post.isLiked
                              ? "bg-pink-500/10 border-pink-500/40 text-pink-500"
                              : "border-[#21262d] text-gray-400 hover:text-white hover:border-[#30363d]"
                          }`}
                        >
                          <span>❤️</span>
                          <span>{post.likesCount}</span>
                        </button>

                        {/* Repost */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRepost(post.id);
                          }}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                            post.isReposted
                              ? "bg-green-500/10 border-green-500/40 text-green-500"
                              : "border-[#21262d] text-gray-400 hover:text-white hover:border-[#30363d]"
                          }`}
                        >
                          <span>🔄</span>
                          <span>{post.repostsCount}</span>
                        </button>

                        {/* Comment */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleComments(post.id);
                          }}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                            activeCommentsPostId === post.id
                              ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-400"
                              : "border-[#21262d] text-gray-400 hover:text-white hover:border-[#30363d]"
                          }`}
                        >
                          <span>💬</span>
                          <span>{post.commentsCount}</span>
                        </button>

                        {/* Bookmark */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (post.isSaved) {
                              handleSaveToggle(post.id);
                            } else {
                              setBookmarkPickerPostId(bookmarkPickerPostId === post.id ? null : post.id);
                              setBookmarkLabelText("");
                            }
                          }}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border transition-all ${
                            post.isSaved
                              ? "bg-blue-500/10 border-blue-500/40 text-blue-400"
                              : "border-[#21262d] text-gray-400 hover:text-white hover:border-[#30363d]"
                          }`}
                        >
                          <span>🔖</span>
                        </button>
                      </div>

                      {!post.isRead && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRead(post.id);
                          }}
                          className="text-[9px] font-bold text-indigo-400 hover:text-white bg-indigo-500/10 hover:bg-indigo-500 border border-indigo-500/20 hover:border-indigo-500 px-2 py-1 rounded-lg transition-all"
                        >
                          +10 XP Mark Read
                        </button>
                      )}
                    </div>

                    {/* Discussion */}
                    {activeCommentsPostId === post.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="border-t border-[#21262d] pt-3 mt-1 flex flex-col gap-3"
                      >
                        <span className="text-[10px] font-bold text-gray-200">Discussion</span>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newCommentText}
                            onChange={(e) => setNewCommentText(e.target.value)}
                            placeholder="Write comment..."
                            className="flex-1 bg-[#0d1117] border border-[#21262d] rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                          />
                          <button
                            onClick={() => handleAddComment(post.id)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-3 py-1.5 rounded-xl transition-all"
                          >
                            Post
                          </button>
                        </div>

                        {commentsLoading ? (
                          <div className="flex justify-center py-2">
                            <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                          </div>
                        ) : comments.length === 0 ? (
                          <span className="text-[10px] text-gray-500 italic">No comments yet.</span>
                        ) : (
                          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                            {comments.map((comment) => (
                              <div
                                key={comment.id}
                                className="bg-[#0d1117] border border-[#21262d] p-2.5 rounded-xl flex gap-2.5"
                              >
                                <img
                                  src={comment.user.image || `https://api.dicebear.com/7.x/bottts/svg?seed=${comment.user.name || "User"}`}
                                  alt={comment.user.name || "User"}
                                  className="w-6 h-6 rounded-full border border-indigo-500/40"
                                />
                                <div className="flex flex-col min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-bold text-gray-300">{comment.user.name || "Dev"}</span>
                                    <span className="text-[9px] text-gray-500">{formatRelativeTime(comment.createdAt)}</span>
                                  </div>
                                  <p className="text-[10px] text-gray-400 mt-0.5 whitespace-pre-wrap">{comment.body}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {cursor !== null && activeTab !== "history" && activeTab !== "bookmarks" && (
                <button
                  onClick={() => fetchPosts(cursor, true, feedSearch)}
                  disabled={loadingMore}
                  className="w-full mt-4 py-3 rounded-2xl bg-[#161b22] hover:bg-[#21262d] border border-[#30363d] text-gray-300 text-sm font-semibold hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loadingMore ? (
                    <>
                      <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                      Loading more...
                    </>
                  ) : (
                    "Load More Articles"
                  )}
                </button>
              )}
            </div>
          )
        )}
      </section>

      {/* Right Stats Sidebar */}
      <aside className="col-span-12 md:col-span-3 lg:col-span-3 flex flex-col gap-6 md:sticky md:top-8">
        {/* User Card */}
        <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-5 shadow-xl flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <img
              src={user.image || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.name || "User"}`}
              alt={user.name || "User"}
              className="w-10 h-10 rounded-full border-2 border-indigo-500 shadow-md"
            />
            <div className="min-w-0">
              <h3 className="font-bold text-white truncate text-sm">
                {user.name || "Dev Sandbox"}
              </h3>
              <p className="text-[10px] text-gray-400 truncate">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[10px] font-bold">
              <span className="text-indigo-400 font-extrabold">Level {user.level}</span>
              <span className="text-gray-400">
                {user.xp} / {nextLevelXp} XP
              </span>
            </div>
            <div className="w-full bg-[#21262d] rounded-full h-2 overflow-hidden border border-[#30363d]">
              <div
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${xpPercentage}%` }}
              ></div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-[#21262d] pt-3">
            <div className="flex flex-col items-center p-2 bg-[#0d1117] rounded-xl border border-[#21262d]">
              <span className="text-lg">🔥</span>
              <span className="text-[9px] text-gray-400 mt-0.5">Streak</span>
              <span className="text-xs font-extrabold text-orange-500 mt-0.5">
                {user.currentStreak} day{user.currentStreak !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex flex-col items-center p-2 bg-[#0d1117] rounded-xl border border-[#21262d]">
              <span className="text-lg">🏆</span>
              <span className="text-[9px] text-gray-400 mt-0.5">Longest</span>
              <span className="text-xs font-extrabold text-yellow-500 mt-0.5">
                {user.longestStreak} day{user.longestStreak !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowDirectory(true)}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-lg"
          >
            🔍 Explore Companies
          </button>

          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="w-full py-2 rounded-xl border border-red-500/10 text-red-400 text-[10px] font-semibold hover:bg-red-500/5 transition-all text-center"
          >
            Sign Out
          </button>
        </div>

        {/* Suggested Companies Panel */}
        {suggestions.length > 0 && (
          <div className="bg-[#161b22] border border-[#21262d] rounded-2xl p-4 shadow-xl flex flex-col gap-3">
            <h4 className="text-xs font-bold text-white tracking-wide flex items-center gap-1.5">
              <span>💡</span> Suggested Channels
            </h4>
            <div className="flex flex-col gap-2.5">
              {suggestions.map((source) => (
                <div
                  key={source.id}
                  className="flex items-center justify-between gap-2 bg-[#0d1117] p-2.5 rounded-xl border border-[#21262d]"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-bold text-gray-200 truncate">
                      {source.name}
                    </span>
                    <span className="text-[9px] text-indigo-400 truncate">
                      {source.tags[0]?.label || "Engineering"}
                    </span>
                  </div>
                  <button
                    onClick={() => handleFollowSource(source.id)}
                    className="text-[9px] font-extrabold text-indigo-400 hover:text-white bg-indigo-500/10 hover:bg-indigo-500 border border-indigo-500/20 hover:border-indigo-500 px-2 py-1 rounded-lg transition-all flex-shrink-0"
                  >
                    + Follow
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Company Directory Modal */}
      {showDirectory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0d0f14]/80 backdrop-blur-md transition-all duration-300 animate-fadeIn">
          <div className="bg-[#161b22] border border-[#30363d] rounded-3xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#21262d] flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-white">Explore Company Channels</h3>
                <p className="text-xs text-gray-400 mt-1">
                  Follow specialized research groups, space agencies, and core engineering hubs
                </p>
              </div>
              <button
                onClick={() => setShowDirectory(false)}
                className="p-2 rounded-lg text-gray-400 hover:bg-[#21262d] hover:text-white transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Search Bar */}
            <div className="px-6 py-4 bg-[#0d1117] border-b border-[#21262d]">
              <input
                type="text"
                value={directorySearchQuery}
                onChange={(e) => setDirectorySearchQuery(e.target.value)}
                placeholder="Search engineering blogs, space programs, chip designers..."
                className="w-full bg-[#161b22] border border-[#30363d] rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>

            {/* Modal Grid */}
            <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSources.map((source) => (
                <div
                  key={source.id}
                  className="bg-[#0d1117] border border-[#21262d] rounded-2xl p-4 flex flex-col justify-between gap-4 hover:border-[#30363d] transition-all"
                >
                  <div>
                    <h4 className="font-bold text-white text-sm">{source.name}</h4>
                    <a
                      href={source.siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-indigo-400 hover:underline mt-1 block"
                    >
                      Visit Site →
                    </a>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {source.tags.map((t) => (
                        <span
                          key={t.id}
                          className="bg-[#161b22] text-gray-400 text-[9px] px-2 py-0.5 rounded-full border border-[#21262d]"
                        >
                          {t.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => handleFollowSource(source.id)}
                    className={`w-full py-2 rounded-xl text-xs font-bold border transition-all ${
                      source.isFollowed
                        ? "bg-[#21262d] border-[#30363d] text-gray-300 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 hover:content-['Unfollow']"
                        : "bg-indigo-600 hover:bg-indigo-700 border-transparent text-white"
                    }`}
                  >
                    {source.isFollowed ? "Following" : "+ Follow"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
