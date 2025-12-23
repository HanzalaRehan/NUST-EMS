import { create } from "zustand";
import { authAPI } from "../services/api";
import socketService from "../services/socket";

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem("token"),
  isAuthenticated: !!localStorage.getItem("token"),
  isLoading: true,

  // Initialize auth state / Check authentication
  checkAuth: async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }

    try {
      const response = await authAPI.getMe();
      const user = response.data.data.user;
      set({ user, isAuthenticated: true, isLoading: false });

      // Connect socket
      socketService.connect(token);
    } catch (error) {
      localStorage.removeItem("token");
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  // Set user directly
  setUser: (user) => {
    set({ user });
  },

  // Register
  register: async (data) => {
    const response = await authAPI.register(data);
    const { user, token } = response.data.data;

    localStorage.setItem("token", token);
    set({ user, token, isAuthenticated: true });

    // Connect socket
    socketService.connect(token);

    return response.data;
  },

  // Login
  login: async (data) => {
    const response = await authAPI.login(data);
    const { user, token } = response.data.data;

    localStorage.setItem("token", token);
    set({ user, token, isAuthenticated: true });

    // Connect socket
    socketService.connect(token);

    return response.data;
  },

  // Logout
  logout: async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      // Ignore errors during logout
    }

    localStorage.removeItem("token");
    socketService.disconnect();
    set({ user: null, token: null, isAuthenticated: false });
  },

  // Update user
  updateUser: (userData) => {
    set((state) => ({
      user: { ...state.user, ...userData },
    }));
  },

  // Add society to user
  addSociety: (society, role = "member") => {
    set((state) => ({
      user: {
        ...state.user,
        societies: [
          ...state.user.societies,
          { society, role, joinedAt: new Date() },
        ],
      },
    }));
  },

  // Remove society from user
  removeSociety: (societyId) => {
    set((state) => ({
      user: {
        ...state.user,
        societies: state.user.societies.filter(
          (s) => s.society._id !== societyId && s.society !== societyId
        ),
      },
    }));
  },
}));

export default useAuthStore;
