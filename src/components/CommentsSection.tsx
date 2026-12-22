import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, Pin, SlidersHorizontal, ThumbsUp, Trash2 } from 'lucide-react';
import type { CommentItem } from '../types';
import { useApp } from '../context/AppContext';
import { formatRelativeDate, formatViews, initialsOf } from '../lib/format';

interface CommentsSectionProps {
  videoId: string;
  isYouTube?: boolean;
  mobileCollapsible?: boolean;
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({
  videoId,
  isYouTube = false,
  mobileCollapsible = false,
}) => {
  const { user, profile, fetchComments, postComment, deleteComment, toggleCommentLike, openAuthModal } = useApp();
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'top' | 'newest'>('top');
  const [draft, setDraft] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [mobileExpanded, setMobileExpanded] = useState(!mobileCollapsible);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchComments(videoId)
      .then((res) => {
        if (!active) return;
        setComments(res.comments);
        setLikedIds(res.likedIds);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [videoId, fetchComments]);

  const topLevel = useMemo(() => {
    const roots = comments.filter((c) => !c.parent_id);
    return roots.sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return b.like_base_count - a.like_base_count;
    });
  }, [comments, sortBy]);

  const repliesByParent = useMemo(() => {
    const map = new Map<string, CommentItem[]>();
    for (const c of comments) {
      if (!c.parent_id) continue;
      const list = map.get(c.parent_id) || [];
      list.push(c);
      map.set(c.parent_id, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }
    return map;
  }, [comments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || submitting) return;
    setSubmitting(true);
    const created = await postComment(videoId, draft, null);
    setSubmitting(false);
    if (created) {
      setComments((prev) => [created, ...prev]);
      setDraft('');
      setComposerOpen(false);
    }
  };

  const handleReplySubmit = async (parentId: string) => {
    if (!replyDraft.trim()) return;
    const created = await postComment(videoId, replyDraft, parentId);
    if (created) {
      setComments((prev) => [...prev, created]);
      setReplyDraft('');
      setReplyingTo(null);
    }
  };

  const handleLike = async (comment: CommentItem) => {
    const currently = likedIds.has(comment.id);
    if (!user) {
      openAuthModal('Sign in to like comments.');
      return;
    }
    const nextLiked = await toggleCommentLike(comment.id, currently);
    setLikedIds((prev) => {
      const copy = new Set(prev);
      if (nextLiked) copy.add(comment.id);
      else copy.delete(comment.id);
      return copy;
    });
    if (nextLiked !== currently) {
      setComments((prev) =>
        prev.map((c) =>
          c.id === comment.id
            ? { ...c, like_base_count: Math.max(0, c.like_base_count + (nextLiked ? 1 : -1)) }
            : c
        )
      );
    }
  };

  const handleDelete = async (commentId: string) => {
    const ok = await deleteComment(commentId);
    if (ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent_id !== commentId));
    }
  };

  const topPreview = topLevel[0];

  if (isYouTube) {
    return (
      <section className="mt-6 rounded-xl bg-[var(--bg-chip)] p-4 text-sm text-[var(--text-secondary)] flex items-center gap-3">
        <MessageSquare className="w-5 h-5 shrink-0" />
        <span>Comments for imported YouTube videos are hosted directly on YouTube.</span>
      </section>
    );
  }

  return (
    <section className="mt-5">
      {/* Compact mobile teaser when collapsed */}
      {mobileCollapsible && !mobileExpanded && (
        <button
          type="button"
          onClick={() => setMobileExpanded(true)}
          className="lg:hidden w-full text-left rounded-xl bg-[var(--bg-chip)] p-3.5 mb-2"
        >
          <div className="flex items-center gap-2 text-sm font-bold">
            <span>Comments</span>
            <span className="text-[var(--text-secondary)] font-normal">{comments.length}</span>
          </div>
          {topPreview ? (
            <div className="flex items-center gap-2.5 mt-2">
              <span
                className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                style={{ backgroundColor: topPreview.author_color }}
              >
                {initialsOf(topPreview.author_name)}
              </span>
              <p className="text-[13px] text-[var(--text)] line-clamp-1">{topPreview.body}</p>
            </div>
          ) : (
            <p className="text-[13px] text-[var(--text-secondary)] mt-1">Tap to add a comment...</p>
          )}
        </button>
      )}

      <div className={mobileCollapsible && !mobileExpanded ? 'hidden lg:block' : 'block'}>
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-6">
            <h2 className="text-[18px] sm:text-[20px] font-bold">
              {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
            </h2>
            <button
              type="button"
              onClick={() => setSortBy((s) => (s === 'top' ? 'newest' : 'top'))}
              className="inline-flex items-center gap-2 text-sm font-semibold hover:opacity-75"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{sortBy === 'top' ? 'Top comments' : 'Newest first'}</span>
            </button>
          </div>
          {mobileCollapsible && (
            <button
              type="button"
              onClick={() => setMobileExpanded(false)}
              className="lg:hidden text-xs font-semibold text-[var(--text-secondary)]"
            >
              Collapse
            </button>
          )}
        </div>

        {/* Composer */}
        <form onSubmit={handleSubmit} className="flex gap-3 items-start mb-6">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#0F0F0F] dark:bg-white text-white dark:text-[#0F0F0F] font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              initialsOf(profile?.display_name || user?.email || 'G')
            )}
          </div>
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={draft}
              onFocus={() => {
                if (!user) {
                  openAuthModal('Sign in to post a comment.');
                  return;
                }
                setComposerOpen(true);
              }}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={user ? 'Add a comment...' : 'Sign in to add a comment...'}
              className="w-full bg-transparent border-b border-[var(--border)] focus:border-[#0F0F0F] dark:focus:border-white outline-none py-1.5 text-[14px] placeholder:text-[var(--text-secondary)]"
            />
            {composerOpen && user && (
              <div className="flex items-center justify-end gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraft('');
                    setComposerOpen(false);
                  }}
                  className="px-3.5 h-9 rounded-full text-sm font-semibold hover:bg-[var(--bg-hover)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!draft.trim() || submitting}
                  className="px-4 h-9 rounded-full text-sm font-semibold bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40"
                >
                  {submitting ? 'Posting...' : 'Comment'}
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Thread list */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex gap-3">
                <div className="w-9 h-9 rounded-full skeleton shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 rounded skeleton" />
                  <div className="h-4 w-4/5 rounded skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : topLevel.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
            No comments yet. Start the conversation!
          </p>
        ) : (
          <div className="space-y-5">
            {topLevel.map((comment) => {
              const replies = repliesByParent.get(comment.id) || [];
              const liked = likedIds.has(comment.id);
              const isMine = user && comment.user_id === user.id;
              return (
                <div key={comment.id} className="flex gap-3 items-start">
                  <div
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-full text-white text-sm font-bold flex items-center justify-center overflow-hidden shrink-0"
                    style={{ backgroundColor: comment.author_color }}
                  >
                    {comment.author_avatar ? (
                      <img src={comment.author_avatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      initialsOf(comment.author_name)
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {comment.is_pinned && (
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1 mb-0.5">
                        <Pin className="w-3 h-3" /> Pinned by {comment.author_name}
                      </p>
                    )}
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[13px] font-bold">
                        {comment.author_handle || comment.author_name}
                      </span>
                      <span className="text-[12px] text-[var(--text-secondary)]">
                        {formatRelativeDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-[14px] leading-relaxed mt-1 whitespace-pre-wrap break-words">
                      {comment.body}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <button
                        type="button"
                        onClick={() => void handleLike(comment)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] py-1"
                      >
                        <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current text-[var(--text)]' : ''}`} />
                        <span className="tabular-nums">
                          {comment.like_base_count > 0 ? formatViews(comment.like_base_count) : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            openAuthModal('Sign in to reply to comments.');
                            return;
                          }
                          setReplyingTo(replyingTo === comment.id ? null : comment.id);
                        }}
                        className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] px-2 py-1 rounded-full hover:bg-[var(--bg-hover)]"
                      >
                        Reply
                      </button>
                      {isMine && (
                        <button
                          type="button"
                          onClick={() => void handleDelete(comment.id)}
                          className="text-xs text-[var(--text-secondary)] hover:text-red-500 p-1 rounded-full hover:bg-[var(--bg-hover)]"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {replyingTo === comment.id && (
                      <div className="mt-2.5 flex gap-2 items-center">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder={`Reply to ${comment.author_handle || comment.author_name}...`}
                          className="flex-1 bg-transparent border-b border-[var(--border)] focus:border-[#0F0F0F] dark:focus:border-white outline-none py-1 text-sm"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(null);
                            setReplyDraft('');
                          }}
                          className="px-3 h-8 rounded-full text-xs font-semibold hover:bg-[var(--bg-hover)]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReplySubmit(comment.id)}
                          disabled={!replyDraft.trim()}
                          className="px-3.5 h-8 rounded-full text-xs font-semibold bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40"
                        >
                          Reply
                        </button>
                      </div>
                    )}

                    {/* Replies */}
                    {replies.length > 0 && (
                      <div className="mt-3 pl-3 border-l-2 border-[var(--border)] space-y-3">
                        {replies.map((r) => (
                          <div key={r.id} className="flex gap-2.5 items-start">
                            <div
                              className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                              style={{ backgroundColor: r.author_color }}
                            >
                              {initialsOf(r.author_name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[12px] font-bold">{r.author_handle || r.author_name}</span>
                                <span className="text-[11px] text-[var(--text-secondary)]">
                                  {formatRelativeDate(r.created_at)}
                                </span>
                              </div>
                              <p className="text-[13px] mt-0.5 break-words">{r.body}</p>
                              {user && r.user_id === user.id && (
                                <button
                                  type="button"
                                  onClick={() => void handleDelete(r.id)}
                                  className="text-[11px] text-[var(--text-secondary)] hover:text-red-500 mt-1"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
