import { useState, useRef, useEffect } from "react";
import { format, isToday, isYesterday } from "date-fns";
import {
  PencilIcon,
  TrashIcon,
  EllipsisHorizontalIcon,
  FaceSmileIcon,
} from "@heroicons/react/24/outline";
import { Menu, Transition } from "@headlessui/react";
import { Fragment } from "react";
import { Avatar, Badge } from "../common";
import { useAuthStore } from "../../stores";

// Single message component
export const Message = ({ message, onEdit, onDelete, onReply, userRole }) => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const isMessageOwner = user?._id === message.sender?._id;
  const isSenderAdmin =
    message.senderRole === "admin" || message.senderRole === "owner";
  // User can delete if they own the message OR are an admin/owner of the society
  const canDelete =
    isMessageOwner || userRole === "admin" || userRole === "owner";
  const canEdit = isMessageOwner; // Only message owner can edit

  const formatTime = (date) => {
    const d = new Date(date);
    if (isToday(d)) return format(d, "h:mm a");
    if (isYesterday(d)) return `Yesterday at ${format(d, "h:mm a")}`;
    return format(d, "MMM d, h:mm a");
  };

  const handleSaveEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      onEdit?.(message._id, editContent);
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditContent(message.content);
    setIsEditing(false);
  };

  if (message.isDeleted) {
    return (
      <div className="flex items-center gap-3 px-4 py-2 text-gray-400 italic">
        <Avatar name="?" size="sm" className="opacity-50" />
        <span className="text-sm">[Message deleted]</span>
      </div>
    );
  }

  return (
    <div className="group flex gap-3 px-4 py-2 hover:bg-gray-50 message-enter">
      <Avatar
        name={message.sender?.name}
        src={message.sender?.avatar}
        size="sm"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-gray-900">
            {message.sender?.name || "Unknown"}
          </span>
          {isSenderAdmin && (
            <Badge
              variant={message.senderRole === "owner" ? "warning" : "success"}
              className="text-xs"
            >
              {message.senderRole}
            </Badge>
          )}
          <span className="text-xs text-gray-400">
            {formatTime(message.createdAt)}
          </span>
          {message.isEdited && (
            <span className="text-xs text-gray-400">(edited)</span>
          )}
        </div>

        {isEditing ? (
          <div className="mt-1">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-2 border rounded-lg text-sm resize-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              rows={2}
              autoFocus
            />
            <div className="flex gap-2 mt-2">
              <button
                onClick={handleSaveEdit}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium"
              >
                Save
              </button>
              <button
                onClick={handleCancelEdit}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-700 text-sm whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {message.reactions.map((reaction, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded-full text-sm cursor-pointer hover:bg-gray-200"
              >
                {reaction.emoji}
                <span className="text-xs text-gray-500">
                  {reaction.users?.length}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions menu - Show if user can edit or delete */}
      {(canEdit || canDelete) && (
        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
          <Menu as="div" className="relative">
            <Menu.Button className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded">
              <EllipsisHorizontalIcon className="w-5 h-5" />
            </Menu.Button>

            <Transition
              as={Fragment}
              enter="transition ease-out duration-100"
              enterFrom="transform opacity-0 scale-95"
              enterTo="transform opacity-100 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="transform opacity-100 scale-100"
              leaveTo="transform opacity-0 scale-95"
            >
              <Menu.Items className="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-lg border py-1 z-10">
                {canEdit && (
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => setIsEditing(true)}
                        className={`${
                          active ? "bg-gray-100" : ""
                        } flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-700`}
                      >
                        <PencilIcon className="w-4 h-4" />
                        Edit
                      </button>
                    )}
                  </Menu.Item>
                )}
                {canDelete && (
                  <Menu.Item>
                    {({ active }) => (
                      <button
                        onClick={() => onDelete?.(message._id)}
                        className={`${
                          active ? "bg-gray-100" : ""
                        } flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600`}
                      >
                        <TrashIcon className="w-4 h-4" />
                        Delete
                      </button>
                    )}
                  </Menu.Item>
                )}
              </Menu.Items>
            </Transition>
          </Menu>
        </div>
      )}
    </div>
  );
};

// Message list component
export const MessageList = ({
  messages,
  onEdit,
  onDelete,
  isLoading,
  userRole,
}) => {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner" />
      </div>
    );
  }

  if (!messages?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500">
        <p className="text-lg font-medium">No messages yet</p>
        <p className="text-sm">Be the first to send a message!</p>
      </div>
    );
  }

  // Group messages by date
  const groupedMessages = messages.reduce((groups, message) => {
    const date = format(new Date(message.createdAt), "yyyy-MM-dd");
    if (!groups[date]) {
      groups[date] = [];
    }
    groups[date].push(message);
    return groups;
  }, {});

  const formatDateHeader = (dateStr) => {
    const date = new Date(dateStr);
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMMM d, yyyy");
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {Object.entries(groupedMessages).map(([date, msgs]) => (
        <div key={date}>
          {/* Date divider */}
          <div className="flex items-center justify-center my-4">
            <div className="flex-1 border-t border-gray-200" />
            <span className="px-4 text-xs text-gray-400 font-medium">
              {formatDateHeader(date)}
            </span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          {/* Messages for this date */}
          {msgs.map((message) => (
            <Message
              key={message._id}
              message={message}
              onEdit={onEdit}
              onDelete={onDelete}
              userRole={userRole}
            />
          ))}
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
  );
};
