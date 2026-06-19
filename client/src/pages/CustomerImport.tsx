import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Upload, FileText, CheckCircle2, XCircle, AlertCircle } from "lucide-react";

export function CustomerImport() {
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvContent, setCsvContent] = useState<string>("");
  const [preview, setPreview] = useState<any>(null);
  const [fieldMapping, setFieldMapping] = useState({
    email: "",
    name: "",
    phone: "",
    emailMarketingOptIn: "",
  });
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [importResult, setImportResult] = useState<any>(null);

  const parseCSV = trpc.customerImport.parseCSV.useMutation();
  const importCustomers = trpc.customerImport.importCustomers.useMutation();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".csv")) {
      toast.error("Please upload a CSV file");
      return;
    }

    setCsvFile(file);
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      setCsvContent(content);

      // Parse CSV to show preview
      try {
        const result = await parseCSV.mutateAsync({ csvContent: content });
        setPreview(result);
        
        // Auto-detect common field names
        const headers = result.headers.map(h => h.toLowerCase());
        const mapping: any = {};
        
        if (headers.includes("email")) mapping.email = result.headers[headers.indexOf("email")];
        else if (headers.includes("email address")) mapping.email = result.headers[headers.indexOf("email address")];
        
        if (headers.includes("name")) mapping.name = result.headers[headers.indexOf("name")];
        else if (headers.includes("full name")) mapping.name = result.headers[headers.indexOf("full name")];
        else if (headers.includes("customer name")) mapping.name = result.headers[headers.indexOf("customer name")];
        
        if (headers.includes("phone")) mapping.phone = result.headers[headers.indexOf("phone")];
        else if (headers.includes("phone number")) mapping.phone = result.headers[headers.indexOf("phone number")];
        
        if (headers.includes("marketing opt-in")) mapping.emailMarketingOptIn = result.headers[headers.indexOf("marketing opt-in")];
        else if (headers.includes("email marketing")) mapping.emailMarketingOptIn = result.headers[headers.indexOf("email marketing")];
        
        setFieldMapping(mapping);
        
        toast.success(`CSV parsed successfully. Found ${result.totalRows} rows. Showing preview of first ${result.previewRows} rows.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Error parsing CSV");
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!csvContent) {
      toast.error("Please upload a CSV file first");
      return;
    }

    if (!fieldMapping.email || !fieldMapping.name) {
      toast.error("Please map Email and Name fields");
      return;
    }

    try {
      const result = await importCustomers.mutateAsync({
        csvContent,
        fieldMapping,
        skipDuplicates,
      });

      setImportResult(result);
      
      toast.success(`Import completed: ${result.imported} customers imported, ${result.skipped} skipped`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Import failed");
    }
  };

  const resetImport = () => {
    setCsvFile(null);
    setCsvContent("");
    setPreview(null);
    setFieldMapping({ email: "", name: "", phone: "", emailMarketingOptIn: "" });
    setImportResult(null);
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Customer Import</h1>
        <p className="text-muted-foreground mt-2">
          Upload a CSV file to import customers from your existing database
        </p>
      </div>

      {/* Step 1: Upload CSV */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Step 1: Upload CSV File</h2>
        <div className="space-y-4">
          <div>
            <Label htmlFor="csv-upload">Select CSV File</Label>
            <Input
              id="csv-upload"
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="mt-2"
            />
          </div>
          
          {csvFile && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText className="h-4 w-4" />
              <span>{csvFile.name}</span>
              {preview && (
                <span className="text-green-600">
                  ({preview.totalRows} rows found)
                </span>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Step 2: Map Fields */}
      {preview && !importResult && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Step 2: Map CSV Fields</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Match your CSV columns to the customer database fields
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="email-field">Email (Required)</Label>
              <Select value={fieldMapping.email} onValueChange={(value) => setFieldMapping({ ...fieldMapping, email: value })}>
                <SelectTrigger id="email-field">
                  <SelectValue placeholder="Select email column" />
                </SelectTrigger>
                <SelectContent>
                  {preview.headers.map((header: string) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="name-field">Name (Required)</Label>
              <Select value={fieldMapping.name} onValueChange={(value) => setFieldMapping({ ...fieldMapping, name: value })}>
                <SelectTrigger id="name-field">
                  <SelectValue placeholder="Select name column" />
                </SelectTrigger>
                <SelectContent>
                  {preview.headers.map((header: string) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="phone-field">Phone (Optional)</Label>
              <Select value={fieldMapping.phone} onValueChange={(value) => setFieldMapping({ ...fieldMapping, phone: value })}>
                <SelectTrigger id="phone-field">
                  <SelectValue placeholder="Select phone column" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None</SelectItem>
                  {preview.headers.map((header: string) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="marketing-field">Email Marketing Opt-In (Optional)</Label>
              <Select value={fieldMapping.emailMarketingOptIn} onValueChange={(value) => setFieldMapping({ ...fieldMapping, emailMarketingOptIn: value })}>
                <SelectTrigger id="marketing-field">
                  <SelectValue placeholder="Select marketing opt-in column" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">None (default: opted in)</SelectItem>
                  {preview.headers.map((header: string) => (
                    <SelectItem key={header} value={header}>
                      {header}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-6 flex items-center space-x-2">
            <Checkbox
              id="skip-duplicates"
              checked={skipDuplicates}
              onCheckedChange={(checked) => setSkipDuplicates(checked as boolean)}
            />
            <Label htmlFor="skip-duplicates" className="text-sm font-normal cursor-pointer">
              Skip duplicate emails (recommended)
            </Label>
          </div>
        </Card>
      )}

      {/* Step 3: Preview */}
      {preview && !importResult && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Step 3: Preview Data</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Preview of first {preview.previewRows} rows (out of {preview.totalRows} total)
          </p>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b">
                  {preview.headers.map((header: string) => (
                    <th key={header} className="text-left p-2 font-medium">
                      {header}
                      {header === fieldMapping.email && <span className="text-red-500 ml-1">*</span>}
                      {header === fieldMapping.name && <span className="text-red-500 ml-1">*</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.slice(0, 5).map((row: any, idx: number) => (
                  <tr key={idx} className="border-b">
                    {preview.headers.map((header: string) => (
                      <td key={header} className="p-2">
                        {row[header]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex gap-4">
            <Button
              onClick={handleImport}
              disabled={!fieldMapping.email || !fieldMapping.name || importCustomers.isPending}
              size="lg"
            >
              {importCustomers.isPending ? (
                <>
                  <Upload className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Import {preview.totalRows} Customers
                </>
              )}
            </Button>
            <Button onClick={resetImport} variant="outline" size="lg">
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {/* Import Results */}
      {importResult && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Import Results</h2>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-4 border rounded-lg">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
                <div>
                  <div className="text-2xl font-bold">{importResult.imported}</div>
                  <div className="text-sm text-muted-foreground">Imported</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-4 border rounded-lg">
                <XCircle className="h-8 w-8 text-yellow-600" />
                <div>
                  <div className="text-2xl font-bold">{importResult.skipped}</div>
                  <div className="text-sm text-muted-foreground">Skipped</div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-4 border rounded-lg">
                <FileText className="h-8 w-8 text-blue-600" />
                <div>
                  <div className="text-2xl font-bold">{importResult.total}</div>
                  <div className="text-sm text-muted-foreground">Total Rows</div>
                </div>
              </div>
            </div>

            {importResult.errors && importResult.errors.length > 0 && (
              <div className="p-4 border border-yellow-200 bg-yellow-50 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-yellow-900">Errors Encountered</h3>
                    <ul className="mt-2 space-y-1 text-sm text-yellow-800">
                      {importResult.errors.map((error: string, idx: number) => (
                        <li key={idx}>• {error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <Button onClick={resetImport} size="lg">
              Import Another File
            </Button>
          </div>
        </Card>
      )}

      {/* Instructions */}
      {!csvFile && (
        <Card className="p-6 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">CSV File Format</h3>
          <p className="text-sm text-blue-800 mb-3">
            Your CSV file should have a header row with column names, followed by customer data. Required columns:
          </p>
          <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
            <li><strong>Email</strong> - Customer email address (required)</li>
            <li><strong>Name</strong> - Customer full name (required)</li>
            <li><strong>Phone</strong> - Customer phone number (optional)</li>
            <li><strong>Email Marketing Opt-In</strong> - true/false or 1/0 (optional, defaults to true)</li>
          </ul>
          <p className="text-sm text-blue-800 mt-3">
            The import tool will automatically detect common column names and map them for you.
          </p>
        </Card>
      )}
    </div>
  );
}
