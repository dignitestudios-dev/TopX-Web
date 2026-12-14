import { useEffect, useState } from "react";
import { ChevronRight, Plus, TrendingUp, SlidersHorizontal } from "lucide-react";
import { nofound, notes, postone, topics } from "../../assets/export";
import Profilecard from "../../components/homepage/Profilecard";
import { TbNotes } from "react-icons/tb";
import { FaChevronRight } from "react-icons/fa6";
import SubscriptionStories from "../../components/global/SubscriptionStories";
import { useLocation } from "react-router";
import { useDispatch, useSelector } from "react-redux";
import {
  getCollectionFeed,
  getPageStories,
  viewOtherStories,
  getMySubsctiptions,
} from "../../redux/slices/Subscription.slice";
import CollectionFeedPostCard from "../../components/global/CollectionFeedPostCard";
import TrendingPagesGlobal from "../../components/global/TrendingPagesGlobal";
import SuggestionsPagesGlobal from "../../components/global/SuggestionsPagesGlobal";
import { fetchMyPages } from "../../redux/slices/pages.slice";
import PageCreateModal from "../../components/app/profile/PageCreateModal";
import { Link, useNavigate } from "react-router";
import ActiveStoryModal from "../../components/app/profile/ActiveStoryModal";
import axios from "../../axios";
import { IoChevronBackSharp } from "react-icons/io5";
import Avatar from "../../components/common/Avatar";
import { updateSavedCollections } from "../../redux/slices/collection.slice";
import { FaCheckSquare } from "react-icons/fa";
import CollectionCommentFilterModal from "../../components/global/CollectionCommentFilterModal";

const AlertPopup = ({ open, title, description, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl flex flex-col items-center p-6 w-[90%] max-w-sm shadow-lg animate-scaleIn">
        <FaCheckSquare className="w-14 h-14 text-orange-500 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        <p className="text-sm text-gray-600 mt-2 text-center">{description}</p>

        <button
          onClick={onClose}
          className="mt-5 w-full bg-orange-400 text-white py-2 rounded-lg hover:bg-orange-800"
        >
          OK
        </button>
      </div>
    </div>
  );
};

export default function SubscriptionsCategory() {
  const [liked, setLiked] = useState({});
  const [activeTab, setActiveTab] = useState("my");
  const [selectedPageId, setSelectedPageId] = useState(null); // Selected page for filtering
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const collectionId = location.state?.id;
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [showPageCreateModal, setShowPageCreateModal] = useState(false);
  const [activeCommentPostId, setActiveCommentPostId] = useState(null);
  const [popup, setPopup] = useState({
    open: false,
    title: "",
    description: "",
  });
  const { CollectionFeeds } = useSelector((state) => state.subscriptions);
  useEffect(() => {
    if (collectionId) {
      // Fetch data based on the passed ID
      dispatch(getCollectionFeed({ id: collectionId }));
      // You can dispatch an action here to fetch data if needed
    }
  }, [collectionId]);

  const { myPages, pagesLoading } = useSelector((state) => state.pages);
  useEffect(() => {
    dispatch(fetchMyPages({ page: 1, limit: 10 }));
  }, [dispatch]);

  const mySubscriptions = [
    { title: "My Basketball", pages: "50+" },
    { title: "My Fitness", pages: "50+" },
    { title: "My Cooking", pages: "50+" },
    { title: "My Makeup", pages: "50+" },
    { title: "My Opinions", pages: "50+" },
    { title: "My Politics", pages: "50+" },
  ];

  const savedSubscriptions = [
    { title: "Peter’s Basketball", pages: "50+" },
    { title: "Justin’s Fitness", pages: "50+" },
    { title: "Rose’s Cooking", pages: "50+" },
    { title: "Sophie’s Makeup", pages: "50+" },
    { title: "Olivia’s Opinions", pages: "50+" },
    { title: "Adam’s Politics", pages: "50+" },
  ];

  const subscriptions =
    activeTab === "my" ? mySubscriptions : savedSubscriptions;

  const toggleLike = (postId) => {
    setLiked((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }));
  };

  const [open, setOpen] = useState(false);
  const [activeStory, setActiveStory] = useState(null);
  const [collectionName, setCollectionName] = useState("");
  const [pagesWithStories, setPagesWithStories] = useState(new Set());
  const { PageStories, mySubscriptions: reduxSubscriptions } = useSelector(
    (state) => state.subscriptions,
  );
  const { user } = useSelector((state) => state.auth);



  // Fetch collection name from mySubscriptions
  useEffect(() => {
    const fetchCollectionName = async () => {
      if (location.state?.id) {
        // First try from reduxSubscriptions
        if (reduxSubscriptions && Array.isArray(reduxSubscriptions)) {
          const collection = reduxSubscriptions.find(
            (col) => col._id === location.state.id,
          );
          if (collection) {
            setCollectionName(collection.name || "");
            return;
          }
        }

        // Fallback: fetch directly from API
        try {
          const res = await axios.get(`/collections/${location.state.id}`);
          console.log("Collection API Response:", res.data);
          if (res.data?.success && res.data?.data) {
            setCollectionName(res?.data?.data?.name || "");
          } else if (res.data?.data?.name) {
            setCollectionName(res.data.data.name);
          } else if (res.data?.name) {
            setCollectionName(res.data.name);
          }
        } catch (error) {
          console.error("Failed to fetch collection name:", error);
          // Try alternative endpoint
          try {
            const altRes = await axios.get(`/collections/my`);
            if (altRes.data?.success && altRes.data?.data) {
              const collection = altRes.data.data.find(
                (col) => col._id === location.state.id,
              );
              if (collection) {
                setCollectionName(collection.name || "");
              }
            }
          } catch (altError) {
            console.error("Alternative fetch also failed:", altError);
          }
        }
      }
    };
    fetchCollectionName();
  }, [location.state?.id, reduxSubscriptions]);

  // Also fetch collections if not already loaded
  useEffect(() => {
    if (location.state?.id && !reduxSubscriptions) {
      dispatch(getMySubsctiptions({ page: 1, limit: 100 }));
    }
  }, [location.state?.id, reduxSubscriptions, dispatch]);


  // Check stories for each page
  useEffect(() => {
    const checkStoriesForPages = async () => {
      if (!CollectionFeeds || CollectionFeeds.length === 0) return;

      const pageIds = new Set();
      CollectionFeeds.forEach((post) => {
        if (post?.page?._id) {
          pageIds.add(post.page._id);
        }
      });

      const storiesSet = new Set();
      await Promise.all(
        Array.from(pageIds).map(async (pageId) => {
          try {
            const result = await dispatch(
              getPageStories({ id: pageId }),
            ).unwrap();
            if (
              result?.data &&
              Array.isArray(result.data) &&
              result.data.length > 0
            ) {
              storiesSet.add(pageId);
            }
          } catch (error) {
            // Ignore errors for individual pages
          }
        }),
      );

      setPagesWithStories(storiesSet);
    };

    checkStoriesForPages();
  }, [CollectionFeeds, dispatch]);

  // Extract unique pages from CollectionFeeds
  const uniquePages = (() => {
    if (!CollectionFeeds || CollectionFeeds.length === 0) return [];
    const pageMap = new Map();
    CollectionFeeds.forEach((post) => {
      if (post?.page?._id && !pageMap.has(post.page._id)) {
        pageMap.set(post.page._id, {
          _id: post.page._id,
          name: post.page.name,
          image: post.page.image,
          user: post.page.user || post.page.author || post.author,
          pageType: post.page.pageType,
        });
      }
    });
    return Array.from(pageMap.values());
  })();

  // Filter posts based on selected page
  const filteredPosts = selectedPageId
    ? CollectionFeeds?.filter((post) => post?.page?._id === selectedPageId) ||
    []
    : CollectionFeeds || [];

  // Handle page click - check for stories or navigate
  const handlePageClick = async (pageId) => {
    try {
      // Fetch stories for this page
      const result = await dispatch(getPageStories({ id: pageId })).unwrap();

      // Check if stories exist (response structure: { data: [...stories], pagination: {...} })
      if (
        result?.data &&
        Array.isArray(result.data) &&
        result.data.length > 0
      ) {
        // Open story modal
        setActiveStory(result.data);
        if (result.data[0]?._id) {
          await dispatch(viewOtherStories({ storyId: result.data[0]._id }));
        }
      } else {
        // Navigate to page detail
        navigate(`/trending-page-detail/${pageId}`);
      }
    } catch (error) {
      console.error("Failed to fetch stories:", error);
      // On error, navigate to page detail
      navigate(`/trending-page-detail/${pageId}`);
    }
  };

  const handleViewStory = async (storyId) => {
    await dispatch(viewOtherStories({ storyId }));
  };



  const visiblePosts = filteredPosts?.filter((post) => {
    if (post?.page?.pageType === "private" && !post?.page?.isSubscribed) {
      return true; // hide
    }
    return true; // show
  });
  return (
    <div className="flex h-screen max-w-7xl mx-auto">
      {/* Left Sidebar - 1/4 width */}
      <div className="w-1/4  !bg-[#F2F2F2] overflow-y-auto pt-3 scrollbar-hide">
        {/* Profile Card */}

        <Profilecard smallcard={true} />

        {/* Topic Pages */}
        <div className="px-4 py-4 bg-white rounded-xl mt-4 border border-gray-200 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-[500] text-lg flex items-center gap-2">
              <TbNotes className="w-5 h-5 text-orange-500" />
              Topic Pages
            </h3>
            <button
              type="button"
              onClick={() => setShowPageCreateModal(true)}
              className="bg-orange-500 text-white p-1.5 rounded-md hover:bg-orange-600 transition-colors cursor-pointer"
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="space-y-4">
            {pagesLoading ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="pb-4 border-b border-gray-200 last:border-0 animate-pulse"
                >
                  {/* Header */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-10 h-10 rounded-full bg-gray-300" />
                    <div className="flex-1 space-y-1">
                      <div className="h-3 w-32 bg-gray-300 rounded" />
                      <div className="h-3 w-20 bg-gray-200 rounded" />
                    </div>
                  </div>

                  {/* About */}
                  <div className="space-y-2">
                    <div className="h-3 w-full bg-gray-200 rounded" />
                    <div className="h-3 w-4/5 bg-gray-200 rounded" />
                  </div>

                  {/* Followers */}
                  <div className="h-3 w-24 bg-gray-300 rounded mt-3" />
                </div>
              ))
            ) : myPages?.length > 0 ? (
              myPages.slice(0, 3).map((item, idx) => (
                <div
                  key={idx}
                  className="pb-4 border-b border-gray-200 last:border-0"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-10 h-10 flex-shrink-0">
                      {item?.image ? (
                        <img
                          src={item?.image}
                          className="w-full h-full object-cover rounded-full"
                          alt={item?.name || "Topic"}
                          onError={(e) => {
                            e.target.style.display = "none";
                            if (e.target.nextSibling) {
                              e.target.nextSibling.style.display = "flex";
                            }
                          }}
                        />
                      ) : null}
                      <div
                        style={{ display: item?.image ? "none" : "flex" }}
                        className="w-full h-full rounded-full bg-gradient-to-r from-orange-400 to-orange-600 items-center justify-center text-white font-bold text-sm select-none"
                      >
                        {item?.name?.charAt(0)?.toUpperCase() || "T"}
                      </div>
                    </div>

                    <div className="flex gap-2 items-center min-w-0 flex-1">
                      <p
                        onClick={() =>
                          navigate(`/profile`, { state: { id: item._id } })
                        }
                        className="cursor-pointer font-[400] text-[14px] truncate"
                        title={
                          user?.name || user?.username
                            ? `${user?.name || user?.username}'s ${item?.name}`
                            : item?.name
                        }
                      >
                        {user?.name || user?.username
                          ? `${user?.name || user?.username}'s ${item?.name}`
                          : item?.name}
                      </p>
                      <img src={notes} alt="" className="shrink-0" />
                    </div>
                  </div>

                  <p className="text-[14px] text-gray-600 leading-snug break-words">
                    {item?.about}
                  </p>

                  <p className="text-[14px] text-gray-700 mt-1">
                    <span className="text-black font-[600]">
                      {item?.followersCount}+
                    </span>{" "}
                    Follows
                  </p>
                </div>
              ))
            ) : (
              /* 🔴 NOT FOUND STATE */
              <div className="text-center py-6 text-gray-500">
                <p className="text-sm font-medium">No topic pages found</p>
                <p className="text-xs mt-1">
                  <button
                    type="button"
                    onClick={() => navigate("/search-items")}
                    className="hover:text-orange-500 hover:underline cursor-pointer"
                  >
                    Try searching
                  </button>{" "}
                  or{" "}
                  <button
                    type="button"
                    onClick={() => setShowPageCreateModal(true)}
                    className="text-orange-500 font-semibold hover:underline cursor-pointer"
                  >
                    create a new page
                  </button>
                </p>
              </div>
            )}
          </div>

          <Link to="/profile">
            <div className="flex items-center gap-2 mt-4 text-black cursor-pointer font-semibold text-sm">
              View All
              <ChevronRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>

      {/* Middle Feed - 1/2 width */}
      <div className="w-1/2 bg-[#F2F2F2] overflow-y-auto px-3 py-4 scrollbar-hide">
        {/* Pages List - Horizontal Scrollable */}
        <div className="bg-gradient-to-r from-orange-500 to-orange-400 pl-3 pr-3 rounded-2xl">
          <div className="flex items-center justify-between py-2">
            <div className="flex items-center gap-2">
              <IoChevronBackSharp
                color="white"
                size={24}
                className="cursor-pointer hover:opacity-80 transition"
                onClick={() => navigate(-1)}
              />
              {collectionName && (
                <h2 className="text-[20px] font-bold text-white">
                  {collectionName}
                </h2>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              title="Comment Filter"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all text-xs font-semibold shadow-sm backdrop-blur-sm"
            >
              <SlidersHorizontal size={16} />
              <span>Comment Filter</span>
            </button>
          </div>
          {uniquePages.length > 0 && (
            <div className="mt-0 mb-0">
              <div className="flex items-center gap-3 overflow-x-auto scrollbar-hide pb-2">
                {/* Individual Pages */}
                {uniquePages.map((page) => {
                  const hasStories = pagesWithStories.has(page._id);
                  // if (page.pageType == "private") return null;
                  return (
                    <button
                      key={page._id}
                      onClick={() => handlePageClick(page._id)}
                      className="flex flex-col items-center gap-2 min-w-[80px] p-3 rounded-xl transition-all bg-transparent text-white hover:bg-orange-300 relative"
                    >
                      {/* Page Image with Glow Effect */}
                      <div
                        className={`relative ${hasStories ? "ring-4 ring-orange-300 ring-offset-2 ring-offset-orange-500 rounded-full" : ""}`}
                      >
                        <div
                          className={`w-20 h-20 rounded-full overflow-hidden border-2 border-white shadow-md bg-white ${hasStories ? "shadow-yellow-200" : ""}`}
                        >
                          <Avatar
                            src={page.image}
                            alt={page.name}
                            size="xl"
                            className="w-full h-full"
                          />
                        </div>
                        {/* Author Image at Bottom */}
                        {page.user?.profilePicture && (
                          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white overflow-hidden bg-white shadow-sm">
                            <Avatar
                              src={page.user.profilePicture}
                              alt={page.user.name || page.user.username}
                              size="xs"
                              className="w-full h-full"
                            />
                          </div>
                        )}
                      </div>
                      <span className="text-xs font-medium text-center max-w-[80px] truncate">
                        {page.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        {console.log(visiblePosts, "visiblePosts")}
        <div className="mt-6">
          {visiblePosts && visiblePosts.length > 0 ? (
            visiblePosts.map((post) => (
              <CollectionFeedPostCard
                key={post._id}
                isPostId={post?._id}
                post={post?.media}
                fullPost={post}
                author={post?.author}
                likedCount={post?.likesCount}
                commentCount={post?.commentsCount}
                shareCount={post?.sharesCount}
                toggleLike={toggleLike}
                text={post?.bodyText}
                page={post?.page}
                collectionId={collectionId}
                activeCommentPostId={activeCommentPostId}
                setActiveCommentPostId={setActiveCommentPostId}
                onUnsubscribe={() => {
                  if (collectionId) {
                    dispatch(getCollectionFeed({ id: collectionId }));
                  }
                }}
              />
            ))
          ) : (
            // Step 3: No posts available
            <div className="flex flex-col items-center justify-center py-10">
              <img
                src={nofound}
                alt="No posts available"
                height={300}
                width={300}
                className="opacity-70"
              />
              <p className="font-bold pt-4 text-black">
                {selectedPageId
                  ? "No posts found for this page"
                  : "No posts available"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar - 1/4 width */}
      <div className="w-1/4 bg-[#F2F2F2] overflow-y-auto overflow-x-hidden pt-3 scrollbar-hide  border-gray-200">
        <div className="p-0">
          {/* Trending Pages Section */}
          <TrendingPagesGlobal />
          {/* Suggestions Section */}
          <SuggestionsPagesGlobal />
        </div>
      </div>

      {/* 🔔 ALERT POPUP */}
      <AlertPopup
        open={popup.open}
        title={popup.title}
        description={popup.description}
        onClose={() => setPopup({ ...popup, open: false })}
      />

      {/* Story Modal */}
      <ActiveStoryModal
        activeStory={activeStory}
        setActiveStory={setActiveStory}
        handleViewStory={handleViewStory}
      />

      {/* Collection Comment Filter Modal */}
      <CollectionCommentFilterModal
        isOpen={isFilterModalOpen}
        onClose={() => setIsFilterModalOpen(false)}
        collectionId={collectionId}
        onFilterApplied={() => {
          if (collectionId) {
            dispatch(getCollectionFeed({ id: collectionId }));
          }
        }}
      />

      <PageCreateModal
        isOpen={showPageCreateModal}
        setIsOpen={setShowPageCreateModal}
      />
    </div>
  );
}
