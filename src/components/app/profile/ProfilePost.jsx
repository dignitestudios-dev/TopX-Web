import React, { useEffect, useState, useRef } from "react";
import {
  Plus,
  MoreVertical,
  Lightbulb,
  X,
  Heart,
  Share2,
  Filter,
  LucideSettings2,
  Cross,
  UserCheck,
  Search,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Image as ImageIcon,
  Pencil,
  MessageCircle,
} from "lucide-react";
import FollowRequestsModal from "./FollowRequestsModal";
import ProfilePictureModal from "./ProfilePictureModal";
import EmojiPickerModal from "./EmojiPickerModal";
import { gettopics } from "../../../redux/slices/topics.slice";
import { IoChevronBackOutline } from "react-icons/io5";
import { useDispatch, useSelector } from "react-redux";
import {
  getPageDetail,
  deletePage,
  resetDeletePageSuccess,
  updatePage,
  resetUpdatePageSuccess,
  applyExpertStatus,
  resetExpertStatusSuccess,
} from "../../../redux/slices/pages.slice";
import { BsFileEarmarkTextFill, BsFileEarmarkArrowUpFill } from "react-icons/bs";
import PagePosts from "./PagePosts";
import CommentFilterModal from "./CommentFilterModal";
import UploadPostStory from "./UploadPostStory";
import Avatar from "../../common/Avatar";
import { PiNotificationThin } from "react-icons/pi";


import {
  getPageStories,
  LikeOtherStories,
  viewOtherStories,
} from "../../../redux/slices/Subscription.slice";
import { timeAgo, emojiUrlToFile, isEmoji } from "../../../lib/helpers";
import ActiveStoryModal from "./ActiveStoryModal";
import { useNavigate } from "react-router";
import { Lock } from "lucide-react";
import CollectionModal from "../../global/CollectionModal";
import {
  addPageToCollections,
  getMyCollections,
  removePageFromCollections,
} from "../../../redux/slices/collection.slice";
import ReportModal from "../../global/ReportModal";
import {
  sendReport,
  resetReportState,
} from "../../../redux/slices/reports.slice";
import { SuccessToast, ErrorToast } from "../../global/Toaster";
import Input from "../../common/Input";
import { createStory } from "../../../redux/slices/posts.slice";
import axios from "../../../axios";
import { expert, nofound } from "../../../assets/export";
import { startStream } from "../../../redux/slices/livestream.slice";
import { FaPlus } from "react-icons/fa6";
import { TbNotification } from "react-icons/tb";
import toast from "react-hot-toast";
import { checkMediaPermissions } from "../../../lib/helpers";
import LivePermissionModal from "../../global/LivePermissionModal";

export default function ProfilePost({ setIsProfilePostOpen, pageId, postRequest }) {
  const [activeTab, setActiveTab] = useState("post");
  const [activeStory, setActiveStory] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [liked, setLiked] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [selectedPage, setSelectedPage] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [reportModal, setReportModal] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [commentFilter, setCommentFilter] = useState("all");
  const [suggestPostModal, setSuggestPostModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [isPrivate, setIsPrivate] = useState(false);
  const [postPermission, setPostPermission] = useState("anyone");
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [editPageModal, setEditPageModal] = useState(false);
  const [pageName, setPageName] = useState("");
  const [editImageFile, setEditImageFile] = useState(null);
  const [editImagePreview, setEditImagePreview] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState(null);
  const [categorySearch, setCategorySearch] = useState("");
  const categoryDropdownRef = useRef(null);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const [isEmojiModalOpen, setIsEmojiModalOpen] = useState(false);
  const editFileInputRef = useRef(null);
  const [pageAbout, setPageAbout] = useState("");
  const [editKeywords, setEditKeywords] = useState([]);
  const [keywordInput, setKeywordInput] = useState("");

  const { alltopics, isLoading: topicsLoading } = useSelector(
    (state) => state.topics || {}
  );
  const [expertModal, setExpertModal] = useState(false);
  const [followRequestsModal, setFollowRequestsModal] = useState(false);
  const [followRequestsCount, setFollowRequestsCount] = useState(0);
  const [expertForm, setExpertForm] = useState({
    topic: "",
    summary: "",
    identityFront: null,
    identityBack: null,
    expertiseDoc: null,
  });

  useEffect(() => {
    if (postRequest) {
      setActiveTab("postrequest");
    } else {
      setActiveTab("post");
    }
  }, [postRequest, pageId]);

  const [expertDocPreview, setExpertDocPreview] = useState(null);
  const [identityFrontPreview, setIdentityFrontPreview] = useState(null);
  const [identityBackPreview, setIdentityBackPreview] = useState(null);
  const [storyModal, setStoryModal] = useState(false);
  const [storyMedia, setStoryMedia] = useState(null);
  const [storyMediaPreview, setStoryMediaPreview] = useState(null);
  const [storyTextOverlay, setStoryTextOverlay] = useState({
    text: "",
    x: 50,
    y: 50,
    color: "#FFFFFF",
    fontSize: 24,
    fontFamily: "Arial",
    isDragging: false,
    isActive: false,
  });
  const storyPreviewRef = useRef(null);
  const storyTextRef = useRef(null);
  const [createPostUploadModal, setCreatePostUploadModal] = useState(false);
  const [postRequests, setPostRequests] = useState([]);
  const [postRequestsLoading, setPostRequestsLoading] = useState(false);
  const [postRequestsError, setPostRequestsError] = useState(null);
  const [requestActionLoadingId, setRequestActionLoadingId] = useState(null);
  const [goLiveLoading, setGoLiveLoading] = useState(false);
  const [livePermissionModalOpen, setLivePermissionModalOpen] = useState(false);
  const [livePermissionErrorMessage, setLivePermissionErrorMessage] = useState("");
  const [isCheckingLivePermission, setIsCheckingLivePermission] = useState(false);
  const [actionModal, setActionModal] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { livestreamError } = useSelector((state) => state.livestream);



  const dispatch = useDispatch();
  const {
    pageDetail,
    pageDetailLoading,
    deletePageLoading,
    deletePageSuccess,
    updatePageLoading,
    updatePageSuccess,
    expertStatusLoading,
    expertStatusSuccess,
  } = useSelector((state) => state.pages);
  const { postsLoading, pagepost = [] } = useSelector(
    (state) => state.posts || {}
  );
  const { PageStories, isLoading } = useSelector(
    (state) => state.subscriptions,
  );
  const { reportLoading, reportSuccess } = useSelector(
    (state) => state.reports,
  );
  const page = pageDetail;
  const isPrivatePage =
    page?.pageType === "private" || page?.pageType === "pr  ivate";
  const isRequestPending = page?.requestStatus === "pending";
  const isRequestAccepted = page?.requestStatus === "accepted";
  // Check if user is page owner - handle both object and string ID cases
  const isPageOwner =
    user?._id === page?.user?._id ||
    user?._id === page?.user ||
    user?._id === page?.user?._id?.toString() ||
    user?._id?.toString() === page?.user;
  console.log(pageDetail, "pageDetail==>")
  // ✅ Page owner should ALWAYS see content, regardless of privacy/subscription
  // Show content if: is page owner OR (not private OR subscribed OR request accepted)
  const shouldShowContent =
    isPageOwner || !isPrivatePage || isSubscribed || isRequestAccepted;

  // Check if should show private page overlay: private page, not subscribed, not page owner
  const shouldShowPrivateOverlay =
    isPrivatePage && !isSubscribed && !isPageOwner;

  console.log(page, "page");

  // Build heading like "Dignite Studios's test page"
  const pageOwnerName =
    page?.user?.name ||
    page?.user?.username ||
    page?.userName ||
    page?.username ||
    "";

  const topicPageTitle =
    pageOwnerName && page?.name
      ? `${pageOwnerName}'s ${page.name}`
      : page?.name || pageOwnerName;

  const pageTopic =
    (typeof page?.topic === "object" ? page?.topic?.name : page?.topic) ||
    (typeof pageDetail?.topic === "object" ? pageDetail?.topic?.name : pageDetail?.topic) ||
    page?.interest ||
    pageDetail?.interest;

  // Fetch page details and stories on mount
  useEffect(() => {
    if (pageId) {
      dispatch(getPageStories({ id: pageId }));
      dispatch(getPageDetail(pageId));
    }
  }, [pageId, dispatch]);

  console.log(pageDetail, "pageDetail");

  // Set subscription state from pageDetail
  useEffect(() => {
    if (pageDetail) {
      setIsSubscribed(!!pageDetail.isSubscribed);
      setIsPrivate(pageDetail.pageType === "private");
      // Map API postingType -> local postPermission state
      if (pageDetail.postingType === "onlyMe") {
        setPostPermission("onlyMe");
      } else {
        setPostPermission("anyone");
      }
      setPageName(pageDetail.name || "");
      setEditImagePreview(pageDetail.image || null);
    }
  }, [pageDetail]);

  // ---------- Page Settings (privacy & posting type) ----------
  const updatePageSettings = async (nextIsPrivate, nextPostPermission) => {
    if (!pageId || !isPageOwner) return;

    const payload = {
      pageType: nextIsPrivate ? "private" : "public",
      postingType: nextPostPermission === "onlyMe" ? "onlyMe" : "everyone",
    };

    try {
      setSettingsLoading(true);
      await axios.post(`/pages/settings/${pageId}`, payload);

      // Local state update
      setIsPrivate(nextIsPrivate);
      setPostPermission(nextPostPermission);

      // Refresh page detail so rest of UI uses latest values
      dispatch(getPageDetail(pageId));

      SuccessToast("Settings updated successfully");
    } catch (error) {
      console.error("Failed to update page settings", error);
      const errorMessage =
        (typeof error === "string" && error) ||
        error?.response?.data?.message ||
        error?.data?.message ||
        error?.message ||
        "Failed to update settings";
      ErrorToast(errorMessage);
    } finally {
      setSettingsLoading(false);
    }
  };

  const handlePrivacyToggle = () => {
    const nextIsPrivate = !isPrivate;
    updatePageSettings(nextIsPrivate, postPermission);
  };

  const handlePostPermissionChange = (value) => {
    const nextPermission = value === "onlyMe" ? "onlyMe" : "anyone";
    updatePageSettings(isPrivate, nextPermission);
  };

  // Reset edit form when modal opens
  useEffect(() => {
    if (editPageModal) {
      dispatch(gettopics());
      const p = pageDetail || page;
      if (p) {
        setPageName(p.name || p.pageName || "");
        setPageAbout(p.about || p.description || "");
        setEditImagePreview(p.image || null);
        setEditImageFile(null);
        const currentTopic =
          (typeof p.topic === "object" ? p.topic?.name : p.topic) ||
          p.interest ||
          "";
        setSelectedTopic(currentTopic);

        const rawKeywords = p.keywords || [];
        let parsedKeywords = [];
        if (Array.isArray(rawKeywords)) {
          parsedKeywords = rawKeywords.map((k) =>
            typeof k === "string" ? k.replace(/^#+/, "").trim() : ""
          );
        } else if (typeof rawKeywords === "string") {
          try {
            const json = JSON.parse(rawKeywords);
            if (Array.isArray(json)) {
              parsedKeywords = json.map((k) =>
                typeof k === "string" ? k.replace(/^#+/, "").trim() : ""
              );
            }
          } catch {
            parsedKeywords = rawKeywords
              .split(",")
              .map((k) => k.replace(/^#+/, "").trim());
          }
        }
        setEditKeywords(parsedKeywords.filter(Boolean));
        setKeywordInput("");
      }
      setIsCategoryOpen(false);
      setCategorySearch("");
      setExpandedCategory(null);
    }
  }, [editPageModal, pageDetail, page, dispatch]);

  const handleKeywordKeyDown = (e) => {
    if ((e.key === "Enter" || e.key === ",") && keywordInput.trim() !== "") {
      e.preventDefault();
      const items = keywordInput
        .split(/[,\n;]/)
        .map((k) => k.trim().replace(/^#+/, ""))
        .filter(Boolean);

      setEditKeywords((prev) => {
        const next = [...prev];
        items.forEach((item) => {
          if (!next.some((k) => k.toLowerCase() === item.toLowerCase())) {
            next.push(item);
          }
        });
        return next;
      });
      setKeywordInput("");
    }
  };

  const removeKeyword = (index) => {
    setEditKeywords((prev) => prev.filter((_, i) => i !== index));
  };

  // Close category dropdown when clicking outside
  useEffect(() => {
    const handleClickOutsideCategory = (e) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(e.target)
      ) {
        setIsCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutsideCategory);
    return () =>
      document.removeEventListener("mousedown", handleClickOutsideCategory);
  }, []);

  // Helper to extract safe string name from subcategory
  const getSubName = (sub) => {
    if (typeof sub === "string") return sub.trim();
    return (sub?.name || sub?.title || "").trim();
  };

  // Filter categories & subcategories based on search query
  const filteredTopics = (alltopics || [])
    .map((item) => {
      const searchLower = categorySearch.toLowerCase().trim();
      const catName = typeof item === "string" ? item.trim() : (item?.name || "").trim();
      const rawSubs = Array.isArray(item?.subCategories)
        ? item.subCategories
        : Array.isArray(item?.subTopics)
          ? item.subTopics
          : [];

      const cleanSubs = rawSubs.map(getSubName).filter(Boolean);

      if (!searchLower) {
        return {
          ...item,
          name: catName,
          displaySubs: cleanSubs,
        };
      }

      const catMatches = catName.toLowerCase().includes(searchLower);
      const matchingSubs = cleanSubs.filter((subName) =>
        subName.toLowerCase().includes(searchLower)
      );

      if (catMatches) {
        return {
          ...item,
          name: catName,
          displaySubs: cleanSubs,
        };
      } else if (matchingSubs.length > 0) {
        return {
          ...item,
          name: catName,
          displaySubs: matchingSubs,
        };
      }

      return null;
    })
    .filter(Boolean);

  const handleSelectEmoji = async (emojiUrl) => {
    setEditImagePreview(emojiUrl);
    try {
      const file = await emojiUrlToFile(emojiUrl, "topic_page_emoji.png");
      if (file) {
        setEditImageFile(file);
      } else {
        setEditImageFile(null);
      }
    } catch (err) {
      console.error("Error setting emoji file:", err);
      setEditImageFile(null);
    }
  };

  // Handle report success
  useEffect(() => {
    if (reportSuccess) {
      SuccessToast("Report submitted successfully");
      dispatch(resetReportState());
      setReportModal(false);
    }
  }, [reportSuccess, dispatch]);

  // Handle delete page success
  useEffect(() => {
    if (deletePageSuccess) {
      SuccessToast("Page deleted successfully");
      setDeleteModal(false);
      setIsProfilePostOpen(false);
      // Reset delete success state
      dispatch(resetDeletePageSuccess());
      // Navigate to home page (not root to avoid logout)
      navigate("/home");
    }
  }, [deletePageSuccess, navigate, setIsProfilePostOpen, dispatch]);

  // Handle update page success
  useEffect(() => {
    if (updatePageSuccess) {
      SuccessToast("Page updated successfully");
      setEditPageModal(false);
      dispatch(resetUpdatePageSuccess());
      // Refresh page detail
      if (pageId) {
        dispatch(getPageDetail(pageId));
      }
    }
  }, [updatePageSuccess, dispatch, pageId]);

  // Handle expert status success
  useEffect(() => {
    if (expertStatusSuccess) {
      SuccessToast("Expert status application submitted successfully");
      setExpertModal(false);
      dispatch(resetExpertStatusSuccess());
      // Reset form
      setExpertForm({
        topic: "",
        summary: "",
        identityFront: null,
        identityBack: null,
        expertiseDoc: null,
      });
      setIdentityFrontPreview(null);
      setIdentityBackPreview(null);
      setExpertDocPreview(null);
    }
  }, [expertStatusSuccess, dispatch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch post suggestion requests for this page (Post Request tab)
  const fetchPostRequests = async () => {
    if (!pageId || !isPageOwner) return;

    setPostRequestsLoading(true);
    setPostRequestsError(null);

    try {
      const res = await axios.get("/requests/my", {
        params: {
          page: 1,
          limit: 10,
          status: "pending",
          pageId,
          type: "suggestion",
        },
      });

      setPostRequests(res.data?.data || []);
    } catch (error) {
      console.error("Failed to fetch post requests", error);
      setPostRequestsError(
        error.response?.data?.message || "Failed to fetch post requests",
      );
    } finally {
      setPostRequestsLoading(false);
    }
  };

  // Fetch follow requests count for unread indicator
  const fetchFollowRequestsCount = async () => {
    if (!pageId || !isPageOwner) return;
    try {
      const url = `/requests/follow?pageId=${pageId}&page=1&limit=20`;
      const res = await axios.get(url);
      const reqs = res.data?.data || [];
      const pendingReqs = Array.isArray(reqs)
        ? reqs.filter((r) => r?.status === "pending" || !r?.status)
        : [];
      setFollowRequestsCount(pendingReqs.length);
    } catch (err) {
      console.error("Failed to fetch follow requests count:", err);
      setFollowRequestsCount(0);
    }
  };

  useEffect(() => {
    if (pageId && isPageOwner) {
      if (page?.pageType === "private" || page?.isPrivate) {
        fetchFollowRequestsCount();
      }
      fetchPostRequests();
    }
  }, [pageId, isPageOwner, page?.pageType, page?.isPrivate]);

  // Load requests when switching to Post Request tab
  useEffect(() => {
    if (activeTab === "postrequest") {
      fetchPostRequests();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, pageId, isPageOwner]);

  // Handle accept / reject of a request
  const handleRequestAction = async (requestId, status) => {
    if (!requestId) return;

    setRequestActionLoadingId(requestId);
    try {
      await axios.post(`/requests/${requestId}`, {
        status,
      });

      // Remove handled request from list
      setPostRequests((prev) => prev.filter((r) => r._id !== requestId));

      SuccessToast(
        status === "accepted"
          ? "Request accepted successfully"
          : "Request rejected successfully",
      );
    } catch (error) {
      console.error("Failed to update request status", error);
      ErrorToast(
        error.response?.data?.message || "Failed to update request status",
      );
    } finally {
      setRequestActionLoadingId(null);
    }
  };

  // Subscribe click handler - open modal
  const handleSubscribeClick = () => {
    setSelectedPage({ _id: pageId });
    setOpenModal(true);
  };

  // Save to collection handler
  const handleSaveToCollection = ({ selectedCollections }) => {
    return dispatch(
      addPageToCollections({
        collections: selectedCollections,
        page: pageId,
      }),
    ).then((res) => {
      if (!res.error) {
        setIsSubscribed(true);
        dispatch(getPageDetail(pageId));
        setOpenModal(false);
        toast.success("Page subscribed to interest pages successfully")
        dispatch(getMyCollections({ page: 1, limit: 100 }));
      }
      return res;
    });
  };

  // Handle unsubscribe
  const handleUnsubscribe = () => {
    dispatch(
      removePageFromCollections({
        collections: page?.collections || [],
        page: pageId,
      }),
    ).then((res) => {
      if (!res.error) {
        setIsSubscribed(false);
        dispatch(getPageDetail(pageId));
        dispatch(getMyCollections({ page: 1, limit: 100 }));
        toast.success("Page unsubscribed successfully")
        setShowDropdown(false);
      }
    });
  };

  // Handle report submit
  const handleReportSubmit = (reason) => {
    dispatch(
      sendReport({
        reason,
        targetModel: "Page",
        targetId: pageId,
        isReported: true,
      }),
    );
  };

  // Handle delete page
  const handleDeletePage = () => {
    if (pageId) {
      dispatch(deletePage(pageId));
    }
  };

  // Handle image upload for edit
  const handleEditImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      ErrorToast("Only image files (JPG, PNG, WEBP) are allowed!");
      e.target.value = "";
      return;
    }

    const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_IMAGE_SIZE) {
      ErrorToast("File size exceeds the 10MB limit! Please upload an image smaller than 10MB.");
      e.target.value = "";
      return;
    }

    setEditImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setEditImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle update page
  const handleUpdatePage = async () => {
    if (!pageName.trim()) {
      ErrorToast("Page name is required");
      return;
    }

    if (!editImageFile && !editImagePreview) {
      ErrorToast("Please upload an image or choose an emoji.");
      return;
    }

    // Auto-commit any keyword still in keywordInput
    let finalKeywords = [...editKeywords];
    if (keywordInput.trim()) {
      const items = keywordInput
        .split(/[,\n;]/)
        .map((k) => k.trim().replace(/^#+/, ""))
        .filter(Boolean);
      items.forEach((item) => {
        if (!finalKeywords.some((k) => k.toLowerCase() === item.toLowerCase())) {
          finalKeywords.push(item);
        }
      });
      setEditKeywords(finalKeywords);
      setKeywordInput("");
    }

    const formData = new FormData();
    formData.append("pageName", pageName.trim());
    // formData.append("name", pageName.trim());
    // formData.append("about", (pageAbout || "").trim());

    // Topic
    let topicValue = (selectedTopic || "").trim();
    if (topicValue.includes(">")) {
      topicValue = topicValue.split(">").pop().trim();
    }
    if (topicValue) {
      formData.append("topic", topicValue);
    }

    // Keywords
    const formattedKeywords = finalKeywords.map((kw) =>
      kw.startsWith("#") ? kw : `#${kw}`
    );
    formattedKeywords.forEach((k) => {
      formData.append("keywords[]", k);
    });
    // if (formattedKeywords.length > 0) {
    //   formData.append("keywords", JSON.stringify(formattedKeywords));
    // }

    // Only append image if a new one is selected (file or emoji converted to file)
    let binaryFile = editImageFile;
    if (
      !(binaryFile instanceof File) &&
      editImagePreview &&
      editImagePreview !== pageDetail?.image
    ) {
      try {
        binaryFile = await emojiUrlToFile(
          editImagePreview,
          "topic_page_emoji.png"
        );
      } catch (e) {
        console.error("Error converting emoji to file:", e);
      }
    }

    if (
      editImagePreview &&
      editImagePreview !== pageDetail?.image &&
      !(binaryFile instanceof File)
    ) {
      ErrorToast("Failed to process the selected emoji image. Please try again.");
      return;
    }

    if (binaryFile instanceof File) {
      formData.append("image", binaryFile, binaryFile.name || "topic_page.png");
    }

    if (pageId) {
      const res = await dispatch(updatePage({ pageId, formData }));
      if (updatePage.rejected.match(res)) {
        ErrorToast(res.payload || "Failed to update page");
      }
    }
  };

  // Handle expert form input change
  const handleExpertInputChange = (field, value) => {
    setExpertForm((prev) => ({ ...prev, [field]: value }));
  };

  // Handle identity front upload
  const handleIdentityFrontUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      ErrorToast("Only image files (JPG, PNG, WEBP) are allowed for identity document!");
      e.target.value = "";
      return;
    }

    const MAX_DOC_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_DOC_SIZE) {
      ErrorToast("File size exceeds the 10MB limit! Please upload a file smaller than 10MB.");
      e.target.value = "";
      return;
    }

    setExpertForm((prev) => ({ ...prev, identityFront: file }));
    const reader = new FileReader();
    reader.onloadend = () => {
      setIdentityFrontPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle identity back upload
  const handleIdentityBackUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      ErrorToast("Only image files (JPG, PNG, WEBP) are allowed for identity document!");
      e.target.value = "";
      return;
    }

    const MAX_DOC_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_DOC_SIZE) {
      ErrorToast("File size exceeds the 10MB limit! Please upload a file smaller than 10MB.");
      e.target.value = "";
      return;
    }

    setExpertForm((prev) => ({ ...prev, identityBack: file }));
    const reader = new FileReader();
    reader.onloadend = () => {
      setIdentityBackPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle expertise doc upload
  const handleExpertiseDocUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (!isImage && !isPdf) {
      ErrorToast("Only PDF, JPG, PNG, and WEBP files are allowed for expertise documents!");
      e.target.value = "";
      return;
    }

    const MAX_DOC_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_DOC_SIZE) {
      ErrorToast("File size exceeds the 10MB limit! Please upload a file smaller than 10MB.");
      e.target.value = "";
      return;
    }

    setExpertForm((prev) => ({ ...prev, expertiseDoc: file }));
    if (isImage) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setExpertDocPreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setExpertDocPreview(file.name);
    }
  };

  // Handle expert form submit
  const handleExpertSubmit = () => {
    if (!expertForm.topic.trim()) {
      ErrorToast("Topic of expertise is required");
      return;
    }
    if (!expertForm.summary.trim()) {
      ErrorToast("Brief summary is required");
      return;
    }
    if (!expertForm.identityFront) {
      ErrorToast("Driver License Front is required");
      return;
    }
    if (!expertForm.identityBack) {
      ErrorToast("Driver License Back is required");
      return;
    }

    const formData = new FormData();
    formData.append("experitiseTopic", expertForm.topic.trim());
    formData.append("briefSummaryOfExpertise", expertForm.summary.trim());
    formData.append("identity", expertForm.identityFront);
    formData.append("identity", expertForm.identityBack);
    if (expertForm.expertiseDoc) {
      formData.append("experties", expertForm.expertiseDoc);
    }
    if (pageId) {
      formData.append("page", pageId);
    }

    dispatch(applyExpertStatus(formData));
  };

  // Handle story media upload
  const handleStoryMediaUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith("image/");
    const isVideo = file.type.startsWith("video/");

    if (!isImage && !isVideo) {
      ErrorToast("Only images and videos are allowed!");
      e.target.value = "";
      return;
    }

    const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
    const MAX_VIDEO_SIZE = 30 * 1024 * 1024; // 30MB
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    const maxSizeMB = isVideo ? "30MB" : "10MB";

    if (file.size > maxSize) {
      ErrorToast(`File size is too large! Maximum allowed size for ${isVideo ? "videos" : "images"} is ${maxSizeMB}.`);
      e.target.value = "";
      return;
    }

    if (storyMediaPreview && storyMediaPreview.startsWith("blob:")) {
      URL.revokeObjectURL(storyMediaPreview);
    }

    const previewUrl = URL.createObjectURL(file);
    setStoryMedia(file);
    setStoryMediaPreview(previewUrl);

    // Reset text overlay when new media is uploaded
    setStoryTextOverlay({
      text: "",
      x: 50,
      y: 50,
      color: "#FFFFFF",
      fontSize: 24,
      fontFamily: "Arial",
      isDragging: false,
      isActive: false,
    });
    e.target.value = "";
  };

  // Handle text overlay drag
  const handleTextDragStart = (e) => {
    setStoryTextOverlay((prev) => ({
      ...prev,
      isDragging: true,
      isActive: true,
    }));
  };

  const handleTextDrag = (e) => {
    if (!storyTextOverlay.isDragging || !storyPreviewRef.current) return;

    const rect = storyPreviewRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setStoryTextOverlay((prev) => ({
      ...prev,
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    }));
  };

  const handleTextDragEnd = () => {
    setStoryTextOverlay((prev) => ({ ...prev, isDragging: false }));
  };

  // Handle text input click
  const handleTextClick = () => {
    setStoryTextOverlay((prev) => ({ ...prev, isActive: true }));
  };

  // Combine image/video with text overlay using canvas
  const combineMediaWithText = async () => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const img = new Image();
      img.crossOrigin = "anonymous";

      img.onload = () => {
        // Set canvas size (story format: 9:16 aspect ratio)
        const maxWidth = 1080;
        const maxHeight = 1920;
        const aspectRatio = img.width / img.height;

        let width, height;
        if (aspectRatio > maxWidth / maxHeight) {
          width = maxWidth;
          height = maxWidth / aspectRatio;
        } else {
          height = maxHeight;
          width = maxHeight * aspectRatio;
        }

        canvas.width = width;
        canvas.height = height;

        // Draw image
        ctx.drawImage(img, 0, 0, width, height);

        // Draw text overlay if text exists
        if (storyTextOverlay.text && storyTextOverlay.text.trim()) {
          ctx.font = `${storyTextOverlay.fontSize}px ${storyTextOverlay.fontFamily}`;
          ctx.fillStyle = storyTextOverlay.color;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          // Add text shadow for better visibility
          ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;

          const textX = (storyTextOverlay.x / 100) * width;
          const textY = (storyTextOverlay.y / 100) * height;

          // Handle multiline text
          const lines = storyTextOverlay.text.split("\n");
          const lineHeight = storyTextOverlay.fontSize * 1.2;
          const startY = textY - ((lines.length - 1) * lineHeight) / 2;

          lines.forEach((line, index) => {
            ctx.fillText(line, textX, startY + index * lineHeight);
          });
        }

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const file = new File([blob], "story-with-text.png", {
                type: "image/png",
              });
              resolve(file);
            } else {
              reject(new Error("Failed to create image"));
            }
          },
          "image/png",
          0.95,
        );
      };

      img.onerror = () => {
        // If it's a video, we'll use the original file
        resolve(storyMedia);
      };

      if (storyMediaPreview) {
        img.src = storyMediaPreview;
      } else {
        resolve(storyMedia);
      }
    });
  };

  // Handle Go Live
  const handleGoLive = async () => {
    if (!pageId) {
      ErrorToast("Page ID is required");
      return;
    }

    setGoLiveLoading(true);

    // Check camera & mic permissions first
    const permissionResult = await checkMediaPermissions();
    if (!permissionResult.success) {
      setGoLiveLoading(false);
      setLivePermissionErrorMessage(permissionResult.error);
      setLivePermissionModalOpen(true);
      return;
    }

    try {
      const res = await dispatch(startStream(pageId));

      if (res.meta.requestStatus === "fulfilled") {
        SuccessToast("Stream started successfully! Redirecting...");
        setTimeout(() => {
          navigate(`/live-stream/${pageId}`, {
            state: { fromGoLive: true },
          });
          setGoLiveLoading(false);
        }, 500);
      } else {
        ErrorToast(res.payload || livestreamError || "Failed to start stream");
        setGoLiveLoading(false);
      }
    } catch (error) {
      ErrorToast(error.message || "Failed to start stream");
      setGoLiveLoading(false);
    }
  };

  const handleRetryLivePermission = async () => {
    setIsCheckingLivePermission(true);
    const permissionResult = await checkMediaPermissions();
    setIsCheckingLivePermission(false);

    if (permissionResult.success) {
      setLivePermissionModalOpen(false);
      handleGoLive();
    } else {
      setLivePermissionErrorMessage(permissionResult.error);
      ErrorToast(permissionResult.error);
    }
  };

  // Handle story creation
  const handleCreateStory = async () => {
    if (!storyMedia) {
      ErrorToast("Please select a media file");
      return;
    }

    if (!pageId) {
      ErrorToast("Page ID is required");
      return;
    }

    try {
      let mediaToUpload = storyMedia;

      // If text overlay exists and media is image, combine them
      if (
        storyTextOverlay.text &&
        storyTextOverlay.text.trim() &&
        storyMedia?.type?.startsWith("image/")
      ) {
        mediaToUpload = await combineMediaWithText();
      }

      const formData = new FormData();
      formData.append("pages[0]", pageId);
      formData.append("media", mediaToUpload);

      await dispatch(createStory(formData)).unwrap();
      SuccessToast("Story created successfully");
      if (storyMediaPreview && storyMediaPreview.startsWith("blob:")) {
        URL.revokeObjectURL(storyMediaPreview);
      }
      setStoryModal(false);
      setStoryMedia(null);
      setStoryMediaPreview(null);
      setStoryTextOverlay({
        text: "",
        x: 50,
        y: 50,
        color: "#FFFFFF",
        fontSize: 24,
        fontFamily: "Arial",
        isDragging: false,
        isActive: false,
      });
      // Refresh page stories
      if (pageId) {
        dispatch(getPageStories({ id: pageId }));
      }
    } catch (error) {
      const message =
        (typeof error === "string" && error) ||
        error?.response?.data?.message ||
        error?.data?.message ||
        error?.message ||
        "Failed to create story";
      ErrorToast(message);
    }
  };

  const handleViewStory = async (storyId) => {
    await dispatch(viewOtherStories({ storyId }));
  };

  // Early return if the page is loading or doesn't exist
  if (pageDetailLoading || !pageDetail) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-lg text-gray-600 font-semibold">
            Loading page details...
          </p>
        </div>
      </div>
    );
  }

  const maxLength = 100;

  console.log(pageDetail, page, "pageDetail");

  return (
    <div className="relative">
      <div>
        <div className="bg-white rounded-[15px] ">
          {/* HEADER */}
          <div className="h-28 bg-gradient-to-l from-[#DE4B12] to-[#E56F41] p-2">
            <div
              onClick={() => setIsProfilePostOpen(false)}
              className="flex items-center justify-center bg-white w-[30px] h-[30px] rounded-full cursor-pointer"
            >
              <IoChevronBackOutline className="w-4 h-4 text-[#DE4B12]" />
            </div>
          </div>

          {/* PROFILE SECTION */}
          <div className="px-4 pb-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between -mt-12 gap-4">
              {/* IMAGE + NAME */}
              <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                <div className="relative flex-shrink-0">
                  {/* Outer glow wrapper when stories exist */}
                  <div
                    className={`rounded-full ${PageStories && PageStories.length > 0
                      ? "p-[4px] bg-gradient-to-r from-[#fd8d1c] to-[#ffd906] shadow-[0_0_16px_rgba(245,158,11,0.8)]"
                      : ""
                      }`}
                  >
                    <div
                      onClick={() => {
                        if (PageStories && PageStories.length > 0) {
                          setActiveStory(PageStories);
                          handleViewStory(PageStories[0]?._id);
                        }
                      }}
                      className={`w-[110px] sm:w-[135px] cursor-pointer h-[110px] sm:h-[135px] rounded-full overflow-hidden ${PageStories && PageStories.length > 0
                        ? "bg-white"
                        : "bg-gradient-to-r from-[#fd8d1c] to-[#ffd906]"
                        }`}
                    >
                      {page?.image ? (
                        <Avatar
                          src={page.image}
                          alt={page?.name || "Page"}
                          size="xl"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rounded-full bg-orange-500 flex items-center justify-center">
                          <span className="text-4xl sm:text-6xl font-semibold text-white">
                            {(() => {
                              if (!page?.name) return "P";
                              const words = page.name.trim().split(/\s+/);
                              const targetWord = words[1] || words[0];
                              return targetWord.charAt(0).toUpperCase();
                            })()}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {isPageOwner && (
                    <button
                      onClick={() => setStoryModal(true)}
                      className="absolute bottom-0 right-0 w-8 h-8 sm:w-9 sm:h-9 bg-orange-500 rounded-full flex items-center justify-center hover:bg-orange-600 transition-colors shadow-md"
                    >
                      <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </button>
                  )}
                </div>

                {/* PAGE NAME + ABOUT */}
                <div className="mt-8 sm:mt-12 min-w-0 flex-1">
                  <div className="flex gap-2 items-center flex-wrap min-w-0">
                    <h1
                      className="text-[18px] sm:text-[20px] font-[600] text-[#000000] break-words line-clamp-2 max-w-full"
                      title={topicPageTitle}
                    >
                      {topicPageTitle}
                    </h1>
                    {page.expertLevelStatus == "accepted" && (
                      <img
                        src={expert}
                        className="w-[80px] h-[25px] flex-shrink-0"
                        alt="Expert"
                      />
                    )}
                  </div>

                  <p className="text-gray-500 text-[13px] leading-relaxed mt-[6px] break-words max-w-xl">
                    {page?.about && page?.about.length > maxLength
                      ? page?.about.substring(0, maxLength) + "..."
                      : page?.about}
                  </p>

                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {pageTopic && (
                      <span className="bg-orange-50 text-[#DE4B12] border border-orange-200 text-xs font-semibold px-3 py-0.5 rounded-full shadow-xs inline-flex items-center gap-1">
                        <span className="text-gray-400 font-normal">Topic:</span>
                        <span>{pageTopic}</span>
                      </span>
                    )}
                    <span className="bg-orange-50 text-orange-600 border border-orange-200 text-xs font-semibold px-3 py-0.5 rounded-full shadow-xs">
                      {page?.postsCount ?? pageDetail?.postsCount ?? (Array.isArray(page?.posts) ? page.posts.length : (Array.isArray(pagepost) ? pagepost.length : 0))} Posts
                    </span>
                    {(page?.followersCount || page?.followers?.length) ? (
                      <span className="text-gray-500 font-medium text-xs">
                        {page?.followersCount || page?.followers?.length || 0}+ Followers
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex items-center gap-2 mt-4 sm:mt-14 flex-shrink-0 flex-wrap">
                {/* Request Pending Button - Show when requestStatus is pending (only for non-owners) */}
                {isPrivatePage && isRequestPending && !isPageOwner && (
                  <button
                    disabled
                    className="p-2 px-8 rounded-2xl font-semibold transition-all duration-300 bg-gray-200 text-gray-700 cursor-not-allowed border-2"
                  >
                    Request Pending
                  </button>
                )}

                {/* Subscribe Button - Only show when subscribed (to show UnSubscribe) */}
                {isSubscribed &&
                  (!isPrivatePage || (isPrivatePage && !isRequestPending)) &&
                  !isPageOwner && (
                    <button
                      // onClick={handleUnsubscribe}
                      className="p-2 px-8 rounded-2xl font-semibold transition-all duration-300 bg-white text-orange-500 hover:bg-orange-50 border-2"
                    >
                      Subscribed
                    </button>
                  )}

                {/* Subscribe Button - Show when not subscribed */}
                {!isSubscribed &&
                  (!isPrivatePage || (isPrivatePage && !isRequestPending)) && (
                    <button
                      onClick={handleSubscribeClick}
                      className="p-2 px-8 rounded-2xl font-semibold transition-all duration-300 bg-white text-orange-500 hover:bg-orange-50 border-2"
                    >
                      Subscribe
                    </button>
                  )}


                {/* Live Chat Button - Show when subscribed OR user is page owner */}
                {(isSubscribed || isPageOwner) &&
                  (!isPrivatePage || isRequestAccepted || isPageOwner) && (
                    <button
                      onClick={async () => {
                        await dispatch(getPageDetail(pageId));
                        navigate(`/live-chat`, {
                          state: {
                            pageId: pageId,
                            pageName: pageDetail?.name,
                            pageOwner: page?.liveChat,
                            page: pageDetail,
                          },
                        });
                      }}
                      className="border-[1px] border-orange-200 p-2 text-nowrap px-4 flex items-center gap-2 rounded-2xl cursor-pointer font-semibold transition-all duration-300 bg-white text-orange-500 hover:bg-orange-50 shadow-sm"
                    >
                      <MessageCircle className="w-5 h-5 text-orange-500" />
                      <span>Start A Live Chat</span>
                      <span className="bg-orange-500 text-white text-[11px] px-2 py-0.5 rounded-full font-bold">
                        {page?.liveChatCount || page?.liveChatCount?.length || 0}
                      </span>
                    </button>
                  )}

                {/* Follow Requests Button - Only show for private page owner */}
                {isPageOwner && (page?.pageType === "private" || page?.isPrivate) && (
                  <button
                    onClick={() => setFollowRequestsModal(true)}
                    className="px-3 py-2 text-nowrap rounded-2xl border border-orange-500 text-orange-600 hover:bg-orange-50 font-semibold text-xs flex items-center gap-1.5 transition-all shadow-sm relative cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-orange-500" />
                    <span>Follow Requests</span>
                    {followRequestsCount > 0 && (
                      <span className="flex items-center justify-center bg-red-500 text-white rounded-full text-[10px] font-bold min-w-[18px] h-[18px] px-1 shadow-sm animate-pulse">
                        {followRequestsCount}
                      </span>
                    )}
                  </button>
                )}

                {/* Plus Icon Button - Only show for page owner */}
                {isPageOwner && (
                  <button
                    onClick={() => setActionModal(true)}
                    className="w-10 h-10 flex items-center justify-center bg-orange-500 text-white rounded-full hover:bg-orange-600 transition-colors shadow-md"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                )}

                {/* Suggest Post Button - Only show when subscribed */}

                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="w-9 h-9 -ml-2 flex items-center justify-center hover:bg-gray-100 rounded-lg transition-colors relative"
                  >
                    <MoreVertical className="w-5 h-5 text-gray-600" />
                    {followRequestsCount > 0 && isPageOwner && (page?.pageType === "private" || page?.isPrivate) && (
                      <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white" />
                    )}
                  </button>
                  {showDropdown && (
                    <div className="absolute right-0 -bottom-[6em] mt-1 w-[13em] bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                      {/* Only show these items if the user is the page owner */}
                      {isPageOwner && (
                        <>
                          {(page?.pageType === "private" || page?.isPrivate) && (
                            <button
                              onClick={() => {
                                setFollowRequestsModal(true);
                                setShowDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="flex items-center gap-2">
                                <UserCheck className="w-4 h-4 text-orange-500" />
                                <span>Follow Requests</span>
                              </div>
                              {followRequestsCount > 0 && (
                                <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                  {followRequestsCount}
                                </span>
                              )}
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setActiveTab("postrequest");
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <Lightbulb className="w-4 h-4 text-orange-500" />
                              <span>Post Requests</span>
                            </div>
                            {postRequests.length > 0 && (
                              <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                                {postRequests.length}
                              </span>
                            )}
                          </button>

                          <button
                            onClick={() => {
                              setExpertModal(true);
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                          >
                            Apply for Expert Status
                          </button>

                          <button
                            onClick={() => {
                              setDeleteModal(true);
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                          >
                            Delete Page
                          </button>

                          <button
                            onClick={() => {
                              setSettingsModal(true);
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                          >
                            Setting
                          </button>

                          <button
                            onClick={() => {
                              setEditPageModal(true);
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                          >
                            Edit Page
                          </button>
                        </>
                      )}

                      {!isPageOwner && (
                        <>
                          {isSubscribed && !isRequestPending && (
                            <button
                              onClick={() => handleUnsubscribe()}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                            >
                              Unsubscribe Page
                            </button>
                          )}

                          <button
                            onClick={() => {
                              setReportModal(true);
                              setShowDropdown(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                          >
                            Report
                          </button>

                          {isSubscribed && (
                            <button
                              onClick={() => setSuggestPostModal(true)}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition"
                            >
                              Suggest Post
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* KEYWORDS (Hashtags) */}

            {page.followersCount > 0 && (
              <div className="flex gap-1 items-center">
                {/* Followers Images */}
                <div className="flex items-center">
                  {page.followers.slice(0, 3).map((follower, index) => (
                    <img
                      key={index}
                      src={
                        follower ||
                        "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg"
                      } // Use follower image or default image if null
                      alt={`Follower ${index + 1}`}
                      className="w-[24px] h-[24px] object-cover rounded-full"
                    />
                  ))}
                </div>

                {/* Followers Count */}
                <div className="flex items-center gap-1 pl-1">
                  <p className="text-[14px] font-[600] text-[#000000]">
                    {page.followersCount}+
                  </p>
                  <p className="text-[14px] font-[500] text-[#ADADAD]">
                    Follows
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* TABS */}
        <div
          className={
            !shouldShowContent
              ? "blur-md pointer-events-none select-none"
              : "flex items-center justify-between border-b border-gray-200"
          }
        >
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("post")}
              className={`flex items-center gap-2 px-4 py-3 font-medium transition-all relative ${activeTab === "post"
                ? "text-orange-600"
                : "text-gray-500 hover:text-gray-700"
                }`}
            >
              <BsFileEarmarkTextFill size={19} />
              <span className="text-[14px] font-[500]">Post</span>
              {activeTab === "post" && (
                <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-orange-600"></div>
              )}
            </button>

            {isPageOwner && (
              <>
                {/* Post Request Tab - Consistently displayed for all pages */}
                <button
                  onClick={() => setActiveTab("postrequest")}
                  className={`flex items-center gap-2 px-4 py-3 font-medium transition-all relative ${activeTab === "postrequest"
                    ? "text-orange-600"
                    : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                  <Lightbulb size={19} />

                  <span className="text-[14px] font-[500]">
                    Post Request
                  </span>

                  {postRequests.length > 0 && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {postRequests.length}
                    </span>
                  )}

                  {activeTab === "postrequest" && (
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-orange-600"></div>
                  )}
                </button>

                {/* Follow Request Button - Displayed for private pages */}
                {(page?.pageType === "private" || page?.isPrivate) && (
                  <button
                    onClick={() => setFollowRequestsModal(true)}
                    className="flex items-center gap-2 px-4 py-3 font-medium transition-all relative text-gray-500 hover:text-orange-600 cursor-pointer"
                  >
                    <div className="p-1 rounded">
                      <UserCheck className="w-5 h-5 text-orange-500" />
                    </div>
                    <span className="text-[13px] font-[500]">Follow Request</span>
                    {followRequestsCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {followRequestsCount}
                      </span>
                    )}
                  </button>
                )}
              </>
            )}
          </div>

          {/* Filter Icon - Show for post tab when content is visible */}
          {activeTab === "post" && shouldShowContent && (
            <button
              onClick={() => setFilterModal(true)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors mr-4"
              title="Filter Comments"
            >
              <LucideSettings2 className="w-5 h-5 text-gray-600" />
            </button>
          )}
        </div>

        {/* POSTS LIST / POST REQUEST LIST */}
        {activeTab === "post" ? (
          <div
            className={
              !shouldShowContent
                ? "blur-md hidden pointer-events-none select-none"
                : "mr-[15em] mx-auto p-4 space-y-4"
            }
          >
            <PagePosts
              setIsProfilePostOpen={setIsProfilePostOpen}
              pageId={pageId}
              commentFilter={commentFilter}
              isPageOwner={isPageOwner}
              elevatedPosts={page?.elevatedPosts}
            />
          </div>
        ) : (
          isPageOwner && (
            <div className="mx-auto p-4 space-y-4">
              {postRequestsLoading ? (
                <div className="flex justify-center py-8">
                  <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : postRequestsError ? (
                <div className="text-center text-sm text-red-500">
                  {postRequestsError}
                </div>
              ) : postRequests.length === 0 ? (
                <div className="text-center text-sm text-gray-500 border border-dashed border-gray-300 rounded-2xl py-6">
                  <div className=" flex justify-center">
                    <img src={nofound} height={300} width={300} alt="" />
                  </div>
                  <p className="font-bold pt-4 text-black">
                    No Post request found
                  </p>
                </div>
              ) : (
                postRequests.map((req) => (
                  <div
                    key={req._id}
                    className="border border-gray-200 rounded-2xl p-4 flex gap-4 bg-white shadow-sm"
                  >
                    {/* Author */}
                    <div className="flex-shrink-0">
                      <Avatar
                        src={req.author?.profilePicture}
                        alt={req.author?.name || req.author?.username || "User"}
                        size="lg"
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-900">
                            {req.author?.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            @{req.author?.username}
                          </p>
                        </div>
                        <p className="text-xs text-gray-400">
                          {timeAgo(req.createdAt)}
                        </p>
                      </div>

                      {/* Post body + media preview */}
                      <div className="mt-1 space-y-2">
                        {req.post?.bodyText && (
                          <p className="text-sm text-gray-800 whitespace-pre-line">
                            {req.post.bodyText}
                          </p>
                        )}

                        {Array.isArray(req.post?.media) &&
                          req.post.media.length > 0 && (
                            <div className="mt-1 grid grid-cols-2 gap-2">
                              {req.post.media.slice(0, 2).map((m) => (
                                <img
                                  key={m._id}
                                  src={m.fileUrl}
                                  alt={m.title || "media"}
                                  className="w-full h-80 object-cover rounded-xl bg-gray-100"
                                  onError={(e) => {
                                    e.target.src =
                                      "https://via.placeholder.com/150";
                                  }}
                                />
                              ))}
                            </div>
                          )}
                      </div>

                      {/* Actions */}
                      <div className="mt-3 flex items-center gap-3">
                        <button
                          onClick={() =>
                            handleRequestAction(req._id, "accepted")
                          }
                          disabled={requestActionLoadingId === req._id}
                          className="px-10 py-1.5 rounded-[10px] text-sm font-semibold bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {requestActionLoadingId === req._id
                            ? "Processing..."
                            : "Accept"}
                        </button>
                        <button
                          onClick={() =>
                            handleRequestAction(req._id, "rejected")
                          }
                          disabled={requestActionLoadingId === req._id}
                          className="px-10 py-1.5 rounded-[10px] text-sm font-semibold bg-slate-200 hover:bg-red-50 disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )
        )}
      </div>

      {/* Story Modal */}
      <ActiveStoryModal
        PageStories={PageStories}
        activeStory={activeStory}
        setActiveStory={setActiveStory}
        handleViewStory={handleViewStory}
        onStoryDeleted={() => {
          // Refresh page stories after deletion
          if (pageId) {
            dispatch(getPageStories({ id: pageId }));
          }
        }}
      />

      {/* Private Page Modal - Show on top of blurred content */}
      {shouldShowPrivateOverlay && (
        <div className="absolute inset-0 top-[30em] flex items-center justify-center z-50 rounded-2xl">
          <div className="bg-white/90 backdrop-blur-sm px-8 py-6 rounded-2xl shadow-xl flex flex-col items-center gap-3">
            <div className="w-14 h-14 flex items-center justify-center rounded-full bg-orange-100">
              <Lock className="w-7 h-7 text-orange-600" />
            </div>
            {isRequestPending ? (
              <>
                <h2 className="text-lg font-semibold text-gray-900">
                  Request Pending
                </h2>
                <p className="text-sm text-gray-500 text-center max-w-[220px]">
                  You have subscribe this page and request is pending
                </p>
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold text-gray-900">
                  This Page is Private
                </h2>
                <p className="text-sm text-gray-500 text-center max-w-[220px]">
                  You don't have permission to view this content.
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Collection Modal */}
      {openModal && (
        <CollectionModal
          isOpen={openModal}
          onClose={() => setOpenModal(false)}
          page={selectedPage}
          onSave={handleSaveToCollection}
        />
      )}

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModal}
        onClose={() => setReportModal(false)}
        loading={reportLoading}
        onSubmit={handleReportSubmit}
      />

      {/* Comment Filter Modal */}
      <CommentFilterModal
        isOpen={filterModal}
        onClose={() => setFilterModal(false)}
        onApply={(filter) => setCommentFilter(filter)}
        selectedFilter={commentFilter}
      />

      {/* Suggest Post Modal */}
      <UploadPostStory
        isOpen={suggestPostModal}
        setIsOpen={setSuggestPostModal}
        setSelectedType={() => { }}
        title="Suggest Post"
        selectedPages={[pageId]}
      />

      {/* Settings Modal */}
      {settingsModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="text-xl font-semibold text-gray-900 flex-1 text-center">
                Settings
              </h2>
              <button
                onClick={() => setSettingsModal(false)}
                className="text-black hover:text-orange-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="w-6"></div> {/* Spacer for centering */}
            </div>

            {/* Content */}
            <div className="px-5 py-6 space-y-6">
              {/* Make this page private section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-lg font-medium text-gray-900">
                    Make this page private
                  </h3>
                  <button
                    onClick={handlePrivacyToggle}
                    disabled={settingsLoading}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isPrivate ? "bg-orange-500" : "bg-gray-300"
                      } ${settingsLoading ? "opacity-60 cursor-not-allowed" : ""}`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPrivate ? "translate-x-6" : "translate-x-1"
                        }`}
                    />
                  </button>
                </div>

                <div className="space-y-3 text-sm text-gray-600">
                  <div>
                    <p className="text-black mb-1 font-bold">Private Page:</p>
                    <p>
                      When enabled, only users you approve (followers) can see
                      your posts, page information, and interactions. Your
                      content will not be visible to anyone who is not a
                      follower.
                    </p>
                  </div>
                  <div>
                    <p className="text-black mb-1 font-bold">Public Page:</p>
                    <p>
                      When disabled, anyone on the platform can view your posts
                      and page information, even if they do not follow you.
                    </p>
                  </div>
                </div>
              </div>

              {/* Select who can post section */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Select who can post on your page
                </h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="postPermission"
                      value="onlyMe"
                      checked={postPermission === "onlyMe"}
                      onChange={(e) => handlePostPermissionChange(e.target.value)}
                      className="w-4 h-4 accent-orange-500 border-gray-300 focus:ring-orange-500"
                      disabled={settingsLoading}
                    />
                    <span className="text-sm text-gray-700">Only Me</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="postPermission"
                      value="anyone"
                      checked={postPermission === "anyone"}
                      onChange={(e) => handlePostPermissionChange(e.target.value)}
                      className="w-4 h-4 accent-orange-500 border-gray-300 focus:ring-orange-500"
                      disabled={settingsLoading}
                    />
                    <span className="text-sm text-gray-700">
                      Anyone can post on your page with your approval
                    </span>
                  </label>

                  {settingsLoading && (
                    <p className="text-xs text-orange-500 flex items-center gap-2 mt-1">
                      <span className="w-3 h-3 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                      Saving settings...
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Page Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-8 text-center outline-none">
            {/* Icon Container */}
            <div className="flex justify-center mb-6">
              <div className="bg-red-600 rounded-xl p-3 inline-flex items-center justify-center">
                <X className="text-white" size={24} strokeWidth={3} />
              </div>
            </div>

            {/* Heading */}
            <h2 className="text-xl font-semibold text-gray-900 mb-3">
              Delete Page
            </h2>

            {/* Message */}
            <p className="text-gray-500 text-sm leading-relaxed mb-6">
              Are you sure you want to delete this page?
            </p>

            {/* Action Buttons */}
            <div className="flex gap-3">
              {/* Cancel Button */}
              <button
                onClick={() => setDeleteModal(false)}
                disabled={deletePageLoading}
                className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Don't Delete
              </button>

              {/* Confirm Button */}
              <button
                onClick={handleDeletePage}
                disabled={deletePageLoading}
                className="flex-1 bg-red-600 text-white py-3 rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletePageLoading ? "Deleting..." : "Delete Now"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Page Modal */}
      {editPageModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 relative max-h-[90vh] overflow-y-auto custom-orange-scrollbar">
            {/* Header */}
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-semibold text-gray-900">Edit Page</h2>
              <button
                onClick={() => setEditPageModal(false)}
                disabled={updatePageLoading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="space-y-4">
              {/* Page Image Upload with Device & Emoji options */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Page Image <span className="text-red-500">*</span>
                </label>
                <div
                  onClick={() => setIsOptionsModalOpen(true)}
                  className="relative inline-block cursor-pointer group select-none"
                >
                  <div className="w-28 h-28 rounded-full border-2 border-dashed border-orange-400 flex items-center justify-center relative bg-orange-50/20 group-hover:bg-orange-50/50 transition-colors overflow-hidden">
                    {editImagePreview ? (
                      isEmoji(editImagePreview) ? (
                        <span className="text-4xl select-none flex items-center justify-center">
                          {editImagePreview}
                        </span>
                      ) : (
                        <img
                          src={editImagePreview}
                          alt="Page Preview"
                          className="w-full h-full object-cover rounded-full"
                        />
                      )
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center px-2 gap-1">
                        <ImageIcon className="w-6 h-6 text-orange-400" />
                        <span className="text-[11px] font-medium text-orange-500 leading-tight">
                          Upload an image
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="absolute bottom-0 right-0 z-10 w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center shadow-md border-2 border-white">
                    <Plus className="w-4 h-4" />
                  </div>
                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageUpload}
                    className="hidden"
                    disabled={updatePageLoading}
                  />
                </div>
              </div>

              {/* Page Name Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                  Page Name
                </label>
                <input
                  type="text"
                  placeholder="Enter page name"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  disabled={updatePageLoading}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all bg-white"
                />
              </div>

              {/* Topic / Category Dropdown */}
              <div className="relative" ref={categoryDropdownRef}>
                <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                  Topic/ Category
                </label>

                {/* Header Trigger */}
                <button
                  type="button"
                  onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                  disabled={topicsLoading || updatePageLoading}
                  className={`w-full flex items-center justify-between border rounded-xl px-4 py-3 text-sm bg-white text-left transition-all border-gray-200 ${selectedTopic
                    ? "text-gray-900 font-medium"
                    : "text-gray-400"
                    } hover:border-gray-300 focus:outline-none cursor-pointer`}
                >
                  <span className="truncate">{selectedTopic || "Select topic/category"}</span>
                  {isCategoryOpen ? (
                    <ChevronUp className="w-5 h-5 text-gray-700 shrink-0 ml-2" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-700 shrink-0 ml-2" />
                  )}
                </button>

                {/* Dropdown Options Panel */}
                {isCategoryOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 p-3 animate-fadeIn">
                    {/* Search Bar */}
                    <div className="relative mb-3">
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search here"
                        value={categorySearch}
                        onChange={(e) =>
                          setCategorySearch(e.target.value)
                        }
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3 py-2 text-xs text-gray-800 outline-none focus:border-orange-500 focus:bg-white transition-all"
                      />
                    </div>

                    {/* Options List */}
                    <div className="max-h-52 overflow-y-auto space-y-1 pr-1 custom-orange-scrollbar">
                      {topicsLoading ? (
                        <div className="p-3 text-xs text-gray-500 text-center">
                          Loading categories...
                        </div>
                      ) : filteredTopics.length === 0 ? (
                        <div className="p-3 text-xs text-gray-500 text-center">
                          No category found
                        </div>
                      ) : (
                        filteredTopics.map((item) => {
                          const hasSubs =
                            Array.isArray(item.displaySubs) &&
                            item.displaySubs.length > 0;
                          const isExpanded =
                            expandedCategory === item._id ||
                            (categorySearch.trim().length > 0 && hasSubs);

                          return (
                            <div
                              key={item._id}
                              className="rounded-xl border border-transparent transition-all"
                            >
                              {/* Category Header Row */}
                              <div
                                onClick={() => {
                                  setSelectedTopic(item.name);
                                  if (hasSubs) {
                                    setExpandedCategory(
                                      isExpanded ? null : item._id
                                    );
                                  } else {
                                    setIsCategoryOpen(false);
                                  }
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer select-none transition-colors ${selectedTopic === item.name || isExpanded
                                  ? "text-orange-600 bg-orange-50/80"
                                  : "text-gray-800 hover:text-orange-600 hover:bg-gray-50"
                                  }`}
                              >
                                <span className="flex-1 truncate">
                                  {item.name}
                                </span>

                                {hasSubs && (
                                  <div
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setExpandedCategory(
                                        isExpanded ? null : item._id
                                      );
                                    }}
                                    className="p-1 hover:bg-orange-100 rounded-md transition-colors ml-1"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="w-4 h-4 text-orange-600" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4 text-gray-400" />
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Subcategories Accordion Panel */}
                              {hasSubs && isExpanded && (
                                <div className="pl-5 pr-2 py-1.5 space-y-1 bg-gray-50/50 rounded-b-xl border-t border-gray-100/80 animate-fadeIn">
                                  {item.displaySubs.map((subName, idx) => (
                                    <div
                                      key={idx}
                                      onClick={() => {
                                        setSelectedTopic(
                                          `${item.name} > ${subName}`
                                        );
                                        setIsCategoryOpen(false);
                                      }}
                                      className={`py-1.5 px-2.5 text-xs rounded-lg cursor-pointer transition-colors ${selectedTopic ===
                                        `${item.name} > ${subName}`
                                        ? "text-orange-600 font-semibold bg-orange-100/60"
                                        : "text-gray-600 hover:text-orange-600 hover:bg-white"
                                        }`}
                                    >
                                      {subName}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* About / Description Input */}


              {/* Keywords Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                  Keywords
                </label>
                <div className="w-full border border-gray-200 rounded-xl p-2.5 flex flex-wrap gap-2 min-h-[46px] bg-white focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100 transition-all">
                  {editKeywords.map((keyword, index) => (
                    <span
                      key={index}
                      className="flex items-center bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-medium"
                    >
                      #{keyword.replace(/^#/, "")}
                      <button
                        type="button"
                        onClick={() => removeKeyword(index)}
                        className="ml-1.5 text-orange-600 hover:text-orange-800 font-bold cursor-pointer"
                        disabled={updatePageLoading}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    className="flex-1 outline-none px-1 text-sm text-gray-800 bg-transparent placeholder-gray-400 min-w-[120px]"
                    placeholder={
                      editKeywords.length === 0
                        ? "Enter keywords (press Enter)"
                        : "Add keyword..."
                    }
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={handleKeywordKeyDown}
                    disabled={updatePageLoading}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  Press Enter or comma to add keywords
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditPageModal(false)}
                  disabled={updatePageLoading}
                  className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdatePage}
                  disabled={updatePageLoading || !pageName.trim()}
                  className="flex-1 bg-orange-500 hover:bg-orange-600 text-white py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-sm flex items-center justify-center gap-2"
                >
                  {updatePageLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Updating...</span>
                    </>
                  ) : (
                    "Update Page"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Picture Options Modal (Device vs Emoji) */}
      <ProfilePictureModal
        isOpen={isOptionsModalOpen}
        onClose={() => setIsOptionsModalOpen(false)}
        onSelectUploadImage={() => editFileInputRef.current?.click()}
        onSelectUploadEmoji={() => setIsEmojiModalOpen(true)}
      />

      {/* Emoji Picker Modal */}
      <EmojiPickerModal
        isOpen={isEmojiModalOpen}
        onClose={() => setIsEmojiModalOpen(false)}
        onSelectEmoji={handleSelectEmoji}
      />
      {/* Expert Status Modal - Landscape Layout */}
      {expertModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full my-8 max-h-[90vh] overflow-auto">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b bg-white rounded-t-2xl z-10">

              <button
                onClick={() => setExpertModal(false)}
                disabled={expertStatusLoading}
                className="text-purple-600 hover:text-purple-700 transition-colors disabled:opacity-50"
              >
                <IoChevronBackOutline className="w-6 h-6" />
              </button>
              <h2 className="text-xl font-semibold text-gray-900 flex-1 text-center">
                Expertise Details
              </h2>
              <div className="w-6"></div> {/* Spacer for centering */}
            </div>

            {/* Content - Landscape Layout */}
            <div className="px-6 py-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Topic Of Expertise */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Topic Of Expertise{" "}
                      <span className="text-gray-500 font-normal">
                        (Required)
                      </span>
                    </label>
                    <input
                      type="text"
                      placeholder="Text goes here"
                      value={expertForm.topic}
                      onChange={(e) =>
                        handleExpertInputChange("topic", e.target.value)
                      }
                      disabled={expertStatusLoading}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:ring-2 focus:ring-orange-500 focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                    />
                  </div>

                  {/* Brief Summary Of Expertise */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Brief Summary Of Expertise
                    </label>
                    <textarea
                      placeholder="Explain your knowledge and experience"
                      value={expertForm.summary}
                      onChange={(e) =>
                        handleExpertInputChange("summary", e.target.value)
                      }
                      rows={6}
                      disabled={expertStatusLoading}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 focus:ring-2 focus:ring-orange-500 focus:outline-none resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Identification Docs */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Identification Docs{" "}
                      <span className="text-gray-500 font-normal">
                        (Required)
                      </span>
                    </label>
                    <p className="text-sm text-gray-500 mb-3">
                      Drivers License (Front/Back)
                    </p>

                    {/* Front */}
                    <div className="mb-3">
                      <label className="block text-xs text-gray-600 mb-1">
                        Front
                      </label>
                      <label className="block">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleIdentityFrontUpload}
                          disabled={expertStatusLoading}
                          className="hidden"
                        />
                        <div className="border-2 border-dashed border-orange-500 rounded-lg p-6 text-center cursor-pointer hover:bg-orange-50 transition-colors disabled:opacity-50">
                          {identityFrontPreview ? (
                            <div className="space-y-2">
                              <img
                                src={identityFrontPreview}
                                alt="Front Preview"
                                className="max-h-24 mx-auto rounded object-contain"
                              />
                              <p className="text-xs text-gray-700">
                                Click to change
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-gray-900">
                                Upload Driver License Front
                              </p>
                              <p className="text-xs text-gray-500">
                                Max 10MB (JPG, PNG, WEBP)
                              </p>
                            </div>
                          )}
                        </div>
                      </label>
                    </div>

                    {/* Back */}
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Back
                      </label>
                      <label className="block">
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleIdentityBackUpload}
                          disabled={expertStatusLoading}
                          className="hidden"
                        />
                        <div className="border-2 border-dashed border-orange-500 rounded-lg p-6 text-center cursor-pointer hover:bg-orange-50 transition-colors disabled:opacity-50">
                          {identityBackPreview ? (
                            <div className="space-y-2">
                              <img
                                src={identityBackPreview}
                                alt="Back Preview"
                                className="max-h-24 mx-auto rounded object-contain"
                              />
                              <p className="text-xs text-gray-700">
                                Click to change
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <p className="text-xs font-medium text-gray-900">
                                Upload Driver License Back
                              </p>
                              <p className="text-xs text-gray-500">
                                Max 10MB (JPG, PNG, WEBP)
                              </p>
                            </div>
                          )}
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Expertise Docs */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Expertise Docs{" "}
                      <span className="text-gray-500 font-normal">
                        (Optional)
                      </span>
                    </label>
                    <p className="text-sm text-gray-500 mb-3">
                      i.e. Certifications / Degrees, Portfolio / Published Work,
                      Awards / Recognitions, Videos / Articles / Other Proof
                    </p>
                    <label className="block">
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp,.pdf"
                        onChange={handleExpertiseDocUpload}
                        disabled={expertStatusLoading}
                        className="hidden"
                      />
                      <div className="border-2 border-dashed border-orange-500 rounded-lg p-6 text-center cursor-pointer hover:bg-orange-50 transition-colors disabled:opacity-50">
                        {expertDocPreview ? (
                          <div className="space-y-2">
                            {expertForm.expertiseDoc?.type === "application/pdf" ||
                              expertForm.expertiseDoc?.name?.toLowerCase().endsWith(".pdf") ? (
                              <div className="flex items-center justify-center gap-2 text-xs text-gray-700 font-medium py-3">
                                <BsFileEarmarkTextFill className="w-8 h-8 text-orange-500 shrink-0" />
                                <span className="truncate max-w-[200px]">
                                  {expertForm.expertiseDoc?.name}
                                </span>
                              </div>
                            ) : (
                              <img
                                src={expertDocPreview}
                                alt="Preview"
                                className="max-h-24 mx-auto rounded object-contain"
                              />
                            )}
                            <p className="text-xs text-gray-700">
                              Click to change
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-gray-900">
                              Upload Supporting Document
                            </p>
                            <p className="text-xs text-gray-500">
                              Max 10MB (PDF, JPG, PNG, WEBP)
                            </p>
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <div className="mt-6 pt-6 border-t">
                <button
                  onClick={handleExpertSubmit}
                  disabled={expertStatusLoading}
                  className="w-full bg-orange-500 text-white py-3 rounded-lg font-semibold hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {expertStatusLoading ? "Submitting..." : "Submit"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal - Direct for this page (no page select) */}
      <UploadPostStory
        isOpen={createPostUploadModal}
        setIsOpen={setCreatePostUploadModal}
        setSelectedType={() => { }}
        title="Create Post"
        selectedPages={[pageId]}
        onPostCreated={() => setActiveTab("post")}
      />

      {/* Action Modal - Create Post / Go Live */}
      {actionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Select Type
              </h2>
              <button
                onClick={() => setActionModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 space-y-3">
              {/* Create Post Option */}
              <button
                onClick={() => {
                  setActionModal(false);
                  setCreatePostUploadModal(true);
                }}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-orange-500 hover:bg-orange-50 transition-all text-left"
              >
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <FaPlus className="text-orange-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Create Post</p>
                </div>
              </button>

              {/* Create Story Option */}
              <button
                onClick={() => {
                  setActionModal(false);
                  setStoryModal(true);
                }}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-orange-500 hover:bg-orange-50 transition-all text-left"
              >
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  <FaPlus className="text-orange-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Create Story</p>
                </div>
              </button>

              {/* Go Live Option */}
              <button
                onClick={() => {
                  setActionModal(false);
                  handleGoLive();
                }}
                disabled={goLiveLoading}
                className="w-full flex items-center gap-3 p-4 rounded-xl border-2 border-gray-200 hover:border-orange-500 hover:bg-orange-50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                  {goLiveLoading ? (
                    <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <FaPlus className="text-orange-600" />
                  )}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {goLiveLoading
                      ? "Starting..."
                      : "Go Live on this Topic page"}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Story Modal */}
      {storyModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Create Story
              </h2>
              <button
                onClick={() => {
                  if (storyMediaPreview && storyMediaPreview.startsWith("blob:")) {
                    URL.revokeObjectURL(storyMediaPreview);
                  }
                  setStoryModal(false);
                  setStoryMedia(null);
                  setStoryMediaPreview(null);
                  setStoryTextOverlay({
                    text: "",
                    x: 50,
                    y: 50,
                    color: "#FFFFFF",
                    fontSize: 24,
                    fontFamily: "Arial",
                    isDragging: false,
                    isActive: false,
                  });
                }}
                disabled={postsLoading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 max-h-[80vh] overflow-y-auto">
              {/* Media Upload Area */}
              <div className="mb-5">
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Add Photo or Video
                </label>
                <label className="block">
                  <input
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleStoryMediaUpload}
                    disabled={postsLoading}
                    className="hidden"
                  />
                  {storyMediaPreview ? (
                    <div
                      ref={storyPreviewRef}
                      className="relative bg-black rounded-lg overflow-hidden cursor-move"
                      onMouseMove={handleTextDrag}
                      onMouseUp={handleTextDragEnd}
                      onMouseLeave={handleTextDragEnd}
                      onClick={(e) => {
                        if (!storyTextOverlay.isActive) {
                          handleTextClick();
                        }
                      }}
                    >
                      {storyMedia?.type?.startsWith("video/") ? (
                        <video
                          src={storyMediaPreview}
                          controls
                          muted
                          className="w-full h-64 object-cover"
                        />
                      ) : (
                        <img
                          src={storyMediaPreview}
                          alt="Story preview"
                          className="w-full h-64 object-cover"
                        />
                      )}

                      {/* Text Overlay */}
                      {storyTextOverlay.text &&
                        storyTextOverlay.text.trim() && (
                          <div
                            ref={storyTextRef}
                            className={`absolute cursor-move select-none ${storyTextOverlay.isActive ? "ring-2 ring-orange-500" : ""}`}
                            style={{
                              left: `${storyTextOverlay.x}%`,
                              top: `${storyTextOverlay.y}%`,
                              transform: "translate(-50%, -50%)",
                              color: storyTextOverlay.color,
                              fontSize: `${storyTextOverlay.fontSize}px`,
                              fontFamily: storyTextOverlay.fontFamily,
                              textShadow:
                                "2px 2px 4px rgba(0,0,0,0.5), -1px -1px 2px rgba(0,0,0,0.3)",
                              whiteSpace: "pre-wrap",
                              wordBreak: "break-word",
                              maxWidth: "90%",
                              textAlign: "center",
                            }}
                            onMouseDown={handleTextDragStart}
                            onClick={(e) => {
                              e.stopPropagation();
                              setStoryTextOverlay((prev) => ({
                                ...prev,
                                isActive: true,
                              }));
                            }}
                          >
                            {storyTextOverlay.text}
                          </div>
                        )}

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setStoryMedia(null);
                          setStoryMediaPreview(null);
                          setStoryTextOverlay({
                            text: "",
                            x: 50,
                            y: 50,
                            color: "#FFFFFF",
                            fontSize: 24,
                            fontFamily: "Arial",
                            isDragging: false,
                            isActive: false,
                          });
                        }}
                        className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-1.5 transition-colors z-10"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center cursor-pointer hover:border-orange-500 hover:bg-orange-50 transition-colors">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                          <Plus className="w-8 h-8 text-orange-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            Add Photo or Video
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            Tap to upload
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </label>
              </div>

              {/* Text Overlay Controls */}
              {storyMediaPreview && (
                <div className="mb-5 space-y-4 border-t pt-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">
                      Add Text Overlay
                    </label>
                    <textarea
                      value={storyTextOverlay.text}
                      onChange={(e) =>
                        setStoryTextOverlay((prev) => ({
                          ...prev,
                          text: e.target.value,
                          isActive: true,
                        }))
                      }
                      placeholder="Type your text here..."
                      rows="2"
                      className="w-full p-3 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                      onClick={() =>
                        setStoryTextOverlay((prev) => ({
                          ...prev,
                          isActive: true,
                        }))
                      }
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Click and drag text on image to reposition
                    </p>
                  </div>

                  {storyTextOverlay.text && storyTextOverlay.text.trim() && (
                    <>
                      {/* Color Picker */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Text Color
                        </label>
                        <div className="flex gap-2 flex-wrap">
                          {[
                            "#FFFFFF",
                            "#000000",
                            "#FF0000",
                            "#00FF00",
                            "#0000FF",
                            "#FFFF00",
                            "#FF00FF",
                            "#00FFFF",
                          ].map((color) => (
                            <button
                              key={color}
                              onClick={() =>
                                setStoryTextOverlay((prev) => ({
                                  ...prev,
                                  color,
                                }))
                              }
                              className={`w-10 h-10 rounded-lg border-2 transition-all ${storyTextOverlay.color === color
                                ? "border-orange-500 scale-110"
                                : "border-gray-300"
                                }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                          <input
                            type="color"
                            value={storyTextOverlay.color}
                            onChange={(e) =>
                              setStoryTextOverlay((prev) => ({
                                ...prev,
                                color: e.target.value,
                              }))
                            }
                            className="w-10 h-10 rounded-lg border-2 border-gray-300 cursor-pointer"
                          />
                        </div>
                      </div>

                      {/* Font Size */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Font Size: {storyTextOverlay.fontSize}px
                        </label>
                        <input
                          type="range"
                          min="12"
                          max="72"
                          value={storyTextOverlay.fontSize}
                          onChange={(e) =>
                            setStoryTextOverlay((prev) => ({
                              ...prev,
                              fontSize: parseInt(e.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>

                      {/* Font Family */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-900 mb-2">
                          Font Family
                        </label>
                        <select
                          value={storyTextOverlay.fontFamily}
                          onChange={(e) =>
                            setStoryTextOverlay((prev) => ({
                              ...prev,
                              fontFamily: e.target.value,
                            }))
                          }
                          className="w-full p-2 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          <option value="Arial">Arial</option>
                          <option value="Helvetica">Helvetica</option>
                          <option value="Times New Roman">
                            Times New Roman
                          </option>
                          <option value="Courier New">Courier New</option>
                          <option value="Verdana">Verdana</option>
                          <option value="Georgia">Georgia</option>
                          <option value="Impact">Impact</option>
                          <option value="Comic Sans MS">Comic Sans MS</option>
                        </select>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setStoryModal(false);
                    setStoryMedia(null);
                    setStoryMediaPreview(null);
                    setStoryTextOverlay({
                      text: "",
                      x: 50,
                      y: 50,
                      color: "#FFFFFF",
                      fontSize: 24,
                      fontFamily: "Arial",
                      isDragging: false,
                      isActive: false,
                    });
                  }}
                  disabled={postsLoading}
                  className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateStory}
                  disabled={postsLoading || !storyMedia}
                  className="flex-1 bg-orange-500 text-white py-3 rounded-lg font-medium hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {postsLoading ? "Creating..." : "Share Story"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Follow Requests Modal (Private Page) */}
      <FollowRequestsModal
        isOpen={followRequestsModal}
        onClose={() => {
          setFollowRequestsModal(false);
          fetchFollowRequestsCount();
        }}
        pageId={pageId}
        onActionComplete={() => {
          fetchFollowRequestsCount();
          if (pageId) dispatch(getPageDetail(pageId));
        }}
      />

      {/* Live Permission Modal */}
      <LivePermissionModal
        isOpen={livePermissionModalOpen}
        onClose={() => setLivePermissionModalOpen(false)}
        onRetry={handleRetryLivePermission}
        errorMessage={livePermissionErrorMessage}
        isChecking={isCheckingLivePermission}
      />
    </div>
  );
}
