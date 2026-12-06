"use client";

import { useState } from "react";
import {
  Bookmark,
  Check,
  ExternalLink,
  GitBranch,
  GraduationCap,
  Heart,
  MessageSquare,
  Repeat2,
} from "lucide-react";
import {
  PostItem,
  LayoutMode,
  formatRelativeTime,
  getReadMinutes,
  getSourceAccent,
} from "./types";

interface ArticleCardProps {
  post: PostItem;
  layout: LayoutMode;
  existingFolders: string[];
  onOpenReader: (post: PostItem) => void;
  onPrefetch?: (postId: string) => void;
  onLike: (postId: string) => void;
  onRepost: (postId: string) => void;
  onSave: (postId: string, label?: string) => void;
  onOpenComments: (post: PostItem) => void;
}

const DEFAULT_FOLDERS = ["Reading List", "Architecture", "Learning Goals", "Deep Tech"];

export default function ArticleCard({
  post,
  layout,
  existingFolders,
  onOpenReader,
  onPrefetch,
  onLike,
  onRepost,
  onSave,
  onOpenComments,
}: ArticleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showFolderMenu, setShowFolderMenu] = useState(false);
  const [customFolder, setCustomFolder] = useState("");

  const hasValidImage = Boolean(post.imageUrl) && !imgFailed;
  const quickFolders = Array.from(new Set([...existingFolders, ...DEFAULT_FOLDERS])).slice(0, 5);
  const discussionCount = (post.threadsCount || 0) + (post.commentsCount || 0);
  const isCrossDomain = (post.domains?.length || 0) >= 2;
  const initials = post.source.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (post.isSaved) {
      onSave(post.id);
      setShowFolderMenu(false);
    } else {
      setShowFolderMenu((prev) => !prev);
    }
  };

  const handleSaveToFolder = (e: React.MouseEvent | React.FormEvent, label: string) => {
    e.stopPropagation();
    e.preventDefault();
    onSave(post.id, label.trim() || "Reading List");
    setCustomFolder("");
    setShowFolderMenu(false);
  };

  const folderPopover = showFolderMenu && (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute right-0 bottom-10 z-30 w-56 bg-[#181D29] border border-[#2A3244] rounded-xl p-2.5 shadow-2xl"
    >
      <p className="text-[11px] font-semibold text-slate-400 px-1.5 pb-1.5">
        Save to folder
      </p>
      <div className="flex flex-col gap-0.5 mb-2">
        {quickFolders.map((folder) => (
          <button
            key={folder}
            type="button"
            onClick={(e) => handleSaveToFolder(e, folder)}
            className="text-left text-xs text-slate-200 hover:bg-indigo-500/15 hover:text-indigo-300 px-2 py-1.5 rounded-lg transition-colors truncate"
          >
            {folder}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => handleSaveToFolder(e, customFolder)}
        className="flex gap-1.5 pt-1.5 border-t border-[#252C3B]"
      >
        <input
          type="text"
          value={customFolder}
          onChange={(e) => setCustomFolder(e.target.value)}
          placeholder="New folder..."
          className="flex-1 min-w-0 bg-[#0B0E14] border border-[#252C3B] rounded-lg px-2 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
        >
          Add
        </button>
      </form>
    </div>
  );

  if (layout === "list") {
    return (
      <article
        onClick={() => onOpenReader(post)}
        onMouseEnter={() => onPrefetch?.(post.id)}
        onFocus={() => onPrefetch?.(post.id)}
        className={`group relative bg-[#12161F] border rounded-2xl p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer transition-all hover:border-slate-600/80 hover:bg-[#151A25] ${
          post.isRead ? "border-[#1B202C] opacity-80" : "border-[#1E2430]"
        }`}
      >
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex items-center flex-wrap gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
              {initials}
            </span>
            <span className="font-semibold text-slate-200 truncate max-w-[180px]">
              {post.source.name}
            </span>
            {post.source.region && post.source.region !== "US" && post.source.region !== "Global" && (
              <span className="text-[10px] font-medium text-slate-400 bg-[#0B0E14] border border-[#1E2430] px-1.5 py-0.5 rounded">
                {post.source.region}
              </span>
            )}
            <span className="text-slate-600">·</span>
            <span>{formatRelativeTime(post.publishedAt)}</span>
            <span className="text-slate-600">·</span>
            <span>{getReadMinutes(post.wordCount)}</span>
            {post.matchesCoreGoal && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 bg-sky-500/10 border border-sky-500/20 px-1.5 py-0.5 rounded-md">
                Core Stack
              </span>
            )}
            {post.matchesLearningGoal && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                <GraduationCap className="w-3 h-3" /> Learning
              </span>
            )}
            {isCrossDomain && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded-md">
                <GitBranch className="w-3 h-3" /> {post.domains!.length} Domains
              </span>
            )}
            {post.isRead && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-white/5 px-1.5 py-0.5 rounded-md">
                <Check className="w-3 h-3" /> Read
              </span>
            )}
          </div>

          <h3 className="text-base font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors leading-snug line-clamp-2">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
              {post.excerpt}
            </p>
          )}

          <div className="flex items-center justify-between pt-1.5 gap-3">
            <div className="flex items-center gap-1 relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike(post.id);
                }}
                aria-label="Like post"
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  post.isLiked
                    ? "text-rose-400 bg-rose-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${post.isLiked ? "fill-current" : ""}`} />
                <span>{post.likesCount}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenComments(post);
                }}
                aria-label="Open insight threads"
                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{discussionCount}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRepost(post.id);
                }}
                aria-label="Repost"
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  post.isReposted
                    ? "text-emerald-400 bg-emerald-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <Repeat2 className="w-3.5 h-3.5" />
                <span>{post.repostsCount}</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={handleBookmarkClick}
                  aria-label="Bookmark"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                    post.isSaved
                      ? "text-sky-400 bg-sky-500/10"
                      : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${post.isSaved ? "fill-current" : ""}`} />
                </button>
                {folderPopover}
              </div>

              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Open original article"
                className="inline-flex items-center p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="hidden sm:flex items-center gap-1.5">
              {post.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag.id}
                  className="text-[10px] font-medium text-slate-400 bg-[#0B0E14] border border-[#1E2430] px-2 py-0.5 rounded-md truncate max-w-[150px]"
                >
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {hasValidImage && (
          <div className="hidden sm:block w-32 h-24 rounded-xl overflow-hidden bg-[#0B0E14] border border-[#1E2430] flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.imageUrl!}
              alt=""
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        )}
      </article>
    );
  }

  // Default Grid Card
  return (
    <article
      onClick={() => onOpenReader(post)}
      onMouseEnter={() => onPrefetch?.(post.id)}
      onFocus={() => onPrefetch?.(post.id)}
      className={`group relative bg-[#12161F] border rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-all duration-200 hover:border-slate-600/80 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 ${
        post.isRead ? "border-[#1B202C] opacity-85" : "border-[#1E2430]"
      }`}
    >
      <div className="relative h-40 w-full overflow-hidden bg-[#0B0E14] border-b border-[#1E2430]">
        {hasValidImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.imageUrl!}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${getSourceAccent(
              post.source.name
            )} flex flex-col justify-between p-4`}
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-slate-200">
                {initials}
              </span>
              {post.source.region &&
                post.source.region !== "US" &&
                post.source.region !== "Global" && (
                  <span className="text-[10px] font-semibold text-slate-300 bg-black/40 border border-white/10 px-2 py-0.5 rounded-full">
                    {post.source.region}
                  </span>
                )}
            </div>
            <span className="text-[11px] font-medium text-slate-400/90 truncate">
              {post.source.name}
            </span>
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          {post.matchesCoreGoal && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300 bg-black/75 backdrop-blur-md border border-sky-500/30 px-2 py-0.5 rounded-full">
              Core
            </span>
          )}
          {post.matchesLearningGoal && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-black/75 backdrop-blur-md border border-emerald-500/30 px-2 py-0.5 rounded-full">
              <GraduationCap className="w-3 h-3" /> Learning
            </span>
          )}
          {isCrossDomain && !post.matchesCoreGoal && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-300 bg-black/75 backdrop-blur-md border border-indigo-500/30 px-2 py-0.5 rounded-full">
              <GitBranch className="w-3 h-3" /> Bridge
            </span>
          )}
        </div>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {post.isRead && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-200 bg-black/75 backdrop-blur-md border border-white/15 px-2 py-0.5 rounded-full">
              <Check className="w-3 h-3" /> Read
            </span>
          )}
          {post.isSaved && post.bookmarkLabel && (
            <span className="text-[10px] font-semibold text-sky-300 bg-black/75 backdrop-blur-md border border-sky-500/30 px-2 py-0.5 rounded-full max-w-[110px] truncate">
              {post.bookmarkLabel}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300 truncate">{post.source.name}</span>
            <span className="flex-shrink-0 text-slate-500">
              {formatRelativeTime(post.publishedAt)} · {getReadMinutes(post.wordCount)}
            </span>
          </div>

          <h3 className="text-[15px] font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors leading-snug line-clamp-2">
            {post.title}
          </h3>

          {post.excerpt && (
            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
              {post.excerpt}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 2).map((tag) => (
                <span
                  key={tag.id}
                  className="text-[10px] font-medium text-slate-400 bg-[#0B0E14] border border-[#1E2430] px-2 py-0.5 rounded-md truncate max-w-[150px]"
                >
                  #{tag.label}
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-[#1E2430]/80">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLike(post.id);
                }}
                aria-label="Like post"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  post.isLiked
                    ? "text-rose-400 bg-rose-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${post.isLiked ? "fill-current" : ""}`} />
                <span>{post.likesCount}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenComments(post);
                }}
                aria-label="Open insight threads"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{discussionCount}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRepost(post.id);
                }}
                aria-label="Repost"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  post.isReposted
                    ? "text-emerald-400 bg-emerald-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <Repeat2 className="w-3.5 h-3.5" />
                <span>{post.repostsCount}</span>
              </button>
            </div>

            <div className="flex items-center gap-0.5 relative">
              <button
                type="button"
                onClick={handleBookmarkClick}
                aria-label="Bookmark"
                className={`p-1.5 rounded-lg transition-colors ${
                  post.isSaved
                    ? "text-sky-400 bg-sky-500/10"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${post.isSaved ? "fill-current" : ""}`} />
              </button>
              {folderPopover}

              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Open original article"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
