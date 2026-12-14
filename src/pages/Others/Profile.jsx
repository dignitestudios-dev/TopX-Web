import { useEffect, useState } from "react";
import LargeProfile from "../../components/app/profile/LargeProfile";
import MySubscription from "../../components/homepage/MySubscription";
import { BookOpen, Lightbulb } from "lucide-react";
import { FiPlus } from "react-icons/fi";
import { auth, nofound, topics } from "../../assets/export";
import KnowledgePostCard from "../../components/app/profile/KnowledgePostCard";
import TopicPageCard from "../../components/app/profile/TopicPageCard";
import EditedProfile from "../../components/app/profile/EditedProfile";
import CreatePostModal from "../../components/app/profile/CreatePostModal";
import PageCreateModal from "../../components/app/profile/PageCreateModal";
import ProfilePost from "../../components/app/profile/ProfilePost";
import KnowledgePostPageDetail from "../../components/app/profile/KnowledgePostPageDetail";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyPages } from "../../redux/slices/pages.slice";
import TopicPageSkeleton from "../../components/global/TopicPageSkeleton";
import { useLocation } from "react-router";

export default function Profile() {
  const [activeTab, setActiveTab] = useState("topics");
  const [isEditProfile, setIsEditProfile] = useState(false);
  const [isCreatePostModalOpen, setIsCreatePostModalOpen] = useState(false);
  const [isDirectPageCreateOpen, setIsDirectPageCreateOpen] = useState(false);
  const [isProfilePostOpen, setIsProfilePostOpen] = useState(false);
  const [isKnowledgePageOpen, setIsKnowledgePageOpen] = useState(false);
  const [selectedKnowledgePageId, setSelectedKnowledgePageId] = useState(null);
  const location = useLocation();
  const [selectedPageId, setSelectedPageId] = useState(null);
  useEffect(() => {
    if (location.state && location.state.id) {
      setSelectedPageId(location.state.id);
      setIsKnowledgePageOpen(false);
      setIsEditProfile(false);
      setIsProfilePostOpen(true);
    }
  }, [location.state]);
  const dispatch = useDispatch();
  const { myPages, pagesLoading } = useSelector((state) => state.pages);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchMyPages({ page: 1, limit: 100 }));
  }, []);

  const handleOpenPage = (id) => {
    setSelectedPageId(id);
    setIsProfilePostOpen(true);
  };

  return (
    <div className="flex flex-col md:flex-row min-h-[calc(100vh-80px)] h-[calc(100vh-80px)] max-w-7xl mx-auto pt-3 md:gap-6 gap-2 p-3 overflow-hidden">
      {/* Left Side */}
      <div className="w-full md:w-1/4 sticky top-0 h-full overflow-hidden">
        <MySubscription />
      </div>

      {/* Right Side */}
      <div className="overflow-y-auto w-full md:w-3/4 h-full pr-1 pb-16 custom-orange-scrollbar scroll-smooth">
        {!isProfilePostOpen && !isKnowledgePageOpen ? (
          <div className=" flex flex-col gap-3  ">
            {/* Edit OR Profile View */}
            {isEditProfile ? (
              <EditedProfile setIsEditProfile={setIsEditProfile} />
            ) : (
              <>
                <LargeProfile setIsEditProfile={setIsEditProfile} />

                {/* Tabs */}
                <div className="flex flex-col gap-3">
                  <div className="flex gap-2 border-b border-gray-200">
                    {/* My Topic Pages */}
                    <button
                      onClick={() => setActiveTab("topics")}
                      className={`flex items-center gap-2 px-4 py-3 font-medium transition-all relative ${
                        activeTab === "topics"
                          ? "text-orange-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded ${
                          activeTab === "topics"
                            ? "bg-orange-600"
                            : "bg-gray-400"
                        }`}
                      >
                        <BookOpen className="text-white" size={16} />
                      </div>
                      <span>My Topic Pages</span>
                      {activeTab === "topics" && (
                        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-orange-600"></div>
                      )}
                    </button>

                    {/* My Knowledge Post */}
                    <button
                      onClick={() => setActiveTab("knowledge")}
                      className={`flex items-center gap-2 px-4 py-3 font-medium transition-all relative ${
                        activeTab === "knowledge"
                          ? "text-orange-600"
                          : "text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded ${
                          activeTab === "knowledge"
                            ? "bg-orange-600"
                            : "bg-gray-400"
                        }`}
                      >
                        <Lightbulb className="text-white" size={16} />
                      </div>
                      <span>My Knowledge Pages</span>
                      {activeTab === "knowledge" && (
                        <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-orange-600"></div>
                      )}
                    </button>
                  </div>

                  {/* Create Post Button */}

                  {/* Tab Content */}
                  {activeTab === "topics" ? (
                    <div className="flex flex-col gap-3">
                      <div
                        onClick={() => setIsCreatePostModalOpen(true)}
                        className="w-full h-[40px] flex justify-between items-center bg-white rounded-[12px] border border-[#B9B9B9] px-1 cursor-pointer"
                      >
                        <p className="text-[14px] font-[500] text-[#18181899] pl-2">
                          Create
                        </p>
                        <button className="bg-gradient-to-l from-[#DE4B12] to-[#E56F41] text-white w-[34px] h-[34px] rounded-[10px] flex items-center justify-center">
                          <FiPlus size={24} className="text-white" />
                        </button>
                      </div>
                      <div className="w-full grid grid-cols-3 gap-3  ">
                        {pagesLoading ? (
                          <>
                            <TopicPageSkeleton />
                            <TopicPageSkeleton />
                            <TopicPageSkeleton />
                          </>
                        ) : myPages?.length > 0 ? (
                          myPages.map((page) => (
                            <TopicPageCard
                              onClick={() => handleOpenPage(page._id)}
                              key={page._id}
                              img={page.image}
                              title={page.name}
                              description={page.about}
                              topic={page?.topic}
                              tags={page.keywords}
                              Follows={page.followersCount}
                              className="bg-white"
                              ownerName={user?.name || user?.username}
                            />
                          ))
                        ) : (
                          
                          <div className="text-gray-500 col-span-3 text-center py-10">
                            <div className=" flex justify-center">
                            <img src={nofound} height={300} width={300} alt="" />
                            </div>
                            <p className="font-bold pt-4 text-black">No Pages Found</p>
                            <button
                              type="button"
                              onClick={() => setIsDirectPageCreateOpen(true)}
                              className="mt-3 inline-flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold py-2.5 px-5 rounded-xl text-sm transition-all shadow-sm cursor-pointer"
                            >
                              <FiPlus size={18} />
                              <span>Create a Page</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <KnowledgePostCard
                      onOpenPage={(id) => {
                        setSelectedKnowledgePageId(id);
                        setIsKnowledgePageOpen(true);
                      }}
                    />
                  )}
                </div>
              </>
            )}
          </div>
        ) : isKnowledgePageOpen ? (
          <KnowledgePostPageDetail
            pageId={selectedKnowledgePageId}
            setIsKnowledgePageOpen={setIsKnowledgePageOpen}
          />
        ) : (
          <ProfilePost
            postRequest={location?.state?.req && true}
            setIsProfilePostOpen={setIsProfilePostOpen}
            pageId={selectedPageId} // <-- DETAIL PAGE RECEIVES ID
          />
        )}
      </div>
      <CreatePostModal
        isOpen={isCreatePostModalOpen}
        setIsOpen={setIsCreatePostModalOpen}
      />
      <PageCreateModal
        isOpen={isDirectPageCreateOpen}
        setIsOpen={setIsDirectPageCreateOpen}
      />
    </div>
  );
}
