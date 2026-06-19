import { trpc } from "./trpc";
import { useLocation } from "wouter";

export function useAuth() {
  const { data: user, isLoading } = trpc.auth.me.useQuery();
  const [, setLocation] = useLocation();
  const logoutMutation = trpc.auth.logout.useMutation();

  const logout = async () => {
    // Clear localStorage token
    localStorage.removeItem('auth_token');
    
    // Call server logout endpoint (to clear cookie if any)
    await logoutMutation.mutateAsync();
    
    // Redirect to home
    setLocation("/");
    
    // Reload to clear all state
    window.location.reload();
  };

  return { user, isLoading, logout };
}
