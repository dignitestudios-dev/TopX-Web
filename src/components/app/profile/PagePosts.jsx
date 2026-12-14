import React, { useEffect, useState, useRef } from "react";
import {
  Heart,
  MessageCircle,
  Share2,
  MoreHorizontal,
  X,
  AlertTriangle,
  Zap,
  BarChart2,
  Repeat2,
} from "lucide-react";
import BoostPostModal from "../../global/BoostPostModal";
import BoostAnalyticsModal from "../../global/BoostAnalyticsModal";
import {
  getPostsByPageId,
  likePost,
  commentonpost,
  getcommentsofpost,
  elevatePost,
  demotePost,
  deletePost,
  editPost,
} from "../../../redux/slices/posts.slice";
import { getPageDetail } from "../../../redux/slices/pages.slice";
import { SuccessToast, ErrorToast } from "../../global/Toaster";
import { fetchMyBoosts } from "../../../redux/slices/boost.slice";
import { useDispatch, useSelector } from "react-redux";
import CommentsSection from "../../global/CommentsSection";
import SharePostModal from "../../global/SharePostModal";
import ShareToChatsModal from "../../global/ShareToChatsModal";
import PostStoryModal from "../../global/PostStoryModal";
import ShareRepostModal from "../../global/ShareRepostModal";
import ReportModal from "../../global/ReportModal";
import {
  sendReport,
  resetReportState,
} from "../../../redux/slices/reports.slice";
import { TiPin } from "react-icons/ti";
import { nofound, PostUnderReview } from "../../../assets/export";
import DeletePostModal from "../../global/DeletePostModal";
import { NavLink, useLocation, useNavigate } from "react-router";
import { getLinkPreview } from "../../../lib/helpers";
import LinkPreviewCard from "../../global/LinkPreviewCard";

const PagePosts = ({
  pageId,
  commentFilter = "all",
  isPageOwner = false,
  elevatedPosts = [],
  setIsProfilePostOpen,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const scrolledPostIdRef = useRef(null);
  const {
    pagepost,
    pagepostLoading,
    pageposterror,
    isLoading: postsUpdating,
  } = useSelector((state) => state.posts);
  const { commentsCountByPostId } = useSelector(
    (state) => state.postsfeed || {},
  );
  const { user } = useSelector((state) => state.auth);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [moreOpenPostId, setMoreOpenPostId] = useState(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportmodal, setReportmodal] = useState(false);
  const [reportPostId, setReportPostId] = useState(null);
  const [elevatePostId, setElevatePostId] = useState(null);
  const [elevateDuration, setElevateDuration] = useState("24h"); // "24h", "7d", "1m", "manual"
  const [elevateLoading, setElevateLoading] = useState(false);
  const [liked, setLiked] = useState({});
  const [showImageModal, setShowImageModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [openCommentsPostId, setOpenCommentsPostId] = useState(null);
  const [sharepost, setSharepost] = useState(false);
  const [showpopup, setShowpopup] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedOption, setSelectedOption] = useState("");

  const [existingMedia, setExistingMedia] = useState([]);
  const [currentImages, setCurrentImages] = useState([]);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deletedPostIds, setDeletedPostIds] = useState(new Set());
  const [deleteLoadingId, setDeleteLoadingId] = useState(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [editText, setEditText] = useState("");
  const [editFiles, setEditFiles] = useState([]);
  const [editFilePreviews, setEditFilePreviews] = useState([]);
  const [editSaving, setEditSaving] = useState(false);
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [selectedBoostPost, setSelectedBoostPost] = useState(null);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [selectedAnalyticsBoostId, setSelectedAnalyticsBoostId] = useState(null);
  const fileInputRef = useRef(null);

  const { reportSuccess, reportLoading } = useSelector(
    (state) => state.reports,
  );
  const { myBoosts } = useSelector((state) => state.boost || {});



  const options = [
    "Share to your Story",
    "Share with Topic Page",
    "Share in Individuals Chats",
    "Share in Group Chats",
  ];

  // Fetch posts on component mount
  useEffect(() => {
    if (pageId) {
      dispatch(
        getPostsByPageId({
          pageId: pageId,
          page: 1,
          limit: 100,
          filterType: commentFilter,
          commentFilter: commentFilter,
          applyFilter: true,
        })
      );
    }
  }, [pageId, commentFilter, dispatch]);

  console.log(pagepost, "pagepost");

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMins = Math.floor(diffTime / (1000 * 60));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    const targetPostId = location.state?.postId;
    if (!targetPostId || !pagepost?.length) return;
    if (scrolledPostIdRef.current === targetPostId) return;

    const el = document.getElementById(`post-${targetPostId}`);
    if (el) {
      scrolledPostIdRef.current = targetPostId;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [location.state?.postId, pagepost]);

  // Initialize likes from posts data
  useEffect(() => {
    if (pagepost && pagepost.length > 0) {
      const initialLikes = {};
      pagepost.forEach((post) => {
        initialLikes[post._id] = {
          isLiked: post.isLiked || false,
          likesCount: post.likesCount || 0,
        };
      });
      setLiked(initialLikes);
    }
  }, [pagepost]);

  const handleLikeClick = (postId, currentLikeStatus, currentLikesCount) => {
    const newLikeStatus = !currentLikeStatus;

    // Calculate new likes count
    const newLikesCount = newLikeStatus
      ? (currentLikesCount ?? 0) + 1
      : Math.max((currentLikesCount ?? 0) - 1, 0);

    // Optimistic update - update both isLiked and likesCount
    setLiked((prev) => ({
      ...prev,
      [postId]: {
        isLiked: newLikeStatus,
        likesCount: newLikesCount,
      },
    }));

    // Call API - Redux reducer will update the state automatically
    dispatch(
      likePost({ id: postId, likeToggle: newLikeStatus, isPost: true }),
    ).then((result) => {
      // If API call fails, revert the optimistic update
      if (result.type === "posts/likePost/rejected") {
        setLiked((prev) => ({
          ...prev,
          [postId]: {
            isLiked: currentLikeStatus,
            likesCount: currentLikesCount ?? 0,
          },
        }));
      }
    });
  };

  // Helper function to get like data for a post
  const getPostLikeData = (post) => {
    if (liked[post._id]) {
      return {
        isLiked: liked[post._id].isLiked,
        likesCount: liked[post._id].likesCount,
      };
    }
    return {
      isLiked: post.isLiked || false,
      likesCount: post.likesCount || 0,
    };
  };

  const openImageModal = (images) => {
    setCurrentImages(images);
    setCurrentImageIndex(0);
    setShowImageModal(true);
  };

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % currentImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex(
      (prev) => (prev - 1 + currentImages.length) % currentImages.length,
    );
  };

  useEffect(() => {
    if (reportSuccess) {
      // Optional: toast already handled globally in other places
      dispatch(resetReportState());
      setReportModalOpen(false);
      setReportPostId(null);
    }
  }, [reportSuccess, dispatch]);

  const handleReportSubmit = (reason) => {
    if (!reportPostId) return;
    dispatch(
      sendReport({
        reason,
        targetModel: "Post",
        targetId: reportPostId,
        isReported: true,
      }),
    );
    dispatch(getPostsByPageId({ pageId, page: 1, limit: 100 }));
  };

  // Loading State
  if (pagepostLoading) {
    return (
      <div className="max-w-2xl mx-auto p-4 bg-gray-50 min-h-screen">
        <div className="space-y-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="bg-white rounded-lg shadow-sm overflow-hidden p-4"
            >
              {/* Header Skeleton */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse"></div>
                <div className="flex-1">
                  <div className="h-3 bg-gray-200 rounded w-1/4 mb-2 animate-pulse"></div>
                  <div className="h-2 bg-gray-200 rounded w-1/3 animate-pulse"></div>
                </div>
              </div>

              {/* Image Skeleton */}
              <div className="h-72 bg-gray-200 rounded-lg mb-4 animate-pulse"></div>

              {/* Content Skeleton */}
              <div className="space-y-2 mb-4">
                <div className="h-3 bg-gray-200 rounded w-full animate-pulse"></div>
                <div className="h-3 bg-gray-200 rounded w-5/6 animate-pulse"></div>
              </div>

              {/* Actions Skeleton */}
              <div className="flex gap-4">
                <div className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                <div className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                <div className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error State
  if (pageposterror) {
    return (
      <div className="max-w-2xl mx-auto p-4 bg-gray-50 min-h-screen">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <div className=" flex justify-center">
            <img src={nofound} height={300} width={300} alt="" />
          </div>
          <p className="text-red-600 text-sm pt-10">{pageposterror}</p>
        </div>
      </div>
    );
  }

  // Merge elevatedPosts (from page) + normal page posts
  const mergedPosts = (() => {
    const base = (pagepost || []).filter((p) => !deletedPostIds.has(p._id));
    const activeElevated = (elevatedPosts || []).filter(
      (p) => !deletedPostIds.has(p._id),
    );

    if (!activeElevated || activeElevated.length === 0) return base;

    const baseIds = new Set(base.map((p) => p._id));
    const uniqueElevated = activeElevated.filter((p) => !baseIds.has(p._id));
    // Elevated posts first, then normal posts
    return [...uniqueElevated, ...base];
  })();

  // Empty State
  if (!mergedPosts || mergedPosts.length === 0) {
    return (
      <div className="max-w-2xl mx-auto p-4 bg-gray-50 min-h-screen">
        <div className="bg-gray-100 border border-gray-300 rounded-lg p-12 text-center">
          <div className=" flex justify-center">
            <img src={nofound} height={300} width={300} alt="" />
          </div>
          <p className="font-bold pt-4 text-black">No Posts Found</p>
        </div>
      </div>
    );
  }



  // Comment filter applies to comments inside posts, not the posts themselves
  const filteredPosts = mergedPosts || [];

  // Toggle Elevate modal
  const handleModalToggle = (postId = null) => {
    setIsModalOpen((prev) => !prev);
    setElevatePostId(postId);
    // Reset duration when opening
    if (!isModalOpen && postId) {
      setElevateDuration("24h");
    }
  };

  const handleElevateSave = async () => {
    if (!elevatePostId) return;
    try {
      setElevateLoading(true);
      await dispatch(
        elevatePost({ postId: elevatePostId, duration: elevateDuration }),
      ).unwrap();
      SuccessToast("Post elevated successfully");
      // Refresh page detail and posts so elevatedPosts updates
      if (pageId) {
        await dispatch(getPageDetail(pageId)).unwrap();
        await dispatch(
          getPostsByPageId({ pageId: pageId, page: 1, limit: 100 }),
        ).unwrap();
      }
      setIsModalOpen(false);
      setElevatePostId(null);
    } catch (error) {
      console.error("Failed to elevate post:", error);
      ErrorToast(error || "Failed to elevate post");
    } finally {
      setElevateLoading(false);
    }
  };

  const handleUnelevate = async (postId) => {
    try {
      setElevateLoading(true);
      // Call demote endpoint to unelevate post
      await dispatch(demotePost(postId)).unwrap();
      SuccessToast("Post unelevated successfully");
      // Refresh page detail and posts so elevatedPosts updates
      if (pageId) {
        await dispatch(getPageDetail(pageId)).unwrap();
        await dispatch(
          getPostsByPageId({ pageId: pageId, page: 1, limit: 100 }),
        ).unwrap();
      }
    } catch (error) {
      console.error("Failed to unelevate post:", error);
      ErrorToast(error || "Failed to unelevate post");
    } finally {
      setElevateLoading(false);
    }
  };

  const handleDeletePost = (postOrId) => {
    setSelectedPost(postOrId);
    setDeleteModal(true);
  };

  const openEditModal = (post) => {
    setEditingPost(post);
    setEditText(post.bodyText || "");
    setEditFiles([]);
    setEditFilePreviews([]);
    setExistingMedia(post.media); // array

    setEditModalOpen(true);
  };

  const removeExistingMedia = (id) => {
    setExistingMedia((prev) => prev.filter((m) => m._id !== id));
  };

  const handleEditFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    setEditFiles((prev) => [...prev, ...files]); // 👈 merge

    const previews = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      type: file.type.startsWith("video/") ? "video" : "image",
    }));

    setEditFilePreviews((prev) => [...prev, ...previews]);
  };

  const handleImageClick = () => {
    fileInputRef.current?.click();
  };

  const removeEditFile = (index) => {
    const newFiles = editFiles.filter((_, i) => i !== index);
    const newPreviews = editFilePreviews.filter((_, i) => i !== index);
    setEditFiles(newFiles);
    setEditFilePreviews(newPreviews);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleEditSave = async () => {
    if (!editingPost) return;

    try {
      setEditSaving(true);

      const formData = new FormData();

      formData.append("bodyText", editText || "");

      // New media files
      editFiles.forEach((file) => {
        formData.append("media", file);
      });

      // Existing media
      // assume existingMedia is an array of objects with "_id" property
      if (existingMedia.length > 0) {
        existingMedia.forEach((media, index) => {
          // send only the _id of the media
          formData.append(`existingMedia[${index}]`, media._id);
        });
      } else {
        // if empty, send empty array string
        formData.append("existingMedia", JSON.stringify([]));
      }

      // ✅ Add keywords from editingPost
      const postKeywords = editingPost.keywords || []; // <- make sure to define
      postKeywords.forEach((keyword, index) => {
        formData.append(`keywords[${index}]`, keyword);
      });

      await dispatch(editPost({ postId: editingPost._id, formData })).unwrap();

      setEditModalOpen(false);
      setEditingPost(null);
      setEditFiles([]);
      setEditFilePreviews([]);
      setExistingMedia([]);
    } catch (err) {
      console.error(err);
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteModal = async () => {
    const targetPostId =
      typeof selectedPost === "string" ? selectedPost : selectedPost?._id;
    if (!targetPostId) {
      setDeleteModal(false);
      return;
    }

    try {
      setDeleteLoading(true);

      const isElevatedPost =
        selectedPost?.isElevated ||
        elevatedPosts?.some((p) => p._id === targetPostId);

      if (isElevatedPost) {
        try {
          await dispatch(demotePost(targetPostId)).unwrap();
        } catch (demoteErr) {
          console.warn("Demote before delete:", demoteErr);
        }
      }

      await dispatch(deletePost({ postId: targetPostId })).unwrap();

      setDeletedPostIds((prev) => new Set([...prev, targetPostId]));

      SuccessToast("Post deleted successfully");
      setDeleteModal(false);
      setSelectedPost(null);

      if (pageId) {
        dispatch(getPageDetail(pageId));
        dispatch(
          getPostsByPageId({
            pageId: pageId,
            page: 1,
            limit: 100,
            filterType: commentFilter,
            commentFilter: commentFilter,
            applyFilter: true,
          }),
        );
      }
    } catch (error) {
      console.error("Failed to delete post:", error);
      ErrorToast(error || "Failed to delete post");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 bg-gray-50 min-h-screen">
      {/* Posts List */}
      <div className="space-y-6">
        {filteredPosts.length === 0 ? (
          <div className="bg-gray-100 border border-gray-300 rounded-lg p-12 text-center">
            <p className="text-gray-600 font-medium">📝 No posts found</p>
            <p className="text-gray-500 text-sm mt-1">
              No posts match the selected filter
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => {
            // Page + author avatar setup
            const pageDisplayName = post.page?.name || post.author?.name || "";
            const nameParts = pageDisplayName.split(" ");
            const pageInitials =
              (nameParts[0]?.[0] || "").toUpperCase() +
              (nameParts[1]?.[0] || "").toUpperCase();
            const authorInitial =
              post?.author?.name?.[0]?.toUpperCase() || pageInitials[0] || "";
            const hasMedia = Array.isArray(post.media) && post.media.length > 0;
            const linkData = getLinkPreview(post.bodyText || post.text);

            return (
              <div
                key={post._id}
                id={`post-${post._id}`}
                className="bg-white relative pb-6 rounded-lg shadow-sm "
              >
                {/* Header */}
                <div className="p-4 flex items-center justify-between border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      {/* Page avatar - show page image if available, otherwise initials */}
                      {post.page?.image ? (
                        <img
                          src={post.page.image}
                          alt={post.page.name || "Page"}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-amber-800 text-white flex justify-center items-center rounded-full capitalize text-sm font-semibold">
                          {pageInitials || authorInitial}
                        </div>
                      )}

                      {/* Author avatar - small circle at corner */}
                      {post.author.profilePicture ? (
                        <img
                          src={post.author.profilePicture}
                          alt={post.author.name}
                          className="w-5 h-5 absolute -right-1 -bottom-0 rounded-full object-cover border border-white"
                        />
                      ) : (
                        <div className="w-5 h-5 absolute cursor-pointer -right-1 -bottom-0 text-[10px] bg-purple-800 text-white flex justify-center items-center rounded-full capitalize">
                          {authorInitial}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm">
                        {post.author.name}
                      </p>

                      {post.isElevated && <TiPin />}

                      {post?.isBoosted && (
                        <span className="inline-flex items-center gap-1 bg-gradient-to-r from-orange-500 to-[#DE4B12] text-white px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                          <Zap className="w-2.5 h-2.5 fill-white" />
                          <span>Boosted</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="relative">
                    {(() => {
                      const isMyPost =
                        post?.author?._id === user?._id ||
                        post?.author === user?._id ||
                        post?.user?._id === user?._id ||
                        post?.user === user?._id;
                      return null;
                    })()}
                    <button
                      onClick={() =>
                        setMoreOpenPostId(
                          moreOpenPostId === post._id ? null : post._id,
                        )
                      }
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <MoreHorizontal className="w-5 h-5 text-gray-500" />
                    </button>

                    {moreOpenPostId === post._id && (
                      <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                        {/* Elevate / Unelevate (keep for page owner) */}
                        {isPageOwner && (
                          post.isElevated ? (
                            <button
                              className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                              disabled={elevateLoading}
                              onClick={() => {
                                setMoreOpenPostId(null);
                                handleUnelevate(post._id);
                              }}
                            >
                              {elevateLoading ? "Updating..." : "Unelevate Post"}
                            </button>
                          ) : (
                            <button
                              className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                              onClick={() => {
                                setMoreOpenPostId(null);
                                handleModalToggle(post._id);
                              }}
                            >
                              Elevate Post
                            </button>
                          )
                        )}

                        {/* If this is a shared post: show only Delete (no Edit) */}
                        {post?.sharedBy ? (
                          <button
                            onClick={() => {
                              setMoreOpenPostId(null);
                              setSelectedPost(post);
                              setDeleteModal(true);
                              setShowpopup(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                          >
                            Delete
                          </button>
                        ) : ((post?.author?._id === user?._id || post?.author === user?._id || post?.user?._id === user?._id || post?.user === user?._id) || isPageOwner) ? (
                          <>
                            {/* Author options */}
                            {(post?.author?._id === user?._id || post?.author === user?._id || post?.user?._id === user?._id || post?.user === user?._id) && (
                              <>
                                <button
                                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                                  onClick={() => {
                                    setMoreOpenPostId(null);
                                    openEditModal(post);
                                  }}
                                >
                                  Edit Post
                                </button>
                                <button
                                  className="w-full text-left px-4 py-2 text-sm text-orange-600 font-semibold hover:bg-orange-50 transition-colors flex items-center gap-1.5"
                                  onClick={() => {
                                    setMoreOpenPostId(null);
                                    setSelectedBoostPost(post);
                                    setBoostModalOpen(true);
                                  }}
                                >
                                  <Zap className="w-4 h-4 text-orange-500" />
                                  <span>Boost Post</span>
                                </button>
                                {(post?.isBoosted || post?.boostId || post?.boost) && (
                                  <button
                                    className="w-full text-left px-4 py-2 text-sm text-blue-600 font-semibold hover:bg-blue-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                                    onClick={async () => {
                                      setMoreOpenPostId(null);
                                      setSelectedBoostPost(post);
                                      let id = post?.boostId || post?.boost?._id;
                                      if (!id) {
                                        try {
                                          const res = await dispatch(fetchMyBoosts({ page: 1, limit: 50 })).unwrap();
                                          const match = (res?.boosts || myBoosts || []).find(
                                            (b) => b.post === post?._id || b.post?._id === post?._id
                                          );
                                          id = match?._id;
                                        } catch (e) {
                                          console.error("fetchMyBoosts error:", e);
                                        }
                                      }
                                      setSelectedAnalyticsBoostId(id);
                                      setAnalyticsModalOpen(true);
                                    }}
                                  >
                                    <BarChart2 className="w-4 h-4 text-blue-500" />
                                    <span>Boost Analytics</span>
                                  </button>
                                )}
                              </>
                            )}

                            {/* Delete Post - opens confirmation modal */}
                            <button
                              className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                              onClick={() => {
                                setMoreOpenPostId(null);
                                setSelectedPost(post);
                                setDeleteModal(true);
                              }}
                            >
                              Delete Post
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              setMoreOpenPostId(null);
                              setReportModalOpen(!reportModalOpen);
                              setReportPostId(post?._id);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                          >
                            Report
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {isModalOpen && (
                  <div className="fixed inset-0 bg-black/20 bg-opacity-50 z-50 flex items-center justify-center">
                    <div className="bg-white p-6 rounded-lg shadow-lg w-[27em]">
                      {/* Modal Header with Close Button */}
                      <div className="flex justify-between items-center pb-3 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-center">
                          Elevated Post
                        </h3>
                        <button
                          onClick={() => setIsModalOpen(false)} // Close modal
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <X size={20} />
                        </button>
                      </div>

                      {/* Modal Body */}
                      <p className="text-sm text-gray-600 mt-3">
                        Highlight important posts for greater visibility. Choose
                        how long they stay elevated:
                      </p>

                      {/* Radio Buttons */}
                      <div className="mt-4 space-y-2">
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="elevated-post"
                            value="24h"
                            id="day"
                            className="appearance-none hidden"
                            checked={elevateDuration === "24h"}
                            onChange={() => setElevateDuration("24h")}
                          />
                          <span
                            className={`w-4 h-4 mr-2 border-2 border-orange-500 rounded-full inline-block cursor-pointer ${elevateDuration === "24h" ? "bg-orange-500" : ""
                              }`}
                            onClick={() => setElevateDuration("24h")}
                          />
                          <label htmlFor="day" className="text-sm">
                            Day (Visible for 24 hours)
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="elevated-post"
                            value="7d"
                            id="week"
                            className="appearance-none hidden"
                            checked={elevateDuration === "7d"}
                            onChange={() => setElevateDuration("7d")}
                          />
                          <span
                            className={`w-4 h-4 mr-2 border-2 border-orange-500 rounded-full inline-block cursor-pointer ${elevateDuration === "7d" ? "bg-orange-500" : ""
                              }`}
                            onClick={() => setElevateDuration("7d")}
                          />
                          <label htmlFor="week" className="text-sm">
                            Week (Visible for 7 days)
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="elevated-post"
                            value="1m"
                            id="month"
                            className="appearance-none hidden"
                            checked={elevateDuration === "1m"}
                            onChange={() => setElevateDuration("1m")}
                          />
                          <span
                            className={`w-4 h-4 mr-2 border-2 border-orange-500 rounded-full inline-block cursor-pointer ${elevateDuration === "1m" ? "bg-orange-500" : ""
                              }`}
                            onClick={() => setElevateDuration("1m")}
                          />
                          <label htmlFor="month" className="text-sm">
                            Month (Visible for 30 days)
                          </label>
                        </div>
                        <div className="flex items-center">
                          <input
                            type="radio"
                            name="elevated-post"
                            value="manual"
                            id="until-change"
                            className="appearance-none hidden"
                            checked={elevateDuration === "manual"}
                            onChange={() => setElevateDuration("manual")}
                          />
                          <span
                            className={`w-4 h-4 mr-2 border-2 border-orange-500 rounded-full inline-block cursor-pointer ${elevateDuration === "manual"
                              ? "bg-orange-500"
                              : ""
                              }`}
                            onClick={() => setElevateDuration("manual")}
                          />
                          <label htmlFor="until-change" className="text-sm">
                            Until I Change It (Stay elevated until manually
                            updated)
                          </label>
                        </div>
                      </div>

                      {/* Modal Footer with Buttons */}
                      <div className="mt-6 flex justify-between">
                        <button
                          className="bg-orange-500 text-white w-full py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={handleElevateSave}
                          disabled={elevateLoading}
                        >
                          {elevateLoading ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Media */}
                {hasMedia && (
                  <div
                    className="m-4 cursor-pointer"
                    onClick={() => openImageModal(post.media)}
                  >
                    <div className="relative">
                      {(() => {
                        const mediaUrl = post.media[0].fileUrl;

                        const isVideo =
                          post.media[0].type === "video" ||
                          /\.(mp4|mov|webm|ogg|m4v)$/i.test(mediaUrl);

                        return isVideo ? (
                          <video
                            src={mediaUrl}
                            controls
                            muted
                            playsInline
                            className="w-full h-auto max-h-[550px] object-contain rounded-xl"
                          />
                        ) : (
                          <img
                            src={mediaUrl}
                            alt="Post"
                            className="w-full h-auto max-h-[550px] object-contain rounded-xl hover:opacity-90 transition-opacity"
                          />
                        );
                      })()}
                      {post.media.length > 1 && (
                        <div className="absolute top-3 right-3 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-xs font-medium">
                          1/{post.media.length}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Link Preview */}
                {linkData && (
                  <div className="px-4 mb-3">
                    <LinkPreviewCard linkData={linkData} compact={Boolean(hasMedia)} />
                  </div>
                )}

                {/* Topic Tag */}
                {/* {post.page?.topic && (
                                  <div className="px-4">
                                      <span className="inline-block bg-gradient-to-r from-orange-400 to-orange-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                                          {post.page.topic}
                                      </span>
                {/* Repost Tag Pill (Figma style) */}
                {(post.sharedBy || post.originalPost || post.isRepost) && (
                  <div className="px-4 pt-2 pb-1">
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        const origPostObj = post?.originalPost;
                        const origPageId =
                          origPostObj?.page?._id ||
                          origPostObj?.page ||
                          post?.page?._id ||
                          pageId;
                        const origPostId =
                          origPostObj?._id ||
                          origPostObj?.id ||
                          origPostObj ||
                          post?._id;
                        if (origPageId) {
                          navigate(`/trending-page-detail/${origPageId}`, {
                            state: { postId: origPostId },
                          });
                        } else if (origPostId) {
                          navigate(`/home`, { state: { postId: origPostId } });
                        }
                      }}
                      className="inline-flex items-center gap-2 bg-[#EBEBEB] text-gray-800 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer hover:bg-gray-200 transition"
                    >
                      {post.sharedBy?.profilePicture ? (
                        <img
                          src={post.sharedBy.profilePicture}
                          alt="Shared by"
                          className="w-4 h-4 rounded-full object-cover flex-shrink-0"
                        />
                      ) : post?.author?.profilePicture ? (
                        <img
                          src={post.author.profilePicture}
                          alt={post.author.name || "User"}
                          className="w-4 h-4 rounded-full object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-orange-500 text-white text-[9px] font-bold flex items-center justify-center flex-shrink-0">
                          {(post.sharedBy?.name || post.page?.name || post.author?.name || "U")[0]?.toUpperCase()}
                        </div>
                      )}
                      <span>
                        {post.sharedBy?.name || post.page?.name || post.author?.name || "User"} Reposted
                      </span>
                    </div>
                  </div>
                )}

                {/* Body Text */}
                {(() => {
                  const rawText = post.bodyText || post.text || "";
                  const cleanText = linkData
                    ? rawText.replace(linkData.url, "").trim()
                    : rawText;
                  if (!cleanText) return null;
                  return (
                    <div className="p-4">
                      <p className="text-sm text-gray-700 mb-4">{cleanText}</p>
                    </div>
                  );
                })()}

                {/* Stats & Actions */}
                <div className="flex  border-t py-2 border-gray-200 items-center gap-4 text-sm text-orange-500 ">
                  {(() => {
                    const likeData = getPostLikeData(post);
                    return (
                      <button
                        onClick={() =>
                          handleLikeClick(
                            post._id,
                            likeData.isLiked,
                            likeData.likesCount,
                          )
                        }
                        className="flex items-center gap-2 hover:text-orange-600 bg-orange-400/10 rounded-full p-1 transition-colors"
                      >
                        <Heart
                          className={`w-5 h-5 ${likeData.isLiked ? "fill-orange-500 text-orange-500" : ""}`}
                        />
                        <span>{likeData.likesCount}</span>
                      </button>
                    );
                  })()}

                  <button
                    onClick={() => {
                      setOpenCommentsPostId(
                        openCommentsPostId === post._id ? null : post._id,
                      );
                      if (openCommentsPostId !== post._id) {
                        dispatch(getcommentsofpost({ postId: post._id }));
                      }
                    }}
                    className="flex items-center gap-2 hover:text-orange-600 bg-orange-400/10 rounded-full p-1 transition-colors"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>
                      {commentsCountByPostId?.[post._id] !== undefined
                        ? commentsCountByPostId[post._id]
                        : (post.commentsCount || 0)}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedPost(post);
                      setSharepost(true);
                    }}
                    className="flex items-center gap-2 hover:text-orange-600 bg-orange-400/10 rounded-full p-1 transition-colors"
                  >
                    <Share2 className="w-5 h-5" />
                    <span>{post.sharesCount || 0}</span>
                  </button>
                </div>

                {/* Comments Section */}
                {openCommentsPostId === post._id && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <CommentsSection
                      postId={post._id}
                      postDetail={post}
                      isPageOwner={isPageOwner}
                      pageId={pageId}
                      applyFilter={true}
                      commentFilter={commentFilter}
                    />
                  </div>
                )}

                {/* 🔒 Under Review Overlay (hide only for non-owners) */}
                {post?.isReported && !isPageOwner && (
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center 
                                bg-black/40 backdrop-blur-md rounded-2xl"
                  >
                    <img
                      src={PostUnderReview}
                      className="w-[150px]"
                      alt="postUnderreview"
                    />
                    <div className="mt-3 flex items-center gap-2 text-sm font-medium text-orange-100">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Post is under review</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Image Modal */}
  {showImageModal && (
  <div
    className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center p-4"
    onClick={() => setShowImageModal(false)}
  >
    <button
      onClick={() => setShowImageModal(false)}
      className="absolute top-6 right-6 text-white hover:bg-white/20 p-2 rounded-full transition-colors z-10"
    >
      <X size={32} />
    </button>

    <div
      className="relative w-full h-full flex items-center justify-center"
      onClick={(e) => e.stopPropagation()}
    >
      {(() => {
        const currentMedia = currentImages[currentImageIndex];

        const mediaUrl = currentMedia?.fileUrl || "";

        const isVideo =
          currentMedia?.type === "video" ||
          /\.(mp4|mov|webm|ogg|m4v)$/i.test(mediaUrl);

        return isVideo ? (
          <video
            key={mediaUrl}
            src={mediaUrl}
            controls
            muted
            playsInline
            className="max-w-5xl max-h-[90vh] w-auto h-auto rounded-lg shadow-2xl object-contain"
          />
        ) : (
          <img
            src={mediaUrl}
            alt="Full screen"
            className="max-w-5xl max-h-[90vh] w-auto h-auto rounded-lg shadow-2xl object-contain"
          />
        );
      })()}

      {/* Previous Button */}
      {currentImages.length > 1 && (
        <button
          onClick={prevImage}
          className="absolute left-8 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20 p-3 rounded-full transition-colors z-20"
        >
          ◀
        </button>
      )}

      {/* Next Button */}
      {currentImages.length > 1 && (
        <button
          onClick={nextImage}
          className="absolute right-8 top-1/2 transform -translate-y-1/2 text-white hover:bg-white/20 p-3 rounded-full transition-colors z-20"
        >
          ▶
        </button>
      )}

      {/* Media Counter */}
      {currentImages.length > 1 && (
        <div className="absolute bottom-8 text-white text-center z-20">
          <p className="text-lg font-semibold">
            {currentImageIndex + 1} / {currentImages.length}
          </p>
        </div>
      )}
    </div>
  </div>
)}
      {deleteModal && (
        <DeletePostModal
          onClose={() => {
            setDeleteModal(false);
            setSelectedPost(null);
          }}
          onConfirm={() => handleDeleteModal()}
          isLoading={deleteLoading || postsUpdating}
        />
      )}
      {/* Share Post Modal */}
      {sharepost && selectedPost && (
        <SharePostModal
          selectedOption={selectedOption}
          setSelectedOption={setSelectedOption}
          setSharepost={setSharepost}
          options={options}
          post={selectedPost}
        />
      )}

      {(selectedOption === "Share in Individuals Chats" ||
        selectedOption === "Share in Group Chats") && (
          <ShareToChatsModal
            onClose={() => setSelectedOption("")}
            post={selectedPost}
          />
        )}

      {selectedOption === "Share to your Story" && selectedPost && (
        <PostStoryModal
          post={selectedPost}
          onClose={() => setSelectedOption("")}
        />
      )}

      {selectedOption === "Share with Topic Page" && selectedPost && (
        <ShareRepostModal
          postId={selectedPost._id}
          onClose={() => setSelectedOption("")}
        />
      )}

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => {
          setReportModalOpen(false);
          setReportPostId(null);
        }}
        loading={reportLoading}
        onSubmit={handleReportSubmit}
      />

      {/* Edit Post Modal */}
      {editModalOpen && editingPost && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Edit Post</h2>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Text */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Text
                </label>
                <textarea
                  rows={4}
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="Write your post text..."
                />
              </div>

              {/* Existing media preview - Clickable (only when no new media selected) */}
              {existingMedia.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Current Media
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    {existingMedia.map((m) => {
                      const isVideo =
                        m.type === "video" ||
                        /\.(mp4|mov|webm|ogg)$/i.test(m.fileUrl);

                      return (
                        <div
                          key={m._id}
                          className="relative w-full overflow-hidden rounded-lg border"
                        >
                          {isVideo ? (
                            <video
                              src={m.fileUrl}
                              className="w-full h-32 object-cover"
                              controls
                              muted
                              playsInline
                            />
                          ) : (
                            <img
                              src={m.fileUrl}
                              alt="Media"
                              className="w-full h-32 object-cover"
                            />
                          )}

                          <button
                            onClick={() => removeExistingMedia(m._id)}
                            className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleEditFilesChange}
                className="hidden"
              />

              {/* New file previews */}
              {editFilePreviews.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    New Media (Selected)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {editFilePreviews.map((preview, index) => (
                      <div
                        key={index}
                        className="relative w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
                      >
                        {preview.type === "image" ? (
                          <img
                            src={preview.preview}
                            alt="Preview"
                            className="w-full h-32 object-cover"
                          />
                        ) : (
                          <video
                            src={preview.preview}
                            className="w-full h-32 object-cover"
                            controls
                            muted
                          />
                        )}
                        <button
                          onClick={() => removeEditFile(index)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add more media button */}
              <div>
                <button
                  type="button"
                  onClick={handleImageClick}
                  className="w-full border-2 border-dashed border-gray-300 rounded-lg px-4 py-3 text-sm font-medium text-gray-700 hover:border-orange-500 hover:bg-orange-50 transition-colors"
                >
                  {editFilePreviews.length > 0
                    ? "+ Add More Media"
                    : "+ Add Media (Optional)"}
                </button>
                <p className="mt-1 text-xs text-gray-500">
                  {editFilePreviews.length > 0
                    ? "New media will replace existing media. Click existing images above to replace them."
                    : "Click existing images above or this button to add/replace media. Leave empty to keep existing media."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => {
                  // Clean up preview URLs
                  editFilePreviews.forEach((preview) => {
                    URL.revokeObjectURL(preview.preview);
                  });
                  setEditModalOpen(false);
                  setEditingPost(null);
                  setEditFiles([]);
                  setEditFilePreviews([]);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={editSaving}
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                className="px-4 py-2 text-sm font-medium text-white bg-orange-500 rounded-lg hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={editSaving}
              >
                {editSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Boost Post Stepper Modal */}
      {boostModalOpen && (
        <BoostPostModal
          isOpen={boostModalOpen}
          onClose={() => {
            setBoostModalOpen(false);
            setSelectedBoostPost(null);
          }}
          post={selectedBoostPost}
        />
      )}

      {/* Boost Analytics Modal */}
      {analyticsModalOpen && (
        <BoostAnalyticsModal
          isOpen={analyticsModalOpen}
          onClose={() => {
            setAnalyticsModalOpen(false);
            setSelectedAnalyticsBoostId(null);
            setSelectedBoostPost(null);
          }}
          boostId={selectedAnalyticsBoostId}
          postId={selectedBoostPost?._id}
          post={selectedBoostPost}
        />
      )}
    </div>
  );
};

export default PagePosts;
