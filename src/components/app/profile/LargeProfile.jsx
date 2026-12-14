import React, { useEffect, useState } from "react";
import { Edit, MapPin, MessageCircle } from "lucide-react";
import { profilehigh, schoolIcon, collegeIcon } from "../../../assets/export";
import { useDispatch, useSelector } from "react-redux";
import { getAllUserData } from "../../../redux/slices/auth.slice";
import FollowersFollowingModal from "../../global/FollowersFollowingModal";
import ChatWidget from "../../global/ChatWidget";

export default function LargeProfile({
  setIsEditProfile,
  profileData,
  isFromOtherProfile,
}) {
  const dispatch = useDispatch();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState("followers"); // or "following"
  const [isChatOpen, setIsChatOpen] = useState(false);
  const { allUserData } = useSelector((state) => state.auth);
  const userRecord = profileData || allUserData;
  console.log(profileData, "profileData-record");
  useEffect(() => {
    dispatch(getAllUserData());
  }, []);
  // ========================
  // NO DATA FOUND UI
  // ========================
  if (!allUserData) {
    return (
      <div className="rounded-2xl overflow-hidden border bg-white shadow-sm p-8 flex items-center justify-center h-[250px]">
        <p className="text-gray-400 text-[16px] font-medium">
          No Profile Data Found
        </p>
      </div>
    );
  }



  return (
    <div className="rounded-2xl overflow-hidden border bg-white shadow-sm">
      {/* Top Orange Section */}
      <div className="bg-gradient-to-l from-[#DE4B12] to-[#E56F41]">
        <div className="flex relative -bottom-[62px] px-4 gap-3">
          <div className="relative">
            {userRecord?.profilePicture ? (
              <img
                src={userRecord?.profilePicture}
                alt=""
                className="w-[135px] h-[135px] rounded-full object-cover"
              />
            ) : (
              <div className="w-[135px] h-[135px] text-[25px] font-thik bg-green-500 text-white flex justify-center items-center rounded-full object-cover capitalize">
                {userRecord?.name?.split(" ")[0][0]}
              </div>
            )}

            {/* Edit Button */}
            {!isFromOtherProfile && (
              <button
                onClick={() => setIsEditProfile(true)}
                className="absolute bottom-1 right-2 w-9 h-9 bg-gradient-to-l from-[#DE4B12] to-[#E56F41] rounded-full flex items-center justify-center"
              >
                <Edit className="w-6 h-6 text-white" />
              </button>
            )}
          </div>

          <div className="flex items-end gap-12 pb-2">
            {/* Stats Section */}
            <div className="text-center">
              <div className="text-[18px] font-[500] text-[#000000]">
                {userRecord.postsCount || "0"}
              </div>
              <div className="text-[14px] font-[400] text-[#18181899]">
                Posts
              </div>
            </div>

            <div
              className="text-center cursor-pointer"
              onClick={() => {
                setModalType("followers");
                setIsModalOpen(true);
              }}
            >
              <div className="text-[18px] font-[500]">
                {userRecord.followersCount || 0}
              </div>
              <div className="text-[14px] text-gray-500">Followers</div>
            </div>

            <div
              onClick={() => {
                setModalType("following");
                setIsModalOpen(true);
              }}
              className="text-center cursor-pointer"
            >
              <div className="text-[18px] font-[500] text-[#000000]">
                {userRecord.followingCount || "0"}
              </div>
              <div className="text-[14px] font-[400] text-[#18181899]">
                Following
              </div>
            </div>
          </div>
        </div>
        <FollowersFollowingModal
          otherProfile={isFromOtherProfile && userRecord?._id}
          isOpen={isModalOpen}
          setIsOpen={setIsModalOpen}
          title={modalType === "followers" ? "Followers" : "Following"}
          type={modalType == "followers" ? "followers" : "followings"}
        />

        {/* Bottom White Section - Bio */}
        <div className="pt-20 px-6 pb-8 space-y-1 bg-slate-50">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-[18px] md:text-[20px] font-bold text-[#000000]">
                {userRecord.name || "No Name Available"}
              </h2>
              <p className="text-[14px] font-medium text-[#18181899]">
                @{userRecord.username || "No username Available"}
              </p>
            </div>
            {/* Action Buttons: Message for other profile, Edit Profile for my profile */}
            <div className="-mt-[7em] z-10">
              {isFromOtherProfile && userRecord ? (
                <button
                  onClick={() => setIsChatOpen(true)}
                  className="mt-4 flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-full font-semibold transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>Message</span>
                </button>
              ) : !isFromOtherProfile ? (
                <button
                  onClick={() => setIsEditProfile(true)}
                  className="mt-4 flex items-center gap-2 bg-gradient-to-r from-[#DE4B12] to-[#E56F41] hover:from-[#c73e0a] hover:to-[#d45e32] text-white px-6 py-2.5 rounded-full font-semibold text-[14px] shadow-sm hover:shadow transition-all cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit Profile</span>
                </button>
              ) : null}
            </div>
          </div>
          {(userRecord.city || userRecord.state || userRecord.school || userRecord.college) && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-gray-700 font-medium pt-1">
              {(userRecord.city || userRecord.state) && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#DE4B12] flex-shrink-0" />
                  <span>
                    {[userRecord.city, userRecord.state].filter(Boolean).join(", ")}
                  </span>
                </div>
              )}
              {userRecord.school && (
                <div className="flex items-center gap-1.5">
                  <img
                    src={schoolIcon}
                    alt="School"
                    className="w-4 h-4 object-contain flex-shrink-0"
                  />
                  <span>{userRecord.school}</span>
                </div>
              )}
              {userRecord.college && (
                <div className="flex items-center gap-1.5">
                  <img
                    src={collegeIcon}
                    alt="College"
                    className="w-4 h-4 object-contain flex-shrink-0"
                  />
                  <span>{userRecord.college}</span>
                </div>
              )}
            </div>
          )}

          <p className="text-[14px] font-[400] text-[#413b3b] pt-1">
            {userRecord.bio || "No Bio Available"}
          </p>
        </div>
      </div>

      {/* Chat Widget */}
      {isChatOpen && (
        <ChatWidget
          initialUser={userRecord}
          onClose={() => setIsChatOpen(false)}
        />
      )}
    </div>
  );
}
