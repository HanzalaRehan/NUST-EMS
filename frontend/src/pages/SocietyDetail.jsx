import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  UserPlusIcon,
  ArrowLeftIcon,
  UserGroupIcon,
  HashtagIcon,
  ShieldCheckIcon,
  ArrowUpCircleIcon,
  ArrowDownCircleIcon,
  XCircleIcon,
  CheckCircleIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { ChannelList } from "../components/channel";
import { ChatContainer } from "../components/chat";
import {
  Modal,
  Button,
  LoadingSpinner,
  Avatar,
  Badge,
} from "../components/common";
import { useSocietyStore, useAuthStore } from "../stores";
import { socketService, societyAPI, channelAPI } from "../services";

// Create Channel Form component
const CreateChannelFormModal = ({ societyId, onSuccess }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("text");
  const [isLoading, setIsLoading] = useState(false);
  const { createChannel } = useSocietyStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await createChannel(societyId, { name, description, type });
      toast.success("Channel created!");
      onSuccess?.();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create channel");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Channel Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="general"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What's this channel about?"
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Channel Type
        </label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="text">Text</option>
          <option value="announcements">Announcements</option>
          <option value="events">Events</option>
        </select>
      </div>
      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? <LoadingSpinner size="sm" /> : "Create Channel"}
      </Button>
    </form>
  );
};

const SocietyDetail = () => {
  const { societyId, channelId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const {
    currentSociety,
    channels,
    lockedChannels,
    isLoading,
    error,
    fetchSociety,
    fetchChannels,
    joinSociety,
    leaveSociety,
  } = useSocietyStore();

  const [showCreateChannelModal, setShowCreateChannelModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [showChannelRequestsModal, setShowChannelRequestsModal] =
    useState(false);
  const [membersData, setMembersData] = useState(null);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [channelRequests, setChannelRequests] = useState([]);
  const [loadingChannelRequests, setLoadingChannelRequests] = useState(false);

  useEffect(() => {
    if (societyId) {
      fetchSociety(societyId);
      fetchChannels(societyId);
      // Only join socket room if authenticated
      if (isAuthenticated) {
        socketService.joinSociety(societyId);
      }
    }

    return () => {
      if (societyId && isAuthenticated) {
        socketService.leaveSociety(societyId);
      }
    };
  }, [societyId, fetchSociety, fetchChannels, isAuthenticated]);

  // Get user's role in society - use userRole from API
  const userRole = currentSociety?.userRole;
  const isOwner = userRole === "owner";
  const isAdmin = userRole === "admin" || isOwner;
  const isMember = userRole === "member" || isAdmin;
  const hasPendingRequest = currentSociety?.hasPendingRequest;
  const canRequestJoin = currentSociety?.canRequestJoin;
  const isPrivateSociety = currentSociety?.isPrivate;

  const handleJoin = async () => {
    try {
      const result = await joinSociety(societyId);
      if (result.pending) {
        toast.success("Join request sent! Please wait for approval.");
        // Refresh to update the pending state
        fetchSociety(societyId);
      } else {
        toast.success("Joined society!");
        fetchSociety(societyId);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to join");
    }
  };

  const handleLeave = async () => {
    if (isOwner) {
      toast.error("Owners cannot leave their society");
      return;
    }
    try {
      await leaveSociety(societyId);
      toast.success("Left society");
      navigate("/");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to leave");
    }
  };

  const loadMembers = async () => {
    setLoadingMembers(true);
    try {
      const response = await societyAPI.getMembers(societyId);
      setMembersData(response.data.data.members);
    } catch (error) {
      toast.error("Failed to load members");
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleMemberAction = async (userId, action) => {
    try {
      await societyAPI.manageMember(societyId, userId, action);
      toast.success(`Member ${action}d successfully`);
      loadMembers(); // Reload members
      fetchSociety(societyId); // Refresh society data
    } catch (error) {
      toast.error(
        error.response?.data?.message || `Failed to ${action} member`
      );
    }
  };

  const handleShowMembers = () => {
    setShowMembersModal(true);
    loadMembers();
  };

  const handleRequestChannelAccess = async (channelId, channelName) => {
    try {
      await channelAPI.requestAccess(channelId);
      toast.success(`Access request sent for #${channelName}!`);
      fetchChannels(societyId); // Refresh channels
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to request access");
    }
  };

  // Load channel access requests for all non-default channels
  const loadChannelRequests = async () => {
    setLoadingChannelRequests(true);
    try {
      // Get all non-default channels that might have access requests
      const nonDefaultChannels = channels.filter(
        (c) => c.name !== "general" && c.name !== "announcements"
      );

      const allRequests = [];
      for (const channel of nonDefaultChannels) {
        try {
          const response = await channelAPI.getAccessRequests(channel._id);
          const requests = response.data.data?.accessRequests || [];
          if (requests.length > 0) {
            allRequests.push({
              channel: { _id: channel._id, name: channel.name },
              requests,
            });
          }
        } catch (err) {
          // Skip channels where we don't have permission
          console.log(`Could not get requests for channel ${channel.name}`);
        }
      }
      setChannelRequests(allRequests);
    } catch (error) {
      toast.error("Failed to load channel requests");
    } finally {
      setLoadingChannelRequests(false);
    }
  };

  const handleShowChannelRequests = () => {
    setShowChannelRequestsModal(true);
    loadChannelRequests();
  };

  const handleChannelAccessAction = async (channelId, userId, action) => {
    try {
      if (action === "approve") {
        await channelAPI.approveAccess(channelId, userId);
        toast.success("Access granted!");
      } else {
        await channelAPI.rejectAccess(channelId, userId);
        toast.success("Request rejected");
      }
      loadChannelRequests(); // Refresh the list
      fetchChannels(societyId); // Refresh channels to update access state
    } catch (error) {
      toast.error(
        error.response?.data?.message || `Failed to ${action} request`
      );
    }
  };

  if (isLoading && !currentSociety) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!currentSociety) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <p className="text-gray-500">{error || "Society not found"}</p>
        <Link to="/" className="mt-4 text-blue-600 hover:underline">
          Go back home
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-64 bg-gray-50 border-r border-gray-200 flex flex-col">
        {/* Society header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <Link to="/" className="text-gray-500 hover:text-gray-700">
              <ArrowLeftIcon className="h-5 w-5" />
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <Avatar
              src={currentSociety.logo || currentSociety.avatar}
              name={currentSociety.name}
              size="lg"
            />
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-gray-900 truncate">
                {currentSociety.name}
              </h2>
              <p className="text-sm text-gray-500">
                {currentSociety.memberCount ||
                  currentSociety.members?.length ||
                  0}{" "}
                members
              </p>
            </div>
          </div>
          {currentSociety.description && (
            <p className="mt-3 text-sm text-gray-600 line-clamp-2">
              {currentSociety.description}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="p-4 border-b border-gray-200">
          {isAuthenticated ? (
            isMember ? (
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShowMembers}
                    className="flex-1"
                  >
                    <UserGroupIcon className="h-4 w-4 mr-1" />
                    Members
                  </Button>
                  {!isOwner && (
                    <Button variant="danger" size="sm" onClick={handleLeave}>
                      Leave
                    </Button>
                  )}
                </div>
                {/* Channel access requests button for admins */}
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShowChannelRequests}
                    className="w-full"
                  >
                    <HashtagIcon className="h-4 w-4 mr-1" />
                    Channel Requests
                  </Button>
                )}
              </div>
            ) : hasPendingRequest ? (
              <div className="text-center">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <ClockIcon className="h-5 w-5 text-yellow-600 mx-auto mb-1" />
                  <p className="text-sm font-medium text-yellow-800">
                    Request Pending
                  </p>
                  <p className="text-xs text-yellow-600 mt-1">
                    Waiting for admin approval
                  </p>
                </div>
              </div>
            ) : (
              <Button onClick={handleJoin} className="w-full">
                <UserPlusIcon className="h-5 w-5 mr-2" />
                {isPrivateSociety ? "Request to Join" : "Join Society"}
              </Button>
            )
          ) : (
            <p className="text-sm text-gray-500 text-center">
              <Link to="/login" className="text-blue-600 hover:underline">
                Sign in
              </Link>{" "}
              to join this society
            </p>
          )}
        </div>

        {/* Channels - Show for members or public society default channels */}
        {(isMember || !isPrivateSociety) && (
          <div className="flex-1 overflow-y-auto">
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Channels
                </h3>
                {isAdmin && (
                  <button
                    onClick={() => setShowCreateChannelModal(true)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <HashtagIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
              <ChannelList
                channels={channels}
                lockedChannels={lockedChannels}
                societyId={societyId}
                canCreateChannel={isAdmin}
                onCreateChannel={() => setShowCreateChannelModal(true)}
                onRequestAccess={handleRequestChannelAccess}
                isMember={isMember}
                isAuthenticated={isAuthenticated}
              />
            </div>
          </div>
        )}

        {/* Private society notice for non-members */}
        {!isMember && isPrivateSociety && (
          <div className="flex-1 flex items-center justify-center p-4">
            <div className="text-center text-gray-500">
              <ShieldCheckIcon className="h-12 w-12 mx-auto mb-2 text-gray-400" />
              <p className="font-medium">Private Society</p>
              <p className="text-sm mt-1">
                {hasPendingRequest
                  ? "Your join request is pending approval"
                  : "Request to join to see channels and content"}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col">
        {channelId ? (
          <ChatContainer />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <HashtagIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                Select a channel
              </h3>
              <p className="mt-1 text-gray-500">
                Choose a channel from the sidebar to start chatting
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Create Channel Modal */}
      <Modal
        isOpen={showCreateChannelModal}
        onClose={() => setShowCreateChannelModal(false)}
        title="Create Channel"
      >
        <CreateChannelFormModal
          societyId={societyId}
          onSuccess={() => setShowCreateChannelModal(false)}
        />
      </Modal>

      {/* Members Modal */}
      <Modal
        isOpen={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        title="Members"
      >
        <div className="max-h-96 overflow-y-auto">
          {loadingMembers ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="md" />
            </div>
          ) : membersData ? (
            <div className="space-y-4">
              {/* Owner */}
              {membersData.owner && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                    Owner
                  </h3>
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={membersData.owner.avatar}
                        name={membersData.owner.name}
                        size="sm"
                      />
                      <div>
                        <p className="font-medium text-gray-900">
                          {membersData.owner.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          @
                          {membersData.owner.username ||
                            membersData.owner.email?.split("@")[0]}
                        </p>
                      </div>
                    </div>
                    <Badge variant="warning">
                      <ShieldCheckIcon className="h-3 w-3 mr-1 inline" />
                      Owner
                    </Badge>
                  </div>
                </div>
              )}

              {/* Admins */}
              {membersData.admins?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                    Admins ({membersData.admins.length})
                  </h3>
                  {membersData.admins.map((admin) => (
                    <div
                      key={admin._id}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={admin.avatar}
                          name={admin.name}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-gray-900">
                            {admin.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            @{admin.username || admin.email?.split("@")[0]}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="primary">Admin</Badge>
                        {isOwner && admin._id !== user?._id && (
                          <div className="flex gap-1">
                            <button
                              onClick={() =>
                                handleMemberAction(admin._id, "demote")
                              }
                              className="p-1 text-gray-400 hover:text-orange-600"
                              title="Demote to member"
                            >
                              <ArrowDownCircleIcon className="h-5 w-5" />
                            </button>
                            <button
                              onClick={() =>
                                handleMemberAction(admin._id, "remove")
                              }
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Remove from society"
                            >
                              <XCircleIcon className="h-5 w-5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Members */}
              {membersData.members?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                    Members ({membersData.members.length})
                  </h3>
                  {membersData.members.map((member) => (
                    <div
                      key={member._id}
                      className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={member.avatar}
                          name={member.name}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-gray-900">
                            {member.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            @{member.username || member.email?.split("@")[0]}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="default">Member</Badge>
                        {isAdmin && member._id !== user?._id && (
                          <div className="flex gap-1">
                            {isOwner && (
                              <button
                                onClick={() =>
                                  handleMemberAction(member._id, "promote")
                                }
                                className="p-1 text-gray-400 hover:text-green-600"
                                title="Promote to admin"
                              >
                                <ArrowUpCircleIcon className="h-5 w-5" />
                              </button>
                            )}
                            <button
                              onClick={() =>
                                handleMemberAction(member._id, "remove")
                              }
                              className="p-1 text-gray-400 hover:text-red-600"
                              title="Remove from society"
                            >
                              <XCircleIcon className="h-5 w-5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Pending Requests - Only visible to admins/owner */}
              {isAdmin && membersData.pendingRequests?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-orange-500 uppercase mb-2">
                    <ClockIcon className="h-4 w-4 inline mr-1" />
                    Pending Requests ({membersData.pendingRequests.length})
                  </h3>
                  {membersData.pendingRequests.map((request) => (
                    <div
                      key={request._id}
                      className="flex items-center justify-between py-2 border-b border-orange-100 last:border-0 bg-orange-50 rounded px-2 mb-1"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={request.avatar}
                          name={request.name}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-gray-900">
                            {request.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            @{request.username || request.email?.split("@")[0]}
                          </p>
                          {request.message && (
                            <p className="text-xs text-gray-400 italic mt-1">
                              "{request.message}"
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            handleMemberAction(request._id, "approve")
                          }
                          className="p-1 text-green-500 hover:text-green-700 hover:bg-green-100 rounded"
                          title="Approve request"
                        >
                          <CheckCircleIcon className="h-6 w-6" />
                        </button>
                        <button
                          onClick={() =>
                            handleMemberAction(request._id, "reject")
                          }
                          className="p-1 text-red-500 hover:text-red-700 hover:bg-red-100 rounded"
                          title="Reject request"
                        >
                          <XCircleIcon className="h-6 w-6" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">No members found</p>
          )}
        </div>
      </Modal>

      {/* Channel Access Requests Modal */}
      <Modal
        isOpen={showChannelRequestsModal}
        onClose={() => setShowChannelRequestsModal(false)}
        title="Channel Access Requests"
      >
        <div className="max-h-96 overflow-y-auto">
          {loadingChannelRequests ? (
            <div className="flex justify-center py-8">
              <LoadingSpinner size="md" />
            </div>
          ) : channelRequests.length > 0 ? (
            <div className="space-y-4">
              {channelRequests.map(({ channel, requests }) => (
                <div key={channel._id}>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <HashtagIcon className="h-4 w-4" />
                    {channel.name}
                    <Badge variant="warning" className="text-xs">
                      {requests.length} pending
                    </Badge>
                  </h3>
                  <div className="space-y-2">
                    {requests.map((request) => (
                      <div
                        key={request.user._id}
                        className="flex items-center justify-between py-2 px-3 bg-orange-50 border border-orange-100 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar
                            src={request.user.avatar}
                            name={request.user.name}
                            size="sm"
                          />
                          <div>
                            <p className="font-medium text-gray-900">
                              {request.user.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              @
                              {request.user.username ||
                                request.user.email?.split("@")[0]}
                            </p>
                            {request.message && (
                              <p className="text-xs text-gray-400 italic mt-1">
                                "{request.message}"
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              handleChannelAccessAction(
                                channel._id,
                                request.user._id,
                                "approve"
                              )
                            }
                            className="p-1 text-green-500 hover:text-green-700 hover:bg-green-100 rounded"
                            title="Grant access"
                          >
                            <CheckCircleIcon className="h-6 w-6" />
                          </button>
                          <button
                            onClick={() =>
                              handleChannelAccessAction(
                                channel._id,
                                request.user._id,
                                "reject"
                              )
                            }
                            className="p-1 text-red-500 hover:text-red-700 hover:bg-red-100 rounded"
                            title="Reject request"
                          >
                            <XCircleIcon className="h-6 w-6" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <HashtagIcon className="h-12 w-12 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-500">
                No pending channel access requests
              </p>
              <p className="text-sm text-gray-400 mt-1">
                Members can request access to channels by clicking on locked
                channels
              </p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default SocietyDetail;
