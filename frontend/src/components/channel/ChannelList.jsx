import { NavLink } from "react-router-dom";
import {
  HashtagIcon,
  MegaphoneIcon,
  ChatBubbleLeftRightIcon,
  PlusIcon,
  LockClosedIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { Badge } from "../common";

const getChannelIcon = (type) => {
  switch (type) {
    case "announcement":
    case "announcements":
      return MegaphoneIcon;
    case "discussion":
      return ChatBubbleLeftRightIcon;
    default:
      return HashtagIcon;
  }
};

export const ChannelList = ({
  channels = [],
  lockedChannels = [],
  societyId,
  canCreateChannel,
  onCreateChannel,
  onRequestAccess,
  isMember,
  isAuthenticated = true,
}) => {
  // Filter out any locked channels that shouldn't be in the accessible list
  const accessibleChannels = channels.filter(
    (c) => c.hasAccess !== false && c.isLocked !== true
  );

  // Group channels by type
  const announcementChannels = accessibleChannels.filter(
    (c) => c.type === "announcement" || c.type === "announcements"
  );
  const otherChannels = accessibleChannels.filter(
    (c) => c.type !== "announcement" && c.type !== "announcements"
  );

  const renderChannel = (channel) => {
    const Icon = getChannelIcon(channel.type);

    return (
      <NavLink
        key={channel._id}
        to={`/societies/${societyId}/channels/${channel._id}`}
        className={({ isActive }) =>
          `flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
            isActive
              ? "bg-primary-50 text-primary-700"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          }`
        }
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="flex-1 truncate">{channel.name}</span>
        {(channel.type === "announcement" ||
          channel.type === "announcements") && (
          <Badge variant="warning" className="text-xs">
            📢
          </Badge>
        )}
      </NavLink>
    );
  };

  const renderLockedChannel = (channel) => {
    const Icon = getChannelIcon(channel.type);

    return (
      <div
        key={channel._id}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400"
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <span className="flex-1 truncate">{channel.name}</span>
        {channel.hasPendingRequest ? (
          <span title="Access request pending">
            <ClockIcon className="w-4 h-4 text-yellow-500" />
          </span>
        ) : (
          <button
            onClick={() => onRequestAccess?.(channel._id, channel.name)}
            className="p-1 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"
            title="Request access"
          >
            <LockClosedIcon className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Announcements */}
      {announcementChannels.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
            Announcements
          </h3>
          <div className="space-y-1">
            {announcementChannels.map(renderChannel)}
          </div>
        </div>
      )}

      {/* Other channels - only show if there are any */}
      {(otherChannels.length > 0 || canCreateChannel) && (
        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Channels
            </h3>
            {canCreateChannel && (
              <button
                onClick={onCreateChannel}
                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                title="Create channel"
              >
                <PlusIcon className="w-4 h-4" />
              </button>
            )}
          </div>
          {otherChannels.length > 0 && (
            <div className="space-y-1">{otherChannels.map(renderChannel)}</div>
          )}
        </div>
      )}

      {/* Locked channels (for members who need to request access) */}
      {isMember && isAuthenticated && lockedChannels.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
            Request Access
          </h3>
          <div className="space-y-1">
            {lockedChannels.map(renderLockedChannel)}
          </div>
        </div>
      )}

      {/* Locked channels for non-members (guests or logged-in non-members) - show as locked, no request button */}
      {!isMember && lockedChannels.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
            Other Channels
          </h3>
          <div className="space-y-1">
            {lockedChannels.map((channel) => {
              const Icon = getChannelIcon(channel.type);
              return (
                <div
                  key={channel._id}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-400 cursor-not-allowed"
                  title={
                    isAuthenticated
                      ? "Join society to request access"
                      : "Sign in to request access"
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="flex-1 truncate">{channel.name}</span>
                  <LockClosedIcon className="w-4 h-4" />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export const ChannelHeader = ({ channel, society }) => {
  const Icon = getChannelIcon(channel.type);

  return (
    <div className="bg-white border-b px-4 py-3">
      <div className="flex items-center gap-3">
        <Icon className="w-6 h-6 text-gray-500" />
        <div>
          <h2 className="font-semibold text-gray-900">{channel.name}</h2>
          {channel.description && (
            <p className="text-sm text-gray-500">{channel.description}</p>
          )}
        </div>
      </div>
    </div>
  );
};
