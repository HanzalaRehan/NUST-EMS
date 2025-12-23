import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  MagnifyingGlassIcon,
  PlusIcon,
  UserGroupIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";
import { SocietyCard, CreateSocietyForm } from "../components/society";
import { EventCard, CreateEventForm } from "../components/event";
import { Modal, LoadingSpinner, Button } from "../components/common";
import { useSocietyStore, useAuthStore, useEventStore } from "../stores";

const Home = () => {
  const { isAuthenticated, user } = useAuthStore();
  const { societies, isLoading: societiesLoading, fetchSocieties } = useSocietyStore();
  const { events, isLoading: eventsLoading, fetchEvents } = useEventStore();
  const [activeTab, setActiveTab] = useState("societies"); // societies or events
  const [showCreateSocietyModal, setShowCreateSocietyModal] = useState(false);
  const [showCreateEventModal, setShowCreateEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all, my, public, upcoming
  const [eventFilter, setEventFilter] = useState("all"); // all, upcoming, past

  useEffect(() => {
    fetchSocieties();
    fetchEvents();
  }, [fetchSocieties, fetchEvents]);

  // Filter societies
  const filteredSocieties = societies.filter((society) => {
    const matchesSearch =
      society.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      society.description?.toLowerCase().includes(searchQuery.toLowerCase());

    if (filter === "my") {
      // userRole is returned from API if user is a member
      return matchesSearch && society.userRole;
    }
    if (filter === "public") {
      return matchesSearch && society.isPublic;
    }
    return matchesSearch;
  });

  // Filter events
  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.description?.toLowerCase().includes(searchQuery.toLowerCase());

    if (eventFilter === "upcoming") {
      return matchesSearch && new Date(event.date) >= new Date();
    }
    if (eventFilter === "past") {
      return matchesSearch && new Date(event.date) < new Date();
    }
    return matchesSearch;
  });

  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setShowCreateEventModal(true);
  };

  const handleEventModalClose = () => {
    setShowCreateEventModal(false);
    setEditingEvent(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b">
        <button
          onClick={() => setActiveTab("societies")}
          className={`px-4 py-2 font-medium transition-colors border-b-2 ${
            activeTab === "societies"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <UserGroupIcon className="w-5 h-5 inline mr-2" />
          Societies
        </button>
        <button
          onClick={() => setActiveTab("events")}
          className={`px-4 py-2 font-medium transition-colors border-b-2 ${
            activeTab === "events"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <CalendarIcon className="w-5 h-5 inline mr-2" />
          Events
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {activeTab === "societies" ? "Societies" : "Events"}
          </h1>
          <p className="mt-1 text-gray-600">
            {activeTab === "societies"
              ? "Discover and join university societies"
              : "Browse and register for upcoming events"}
          </p>
        </div>
        {isAuthenticated && (
          <Button
            onClick={() =>
              activeTab === "societies"
                ? setShowCreateSocietyModal(true)
                : setShowCreateEventModal(true)
            }
            className="mt-4 sm:mt-0"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            {activeTab === "societies" ? "Create Society" : "Create Event"}
          </Button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder={
              activeTab === "societies"
                ? "Search societies..."
                : "Search events..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {activeTab === "societies"
            ? ["all", "my", "public"].map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg font-medium capitalize transition-colors ${
                    filter === f
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {f === "my" ? "My Societies" : f}
                </button>
              ))
            : ["all", "upcoming", "past"].map((f) => (
                <button
                  key={f}
                  onClick={() => setEventFilter(f)}
                  className={`px-4 py-2 rounded-lg font-medium capitalize transition-colors ${
                    eventFilter === f
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {f}
                </button>
              ))}
        </div>
      </div>

      {/* Content */}
      {activeTab === "societies" ? (
        <>
          {societiesLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredSocieties.length === 0 ? (
            <div className="text-center py-12">
              <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                No societies found
              </h3>
              <p className="mt-1 text-gray-500">
                {searchQuery
                  ? "Try a different search term"
                  : "Be the first to create a society!"}
              </p>
              {isAuthenticated && !searchQuery && (
                <Button
                  onClick={() => setShowCreateSocietyModal(true)}
                  className="mt-4"
                >
                  Create Society
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSocieties.map((society) => (
                <Link key={society._id} to={`/societies/${society._id}`}>
                  <SocietyCard
                    society={society}
                    isAuthenticated={isAuthenticated}
                  />
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {eventsLoading ? (
            <div className="flex items-center justify-center py-12">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <CalendarIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-lg font-medium text-gray-900">
                No events found
              </h3>
              <p className="mt-1 text-gray-500">
                {searchQuery
                  ? "Try a different search term"
                  : "Be the first to create an event!"}
              </p>
              {isAuthenticated && !searchQuery && (
                <Button
                  onClick={() => setShowCreateEventModal(true)}
                  className="mt-4"
                >
                  Create Event
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event._id}
                  event={event}
                  onEdit={isAuthenticated ? handleEditEvent : null}
                  showActions={isAuthenticated}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Create Society Modal */}
      <Modal
        isOpen={showCreateSocietyModal}
        onClose={() => setShowCreateSocietyModal(false)}
        title="Create New Society"
      >
        <CreateSocietyForm
          onSuccess={() => setShowCreateSocietyModal(false)}
        />
      </Modal>

      {/* Create/Edit Event Modal */}
      <Modal
        isOpen={showCreateEventModal}
        onClose={handleEventModalClose}
        title={editingEvent ? "Edit Event" : "Create New Event"}
        size="lg"
      >
        <CreateEventForm
          initialData={editingEvent}
          onSuccess={() => {
            handleEventModalClose();
            fetchEvents({ upcoming: "true" });
          }}
        />
      </Modal>
    </div>
  );
};

export default Home;
