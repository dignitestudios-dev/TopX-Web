import { useState, useEffect, useRef } from "react";
import { IoClose } from "react-icons/io5";
import { FaPlus } from "react-icons/fa6";
import { FaCheck } from "react-icons/fa6";
import SkeletonCard from "../global/SkeletonCard";
import { getMyCollections, createCollection, addPageToCollections } from "../../redux/slices/collection.slice";
import { useDispatch, useSelector } from "react-redux";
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
    const [searchTerm, setSearchTerm] = useState(""); // Added search term state

    const dispatch = useDispatch();

    const {
        allcollections,
        isLoading,
        error,
    } = useSelector((state) => state.collections);

    // FINAL SAVE
    const handleFinalSave = () => {
        dispatch(addPageToCollections({
            collections: selectedCollections,
            page: page?._id,
        })).then(() => {
            onClose();
        });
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
                <div className="bg-white w-[90%] max-w-md rounded-2xl p-6 animate-zoomIn relative shadow-xl">

                    <button className="absolute top-3 right-3 text-gray-500" onClick={onClose}>
                        <IoClose className="text-2xl" />
                    </button>

                    <h2 className="text-center text-xl font-bold mb-4 px-6">
                        {creating ? "Create an Interest you want to hold your interests in." : "Organize Your Interest!"}
                    </h2>
                    {!creating && page?.name && (
                        <p className="text-slate-500 text-sm text-center mb-2">
                            Add {page.name} To A New Or Existing Subscription.
                        </p>
                    )}

                    {/* ================= CREATE MODE ================= */}
                    {creating ? (
                        <div className="space-y-5">

                            {/* Upload Image */}
                            <div className="flex flex-col items-center gap-2">
                                <div
                                    onClick={() => setIsOptionsModalOpen(true)}
                                    className={`w-28 h-28 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all select-none ${
                                        errors.image ? "ring-2 ring-red-500" : ""
                                    }`}
                                >
                                    {imagePreview ? (
                                        isEmoji(imagePreview) ? (
                                            <span className="text-5xl select-none flex items-center justify-center">
                                                {imagePreview}
                                            </span>
                                        ) : (
                                            <img src={imagePreview} className="w-full h-full object-cover" />
                                        )
                                    ) : (
                                        <div className="flex flex-col items-center justify-center text-center px-2 gap-1.5">
                                            <FaPlus className="text-orange-500 text-xl" />
                                            <span className="text-[11px] font-medium text-gray-600 leading-tight">
                                                Upload an image
                                            </span>
                                        </div>
                                    )}
                                    <input ref={fileInputRef} type="file" className="hidden" onChange={handleImageUpload} />
                                </div>

                                {errors.image && (
                                    <p className="text-red-500 text-sm">{errors.image}</p>
                                )}
                            </div>

                            {/* Name Input */}
                            <div>
                                <label className="text-sm font-semibold">Interest Page Name</label>
                                <input
                                    className="w-full mt-1 border rounded-xl p-3 bg-gray-100"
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
                                onClick={handleCreateCollection}
                                disabled={isCreatingCollection || isLoading}
                                className="w-full bg-orange-600 text-white py-3 rounded-xl hover:bg-orange-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed font-medium"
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
                                onClick={() => onSave({ selectedCollections })}
                                disabled={selectedCollections.length === 0}
                                className={`w-full mt-5 py-3 rounded-xl text-white 
                             ${selectedCollections.length === 0
                                        ? "bg-gray-400 cursor-not-allowed"
                                        : "bg-orange-600 cursor-pointer"
                                    }`}
                            >
                                Save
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
