import { useState, useEffect, useRef } from "react";
import { IoClose } from "react-icons/io5";
import { Image as ImageIcon, Plus } from "lucide-react";
import { FaPlus } from "react-icons/fa6";
import { FaCheck } from "react-icons/fa6";
import SkeletonCard from "../global/SkeletonCard";
import { getMyCollections, createCollection, addPageToCollections } from "../../redux/slices/collection.slice";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import ProfilePictureModal from "../app/profile/ProfilePictureModal";
import EmojiPickerModal from "../app/profile/EmojiPickerModal";
import Avatar from "../common/Avatar";
import { emojiUrlToFile, isEmoji } from "../../lib/helpers";
import { ErrorToast } from "../global/Toaster";

export default function CollectionModal({
    isOpen,
    onClose,
    onSave,
    page,
    disableRedirect = false,
}) {
    const [creating, setCreating] = useState(false);
    const [collectionName, setCollectionName] = useState("");
    const [selectedCollections, setSelectedCollections] = useState([]);
    const [imagePreview, setImagePreview] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
    const [isEmojiModalOpen, setIsEmojiModalOpen] = useState(false);
    const fileInputRef = useRef(null);

    const [errors, setErrors] = useState({ name: "", image: "" });
    const [isCreatingCollection, setIsCreatingCollection] = useState(false);
    const [isSavingSubscription, setIsSavingSubscription] = useState(false);
    const [searchTerm, setSearchTerm] = useState(""); // Added search term state

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const {
        allcollections,
        isLoading,
        error,
    } = useSelector((state) => state.collections);

    // FINAL SAVE
    const handleFinalSave = async () => {
        if (selectedCollections.length === 0 || isSavingSubscription) return;

        const targetPageId = page?._id || page?.id;
        try {
            setIsSavingSubscription(true);
            let saveResult;
            if (typeof onSave === "function") {
                saveResult = await onSave({ selectedCollections });
            } else {
                saveResult = await dispatch(
                    addPageToCollections({
                        collections: selectedCollections,
                        page: targetPageId,
                    })
                );
                onClose();
            }

            if (saveResult?.error) return;

            if (
                !disableRedirect &&
                targetPageId &&
                !location.pathname.startsWith("/auth") &&
                location.pathname !== `/trending-page-detail/${targetPageId}`
            ) {
                navigate(`/trending-page-detail/${targetPageId}`);
            }
        } finally {
            setIsSavingSubscription(false);
        }
    };

    // Load collections when opened
    useEffect(() => {
        if (isOpen) {
            dispatch(getMyCollections({ page: 1, limit: 10 }));
        }
    }, [isOpen, dispatch]);

    if (!isOpen) return null;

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
            const existingCollections = Array.isArray(allcollections) ? allcollections : [];
            const isDuplicate = existingCollections.some(
                (col) => (col?.name || "").trim().toLowerCase() === trimmedName.toLowerCase()
            );
            if (isDuplicate) {
                err.name = "An interest page with this name already exists. Please choose a different name.";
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
    const handleCreateCollection = async () => {
        if (isCreatingCollection || isLoading) return;
        if (!validateCreate()) return;

        try {
            setIsCreatingCollection(true);
            let binaryFile = imageFile;
            if (!(binaryFile instanceof File) && imagePreview) {
                binaryFile = await emojiUrlToFile(imagePreview, "collection_emoji.png");
            }

            const formData = new FormData();
            formData.append("name", collectionName.trim());
            if (binaryFile instanceof File) {
                formData.append("image", binaryFile, binaryFile.name || "collection.png");
            }

            const result = await dispatch(createCollection(formData));

            if (createCollection.fulfilled.match(result)) {
                // Reset fields
                setCreating(false);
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
                        name: "An interest page with this name already exists. Please choose a different name.",
                    }));
                }
            }
        } catch (err) {
            console.error("Create collection error:", err);
        } finally {
            setIsCreatingCollection(false);
        }
    };

    // MULTI SELECT HANDLER
    const toggleSelect = (id) => {
        if (selectedCollections.includes(id)) {
            setSelectedCollections(selectedCollections.filter((x) => x !== id));
        } else {
            setSelectedCollections([...selectedCollections, id]);
        }
    };

    // Filter collections based on search term
    const filteredCollections = allcollections.filter((col) =>
        col.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <>
            <div className="fixed inset-0 rounded-2xl bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
                <div className="bg-white w-[90%] max-w-[400px] rounded-3xl p-6 animate-zoomIn relative shadow-xl">

                    <button className="absolute top-5 right-5 text-gray-500 hover:text-gray-700 cursor-pointer" onClick={onClose}>
                        <IoClose className="text-2xl" />
                    </button>

                    <h2 className="text-center text-[19px] font-bold text-[#181818] mb-5 px-7">
                        {creating ? "Create New Interest" : "Organize Your Interest!"}
                    </h2>
                    {!creating && page?.name && (
                        <p className="text-slate-500 text-sm text-center mb-2">
                            Add {page.name} To A New Or Existing Subscription.
                        </p>
                    )}

                    {/* ================= CREATE MODE ================= */}
                    {creating ? (
                        <div className="space-y-4">

                            {/* Upload Image */}
                            <div className="flex flex-col items-center">
                                <div
                                    onClick={() => setIsOptionsModalOpen(true)}
                                    className="relative inline-block cursor-pointer group select-none"
                                >
                                    <div
                                        className={`w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center overflow-hidden transition-all ${
                                            errors.image
                                                ? "border-red-500 bg-red-50/40"
                                                : "border-[#E87A48] bg-[#FFF4EE] group-hover:bg-[#FFE9DC]"
                                        }`}
                                    >
                                        {imagePreview ? (
                                            isEmoji(imagePreview) ? (
                                                <span className="text-5xl select-none flex items-center justify-center">
                                                    {imagePreview}
                                                </span>
                                            ) : (
                                                <img src={imagePreview} className="w-full h-full object-cover rounded-full" />
                                            )
                                        ) : (
                                            <ImageIcon
                                                className="w-7 h-7 text-[#E0591F]"
                                                strokeWidth={1.8}
                                            />
                                        )}
                                    </div>
                                    <div className="absolute bottom-0 right-0 z-10 w-7 h-7 bg-[#222222] text-white rounded-full flex items-center justify-center shadow-sm border-2 border-white">
                                        <Plus className="w-4 h-4" strokeWidth={2.5} />
                                    </div>
                                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                                </div>

                                <p className="text-[12.5px] text-gray-400 text-center mt-2.5">
                                    Tap above to upload a picture for your interest
                                </p>

                                {errors.image && (
                                    <p className="text-red-500 text-xs text-center mt-1">{errors.image}</p>
                                )}
                            </div>

                            {/* Description */}
                            <p className="text-[14px] text-[#565656] leading-snug pt-1">
                                Create an interest to hold the Topic Pages you wish to follow.
                            </p>

                            {/* Name Input */}
                            <div>
                                <label className="block text-[14px] font-semibold text-[#2B2B2B] mb-2">
                                    New Interest Name
                                </label>
                                <input
                                    className={`w-full rounded-2xl px-4 py-3.5 bg-[#EAEAEA] text-[14px] text-gray-800 placeholder:text-gray-500 border transition-all focus:outline-none focus:bg-white ${
                                        errors.name
                                            ? "border-red-500"
                                            : "border-transparent focus:border-orange-500"
                                    }`}
                                    placeholder="Enter Interest Page Name Here."
                                    value={collectionName}
                                    onChange={(e) => {
                                        setCollectionName(e.target.value);
                                        setErrors((prev) => ({ ...prev, name: "" }));
                                    }}
                                />
                                {errors.name && (
                                    <p className="text-red-500 text-xs mt-1.5">{errors.name}</p>
                                )}
                            </div>

                            {/* Save */}
                            <button
                                type="button"
                                onClick={handleCreateCollection}
                                disabled={isCreatingCollection || isLoading}
                                className="w-full bg-[#DE4B12] text-white py-3.5 rounded-2xl hover:bg-[#c9410e] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed font-semibold text-[15px] mt-1"
                            >
                                {isCreatingCollection || isLoading ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <span>Save</span>
                                )}
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* ================= EXISTING COLLECTIONS ================= */}
                            <div className="space-y-4 max-h-[300px] overflow-y-auto mt-4 pr-2">

                                {/* Create New Button */}
                                <div
                                    className="flex items-center gap-3 cursor-pointer"
                                    onClick={() => setCreating(true)}
                                >
                                    <div className="w-10 h-10 border-2 border-orange-500 rounded-full flex items-center justify-center">
                                        <FaPlus className="text-orange-500" />
                                    </div>
                                    <span className="font-medium">Create New Interest Page</span>
                                </div>

                                {/* Search Bar */}
                                <div className="mb-4">
                                    <input
                                        type="text"
                                        className="w-full p-2 rounded-lg border border-gray-300"
                                        placeholder="Search"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>

                                {/* Loading Skeleton */}
                                {isLoading &&
                                    [...Array(5)].map((_, i) => <SkeletonCard key={i} />)}

                                {/* Error */}
                                {!isLoading && error && (
                                    <p className="text-center text-red-500">{error}</p>
                                )}

                                {/* Data */}
                                {!isLoading && (
                                    <>
                                        {filteredCollections && filteredCollections.length > 0 ? (
                                            filteredCollections.map((col) => (
                                                <div
                                                    key={col._id}
                                                    className="flex justify-between items-center cursor-pointer p-2 border rounded-lg"
                                                    onClick={() => toggleSelect(col._id)}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <Avatar
                                                            src={col.image}
                                                            alt={col.name}
                                                            size="md"
                                                            className="w-10 h-10 rounded-full object-cover"
                                                        />
                                                        <p>{col.name}</p>
                                                    </div>

                                                    <div
                                                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${selectedCollections.includes(col._id)
                                                                ? "bg-orange-500 border-orange-500"
                                                                : "border-gray-300 bg-white"
                                                            }`}
                                                    >
                                                        {selectedCollections.includes(col._id) && (
                                                            <FaCheck className="text-white text-xs" />
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-center text-gray-500 py-4">
                                                No interest pages found
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>

                            {/* FINAL SAVE BUTTON */}
                            <button
                                onClick={handleFinalSave}
                                disabled={selectedCollections.length === 0 || isSavingSubscription}
                                className={`w-full mt-5 py-3 rounded-xl text-white flex items-center justify-center gap-2
                             ${selectedCollections.length === 0 || isSavingSubscription
                                        ? "bg-gray-400 cursor-not-allowed"
                                        : "bg-orange-600 cursor-pointer hover:bg-orange-700"
                                    }`}
                            >
                                {isSavingSubscription ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    "Save"
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>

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
        </>
    );
}
