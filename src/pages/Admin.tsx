import { AdminDashboard } from '../components/dashboard/AdminDashboard';
import { AdminLogin } from '../components/dashboard/AdminLogin';
import { useAdminAuth } from '../hooks/useAdminAuth';

interface AdminProps {
  businessName: string;
  onNavigateHome: () => void;
  onPublicDataMutated: () => Promise<void>;
}

export function Admin({
  businessName,
  onNavigateHome,
  onPublicDataMutated,
}: AdminProps) {
  const {
    user,
    accessToken,
    isAdmin,
    isConfigured,
    loading,
    authError,
    signIn,
    signOut,
  } = useAdminAuth();

  if (loading || !user || !isAdmin || !accessToken) {
    return (
      <AdminLogin
        businessName={businessName}
        user={user}
        isAdmin={isAdmin}
        loading={loading}
        authError={authError}
        isBackendConfigured={isConfigured}
        onSignIn={signIn}
        onSignOut={signOut}
        onBackToSite={onNavigateHome}
      />
    );
  }

  return (
    <AdminDashboard
      user={user}
      accessToken={accessToken}
      onSignOut={signOut}
      onNavigateHome={onNavigateHome}
      onPublicDataMutated={onPublicDataMutated}
    />
  );
}

export default Admin;
