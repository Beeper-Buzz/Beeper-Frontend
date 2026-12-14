import React from "react";
import Link from "next/link";
import {
  useUserProfileByHandle,
  useFollowUser,
  useUnfollowUser,
  profileDisplayName
} from "@hooks/useUserProfile";
import { Loading } from "@components/Loading";
import { UserProfileProps } from "../types";

export const UserProfile: React.FC<UserProfileProps> = ({ username }) => {
  // `username` is a handle from the URL, not a user id.
  const { data: userData, isLoading, error } = useUserProfileByHandle(username);
  const followMutation = useFollowUser();
  const unfollowMutation = useUnfollowUser();

  const handleFollowToggle = () => {
    if (!userData) return;

    if (userData.is_following) {
      unfollowMutation.mutate(String(userData.id));
    } else {
      followMutation.mutate(String(userData.id));
    }
  };

  if (isLoading) {
    return (
      <div className="section-container py-10">
        <Loading />
      </div>
    );
  }

  if (error || !userData) {
    return (
      <div className="section-container py-10">
        <h1 className="flex flex-col items-center justify-center rounded-xl glass-panel px-5 py-20 text-center text-white/50">
          User not found
        </h1>
      </div>
    );
  }

  const displayName = profileDisplayName(userData, username);

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <div className="section-container py-10">
      {/* Profile Header */}
      <div className="mb-8 flex items-center gap-6 rounded-xl border border-glass-border glass-panel p-6">
        <div
          aria-hidden
          className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-neon-cyan/10 font-title text-2xl font-bold text-neon-cyan"
        >
          {getInitials(displayName)}
        </div>
        <div>
          <h1 className="font-microtechnic text-xl font-bold text-white">
            {displayName}
          </h1>
          {userData.display_name && (
            <p className="mt-0.5 font-body text-sm text-white/50">
              @{userData.display_name}
            </p>
          )}
          <div className="mt-3 flex items-center gap-6">
            <div className="text-center">
              <span className="block font-title text-lg font-bold text-white">
                {userData.followers_count?.toLocaleString()}
              </span>
              <span className="font-body text-xs text-white/50">Followers</span>
            </div>
            <div className="text-center">
              <span className="block font-title text-lg font-bold text-white">
                {userData.following_count?.toLocaleString()}
              </span>
              <span className="font-body text-xs text-white/50">Following</span>
            </div>
          </div>
        </div>
      </div>

      {/* Public Favorites */}
      <div>
        <h2 className="mb-4 font-title text-lg font-semibold uppercase tracking-wider text-white">
          Public Favorites
        </h2>
        {userData.public_favorites && userData.public_favorites.length > 0 ? (
          <div className="product-grid-comfortable">
            {userData.public_favorites.map((favorite: any) => (
              <Link
                key={favorite.id}
                href={`/${favorite.slug}`}
                className="group block overflow-hidden rounded-xl border border-glass-border glass-panel no-underline transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-cyan/60"
              >
                <div className="aspect-square bg-muted" />
                <div className="p-4">
                  <h3 className="font-title text-sm font-semibold text-white">
                    {favorite.name}
                  </h3>
                  <p className="mt-1 font-body text-sm text-white/50">
                    ${favorite.price}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl glass-panel px-5 py-20 text-center text-white/50">
            No public favorites
          </div>
        )}
      </div>
    </div>
  );
};
