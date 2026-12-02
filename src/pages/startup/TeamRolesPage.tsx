import React from 'react';
import { DataUnavailablePage } from '../../components/common/DataUnavailablePage';
import { useApp } from '../../context/AppContext';
import { StartupWorkspaceManagement } from './StartupWorkspaceManagement';

export const TeamRolesPage: React.FC = () => {
  const { currentUser } = useApp();

  if (currentUser.role === 'STARTUP_FOUNDER') {
    return <StartupWorkspaceManagement />;
  }

  return <DataUnavailablePage title="Team management" />;
};
