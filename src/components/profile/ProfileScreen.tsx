'use client';

import React from 'react';
import ProfileView from '@/components/profile/ProfileView';
import { useDeleteAccount, useSession } from '@/hooks/use-auth';
import { useHistory, useProfile } from '@/hooks/use-profile';
import { isStaleCursor, profileScreenView } from '@/lib/profile';

type Props = {};

const ProfileScreen = ({}: Props) => {
  const session = useSession();
  const profile = useProfile();
  const history = useHistory();

  const deletion = useDeleteAccount();

  const view = profileScreenView({
    deleted: deletion.data ?? null,
    session,
    profile,
    history: { ...history, data: history.data?.pages },
  });

  function retry() {
    if (session.isError) void session.refetch();
    if (profile.isError && !profile.data) void profile.refetch();
    if (history.isError && !history.data) void history.refetch();
  }

  function showMore() {
    if (history.isFetchingNextPage) return;
    // Refetch recomputes each cursor from page one
    if (history.isFetchNextPageError && isStaleCursor(history.error)) {
      void history.refetch();
      return;
    }
    void history.fetchNextPage();
  }

  // A refusal can mean another tab changed the player
  function refreshPlayer() {
    if (deletion.isError) void session.refetch();
  }

  return (
    <ProfileView
      view={view}
      isDeleting={deletion.isPending}
      onDelete={deletion.mutateAsync}
      onDeleteDismiss={refreshPlayer}
      onRetry={retry}
      onShowMore={showMore}
    />
  );
};

export default ProfileScreen;
