import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ArrowLeft, Plus, Trash2, Edit, Calendar, Truck, Bell, RefreshCw } from "lucide-react";
import { Link } from "wouter";

export default function AdminHolidays() {
  const { user, isLoading: authLoading } = useAuth();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<any>(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [affectsShipping, setAffectsShipping] = useState(true);
  const [showNotice, setShowNotice] = useState(true);
  const [noticeMessage, setNoticeMessage] = useState("");

  const { data: holidays, isLoading, refetch } = trpc.holidays.getAll.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const createMutation = trpc.holidays.create.useMutation({
    onSuccess: () => {
      toast.success("Holiday added successfully");
      refetch();
      resetForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const updateMutation = trpc.holidays.update.useMutation({
    onSuccess: () => {
      toast.success("Holiday updated successfully");
      refetch();
      resetForm();
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const deleteMutation = trpc.holidays.delete.useMutation({
    onSuccess: () => {
      toast.success("Holiday deleted");
      refetch();
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
    },
  });

  const resetForm = () => {
    setEditingHoliday(null);
    setName("");
    setDate("");
    setIsRecurring(false);
    setAffectsShipping(true);
    setShowNotice(true);
    setNoticeMessage("");
  };

  const handleEdit = (holiday: any) => {
    setEditingHoliday(holiday);
    setName(holiday.name);
    setDate(new Date(holiday.date).toISOString().split("T")[0]);
    setIsRecurring(holiday.isRecurring);
    setAffectsShipping(holiday.affectsShipping);
    setShowNotice(holiday.showNotice);
    setNoticeMessage(holiday.noticeMessage || "");
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!name || !date) {
      toast.error("Name and date are required");
      return;
    }

    if (editingHoliday) {
      updateMutation.mutate({
        id: editingHoliday.id,
        name,
        date,
        isRecurring,
        affectsShipping,
        showNotice,
        noticeMessage: noticeMessage || undefined,
      });
    } else {
      createMutation.mutate({
        name,
        date,
        isRecurring,
        affectsShipping,
        showNotice,
        noticeMessage: noticeMessage || undefined,
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this holiday?")) {
      deleteMutation.mutate({ id });
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>;
  }

  if (!user || user.role !== "admin") {
    return <div className="min-h-screen flex items-center justify-center"><p>Access denied. Admin privileges required.</p></div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 container py-8">
        <div className="mb-6">
          <Button asChild variant="ghost" size="sm" className="mb-4">
            <Link href="/admin"><ArrowLeft className="mr-2 h-4 w-4" />Back to Admin</Link>
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Holiday Schedule</h1>
              <p className="text-muted-foreground mt-1">Manage company holidays and shipping schedule adjustments</p>
            </div>
            <Button onClick={() => { resetForm(); setDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" />Add Holiday
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5" />Scheduled Holidays</CardTitle>
            <CardDescription>Holidays that affect shipping and display notices to customers</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
            ) : holidays && holidays.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Holiday</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Recurring</TableHead>
                    <TableHead>Affects Shipping</TableHead>
                    <TableHead>Show Notice</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {holidays.map((holiday: any) => (
                    <TableRow key={holiday.id}>
                      <TableCell className="font-medium">{holiday.name}</TableCell>
                      <TableCell>{formatDate(holiday.date)}</TableCell>
                      <TableCell>
                        {holiday.isRecurring ? (
                          <span className="inline-flex items-center gap-1 text-blue-600"><RefreshCw className="h-4 w-4" />Yearly</span>
                        ) : (
                          <span className="text-muted-foreground">One-time</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {holiday.affectsShipping ? (
                          <span className="inline-flex items-center gap-1 text-orange-600"><Truck className="h-4 w-4" />Yes</span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {holiday.showNotice ? (
                          <span className="inline-flex items-center gap-1 text-green-600"><Bell className="h-4 w-4" />Yes</span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(holiday)}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(holiday.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No holidays scheduled yet</p>
                <p className="text-sm mt-1">Click "Add Holiday" to get started</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Common US Holidays</CardTitle>
            <CardDescription>Quick reference for adding standard holidays</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 text-sm">
              <div className="p-2 border rounded">New Year's Day - January 1</div>
              <div className="p-2 border rounded">Memorial Day - Last Monday of May</div>
              <div className="p-2 border rounded">Independence Day - July 4</div>
              <div className="p-2 border rounded">Labor Day - First Monday of September</div>
              <div className="p-2 border rounded">Thanksgiving - Fourth Thursday of November</div>
              <div className="p-2 border rounded">Christmas Day - December 25</div>
            </div>
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingHoliday ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Holiday Name *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Christmas Day" />
              </div>

              <div className="space-y-2">
                <Label>Date *</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>

              <div className="flex items-center space-x-2">
                <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
                <Label>Recurring (repeats every year)</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch checked={affectsShipping} onCheckedChange={setAffectsShipping} />
                <Label>Affects Shipping (no shipping on this day)</Label>
              </div>

              <div className="flex items-center space-x-2">
                <Switch checked={showNotice} onCheckedChange={setShowNotice} />
                <Label>Show Notice to Customers</Label>
              </div>

              {showNotice && (
                <div className="space-y-2">
                  <Label>Custom Notice Message (optional)</Label>
                  <Textarea value={noticeMessage} onChange={(e) => setNoticeMessage(e.target.value)} placeholder="e.g., Orders placed after Dec 20 may not arrive before Christmas" rows={2} />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : editingHoliday ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </div>
  );
}
