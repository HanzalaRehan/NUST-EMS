import { create } from "zustand";
import { eventAPI } from "../services/api";

const useEventStore = create((set, get) => ({
  events: [],
  currentEvent: null,
  isLoading: false,
  error: null,

  // Fetch all events
  fetchEvents: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await eventAPI.getAll(params);
      set({ events: response.data.data.events, isLoading: false });
      return response.data.data;
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to fetch events",
        isLoading: false,
      });
      throw error;
    }
  },

  // Fetch single event
  fetchEvent: async (eventId) => {
    set({ isLoading: true, error: null, currentEvent: null });
    try {
      const response = await eventAPI.getById(eventId);
      const { event } = response.data.data;

      set({
        currentEvent: event,
        isLoading: false,
        error: null,
      });

      return response.data.data;
    } catch (error) {
      console.error("Error fetching event:", error.response?.data || error.message);
      set({
        error: error.response?.data?.message || "Failed to fetch event",
        isLoading: false,
        currentEvent: null,
      });
      throw error;
    }
  },

  // Create event
  createEvent: async (data) => {
    const response = await eventAPI.create(data);
    const event = response.data.data.event;

    set((state) => ({
      events: [event, ...state.events],
    }));

    return event;
  },

  // Update event
  updateEvent: async (eventId, data) => {
    const response = await eventAPI.update(eventId, data);
    const updatedEvent = response.data.data.event;

    set((state) => ({
      events: state.events.map((e) =>
        e._id === eventId ? { ...e, ...updatedEvent } : e
      ),
      currentEvent:
        state.currentEvent?._id === eventId
          ? { ...state.currentEvent, ...updatedEvent }
          : state.currentEvent,
    }));

    return updatedEvent;
  },

  // Delete event
  deleteEvent: async (eventId) => {
    await eventAPI.delete(eventId);

    set((state) => ({
      events: state.events.filter((e) => e._id !== eventId),
      currentEvent:
        state.currentEvent?._id === eventId ? null : state.currentEvent,
    }));
  },

  // Join event
  joinEvent: async (eventId) => {
    await eventAPI.join(eventId);

    set((state) => ({
      events: state.events.map((e) =>
        e._id === eventId
          ? {
              ...e,
              isAttendee: true,
              attendeeCount: (e.attendeeCount || 0) + 1,
            }
          : e
      ),
      currentEvent:
        state.currentEvent?._id === eventId
          ? {
              ...state.currentEvent,
              isAttendee: true,
              attendeeCount: (state.currentEvent.attendeeCount || 0) + 1,
            }
          : state.currentEvent,
    }));
  },

  // Leave event
  leaveEvent: async (eventId) => {
    await eventAPI.leave(eventId);

    set((state) => ({
      events: state.events.map((e) =>
        e._id === eventId
          ? {
              ...e,
              isAttendee: false,
              attendeeCount: Math.max((e.attendeeCount || 1) - 1, 0),
            }
          : e
      ),
      currentEvent:
        state.currentEvent?._id === eventId
          ? {
              ...state.currentEvent,
              isAttendee: false,
              attendeeCount: Math.max(
                (state.currentEvent.attendeeCount || 1) - 1,
                0
              ),
            }
          : state.currentEvent,
    }));
  },

  // Clear store
  clearStore: () => {
    set({
      events: [],
      currentEvent: null,
      isLoading: false,
      error: null,
    });
  },
}));

export default useEventStore;

