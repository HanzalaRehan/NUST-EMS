import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  BellIcon,
  CheckIcon,
  TrashIcon,
  ChatBubbleLeftIcon,
  UserGroupIcon,
  MegaphoneIcon,
  UserPlusIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { Button, LoadingSpinner } from "../components/common";
import { useNotificationStore } from "../stores";

const getNotificationIcon = (type) => {
  switch (type) {
    case "new_message":
      return ChatBubbleLeftIcon;
    case "society_invite":
    case "member_joined":
    case "member_left":
      return UserGroupIcon;
    case "announcement":
      return MegaphoneIcon;
    case "join_request":
      return UserPlusIcon;
    case "join_approved":
      return CheckCircleIcon;
    case "join_rejected":
      return XCircleIcon;
    default:
      return BellIcon;
  }
};

const getNotificationLink = (notification) => {
  const { type, data } = notification;

  // Extract IDs - handle both populated objects and plain ObjectIds
  const societyId = data?.society?._id || data?.society;
  const channelId = data?.channel?._id || data?.channel;

  if (channelId && societyId) {
    return `/societies/${societyId}/channels/${channelId}`;
  }
  if (societyId) {
    return `/societies/${societyId}`;
  }
  return null;
};

const Notifications = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id) => {
    await markAsRead(id);
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleDelete = async (id) => {
    await deleteNotification(id);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-sm text-gray-500">
              {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllAsRead}>
            <CheckIcon className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Notifications List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12">
          <BellIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-lg font-medium text-gray-900">
            No notifications
          </h3>
          <p className="mt-1 text-gray-500">
            You're all caught up! Check back later for updates.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 divide-y divide-gray-100">
          {notifications.map((notification) => {
            const Icon = getNotificationIcon(notification.type);
            const link = getNotificationLink(notification);

            const handleClick = () => {
              if (link) {
                if (!notification.isRead) {
                  handleMarkAsRead(notification._id);
                }
                navigate(link);
              }
            };

            return (
              <div
                key={notification._id}
                onClick={handleClick}
                className={`p-4 flex items-start gap-4 transition-colors ${
                  !notification.isRead ? "bg-blue-50" : ""
                } ${link ? "cursor-pointer hover:bg-gray-50" : ""}`}
              >
                {/* Icon */}
                <div
                  className={`flex-shrink-0 p-2 rounded-full ${
                    !notification.isRead
                      ? "bg-blue-100 text-blue-600"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900">
                    {notification.title}
                  </p>
                  <p className="text-sm text-gray-600 mt-0.5">
                    {notification.message}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatDistanceToNow(new Date(notification.createdAt), {
                      addSuffix: true,
                    })}
                  </p>
                </div>

                {/* Actions */}
                <div
                  className="flex-shrink-0 flex items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {!notification.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(notification._id)}
                      className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                      title="Mark as read"
                    >
                      <CheckIcon className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(notification._id)}
                    className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                    title="Delete"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
