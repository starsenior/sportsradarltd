import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

interface Field {
  key: string;
  label: string;
  type?: "text" | "password";
  placeholder?: string;
}

interface EditApiSectionProps {
  section: "smtp" | "veeqo" | "ups" | "usps" | "square" | "cloudflare" | "analytics";
  title: string;
  fields: Field[];
}

export default function EditApiSection({ section, title, fields }: EditApiSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  
  // envConfig router not implemented yet
  const { data: config, refetch } = { data: null, refetch: async () => {} } as any;
  const updateMutation = { mutate: () => {}, isPending: false } as any;
  // const { data: config, refetch } = trpc.envConfig.getAll.useQuery();
  // const updateMutation = trpc.envConfig.update.useMutation({
  //   onSuccess: () => {
  //     toast.success(`${title} updated successfully`);
  //     refetch();
  //     setDialogOpen(false);
  //   },
  //   onError: (error: any) => {
  //     toast.error(`Failed to update: ${error.message}`);
  //   },
  // });

  const handleOpen = () => {
    // Pre-fill current values
    if (config && config[section]) {
      setValues(config[section] as Record<string, string>);
    }
    setDialogOpen(true);
  };

  const handleSave = () => {
    updateMutation.mutate({
      section,
      values,
    });
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={handleOpen}
        className="ml-auto"
      >
        <Pencil className="h-4 w-4 mr-2" />
        Edit
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit {title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {fields.map((field) => (
              <div key={field.key}>
                <Label htmlFor={`edit-${field.key}`}>{field.label}</Label>
                <Input
                  id={`edit-${field.key}`}
                  type={field.type || "text"}
                  value={values[field.key] || ""}
                  onChange={(e) =>
                    setValues({ ...values, [field.key]: e.target.value })
                  }
                  placeholder={field.placeholder}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
