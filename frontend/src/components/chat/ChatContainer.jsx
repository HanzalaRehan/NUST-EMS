import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { MessageList } from "./MessageList";
import MessageInput from "./MessageInput";
import { ChannelHeader } from "../channel";
import { useSocietyStore } from "../../stores";
import { channelAPI, messageAPI, socketService } from "../../services";

const ChatContainer = () => {
  const { societyId, channelId } = useParams();
  const {
    currentChannel,
    currentSociety,
    setCurrentChannel,
    addMessage,
    updateMessage,
    removeMessage,
  } = useSocietyStore();
  const [isLoading, setIsLoading] = useState(true);
  const [typingUsers, setTypingUsers] = useState([]);

  // Load channel data
  useEffect(() => {
    const loadChannel = async () => {
      if (!channelId) return;

      setIsLoading(true);
      try {
        await setCurrentChannel(channelId);
      } catch (error) {
        toast.error("Failed to load channel");
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    loadChannel();

    return () => {
      // Leave channel room on unmount
      if (channelId) {
        socketService.leaveChannel(channelId);
      }
    };
  }, [channelId, setCurrentChannel]);

  // Socket event handlers
  useEffect(() => {
    if (!channelId) return;

    // New message handler
    socketService.onNewMessage(({ message, channelId: msgChannelId }) => {
      if (msgChannelId === channelId) {
        addMessage(message);
      }
    });

    // Message edited handler
    socketService.onMessageEdited(({ message, channelId: msgChannelId }) => {
      if (msgChannelId === channelId) {
        updateMessage(message._id, message);
      }
    });

    // Message deleted handler
    socketService.onMessageDeleted(({ messageId, channelId: msgChannelId }) => {
      if (msgChannelId === channelId) {
        removeMessage(messageId);
      }
    });

    // Typing indicators
    socketService.onUserTyping(
      ({ userId, userName, channelId: typingChannelId }) => {
        if (typingChannelId === channelId) {
          setTypingUsers((prev) => {
            if (!prev.find((u) => u.userId === userId)) {
              return [...prev, { userId, userName }];
            }
            return prev;
          });
        }
      }
    );

    socketService.onUserStoppedTyping(
      ({ userId, channelId: typingChannelId }) => {
        if (typingChannelId === channelId) {
          setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
        }
      }
    );

    return () => {
      socketService.off("new_message");
      socketService.off("message_edited");
      socketService.off("message_deleted");
      socketService.off("user_typing");
      socketService.off("user_stopped_typing");
    };
  }, [channelId, addMessage, updateMessage, removeMessage]);

  // Send message handler
  const handleSendMessage = async (content) => {
    try {
      const response = await channelAPI.sendMessage(channelId, { content });
      // Message will be added via socket event
    } catch (error) {
      toast.error("Failed to send message");
      console.error(error);
    }
  };

  // Edit message handler
  const handleEditMessage = async (messageId, content) => {
    try {
      await messageAPI.update(messageId, { content });
      updateMessage(messageId, { content, isEdited: true });
      toast.success("Message updated");
    } catch (error) {
      toast.error("Failed to edit message");
      console.error(error);
    }
  };

  // Delete message handler
  const handleDeleteMessage = async (messageId) => {
    try {
      await messageAPI.delete(messageId);
      removeMessage(messageId);
      toast.success("Message deleted");
    } catch (error) {
      toast.error("Failed to delete message");
      console.error(error);
    }
  };

  if (!currentChannel && !isLoading) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>Select a channel to start chatting</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Channel header */}
      {currentChannel && (
        <ChannelHeader channel={currentChannel} society={currentSociety} />
      )}

      {/* Messages */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <MessageList
          messages={currentChannel?.messages || []}
          onEdit={handleEditMessage}
          onDelete={handleDeleteMessage}
          isLoading={isLoading}
          userRole={currentSociety?.userRole}
        />

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="px-4 py-2 text-sm text-gray-500">
            {typingUsers.map((u) => u.userName).join(", ")}{" "}
            {typingUsers.length === 1 ? "is" : "are"} typing...
          </div>
        )}
      </div>

      {/* Message input */}
      <MessageInput
        channelId={channelId}
        onSend={handleSendMessage}
        disabled={!currentChannel?.canSend}
        placeholder={
          currentChannel?.isGuest
            ? "Sign in to send messages"
            : currentChannel?.canSend
            ? "Type a message..."
            : "You need access to send messages"
        }
      />
    </div>
  );
};

export default ChatContainer;
