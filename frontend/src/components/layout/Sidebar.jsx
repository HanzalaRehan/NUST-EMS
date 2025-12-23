import { NavLink, useParams } from "react-router-dom";
import {
  UserGroupIcon,
  HashtagIcon,
  MegaphoneIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { useState, useEffect } from "react";
import { useAuthStore, useSocietyStore } from "../../stores";
import { Avatar } from "../common";

const Sidebar = ({ isOpen, onClose }) => {
  const { societyId } = useParams();
  const { user } = useAuthStore();
  const { currentSociety, channels, fetchSociety } = useSocietyStore();
  const [expandedSocieties, setExpandedSocieties] = useState({});

  // Fetch society data when societyId changes
  useEffect(() => {
    if (societyId) {
      fetchSociety(societyId);
    }
  }, [societyId, fetchSociety]);

  const toggleSociety = (id) => {
    setExpandedSocieties((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const getChannelIcon = (type) => {
    switch (type) {
      case "announcement":
        return MegaphoneIcon;
      case "discussion":
        return ChatBubbleLeftRightIcon;
      default:
        return HashtagIcon;
    }
  };

  const userSocieties = user?.societies || [];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-50
          w-64 bg-white border-r border-gray-200
          transform transition-transform duration-200 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Mobile close button */}
        <div className="lg:hidden flex items-center justify-between p-4 border-b">
          <span className="font-semibold">Menu</span>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="h-full overflow-y-auto p-4 pt-2 lg:pt-4">
          {/* Main navigation */}
          <nav className="space-y-1">
            <NavLink
              to="/"
              className={({ isActive }) =>
                isActive ? "sidebar-item-active" : "sidebar-item"
              }
              end
            >
              <UserGroupIcon className="w-5 h-5" />
              <span>Explore Societies</span>
            </NavLink>
          </nav>

          {/* User's societies */}
          {userSocieties.length > 0 && (
            <div className="mt-6">
              <h3 className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Your Societies
              </h3>
              <div className="space-y-1">
                {userSocieties.map(({ society, role }) => {
                  const societyData =
                    typeof society === "object" ? society : { _id: society };
                  const isExpanded = expandedSocieties[societyData._id];
                  const isCurrentSociety =
                    currentSociety?._id === societyData._id;
                  const societyChannels = isCurrentSociety ? channels : [];

                  return (
                    <div key={societyData._id}>
                      <button
                        onClick={() => toggleSociety(societyData._id)}
                        className={`w-full sidebar-item ${
                          isCurrentSociety ? "bg-gray-100" : ""
                        }`}
                      >
                        <Avatar
                          name={societyData.name}
                          src={societyData.avatar}
                          size="xs"
                        />
                        <span className="flex-1 text-left truncate">
                          {societyData.name || "Society"}
                        </span>
                        {isExpanded ? (
                          <ChevronDownIcon className="w-4 h-4" />
                        ) : (
                          <ChevronRightIcon className="w-4 h-4" />
                        )}
                      </button>

                      {/* Channels */}
                      {isExpanded && isCurrentSociety && (
                        <div className="ml-4 mt-1 space-y-0.5">
                          {societyChannels.map((channel) => {
                            const ChannelIcon = getChannelIcon(channel.type);
                            return (
                              <NavLink
                                key={channel._id}
                                to={`/societies/${societyData._id}/channels/${channel._id}`}
                                className={({ isActive }) =>
                                  isActive
                                    ? "channel-item-active"
                                    : "channel-item"
                                }
                              >
                                <ChannelIcon className="w-4 h-4" />
                                <span className="truncate">{channel.name}</span>
                              </NavLink>
                            );
                          })}

                          {/* View all link */}
                          <NavLink
                            to={`/societies/${societyData._id}`}
                            className="channel-item text-primary-600"
                            end
                          >
                            <span className="text-sm">View Society →</span>
                          </NavLink>
                        </div>
                      )}

                      {isExpanded && !isCurrentSociety && (
                        <div className="ml-4 mt-1">
                          <NavLink
                            to={`/societies/${societyData._id}`}
                            className="channel-item text-primary-600"
                          >
                            <span className="text-sm">Open →</span>
                          </NavLink>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
