import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, FileText, ArrowLeft, GripVertical } from "lucide-react";



export default function AdminDocumentation() {
  const [docTitle, setDocTitle] = useState('');
  const [docProductModel, setDocProductModel] = useState('');
  const [docCategory, setDocCategory] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [draggedDocIndex, setDraggedDocIndex] = useState<number | null>(null);
  const [localDocuments, setLocalDocuments] = useState<any[]>([]);

  const { data: documents, isLoading: documentsLoading, refetch: refetchDocuments } = trpc.documents.getAll.useQuery();
  const createDocumentMutation = trpc.documents.create.useMutation();
  const deleteDocumentMutation = trpc.documents.delete.useMutation();
  const reorderDocumentMutation = trpc.documents.reorder.useMutation();

  useEffect(() => {
    if (documents) {
      setLocalDocuments(documents);
    }
  }, [documents]);

  const handleDocFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setDocFile(e.target.files[0]);
    }
  };

  const handleUploadDocument = async () => {
    if (!docTitle || !docCategory || !docFile) {
      toast.error('Please fill in all fields and select a file');
      return;
    }

    setUploadingDoc(true);
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const base64Data = event.target?.result as string;
        
        const timestamp = Date.now();
        const randomSuffix = Math.random().toString(36).substring(7);
        const fileExtension = docFile.name.split('.').pop();
        const fileKey = `documents/${timestamp}-${randomSuffix}.${fileExtension}`;
        
        await createDocumentMutation.mutateAsync({
          title: docTitle,
          productModel: docProductModel || null,
          category: docCategory,
          fileKey: fileKey,
          fileData: base64Data,
        });

        toast.success('Document uploaded successfully');
        setDocTitle('');
        setDocProductModel('');
        setDocCategory('');
        setDocFile(null);
        refetchDocuments();
      } catch (error: any) {
        toast.error(error.message || 'Failed to upload document');
      } finally {
        setUploadingDoc(false);
      }
    };
    
    reader.readAsDataURL(docFile);
  };

  const handleMoveDocumentUp = async (docId: number, currentOrder: number) => {
    try {
      await reorderDocumentMutation.mutateAsync({ id: docId, displayOrder: currentOrder - 1 });
      refetchDocuments();
      toast.success('Document moved up');
    } catch (error: any) {
      toast.error('Failed to reorder document');
    }
  };

  const handleMoveDocumentDown = async (docId: number, currentOrder: number) => {
    try {
      await reorderDocumentMutation.mutateAsync({ id: docId, displayOrder: currentOrder + 1 });
      refetchDocuments();
      toast.success('Document moved down');
    } catch (error: any) {
      toast.error('Failed to reorder document');
    }
  };

  const handleDeleteDocument = async (docId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await deleteDocumentMutation.mutateAsync({ id: docId });
      toast.success('Document deleted successfully');
      refetchDocuments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete document');
    }
  };

  const handleDocDragStart = (index: number) => {
    setDraggedDocIndex(index);
  };

  const handleDocDragEnd = () => {
    setDraggedDocIndex(null);
  };

  const handleDocDragOver = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedDocIndex === null || draggedDocIndex === targetIndex) return;

    const docs = documents || [];
    const newDocs = [...docs];
    const draggedDoc = newDocs[draggedDocIndex];
    
    newDocs.splice(draggedDocIndex, 1);
    newDocs.splice(targetIndex, 0, draggedDoc);
    
    setDraggedDocIndex(targetIndex);
    setLocalDocuments(newDocs);

    try {
      await reorderDocumentMutation.mutateAsync({ 
        id: draggedDoc.id, 
        displayOrder: targetIndex 
      });
    } catch (error: any) {
      toast.error('Failed to reorder document');
      refetchDocuments();
    }
  };

  if (documentsLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />
      
      {/* Narrow Hero Header */}
      <section className="bg-gradient-to-br from-blue-900 to-blue-700 text-white py-3">
        <div className="container">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" className="border-white text-white hover:bg-blue-800" onClick={() => window.history.back()}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">Documentation Management</h1>
              <p className="text-sm text-blue-100">Upload and manage product documentation, user manuals, and application notes</p>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Documentation Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Upload New Document Form */}
                <div className="border rounded-lg p-4 space-y-4">
                  <h3 className="font-semibold">Upload New Document</h3>
                  <div className="grid gap-4">
                    <div>
                      <label className="text-sm font-medium">Document Title</label>
                      <input
                        type="text"
                        placeholder="e.g., SR4000 User Manual"
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Product Name/Model (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g., SR4000, SR3600, or leave blank for general docs"
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        value={docProductModel}
                        onChange={(e) => setDocProductModel(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Specify the product this document relates to (for instruction manuals)
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Category</label>
                      <select
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        value={docCategory === 'custom' ? 'custom' : docCategory}
                        onChange={(e) => {
                          if (e.target.value === 'custom') {
                            setDocCategory('custom');
                          } else {
                            setDocCategory(e.target.value);
                          }
                        }}
                      >
                        <option value="">Select category...</option>
                        <option value="Product Manuals">Product Manuals</option>
                        <option value="Application Notes">Application Notes</option>
                        <option value="custom">+ Add New Category</option>
                      </select>
                      {docCategory === 'custom' && (
                        <input
                          type="text"
                          placeholder="Enter custom category name"
                          className="w-full mt-2 px-3 py-2 border rounded-md"
                          onChange={(e) => setDocCategory(e.target.value)}
                        />
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium">PDF File</label>
                      <input
                        type="file"
                        accept=".pdf"
                        className="w-full mt-1"
                        onChange={handleDocFileChange}
                      />
                    </div>
                    <Button onClick={handleUploadDocument} disabled={uploadingDoc}>
                      {uploadingDoc ? "Uploading..." : "Upload Document"}
                    </Button>
                  </div>
                </div>

                {/* Existing Documents List */}
                <div>
                  <h3 className="font-semibold mb-3">Existing Documents</h3>
                  {documentsLoading ? (
                    <p className="text-sm text-muted-foreground">Loading...</p>
                  ) : localDocuments && localDocuments.length > 0 ? (
                    <div className="border rounded-lg divide-y">
                      {localDocuments.map((doc: any, index: number) => (
                        <div 
                          key={doc.id} 
                          className={`p-3 flex items-center justify-between transition-all cursor-move hover:bg-muted/50 ${
                            draggedDocIndex === index ? 'opacity-50 scale-95' : ''
                          }`}
                          draggable
                          onDragStart={() => handleDocDragStart(index)}
                          onDragEnd={handleDocDragEnd}
                          onDragOver={(e) => handleDocDragOver(e, index)}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <GripVertical className="h-5 w-5 text-muted-foreground" />
                            <div className="flex flex-col gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => handleMoveDocumentUp(doc.id, doc.displayOrder)}
                                disabled={index === 0}
                              >
                                ↑
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => handleMoveDocumentDown(doc.id, doc.displayOrder)}
                                disabled={index === localDocuments.length - 1}
                              >
                                ↓
                              </Button>
                            </div>
                            <div>
                              <div className="font-medium">{doc.title}</div>
                              <div className="text-sm text-muted-foreground">
                                {doc.productModel && <span className="font-semibold text-blue-600">{doc.productModel} • </span>}
                                {doc.category} • Order: {doc.displayOrder}
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteDocument(doc.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
