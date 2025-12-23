import { Link } from "react-router-dom";
import {
  UserGroupIcon,
  LockClosedIcon,
  GlobeAltIcon,
} from "@heroicons/react/24/outline";
import { Avatar, Badge, Button } from "../common";

export const SocietyCard = ({
  society,
  onJoin,
  onLeave,
  isAuthenticated = true,
}) => {
  const {
    _id,
    name,
    slug,
    description,
    avatar,
    category,
    memberCount,
    isPublic,
    userRole,
  } = society;

  const categoryColors = {
    academic: "bg-blue-100 text-blue-700",
    cultural: "bg-purple-100 text-purple-700",
    sports: "bg-green-100 text-green-700",
    technical: "bg-orange-100 text-orange-700",
    social: "bg-pink-100 text-pink-700",
    other: "bg-gray-100 text-gray-700",
  };

  const isMember = ["member", "admin", "owner"].includes(userRole);

  return (
    <div className="card p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start gap-4">
        <Avatar name={name} src={avatar} size="lg" />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Link
              to={`/societies/${_id}`}
              className="font-semibold text-gray-900 hover:text-primary-600 truncate"
            >
              {name}
            </Link>
            {isPublic ? (
              <GlobeAltIcon className="w-4 h-4 text-gray-400" title="Public" />
            ) : (
              <LockClosedIcon
                className="w-4 h-4 text-gray-400"
                title="Private"
              />
            )}
          </div>

          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
            {description}
          </p>

          <div className="flex items-center gap-3">
            <span
              className={`text-xs px-2 py-1 rounded-full ${
                categoryColors[category] || categoryColors.other
              }`}
            >
              {category}
            </span>

            <span className="flex items-center gap-1 text-sm text-gray-500">
              <UserGroupIcon className="w-4 h-4" />
              {memberCount} {memberCount === 1 ? "member" : "members"}
            </span>

            {userRole && (
              <Badge
                variant={
                  userRole === "owner"
                    ? "warning"
                    : userRole === "admin"
                    ? "success"
                    : "primary"
                }
              >
                {userRole}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex-shrink-0">
          {isMember ? (
            <Link to={`/societies/${_id}`}>
              <Button variant="secondary" size="sm">
                Open
              </Button>
            </Link>
          ) : isAuthenticated ? (
            <Button size="sm" onClick={() => onJoin?.(_id)}>
              {isPublic ? "Join" : "Request"}
            </Button>
          ) : (
            <Link to={`/societies/${_id}`}>
              <Button variant="outline" size="sm">
                View
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export const SocietyHeader = ({ society, onJoin, onLeave, onSettings }) => {
  const {
    name,
    description,
    avatar,
    banner,
    category,
    memberCount,
    isPublic,
    userRole,
  } = society;
  const isMember = ["member", "admin", "owner"].includes(userRole);
  const isAdmin = ["admin", "owner"].includes(userRole);

  return (
    <div className="bg-white border-b">
      {/* Banner */}
      <div
        className="h-32 md:h-48 bg-gradient-to-r from-primary-600 to-primary-400"
        style={
          banner
            ? { backgroundImage: `url(${banner})`, backgroundSize: "cover" }
            : {}
        }
      />

      {/* Info section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="sm:flex sm:items-end sm:space-x-5 -mt-12 sm:-mt-16 pb-4">
          <Avatar
            name={name}
            src={avatar}
            size="xl"
            className="ring-4 ring-white w-24 h-24 sm:w-32 sm:h-32"
          />

          <div className="mt-4 sm:mt-6 sm:flex-1 sm:min-w-0 sm:flex sm:items-center sm:justify-between sm:space-x-6 sm:pb-1">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-gray-900 truncate">
                  {name}
                </h1>
                {isPublic ? (
                  <GlobeAltIcon className="w-5 h-5 text-gray-400" />
                ) : (
                  <LockClosedIcon className="w-5 h-5 text-gray-400" />
                )}
              </div>
              <p className="text-gray-600 mt-1">{description}</p>
              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <UserGroupIcon className="w-4 h-4" />
                  {memberCount} members
                </span>
                <Badge>{category}</Badge>
              </div>
            </div>

            <div className="mt-4 sm:mt-0 flex flex-wrap gap-2">
              {isMember ? (
                <>
                  {isAdmin && (
                    <Button variant="secondary" onClick={onSettings}>
                      Settings
                    </Button>
                  )}
                  {userRole !== "owner" && (
                    <Button
                      variant="ghost"
                      onClick={() => onLeave?.(society._id)}
                    >
                      Leave
                    </Button>
                  )}
                </>
              ) : (
                <Button onClick={() => onJoin?.(society._id)}>
                  Join Society
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
