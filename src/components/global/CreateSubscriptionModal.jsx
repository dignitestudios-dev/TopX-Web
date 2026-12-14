import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { X, Check, Search, Lock, Globe } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { FaPlus } from "react-icons/fa6";
import SkeletonCard from "./SkeletonCard";
import { createCollection } from "../../redux/slices/collection.slice";
import {
  createPageToCollections,
  getMySubsctiptions,
} from "../../redux/slices/Subscription.slice";
import Button from "../common/Button";
import Avatar from "../common/Avatar";
import { getRecommendations } from "../../redux/slices/onboarding.slice";
import ProfilePictureModal from "../app/profile/ProfilePictureModal";
import EmojiPickerModal from "../app/profile/EmojiPickerModal";
import { emojiUrlToFile, isEmoji } from "../../lib/helpers";
import { ErrorToast } from "./Toaster";

const CreateSubscriptionModal = ({ isOpen, onClose, onSave, page }) => {
  const [subscriptionName, setSubscriptionName] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [creating, setCreating] = useState(false);
  const [collectionName, setCollectionName] = useState("");
  const [selectedCollections, setSelectedCollections] = useState([]);
  const [selectedColsData, setSelectedColsData] = useState([]); // full col objects

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const [isEmojiModalOpen, setIsEmojiModalOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [errors, setErrors] = useState({ name: "", image: "" });
  const [selectedCollectionId, setSelectedCollectionId] = useState(null);
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [isFinalSaving, setIsFinalSaving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const dispatch = useDispatch();

  const resetModalState = () => {
    setCreating(false);
    setCollectionName("");
    setImageFile(null);
    setImagePreview(null);
    setSelectedCollections([]);
    setSelectedColsData([]);
    setSelectedCollectionId(null);
    setSearch("");
    setErrors({ name: "", image: "" });
    setShowSuccess(false);
    setIsCreatingCollection(false);
    setIsFinalSaving(false);
    setCurrentPage(1);
    setHasMore(true);
    setIsFetchingMore(false);
  };

  useEffect(() => {
    if (isOpen) {
      resetModalState();
      dispatch(getRecommendations({ page: 1, limit: 20 }));
      dispatch(getMySubsctiptions({ page: 1, limit: 100 }));
    }
  }, [dispatch, isOpen]);

  const { isLoading, error, allcollections } = useSelector(
    (state) => state.collections,
  );
  const { mySubscriptions, isLoading: addPageToCollectionLoading } = useSelector(
    (state) => state.subscriptions,
  );
  const {
    recommendations,
    isLoading: recommendationsLoading,
    recommendationPagination,
  } = useSelector((state) => state.onboarding);

  const handleCloseModal = () => {
    resetModalState();
    if (typeof onClose === "function") {
      onClose();
    }
  };

  // FINAL SAVE
  const handleFinalSave = async () => {
    if (isFinalSaving || addPageToCollectionLoading) return;
    try {
      setIsFinalSaving(true);
      await dispatch(
        createPageToCollections({
          pages: selectedCollections, // page IDs array
          collectionId: selectedCollectionId, // ✅ COLLECTION ID
        }),
      ).unwrap();
      setShowSuccess(true);
      dispatch(getMySubsctiptions({ page: 1, limit: 10 }));
      setTimeout(() => {
        resetModalState();
        if (typeof onClose === "function") {
          onClose();
        }
      }, 2000);
    } catch (err) {
      console.error("Add page error:", err);
    } finally {
      setIsFinalSaving(false);
    }
  };

  // Image upload preview
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        ErrorToast("Image size must not exceed 5MB.");
        e.target.value = "";
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
      setErrors((prev) => ({ ...prev, image: "" }));
    }
  };

  const handleSelectEmoji = async (emojiUrl) => {
    setImagePreview(emojiUrl);
    setErrors((prev) => ({ ...prev, image: "" }));
    try {
      const file = await emojiUrlToFile(emojiUrl, "collection_emoji.png");
      if (file) {
        setImageFile(file);
      } else {
        setImageFile(null);
      }
    } catch (err) {
      console.error("Error setting emoji file:", err);
      setImageFile(null);
    }
  };

  // Validation before create
  const validateCreate = () => {
    let valid = true;
    let err = { name: "", image: "" };
    const trimmedName = collectionName.trim();

    if (!trimmedName) {
      err.name = "Interest page name is required.";
      valid = false;
    } else {
      const existingCollections = [
        ...(Array.isArray(mySubscriptions) ? mySubscriptions : []),
        ...(Array.isArray(allcollections) ? allcollections : []),
      ];

      const isDuplicate = existingCollections.some(
        (col) =>
          (col?.name || "").trim().toLowerCase() === trimmedName.toLowerCase()
      );

      if (isDuplicate) {
        err.name =
          "An interest page with this name already exists. Please choose a different name.";
        valid = false;
      }
    }

    if (!imageFile && !imagePreview) {
      err.image = "Please upload an image or choose an emoji.";
      valid = false;
    }

    setErrors(err);
    return valid;
  };

  // CREATE COLLECTION
  const handleCreateSubscription = async () => {
    if (isCreatingCollection || isLoading) return;
    if (!validateCreate()) return;

    try {
      setIsCreatingCollection(true);

      let binaryFile = imageFile;
      if (!(binaryFile instanceof File) && imagePreview) {
        binaryFile = await emojiUrlToFile(imagePreview, "collection_emoji.png");
      }

      if (imagePreview && !(binaryFile instanceof File)) {
        setErrors((prev) => ({
          ...prev,
          image: "Failed to process the selected emoji image. Please try again.",
        }));
        return;
      }

      const formData = new FormData();
      formData.append("name", collectionName.trim());

      if (binaryFile instanceof File) {
        formData.append("image", binaryFile, binaryFile.name || "collection.png");
      }

      const result = await dispatch(createCollection(formData));

      if (createCollection.fulfilled.match(result)) {
        setSelectedCollectionId(result.payload.newCollection._id);
        // Reset input fields but move to step 2 (selecting pages)
        setCreating(true);
        setCollectionName("");
        setImageFile(null);
        setImagePreview(null);
        setErrors({ name: "", image: "" });
      } else {
        const errorMsg = result.payload || result.error?.message || "";
        const lowerMsg = String(errorMsg).toLowerCase();
        if (
          lowerMsg.includes("already exist") ||
          lowerMsg.includes("duplicate") ||
          lowerMsg.includes("already taken") ||
          lowerMsg.includes("collection with this name") ||
          lowerMsg.includes("unique")
        ) {
          setErrors((prev) => ({
            ...prev,
            name:
              "An interest page with this name already exists. Please choose a different name.",
          }));
        }
      }
    } catch (err) {
      console.error("Create subscription error:", err);
    } finally {
      setIsCreatingCollection(false);
    }
  };

  // MULTI SELECT HANDLER
  const toggleSelect = (id, colData) => {
    if (selectedCollections.includes(id)) {
      setSelectedCollections(selectedCollections.filter((x) => x !== id));
      setSelectedColsData(selectedColsData.filter((c) => c._id !== id));
    } else {
      setSelectedCollections([...selectedCollections, id]);
      if (colData) setSelectedColsData([...selectedColsData, colData]);
    }
  };

  // Filter pages based on search
  const filteredPages =
    recommendations?.filter((col) =>
      col?.name?.toLowerCase().includes(search.toLowerCase()) ||
      col?.topic?.toLowerCase().includes(search.toLowerCase()) ||
      col?.ownerName?.toLowerCase().includes(search.toLowerCase()),
    ) || [];

  // Selected items: use stored data so they stay on top even after search is cleared
  const selectedColItems = selectedColsData.filter((col) => col && selectedCollections.includes(col._id));
  const unselectedColItems = filteredPages.filter((col) => col && !selectedCollections.includes(col._id));
  const sortedCols = [...selectedColItems, ...unselectedColItems];

  const handleScroll = (e) => {
    const el = e.currentTarget;
    if (recommendationsLoading || isFetchingMore || !hasMore || search.trim()) return;

    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
      const nextPage = currentPage + 1;
      if (
        recommendationPagination?.totalPages &&
        recommendationPagination.totalPages > 1 &&
        currentPage >= recommendationPagination.totalPages
      ) {
        setHasMore(false);
        return;
      }

      setIsFetchingMore(true);
      dispatch(getRecommendations({ page: nextPage, limit: 20 }))
        .unwrap()
        .then((res) => {
          const newItems = res?.list || (Array.isArray(res) ? res : []);
          if (!newItems || newItems.length === 0) {
            setHasMore(false);
          } else {
            setCurrentPage(nextPage);
            if (
              res?.pagination?.totalPages &&
              nextPage >= res.pagination.totalPages
            ) {
              setHasMore(false);
            }
          }
        })
        .catch(() => {
          setHasMore(false);
        })
        .finally(() => {
          setIsFetchingMore(false);
        });
    }
  };
  useEffect(() => {
    if (!isOpen || !creating) return;

    const timer = setTimeout(() => {
      dispatch(
        getRecommendations({
          page: 1,
          limit: 20,
          search: search.trim(),
        })
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [isOpen, search, creating, dispatch]);

  if (!isOpen) return null;

  return createPortal(
    <>
      {/* Main Create Modal */}
      <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-[100]">
        <div className="bg-white w-[400px] py-4 rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b px-5 py-3">
            <h2 className="text-[17px] font-semibold">
              Create an Interest you want to hold your interests in.
            </h2>
            <button
              onClick={handleCloseModal}
              className="text-gray-500 hover:text-gray-700 shrink-0 mt-0.5"
            >
              <X size={22} />
            </button>
          </div>

          {/* ================= CREATE MODE ============ ===== */}
          <div className="p-3">
            {!creating ? (
              <div className="space-y-5">
                {/* Upload Image */}
                <div className="flex flex-col items-center gap-2">
                  <div
                    onClick={() => setIsOptionsModalOpen(true)}
                    className={`w-28 h-28 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all relative group select-none ${
                      errors.image ? "ring-2 ring-red-500" : ""
                    }`}
                  >
                    {imagePreview ? (
                      isEmoji(imagePreview) ? (
                        <span className="text-5xl select-none flex items-center justify-center">
                          {imagePreview}
                        </span>
                      ) : (
                        <img
                          src={imagePreview}
                          className="w-full h-full object-cover"
                          alt="Preview"
                        />
                      )
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center px-2 gap-1.5">
                        <FaPlus className="text-orange-500 text-xl" />
                        <span className="text-[11px] font-medium text-gray-600 leading-tight">
                          Upload an image
                        </span>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </div>

                  {errors.image && (
                    <p className="text-red-500 text-sm">{errors.image}</p>
                  )}
                </div>

                {/* Name Input */}
                <div>
                  <label className="text-sm font-semibold">
                    Interest Page Name
                  </label>
                  <input
                    className="w-full mt-1 border rounded-xl p-3 bg-gray-100 text-gray-800 focus:outline-none focus:border-orange-500"
                    placeholder="Enter name here"
                    value={collectionName}
                    onChange={(e) => {
                      setCollectionName(e.target.value);
                      setErrors((prev) => ({ ...prev, name: "" }));
                    }}
                  />
                  {errors.name && (
                    <p className="text-red-500 text-sm mt-1">{errors.name}</p>
                  )}
                </div>

                {/* Save */}
                <button
                  type="button"
                  onClick={handleCreateSubscription}
                  disabled={isCreatingCollection || isLoading}
                  className="w-full bg-orange-600 text-white py-3 rounded-xl hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed font-medium"
                >
                  {isCreatingCollection || isLoading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-2.5 text-gray-400"
                  />
                  <input
                    type="text"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-8 py-2 rounded-[10px] border border-gray-200 text-sm focus:outline-none focus:border-orange-500 bg-white"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                {/* ================= EXISTING COLLECTIONS / PAGES ================= */}
                <div
                  onScroll={handleScroll}
                  className="space-y-4 max-h-[300px] overflow-y-auto mt-4 pr-2"
                >
                  {recommendationsLoading && currentPage === 1 && (!recommendations || recommendations.length === 0) &&
                    [...Array(5)].map((_, i) => <SkeletonCard key={i} />)}

                  {/* Error */}
                  {!(recommendationsLoading && currentPage === 1) && error && (
                    <p className="text-center text-red-500">{error}</p>
                  )}

                  {/* Data */}
                  {recommendations && recommendations.length > 0 && (
                    <>
                      {recommendations && recommendations.length > 0 ? (
                          <>
                            {sortedCols.map((col, idx) => {
                              const isPrivate = col.pageType === "private" || col.isPrivate;
                              const showDivider = idx === selectedColItems.length && selectedColItems.length > 0 && unselectedColItems.length > 0;
                              return (
                                <React.Fragment key={col._id}>
                                  {showDivider && (
                                    <div className="flex items-center gap-2 py-1">
                                      <div className="flex-1 h-px bg-gray-200" />
                                      <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">Other Pages</span>
                                      <div className="flex-1 h-px bg-gray-200" />
                                    </div>
                                  )}
                                  <div
                                    className="flex justify-between items-center cursor-pointer p-2.5 border rounded-xl hover:bg-gray-50 transition gap-2"
                                    onClick={() => toggleSelect(col._id, col)}
                                  >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                      <Avatar
                                        src={
                                          col.image ||
                                          col.user?.profilePicture ||
                                          col.author?.profilePicture ||
                                          col.userData?.profilePicture
                                        }
                                        alt={col.name}
                                        size="md"
                                        className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <p className="font-medium text-gray-800 text-sm truncate max-w-[150px]">
                                            {col?.ownerName}'s {col.name}
                                          </p>
                                          <span
                                            className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${isPrivate
                                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                              }`}
                                          >
                                            {isPrivate ? (
                                              <>
                                                <Lock size={10} />
                                                <span>Private</span>
                                              </>
                                            ) : (
                                              <>
                                                <Globe size={10} />
                                                <span>Public</span>
                                              </>
                                            )}
                                          </span>
                                        </div>
                                        {col.topic && (
                                          <p className="text-xs text-gray-400 truncate mt-0.5">
                                            {col.topic}
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <div
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all ${selectedCollections.includes(col._id)
                                        ? "bg-orange-500 border-orange-500 text-white"
                                        : "border-gray-300 bg-white"
                                        }`}
                                    >
                                      {selectedCollections.includes(col._id) && (
                                        <Check size={14} />
                                      )}
                                    </div>
                                  </div>
                                </React.Fragment>
                              );
                            })}
                          </>
                      ) : (
                        <p className="text-center text-gray-500 py-4">
                          No pages available
                        </p>
                      )}
                    </>
                  )}

                  {isFetchingMore && (
                    <div className="py-2.5 flex items-center justify-center gap-2 text-xs text-orange-600 font-medium bg-orange-50/50 rounded-xl">
                      <div className="w-3.5 h-3.5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading more pages...</span>
                    </div>
                  )}
                </div>
                <Button
                  variant="orange"
                  size="full"
                  onClick={handleFinalSave}
                  disabled={
                    selectedCollections.length === 0 ||
                    isFinalSaving ||
                    addPageToCollectionLoading
                  }
                  loading={isFinalSaving || addPageToCollectionLoading}
                  className={`w-full mt-5 py-3 rounded-xl text-white 
                                    ${selectedCollections.length === 0 ||
                      isFinalSaving ||
                      addPageToCollectionLoading
                      ? "bg-gray-400 cursor-not-allowed"
                      : "bg-orange-600 cursor-pointer hover:bg-orange-700"
                    }`}
                >
                  Save
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ✅ Success Modal */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-[110]">
          <div className="bg-white w-[340px] rounded-2xl shadow-xl p-6 text-center">
            <div className="flex justify-center mb-3">
              <div className="bg-orange-500 p-3 rounded-full">
                <Check className="text-white w-6 h-6" />
              </div>
            </div>
            <h2 className="text-lg font-semibold text-gray-900">
              Subscription Created!
            </h2>
            <p className="text-sm text-gray-600 mt-1 mb-4">
              New Subscription has been successfully created.
            </p>
            <button
              onClick={handleCloseModal}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-lg font-medium transition-all"
            >
              Continue
            </button>
          </div>
        </div>
      )}
      {/* Profile Picture Options Modal */}
      <ProfilePictureModal
        isOpen={isOptionsModalOpen}
        onClose={() => setIsOptionsModalOpen(false)}
        onSelectUploadImage={() => fileInputRef.current?.click()}
        onSelectUploadEmoji={() => setIsEmojiModalOpen(true)}
      />

      {/* Emoji Picker Modal */}
      <EmojiPickerModal
        isOpen={isEmojiModalOpen}
        onClose={() => setIsEmojiModalOpen(false)}
        onSelectEmoji={handleSelectEmoji}
      />
    </>,
    document.body
  );
};

export default CreateSubscriptionModal;