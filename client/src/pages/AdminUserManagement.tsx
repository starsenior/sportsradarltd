import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Shield, User as UserIcon, Trash2, Search } from "lucide-react";
import { useLocation } from "wouter";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminUserManagement() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<{ id: number; name: string; action: 'promote' | 'demote' | 'delete' } | null>(null);
  
  // Check if user is logged in and is admin
  const { data: currentUser, isLoading: authLoading } = trpc.auth.me.useQuery();
  
  // Fetch all users
  const { data: users, isLoading: usersLoading, refetch } = trpc.users.getAll.useQuery(
    undefined,
    { enabled: currentUser?.role === 'admin' }
  );

  // Change role mutation
  const changeRoleMutation = trpc.users.changeRole.useMutation({
    onSuccess: () => {
      toast.success("User role updated successfully!");
      refetch();
      setSelectedUser(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update user role");
    },
  });

  // Delete user mutation
  const deleteUserMutation = trpc.users.delete.useMutation({
    onSuccess: () => {
      toast.success("User deleted successfully!");
      refetch();
      setSelectedUser(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete user");
    },
  });

  const handlePromote = (userId: number, userName: string) => {
    setSelectedUser({ id: userId, name: userName, action: 'promote' });
  };

  const handleDemote = (userId: number, userName: string) => {
    setSelectedUser({ id: userId, name: userName, action: 'demote' });
  };

  const handleDelete = (userId: number, userName: string) => {
    setSelectedUser({ id: userId, name: userName, action: 'delete' });
  };

  const confirmAction = () => {
    if (!selectedUser) return;

    if (selectedUser.action === 'delete') {
      deleteUserMutation.mutate({ userId: selectedUser.id });
    } else {
      const newRole = selectedUser.action === 'promote' ? 'admin' : 'user';
      changeRoleMutation.mutate({ userId: selectedUser.id, newRole });
    }
  };

  // Filter users based on search term
  const filteredUsers = users?.filter(user => 
    user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Redirect if not logged in
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>Please sign in to access user management</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => setLocation("/login")} className="w-full">
                Sign In
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  if (currentUser.role !== "admin") {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-8">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Access Denied</CardTitle>
              <CardDescription>This page is only accessible to administrators</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button onClick={() => setLocation("/account")} className="w-full">
                Go to Account
              </Button>
              <Button onClick={() => setLocation("/")} variant="outline" className="w-full">
                Go to Homepage
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 container py-8">
        {/* Back to Admin Button */}
        <Button
          variant="ghost"
          onClick={() => setLocation("/admin")}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Admin Dashboard
        </Button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">User Management</h1>
            <p className="text-muted-foreground">
              Manage user accounts and administrator privileges
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>All Users</CardTitle>
                <CardDescription>
                  {users?.length || 0} total users ({users?.filter(u => u.role === 'admin').length || 0} admins)
                </CardDescription>
              </div>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {usersLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                {searchTerm ? "No users found matching your search" : "No users found"}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Last Sign In</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => {
                      const isCurrentUser = user.id === currentUser.id;
                      return (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">
                            {user.name || "—"}
                            {isCurrentUser && (
                              <Badge variant="outline" className="ml-2">You</Badge>
                            )}
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            {user.role === 'admin' ? (
                              <Badge variant="default" className="gap-1">
                                <Shield className="h-3 w-3" />
                                Admin
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="gap-1">
                                <UserIcon className="h-3 w-3" />
                                User
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell>
                            {user.lastSignedIn ? new Date(user.lastSignedIn).toLocaleDateString() : "Never"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {user.role === 'admin' ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDemote(user.id, user.name || user.email || 'User')}
                                  disabled={isCurrentUser || changeRoleMutation.isPending}
                                >
                                  {changeRoleMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <UserIcon className="h-4 w-4 mr-1" />
                                      Demote
                                    </>
                                  )}
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handlePromote(user.id, user.name || user.email || 'User')}
                                  disabled={changeRoleMutation.isPending}
                                >
                                  {changeRoleMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <>
                                      <Shield className="h-4 w-4 mr-1" />
                                      Promote
                                    </>
                                  )}
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(user.id, user.name || user.email || 'User')}
                                disabled={isCurrentUser || deleteUserMutation.isPending}
                              >
                                {deleteUserMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Footer />

      {/* Confirmation Dialog */}
      <AlertDialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {selectedUser?.action === 'delete' && 'Delete User'}
              {selectedUser?.action === 'promote' && 'Promote to Admin'}
              {selectedUser?.action === 'demote' && 'Demote to User'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {selectedUser?.action === 'delete' && (
                <>Are you sure you want to delete <strong>{selectedUser.name}</strong>? This action cannot be undone.</>
              )}
              {selectedUser?.action === 'promote' && (
                <>Are you sure you want to promote <strong>{selectedUser.name}</strong> to administrator? They will have full access to the admin dashboard.</>
              )}
              {selectedUser?.action === 'demote' && (
                <>Are you sure you want to demote <strong>{selectedUser.name}</strong> to a regular user? They will lose access to the admin dashboard.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              className={selectedUser?.action === 'delete' ? 'bg-destructive hover:bg-destructive/90' : ''}
            >
              {selectedUser?.action === 'delete' && 'Delete'}
              {selectedUser?.action === 'promote' && 'Promote'}
              {selectedUser?.action === 'demote' && 'Demote'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
