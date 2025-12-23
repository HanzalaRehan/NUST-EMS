import { useState } from "react";
import {
  CalendarIcon,
  MapPinIcon,
  UserGroupIcon,
  PencilIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { Avatar, Badge, Button } from "../common";
import { useEventStore, useAuthStore } from "../../stores";
import { useSocietyStore } from "../../stores";
import toast from "react-hot-toast";

export const EventCard = ({ event, onEdit, showActions = false }) => {
  const { joinEvent, leaveEvent, deleteEvent } = useEventStore();
  const { user } = useAuthStore();
  const { societies } = useSocietyStore();
  const [isLoading, setIsLoading] = useState(false);

  const {
    _id,
    title,
    description,
    date,
    location,
    society,
    createdBy,
    image,
    category,
    attendeeCount,
    isAttendee,
  } = event;

  const categoryColors = {
    academic: "bg-blue-100 text-blue-700",
    cultural: "bg-purple-100 text-purple-700",
    sports: "bg-green-100 text-green-700",
    technical: "bg-orange-100 text-orange-700",
    social: "bg-pink-100 text-pink-700",
    other: "bg-gray-100 text-gray-700",
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isPast = new Date(date) < new Date();
  const isCreator = user && createdBy?._id === user._id;
  const canEdit = isCreator || showActions;

  const handleJoin = async () => {
    setIsLoading(true);
    try {
      await joinEvent(_id);
      toast.success("Successfully registered for the event!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to join event");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLeave = async () => {
    setIsLoading(true);
    try {
      await leaveEvent(_id);
      toast.success("Successfully unregistered from the event");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to leave event");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this event?")) {
      return;
    }
    setIsLoading(true);
    try {
      await deleteEvent(_id);
      toast.success("Event deleted successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete event");
    } finally {
      setIsLoading(false);
    }
  };

  // Find society name from store if not populated
  const societyName =
    (typeof society === "object" && society?.name) ||
    (typeof society === "string" &&
      societies.find((s) => s._id === society)?.name) ||
    "Unknown Society";

  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      {image && (
        <img
          src={image}
          alt={title}
          className="w-full h-48 object-cover rounded-lg mb-4"
        />
      )}

      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-gray-900 truncate">{title}</h3>
            {isPast && (
              <Badge variant="secondary" className="text-xs">
                Past
              </Badge>
            )}
          </div>

          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
            {description}
          </p>

          <div className="space-y-2 mb-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <CalendarIcon className="w-4 h-4 text-gray-400" />
              <span>{formatDate(date)}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600">
              <MapPinIcon className="w-4 h-4 text-gray-400" />
              <span className="truncate">{location}</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600">
              <UserGroupIcon className="w-4 h-4 text-gray-400" />
              <span>{attendeeCount || 0} attendees</span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                categoryColors[category] || categoryColors.other
              }`}
            >
              {category}
            </span>
            <span className="text-xs text-gray-500">by {societyName}</span>
            {createdBy && (
              <div className="flex items-center gap-1">
                <Avatar
                  name={createdBy.name}
                  src={createdBy.avatar}
                  size="xs"
                />
                <span className="text-xs text-gray-500">{createdBy.name}</span>
              </div>
            )}
          </div>
        </div>

        {canEdit && (
          <div className="flex-shrink-0 flex gap-2">
            {onEdit && (
              <button
                onClick={() => onEdit(event)}
                className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                title="Edit event"
              >
                <PencilIcon className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleDelete}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              title="Delete event"
              disabled={isLoading}
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {user && !isPast && (
        <div className="mt-4 pt-4 border-t">
          {isAttendee ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLeave}
              disabled={isLoading}
              className="w-full"
            >
              Leave Event
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleJoin}
              disabled={isLoading}
              className="w-full"
            >
              Join Event
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

