import { create } from "zustand";
import { societyAPI, channelAPI } from "../services/api";
import socketService from "../services/socket";

const useSocietyStore = create((set, get) => ({
  societies: [],
  currentSociety: null,
  channels: [],
  lockedChannels: [],
  currentChannel: null,
  members: null,
  isLoading: false,
  error: null,

  // Fetch all societies
  fetchSocieties: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await societyAPI.getAll(params);
      set({ societies: response.data.data.societies, isLoading: false });
      return response.data.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch societies",
        isLoading: false,
      });
      throw error;
    }
  },

  // Fetch single society
  fetchSociety: async (societyId) => {
    set({ isLoading: true, error: null, currentSociety: null });
    try {
      const response = await societyAPI.getById(societyId);
      const {
        society,
        // Don't use channels from here - they're not filtered properly
        // Use fetchChannels instead which properly separates accessible/locked
        userRole,
        hasPendingRequest,
        canRequestJoin,
        isPrivate,
      } = response.data.data;

      set({
        currentSociety: {
          ...society,
          userRole,
          hasPendingRequest,
          canRequestJoin,
          isPrivate,
        },
        // Don't set channels here - let fetchChannels handle it
        isLoading: false,
        error: null,
      });

      // Join socket room only if member
      if (userRole) {
        socketService.joinSociety(society._id);
      }

      return response.data.data;
    } catch (error) {
      console.error(
        "Error fetching society:",
        error.response?.data || error.message
      );
      set({
        error: error.response?.data?.message || "Failed to fetch society",
        isLoading: false,
        currentSociety: null,
      });
      throw error;
    }
  },

  // Create society
  createSociety: async (data) => {
    const response = await societyAPI.create(data);
    const society = response.data.data.society;

    // Creator is automatically the owner
    const societyWithRole = { ...society, userRole: "owner" };

    set((state) => ({
      societies: [societyWithRole, ...state.societies],
    }));

    return societyWithRole;
  },

  // Update society
  updateSociety: async (societyId, data) => {
    const response = await societyAPI.update(societyId, data);
    const updatedSociety = response.data.data.society;

    set((state) => ({
      societies: state.societies.map((s) =>
        s._id === societyId ? { ...s, ...updatedSociety } : s
      ),
      currentSociety:
        state.currentSociety?._id === societyId
          ? { ...state.currentSociety, ...updatedSociety }
          : state.currentSociety,
    }));

    return updatedSociety;
  },

  // Delete society
  deleteSociety: async (societyId) => {
    await societyAPI.delete(societyId);

    set((state) => ({
      societies: state.societies.filter((s) => s._id !== societyId),
      currentSociety:
        state.currentSociety?._id === societyId ? null : state.currentSociety,
    }));
  },

  // Join society
  joinSociety: async (societyId) => {
    const response = await societyAPI.join(societyId);
    const { pending } = response.data;

    // Only update if not pending (direct join)
    if (!pending) {
      set((state) => ({
        societies: state.societies.map((s) =>
          s._id === societyId
            ? { ...s, userRole: "member", memberCount: s.memberCount + 1 }
            : s
        ),
        currentSociety:
          state.currentSociety?._id === societyId
            ? { ...state.currentSociety, userRole: "member" }
            : state.currentSociety,
      }));
    }

    return response.data;
  },

  // Leave society
  leaveSociety: async (societyId) => {
    await societyAPI.leave(societyId);

    socketService.leaveSociety(societyId);

    set((state) => ({
      societies: state.societies.map((s) =>
        s._id === societyId
          ? { ...s, userRole: null, memberCount: s.memberCount - 1 }
          : s
      ),
      currentSociety:
        state.currentSociety?._id === societyId
          ? { ...state.currentSociety, userRole: null }
          : state.currentSociety,
    }));
  },

  // Fetch members
  fetchMembers: async (societyId) => {
    const response = await societyAPI.getMembers(societyId);
    set({ members: response.data.data.members });
    return response.data.data;
  },

  // Fetch channels
  fetchChannels: async (societyId) => {
    try {
      const response = await societyAPI.getChannels(societyId);
      const { channels, lockedChannels, isPublicSociety, userRole } =
        response.data.data;
      set({
        channels,
        lockedChannels: lockedChannels || [],
      });
      return { channels, lockedChannels, isPublicSociety, userRole };
    } catch (error) {
      console.error("Error fetching channels:", error);
      set({ channels: [], lockedChannels: [] });
      return { channels: [], lockedChannels: [] };
    }
  },

  // Create channel
  createChannel: async (societyId, data) => {
    const response = await societyAPI.createChannel(societyId, data);
    const channel = response.data.data.channel;

    // Only add to channels list if it's a default channel or user is admin/owner
    // For members, it should appear in lockedChannels until access is granted
    set((state) => {
      // If user is admin/owner (can create channels), they have access to all channels
      const userSociety = state.currentSociety;
      const isAdminOrOwner = ["admin", "owner"].includes(userSociety?.userRole);

      if (isAdminOrOwner || channel.isDefault) {
        return {
          channels: [...state.channels, channel],
        };
      } else {
        // For regular members, new channels go to lockedChannels
        return {
          lockedChannels: [
            ...state.lockedChannels,
            {
              ...channel,
              hasAccess: false,
              isLocked: true,
              canRequestAccess: true,
            },
          ],
        };
      }
    });

    return channel;
  },

  // Set current channel
  setCurrentChannel: async (channelId) => {
    const { currentChannel } = get();

    // Leave previous channel
    if (currentChannel) {
      socketService.leaveChannel(currentChannel._id);
    }

    try {
      const response = await channelAPI.getById(channelId);
      const { channel, messages, canSend, userRole, isGuest } =
        response.data.data;

      set({
        currentChannel: { ...channel, messages, canSend, userRole, isGuest },
      });

      // Join socket room only if authenticated
      if (!isGuest) {
        socketService.joinChannel(channelId);
      }

      return response.data.data;
    } catch (error) {
      throw error;
    }
  },

  // Clear current channel
  clearCurrentChannel: () => {
    const { currentChannel } = get();
    if (currentChannel) {
      socketService.leaveChannel(currentChannel._id);
    }
    set({ currentChannel: null });
  },

  // Add message to current channel
  addMessage: (message) => {
    set((state) => ({
      currentChannel: state.currentChannel
        ? {
            ...state.currentChannel,
            messages: [...state.currentChannel.messages, message],
          }
        : null,
    }));
  },

  // Update message
  updateMessage: (messageId, updates) => {
    set((state) => ({
      currentChannel: state.currentChannel
        ? {
            ...state.currentChannel,
            messages: state.currentChannel.messages.map((m) =>
              m._id === messageId ? { ...m, ...updates } : m
            ),
          }
        : null,
    }));
  },

  // Delete message
  removeMessage: (messageId) => {
    set((state) => ({
      currentChannel: state.currentChannel
        ? {
            ...state.currentChannel,
            messages: state.currentChannel.messages.map((m) =>
              m._id === messageId
                ? { ...m, isDeleted: true, content: "[Message deleted]" }
                : m
            ),
          }
        : null,
    }));
  },

  // Clear store
  clearStore: () => {
    set({
      societies: [],
      currentSociety: null,
      channels: [],
      lockedChannels: [],
      currentChannel: null,
      members: null,
      isLoading: false,
      error: null,
    });
  },
}));

export default useSocietyStore;
