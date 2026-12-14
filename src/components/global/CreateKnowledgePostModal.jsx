import React, { useState } from "react";
import { X, ArrowLeft, Upload } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router";
import {
  createKnowledgePost,
  fetchKnowledgeFeed,
  getKnowledgePostDetail,
} from "../../redux/slices/knowledgepost.slice";
import { ErrorToast, SuccessToast } from "./Toaster";
import { compressImageFile } from "../../lib/helpers";
import PageCategorySelector from "../app/profile/PageCategorySelector";

const CreateKnowledgePostModal = ({
  onClose,
  onPostCreated,
  selectedPageId,
  selectedSubTopics,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [text, setText] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showPageSelector, setShowPageSelector] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Font styling states
  const [fontFamily, setFontFamily] = useState("Classic");
  const [fontSize, setFontSize] = useState("18");
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [textColor, setTextColor] = useState("#ffffff");
  const [textAlignment, setTextAlignment] = useState("center");

  // Background states
  const [selectedBg, setSelectedBg] = useState(null);
  const [backgroundType, setBackgroundType] = useState("preset");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const dispatch = useDispatch();
  const { loadingCreate } = useSelector((state) => state.knowledgepost);

  const isBusy = loadingCreate || isSubmitting;

  const presetBackgrounds = [
    { id: 1, name: "bg_blue", imagePath: "/bg_blue.jpg" },
    { id: 2, name: "bg_orange_gradient", imagePath: "/bg_orange_gradient.jpg" },
    { id: 3, name: "bg_red_gradient", imagePath: "/bg_red_gradient.png" },
    { id: 4, name: "bg_green", imagePath: "/bg_green.png" },
    { id: 5, name: "bg_multicolor", imagePath: "/bg_multicolor.png" }
  ];

  const fontFamilies = [
    { name: "Classic", family: "font-sans" },
    { name: "Signature", family: "font-serif" },
    { name: "Editor", family: "font-mono" },
    { name: "Poster", family: "font-bold" },
    { name: "Bubble", family: "font-serif" }
  ];

  const getFontClass = () => {
    const fontMap = {
      "Classic": "font-sans",
      "Signature": "font-serif",
      "Editor": "font-mono",
      "Poster": "font-black",
      "Bubble": "font-serif"
    };
    return fontMap[fontFamily] || "font-sans";
  };

  const fontSizes = [12, 14, 16, 18, 20, 24, 28, 32];
  const alignmentOptions = [
    { value: "left", label: "⬅" },
    { value: "center", label: "⬇" },
    { value: "right", label: "➡" },
  ];

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      ErrorToast("Please select a valid image file (PNG, JPG, JPEG, WEBP)");
      e.target.value = "";
      return;
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10MB limit (consistent with normal post)
    if (file.size > MAX_SIZE) {
      ErrorToast("Image size exceeds the 10MB limit. Please upload an image smaller than 10MB.");
      e.target.value = "";
      return;
    }

    let processedFile = file;
    try {
      processedFile = await compressImageFile(file);
    } catch (err) {
      console.error("Compression error:", err);
    }

    setImageFile(processedFile);
    setBackgroundType("upload");
    setSelectedBg(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
    };
    reader.readAsDataURL(processedFile);
  };

  const handlePost = async (overridePageId, overrideSubTopics) => {
    if (isBusy) return;

    const targetPageId =
      typeof overridePageId === "string" && overridePageId
        ? overridePageId
        : selectedPageId;
    const targetSubTopics =
      overrideSubTopics !== undefined ? overrideSubTopics : selectedSubTopics;

    if (!text?.trim() || (!selectedBg && !imageFile)) {
      ErrorToast("Please fill all required fields");
      return;
    }

    if (!targetPageId) {
      setShowPageSelector(true);
      return;
    }

    if (imageFile && imageFile.size > 10 * 1024 * 1024) {
      ErrorToast("Image size exceeds the 10MB limit. Please upload an image smaller than 10MB.");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("text", text.trim());
      formData.append("pageId", targetPageId || "");
      formData.append("backgroundType", backgroundType);
      formData.append("fontFamily", fontFamily);
      formData.append("fontSize", fontSize);
      formData.append("color", textColor);
      formData.append("isBold", isBold);
      formData.append("isItalic", isItalic);
      formData.append("isUnderline", isUnderline);
      formData.append("textAlignment", textAlignment);

      if (imageFile instanceof File) {
        formData.append("image", imageFile);
      } else if (selectedBg) {
        formData.append("backgroundCode", selectedBg.name);
      }

      // Subcategory is optional
      const subTopicStr = Array.isArray(targetSubTopics)
        ? targetSubTopics.join(", ")
        : typeof targetSubTopics === "string"
          ? targetSubTopics
          : "";
      formData.append("subTopic", subTopicStr);

      const createdPost = await dispatch(createKnowledgePost(formData)).unwrap();
      const createdPostId = createdPost?._id || createdPost?.id || null;
      SuccessToast("Post created successfully");
      dispatch(fetchKnowledgeFeed({ page: 1, limit: 10 }));
      if (targetPageId) {
        dispatch(getKnowledgePostDetail({ pageId: targetPageId, page: 1, limit: 10 }));
      }
      setShowPageSelector(false);
      setShowPreview(false);
      resetForm();
      onClose();

      if (typeof onPostCreated === "function") {
        onPostCreated({ pageId: targetPageId, postId: createdPostId });
      } else if (
        targetPageId &&
        location.pathname !== `/knowledge-page-detail/${targetPageId}`
      ) {
        navigate(`/knowledge-page-detail/${targetPageId}`, {
          state: { postId: createdPostId },
        });
      }
    } catch (error) {
      console.error("Error creating post:", error);
      ErrorToast(
        typeof error === "string"
          ? error
          : error?.message || "Failed to create post. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };


  const resetForm = () => {
    setText("");
    setSelectedBg(null);
    setImageFile(null);
    setImagePreview(null);
    setBackgroundType("preset");
    setFontFamily("Classic");
    setFontSize("18");
    setTextColor("#ffffff");
    setIsBold(false);
    setIsItalic(false);
    setIsUnderline(false);
    setTextAlignment("center");
  };

  return (
    <>
      {/* Create Post Modal */}
      {!showPreview && !showPageSelector && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Create Knowledge Post</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[82vh] overflow-y-auto space-y-5">
              {/* Body Text */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Body Text</label>
                <textarea
                  placeholder="Text goes here"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm placeholder-gray-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none resize-none h-28 font-medium"
                />
              </div>

              {/* Background Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">Backgrounds</label>
                <div className="space-y-3">
                  {/* Preset Backgrounds */}
                  <div className="grid grid-cols-5 gap-2">
                    {presetBackgrounds.map((bg) => (
                      <button
                        key={bg.id}
                        onClick={() => {
                          setSelectedBg(bg);
                          setBackgroundType("preset");
                          setImageFile(null);
                          setImagePreview(null);
                        }}
                        className={`w-full aspect-square rounded-2xl transition-all duration-300 hover:scale-105 ${selectedBg?.id === bg.id && backgroundType === "preset"
                          ? "ring-4 ring-orange-500 ring-offset-2 scale-95"
                          : "hover:shadow-lg"
                          }`}
                        style={{
                          backgroundImage: `url(${bg.imagePath})`, // Using imagePath for the background image
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                        title={bg.name} // Displaying name as the title for tooltips
                      />
                    ))}
                  </div>

                  {/* Custom Image Upload */}
                  <label className="flex items-center justify-center border-2 border-dashed border-orange-300 rounded-2xl p-4 cursor-pointer hover:bg-orange-50/50 transition-all duration-300 group">
                    <div className="text-center">
                      <Upload className="text-orange-500 mx-auto mb-2 group-hover:scale-110 transition-transform" size={24} />
                      <span className="text-sm font-semibold text-gray-700">Upload Image</span>
                      <span className="text-xs text-gray-500 block mt-1">PNG, JPG up to 10MB</span>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  {/* Image Preview */}
                  {imagePreview && (
                    <div className="relative rounded-2xl overflow-hidden border-2 border-orange-200 bg-orange-50 p-2">
                      <img src={imagePreview} alt="preview" className="w-full h-24 object-cover rounded-lg" />
                      <button
                        onClick={() => {
                          setImagePreview(null);
                          setImageFile(null);
                          setSelectedBg(null);  // ✅ ADD: selected background ko null karo
                          setBackgroundType("preset");
                        }}
                        className="absolute top-3 right-3 bg-red-500 text-white p-1 rounded-full hover:bg-red-600 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview Button */}
              <button
                onClick={() => setShowPreview(true)}
                disabled={!text || (!selectedBg && !imageFile)}  // ✅ Ye logic sahi hai, ek tha to chalega
                className={`w-full py-3 rounded-2xl font-bold transition-all duration-300 text-white ${!text || (!selectedBg && !imageFile)
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-gradient-to-r from-orange-500 to-orange-600 hover:shadow-lg active:scale-95"
                  }`}
              >
                Preview Post
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && !showPageSelector && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full h-[650px] max-w-2xl rounded-3xl shadow-2xl overflow-auto">
            {/* Header */}
            <div className="flex items-center gap-4 px-6 py-5 bg-gradient-to-r from-orange-50 to-orange-50 border-b border-gray-200">
              <button
                onClick={() => setShowPreview(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors hover:bg-gray-200 p-2 rounded-lg"
              >
                <ArrowLeft size={24} />
              </button>
              <h2 className="text-lg font-bold text-gray-900">Preview</h2>
            </div>

            {/* Preview Content */}
            <div className="p-6 space-y-4">
              {/* Preview Card */}
              <div
                className="rounded-3xl overflow-hidden flex items-center justify-center p-8 min-h-[320px] relative shadow-xl bg-cover bg-center"
                style={{
                  backgroundImage: imagePreview ? `url(${imagePreview})` : selectedBg ? `url(${selectedBg.imagePath})` : '',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  backgroundColor: !imagePreview && !selectedBg ? '#f1f1f1' : 'transparent' // Fallback color if neither image nor background is set
                }}
              >
                <div className="text-center w-full space-y-4">
                  <p
                    className={`leading-relaxed drop-shadow-2xl mx-auto max-w-sm ${getFontClass()}`}
                    style={{
                      fontSize: `${fontSize}px`,
                      color: textColor,
                      fontWeight: isBold ? "700" : "500",
                      fontStyle: isItalic ? "italic" : "normal",
                      textDecoration: isUnderline ? "underline" : "none",
                      textAlign: textAlignment,
                    }}
                  >
                    {text}
                  </p>
                </div>
              </div>

              {/* Style Controls */}
              <div className="space-y-4 bg-gray-50 rounded-2xl p-4">
                {/* Font Family Tabs */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Font Style</label>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {fontFamilies.map((font) => (
                      <button
                        key={font.name}
                        onClick={() => setFontFamily(font.name)}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-300 ${fontFamily === font.name
                          ? "bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md"
                          : "bg-white text-gray-700 border border-gray-200 hover:border-orange-300"
                          }`}
                      >
                        {font.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toolbar */}
                <div className="bg-gray-900 rounded-2xl p-4 flex items-center gap-3 flex-wrap">
                  {/* Font Size */}
                  <select
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    className="bg-gray-800 text-white text-sm px-3 py-2 rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500 font-semibold"
                  >
                    {fontSizes.map(size => (
                      <option key={size} value={size}>{size}px</option>
                    ))}
                  </select>

                  {/* Divider */}
                  <div className="w-px h-6 bg-gray-700"></div>

                  {/* Color Picker */}
                  <label className="cursor-pointer flex items-center gap-2 hover:opacity-80 transition-opacity">
                    <div
                      className="w-8 h-8 rounded-lg border-2 border-gray-600 shadow-md"
                      style={{ backgroundColor: textColor }}
                    />
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="hidden"
                    />
                    <span className="text-gray-400 text-xs font-semibold">Color</span>
                  </label>

                  {/* Divider */}
                  <div className="w-px h-6 bg-gray-700"></div>

                  {/* Bold Button */}
                  <button
                    onClick={() => setIsBold(!isBold)}
                    className={`px-3 py-2 rounded-lg transition-all duration-300 font-bold text-sm ${isBold
                      ? "bg-orange-500 text-white shadow-md"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                      }`}
                  >
                    B
                  </button>

                  {/* Italic Button */}
                  <button
                    onClick={() => setIsItalic(!isItalic)}
                    className={`px-3 py-2 rounded-lg transition-all duration-300 font-bold italic text-sm ${isItalic
                      ? "bg-orange-500 text-white shadow-md"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                      }`}
                  >
                    I
                  </button>

                  {/* Underline Button */}
                  <button
                    onClick={() => setIsUnderline(!isUnderline)}
                    className={`px-3 py-2 rounded-lg transition-all duration-300 font-bold underline text-sm ${isUnderline
                      ? "bg-orange-500 text-white shadow-md"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                      }`}
                  >
                    U
                  </button>

                  {/* Divider */}
                  <div className="w-px h-6 bg-gray-700"></div>

                  {/* Alignment Buttons */}
                  <div className="flex gap-2">
                    {alignmentOptions.map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setTextAlignment(option.value)}
                        className={`px-3 py-2 rounded-lg transition-all duration-300 text-sm font-semibold ${textAlignment === option.value
                          ? "bg-orange-500 text-white shadow-md"
                          : "bg-gray-800 text-gray-400 hover:text-white"
                          }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Post / Next Button */}
              <button
                type="button"
                onClick={() => {
                  if (selectedPageId) {
                    handlePost();
                  } else {
                    setShowPageSelector(true);
                  }
                }}
                disabled={isBusy}
                className={`w-full font-bold py-3 rounded-2xl transition-all duration-300 text-white ${isBusy
                  ? "bg-gray-400 cursor-not-allowed pointer-events-none opacity-60"
                  : "bg-gradient-to-r from-orange-500 to-orange-600 hover:shadow-lg active:scale-95"
                  }`}
              >
                {isBusy ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    Posting...
                  </span>
                ) : selectedPageId ? (
                  "Post Now"
                ) : (
                  "Next"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Select Knowledge Page after post is composed */}
      {showPageSelector && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-[30em] rounded-2xl shadow-2xl p-6 relative">
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setShowPageSelector(false)}
                className="text-gray-500 hover:text-gray-800 p-1.5 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <ArrowLeft size={22} />
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="text-orange-500 hover:text-orange-700 p-1.5 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>
            <PageCategorySelector
              heading="Select Knowledge Page"
              submitLabel="Post Now"
              isSubmitting={isBusy}
              onClose={onClose}
              onNext={({ pageId, subTopics }) => handlePost(pageId, subTopics)}
            />
          </div>
        </div>
      )}
    </>
  );
};

export default CreateKnowledgePostModal;