import { FiPlus } from "react-icons/fi";
import { auth } from "../../assets/export";
import { useState, useRef } from "react";
import { useFormik } from "formik";
import { PersonalValues } from "../../init/onboarding/signupValues";
import Button from "../common/Button";
import { BiArrowBack } from "react-icons/bi";
import Input from "../common/Input";
import StateCitySelect from "../common/StateCitySelect";
import { PersonalSchema } from "../../schema/onboarding/PersonalSchema";
import { useDispatch, useSelector } from "react-redux";
import { checkUsername, completeProfile } from "../../redux/slices/onboarding.slice";
import { getAllUserData } from "../../redux/slices/auth.slice";
import { ErrorToast, SuccessToast } from "../global/Toaster";
import ProfilePictureModal from "../app/profile/ProfilePictureModal";
import EmojiPickerModal from "../app/profile/EmojiPickerModal";
import { emojiUrlToFile, validateUsername, sanitizeUsername, hasMaliciousInput } from "../../lib/helpers";

export default function PersonalDetails({ name, email, handleNext, handlePrevious }) {
  const dispatch = useDispatch();
  const { isLoading } = useSelector((state) => state.onboarding);
  const { user, allUserData } = useSelector((state) => state.auth);
  const currentUser = allUserData || user;

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [isOptionsModalOpen, setIsOptionsModalOpen] = useState(false);
  const [isEmojiModalOpen, setIsEmojiModalOpen] = useState(false);
  const fileInputRef = useRef(null);

  // State to track selected gender and 'Other' input
  const [selectedGender, setSelectedGender] = useState("");

  // State for username checking
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);
  const [usernameSuggestions, setUsernameSuggestions] = useState([]);
  const [usernameStatus, setUsernameStatus] = useState(null); // 'available', 'unavailable', null

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const DISALLOWED_EXTENSIONS = [".svg", ".gif"];

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileName = (file.name || "").toLowerCase();
    const fileType = (file.type || "").toLowerCase();

    if (
      DISALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext)) ||  
      fileType.includes("svg") ||
      fileType.includes("gif") ||
      !ALLOWED_IMAGE_TYPES.includes(fileType)
    ) {
      ErrorToast("Unsupported file format! Only JPG, JPEG, PNG, and WEBP are supported. SVG and GIF files are not allowed.");
      e.target.value = "";
      setImageFile(null);
      setImagePreview(null);
      setFieldValue("profileImage", null);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      ErrorToast("Profile picture size must not exceed 5MB.");
      e.target.value = "";
      setImageFile(null);
      setImagePreview(null);
      setFieldValue("profileImage", null);
      return;
    }

    setImageFile(file);
    setFieldValue("profileImage", file);

    const reader = new FileReader();
    reader.onload = (event) => setImagePreview(event.target.result);
    reader.readAsDataURL(file);
  };

  const handleSelectEmoji = async (emojiUrl) => {
    setImagePreview(emojiUrl);
    setFieldValue("profileImage", emojiUrl);
    try {
      const file = await emojiUrlToFile(emojiUrl, "profile_emoji.png");
      if (file) {
        setImageFile(file);
      } else {
        setImageFile(null);
      }
    } catch (err) {
      console.error("Error converting profile emoji:", err);
      setImageFile(null);
    }
  };

  const handleCheckUsername = async () => {
    const rawUsername = values.username;
    const validation = validateUsername(rawUsername);
    if (!validation.isValid) {
      ErrorToast(validation.error);
      return;
    }

    setIsCheckingUsername(true);
    setUsernameSuggestions([]);
    setUsernameStatus(null);

    try {
      const usernameRes = await dispatch(checkUsername(rawUsername));

      if (usernameRes.meta.requestStatus === "fulfilled") {
        setUsernameStatus("available");
        SuccessToast("Username available");
      } else {
        setUsernameStatus("unavailable");
        // Check if suggestions are available
        if (usernameRes.payload?.suggestions && Array.isArray(usernameRes.payload.suggestions)) {
          setUsernameSuggestions(usernameRes.payload.suggestions);
          ErrorToast(usernameRes.payload.message || "Username not available");
        } else {
          ErrorToast(usernameRes.payload?.message || usernameRes.payload || "Username not available");
        }
      }
    } catch (error) {
      ErrorToast("Failed to check username");
    } finally {
      setIsCheckingUsername(false);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    setFieldValue("username", suggestion);
    setUsernameSuggestions([]);
    setUsernameStatus(null);
  };

  const {
    values,
    handleBlur,
    handleChange,
    handleSubmit,
    errors,
    touched,
    setFieldValue,
  } = useFormik({
    initialValues: PersonalValues,
    validationSchema: PersonalSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit: async (values) => {
      // Validate username for malicious input
      const validation = validateUsername(values.username);
      if (!validation.isValid) {
        ErrorToast(validation.error);
        return;
      }

      // ---------- STEP 1: Check Username ----------
      // Only check if not already checked and available
      if (usernameStatus !== "available") {
        const usernameRes = await dispatch(checkUsername(values.username));

        if (usernameRes.meta.requestStatus !== "fulfilled") {
          // Check if suggestions are available
          if (usernameRes.payload?.suggestions && Array.isArray(usernameRes.payload.suggestions)) {
            setUsernameSuggestions(usernameRes.payload.suggestions);
            ErrorToast(usernameRes.payload.message || "Username not available");
          } else {
            ErrorToast(usernameRes.payload?.message || usernameRes.payload || "Username not available");
          }
          return;
        }

        SuccessToast("Username available");
      }

      // ---------- STEP 2: Complete Profile ----------
      const formData = new FormData();
      formData.append("username", values.username);
      const fullName = name || currentUser?.name;
      if (fullName) {
        formData.append("name", fullName);
      }
      formData.append("dob", values.dateOfBirth);
      formData.append("gender", values.gender === "other" && values.genderOther ? values.genderOther : values.gender);
      if (values.state && values.state.trim()) {
        formData.append("state", values.state.trim());
      }
      if (values.city && values.city.trim()) {
        formData.append("city", values.city.trim());
      }
      if (values.school && values.school.trim()) {
        formData.append("school", values.school.trim());
      }
      if (values.college && values.college.trim()) {
        formData.append("college", values.college.trim());
      }
      formData.append("bio", values.bio || "");
      // if (values.link && values.link.trim()) {
      //   formData.append("link", values.link.trim());
      //   formData.append("website", values.link.trim());
      // }

      let binaryFile = imageFile;
      if (!(binaryFile instanceof File) && imagePreview) {
        binaryFile = await emojiUrlToFile(imagePreview, "profile_emoji.png");
      }

      if (binaryFile instanceof File) {
        formData.append("profilePicture", binaryFile, binaryFile.name || "profile.png");
      }

      const profileRes = await dispatch(completeProfile(formData));

      if (profileRes.meta.requestStatus !== "fulfilled") {
        ErrorToast(profileRes.payload || "Failed to complete profile");
        return;
      }

      await dispatch(getAllUserData());
      SuccessToast("Profile completed successfully");

      handleNext(); // GO TO NEXT STEP
    },
  });

  return (
    <div className="bg-white flex items-center justify-center rounded-[19px] w-full p-6 ">
      <div className="absolute left-4 top-8 transform -translate-y-1/2">
        <BiArrowBack onClick={handlePrevious} />
      </div>

      <div className="flex flex-col w-full items-center justify-center gap-4 lg:gap-4">
        <img src={auth} alt="orange_logo" className="w-[100px]" />

        <h2 className="text-[24px] md:text-[32px] font-bold ">
          Add Personal Details
        </h2>

        <form onSubmit={handleSubmit}>
          {/* Profile Image */}
          <div className="flex flex-col justify-center items-center text-center gap-3">
            <div
              onClick={() => setIsOptionsModalOpen(true)}
              className={`w-[120px] h-[120px] flex items-center justify-center border-2 border-dashed ${
                touched.profileImage && errors.profileImage
                  ? "border-red-500 bg-red-50"
                  : "border-orange-400 bg-[#FFF5F2]"
              } rounded-full cursor-pointer overflow-hidden relative group hover:border-orange-500 transition-all shadow-sm`}
            >
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Profile Preview"
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="text-orange-400 text-3xl font-light">+</span>
              )}
              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                <span className="text-white text-xs font-semibold">Change</span>
              </div>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              id="file"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
              onChange={(e) => {
                handleImageChange(e);
              }}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsOptionsModalOpen(true)}
                className="text-[14px] font-[500] text-[#f85e00] hover:underline cursor-pointer"
              >
                Upload Profile Photo <span className="text-gray-400 text-xs font-normal">(Optional)</span>
              </button>
              {imagePreview && (
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setImageFile(null);
                    setFieldValue("profileImage", "");
                  }}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline cursor-pointer ml-1"
                >
                  Remove
                </button>
              )}
            </div>
            {touched.profileImage && errors.profileImage && (
              <p className="text-red-600 text-sm font-medium">{errors.profileImage}</p>
            )}
          </div>

          <div className="w-full md:w-[500px] flex flex-col gap-3">
            {/* Username */}
            <div className="flex flex-col gap-1">
              <label className="text-[14px] font-[500]">Username</label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    type="text"
                    name="username"
                    value={values.username}
                    onChange={(e) => {
                      const rawVal = e.target.value;
                      if (hasMaliciousInput(rawVal)) {
                        ErrorToast("Malicious characters or script patterns are not allowed in username");
                      }
                      handleChange(e);
                      setUsernameStatus(null);
                      setUsernameSuggestions([]);
                    }}
                    onBlur={handleBlur}
                    placeholder="Enter your username here"
                    touched={touched.username}
                    error={errors.username}
                    size="md"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCheckUsername}
                  disabled={isCheckingUsername || !values.username || values.username.trim() === "" || usernameStatus === "available"}
                  className="px-4 py-2 bg-[#f85e00] text-white rounded-[12px] font-medium text-[14px] hover:bg-[#e05600] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                >
                  {isCheckingUsername ? "Checking..." : "Check"}
                </button>
              </div>
              {/* Username Status Indicator */}
              {usernameStatus === "available" && (
                <p className="text-[12px] text-green-600 font-medium">✓ Username is available</p>
              )}
              {usernameStatus === "unavailable" && (
                <p className="text-[12px] text-red-600 font-medium">✗ Username is not available</p>
              )}
              {/* Username Suggestions */}
              {usernameSuggestions.length > 0 && (
                <div className="flex flex-col gap-2 mt-2">
                  <p className="text-[12px] font-medium text-gray-700">Suggested usernames:</p>
                  <div className="flex flex-wrap gap-2">
                    {usernameSuggestions.map((suggestion, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="px-3 py-1.5 bg-[#F8F8F8] hover:bg-[#f85e00] hover:text-white text-[#f85e00] rounded-[8px] text-[12px] font-medium transition-colors border border-[#f85e00]"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>  
                </div>
              )}
            </div>


            {/* Date of Birth */}
            <Input
              label="Date Of Birth"
              type="date"
              name="dateOfBirth"
              max={new Date(new Date().setFullYear(new Date().getFullYear() - 13)).toISOString().split("T")[0]}
              value={values.dateOfBirth}
              onChange={handleChange}
              onBlur={handleBlur}
              touched={touched.dateOfBirth}
              error={errors.dateOfBirth}
              size="md"
              // ✅ Ye add karo:
              onKeyDown={(e) => e.stopPropagation()}
              inputMode="numeric"
            />

            {/* Gender */}
            <div className="flex flex-col gap-1">
              <label className="text-[14px] font-[500]">Gender</label>
              <div className="flex flex-col gap-3 mt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={values.gender === "male"}
                    onChange={(e) => {
                      handleChange(e);
                      setSelectedGender("male");
                    }}
                    onBlur={handleBlur}
                    className="w-4 h-4 text-[#f85e00] border-gray-300 focus:ring-[#f85e00] focus:ring-2 cursor-pointer accent-[#f85e00]"
                  />
                  <span className="text-[14px] font-[400]">Male</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={values.gender === "female"}
                    onChange={(e) => {
                      handleChange(e);
                      setSelectedGender("female");
                    }}
                    onBlur={handleBlur}
                    className="w-4 h-4 text-[#f85e00] border-gray-300 focus:ring-[#f85e00] focus:ring-2 cursor-pointer accent-[#f85e00]"
                  />
                  <span className="text-[14px] font-[400]">Female</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value="other"
                    checked={values.gender === "other"}
                    onChange={(e) => {
                      handleChange(e);
                      setSelectedGender("other");
                    }}
                    onBlur={handleBlur}
                    className="w-4 h-4 text-[#f85e00] border-gray-300 focus:ring-[#f85e00] focus:ring-2 cursor-pointer accent-[#f85e00]"
                  />
                  <span className="text-[14px] font-[400]">Other</span>
                </label>
              </div>
              {touched.gender && errors.gender && (
                <p className="text-red-600 text-sm font-medium mt-1">{errors.gender}</p>
              )}

              {/* Conditionally show input if "Other" is selected */}
              {selectedGender === "other" && (
                <div className="flex flex-col gap-1 mt-2">
                  <Input
                    label="Specify Gender"
                    type="text"
                    name="genderOther"
                    value={values.genderOther}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Specify here"
                    touched={touched.genderOther}
                    error={errors.genderOther}
                    size="md"
                  />
                </div>
              )}
            </div>

            {/* State & City */}
            <StateCitySelect
              state={values.state}
              city={values.city}
              onChange={({ state: nextState, city: nextCity }) => {
                setFieldValue("state", nextState);
                setFieldValue("city", nextCity);
              }}
            />

            {/* School */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <label className="text-[14px] font-[500] text-gray-700">
                  School <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {values.school ? values.school.length : 0}/100
                </span>
              </div>
              <Input
                type="text"
                name="school"
                value={values.school}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={100}
                placeholder="Enter your school"
                touched={touched.school}
                error={errors.school}
                size="md"
              />
            </div>

            {/* College */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <label className="text-[14px] font-[500] text-gray-700">
                  College <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <span className="text-[11px] text-gray-400">
                  {values.college ? values.college.length : 0}/100
                </span>
              </div>
              <Input
                type="text"
                name="college"
                value={values.college}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={100}
                placeholder="Enter your college"
                touched={touched.college}
                error={errors.college}
                size="md"
              />
            </div>

            {/* Bio */}
            <div className="flex flex-col gap-1">
              <label className="text-[14px] font-[500]">
                My Bio <span>(optional)</span>
              </label>
              <textarea
                name="bio"
                value={values.bio}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={250}
                placeholder="My Bio"
                className="w-full h-[143px] border bg-[#F8F8F899] outline-none rounded-[12px] p-2 text-[16px] resize-none"
              ></textarea>
            </div>

            {/* Link / Website */}
              {/* <div className="flex flex-col gap-1">
                <Input
                  label="Website / Link (optional)"
                  type="text"
                  name="link"
                  value={values.link}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="https://example.com"
                  touched={touched.link}
                  error={errors.link}
                  size="md"
                />
              </div> */}
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            size="full"
            className="w-full flex items-center justify-center mt-3"
            variant="orange"
          >
            {isLoading ? "Processing..." : "Next"}
          </Button>
        </form>
      </div>

      {/* Profile Picture Modals */}
      <ProfilePictureModal
        isOpen={isOptionsModalOpen}
        onClose={() => setIsOptionsModalOpen(false)}
        onSelectUploadImage={() => fileInputRef.current?.click()}
        onSelectUploadEmoji={() => setIsEmojiModalOpen(true)}
      />

      <EmojiPickerModal
        isOpen={isEmojiModalOpen}
        onClose={() => setIsEmojiModalOpen(false)}
        onSelectEmoji={handleSelectEmoji}
      />
    </div>
  );
}
