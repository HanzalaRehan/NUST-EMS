import { create } from "zustand";
import { notificationAPI } from "../services/api";

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  // Fetch notifications
  fetchNotifications: async (params = {}) => {
    set({ isLoading: true });
    try {
      const response = await notificationAPI.getAll(params);
      set({
        notifications: response.data.data.notifications,
        unreadCount: response.data.data.unreadCount,
        isLoading: false,
      });
      return response.data.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  // Fetch unread count
  fetchUnreadCount: async () => {
    try {
      const response = await notificationAPI.getCount();
      set({ unreadCount: response.data.data.count });
    } catch (error) {
      console.error("Failed to fetch notification count:", error);
    }
  },

  // Add notification (from socket)
  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    }));
  },

  // Mark as read
  markAsRead: async (notificationId) => {
    await notificationAPI.markAsRead(notificationId);

    set((state) => ({
      notifications: state.notifications.map((n) =>
        n._id === notificationId ? { ...n, isRead: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
  },

  // Mark all as read
  markAllAsRead: async () => {
    await notificationAPI.markAllAsRead();

    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    const notification = get().notifications.find(
      (n) => n._id === notificationId
    );

    await notificationAPI.delete(notificationId);

    set((state) => ({
      notifications: state.notifications.filter(
        (n) => n._id !== notificationId
      ),
      unreadCount:
        notification && !notification.isRead
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
    }));
  },

  // Clear all
  clearAll: async () => {
    await notificationAPI.clearAll();
    set({ notifications: [], unreadCount: 0 });
  },
}));

export default useNotificationStore;
