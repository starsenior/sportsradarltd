import { useRef, useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eraser, Check, PenTool, Type } from 'lucide-react';

interface SignatureCanvasProps {
  onSignatureChange: (data: { type: 'drawn' | 'typed'; data: string } | null) => void;
  customerName: string;
}

export default function SignatureCanvas({ onSignatureChange, customerName }: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [typedName, setTypedName] = useState('');
  const [signatureType, setSignatureType] = useState<'draw' | 'type'>('draw');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set up canvas
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw signature line
    ctx.beginPath();
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    ctx.moveTo(20, canvas.height - 30);
    ctx.lineTo(canvas.width - 20, canvas.height - 30);
    ctx.stroke();

    // Reset stroke style
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
  }, []);

  const getCoordinates = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ('touches' in e) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    if (isDrawing && hasDrawn) {
      const canvas = canvasRef.current;
      if (canvas) {
        const dataUrl = canvas.toDataURL('image/png');
        onSignatureChange({ type: 'drawn', data: dataUrl });
      }
    }
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Redraw signature line
    ctx.beginPath();
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    ctx.moveTo(20, canvas.height - 30);
    ctx.lineTo(canvas.width - 20, canvas.height - 30);
    ctx.stroke();

    // Reset stroke style
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;

    setHasDrawn(false);
    onSignatureChange(null);
  };

  const handleTypedNameChange = (value: string) => {
    setTypedName(value);
    if (value.trim()) {
      onSignatureChange({ type: 'typed', data: value.trim() });
    } else {
      onSignatureChange(null);
    }
  };

  const handleTabChange = (value: string) => {
    setSignatureType(value as 'draw' | 'type');
    onSignatureChange(null);
    if (value === 'draw') {
      clearCanvas();
      setTypedName('');
    } else {
      setTypedName('');
    }
  };

  return (
    <div className="space-y-4">
      <Tabs value={signatureType} onValueChange={handleTabChange}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="draw" className="flex items-center gap-2">
            <PenTool className="h-4 w-4" />
            Draw Signature
          </TabsTrigger>
          <TabsTrigger value="type" className="flex items-center gap-2">
            <Type className="h-4 w-4" />
            Type Name
          </TabsTrigger>
        </TabsList>

        <TabsContent value="draw" className="mt-4">
          <div className="border rounded-lg p-4 bg-white">
            <Label className="text-sm text-muted-foreground mb-2 block">
              Sign in the box below using your mouse or finger
            </Label>
            <div className="relative">
              <canvas
                ref={canvasRef}
                width={500}
                height={200}
                className="w-full border rounded cursor-crosshair touch-none"
                style={{ maxWidth: '500px', height: 'auto', aspectRatio: '500/200' }}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              <p className="absolute bottom-8 left-6 text-xs text-muted-foreground pointer-events-none">
                Sign above the line
              </p>
            </div>
            <div className="flex justify-between items-center mt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearCanvas}
                className="flex items-center gap-2"
              >
                <Eraser className="h-4 w-4" />
                Clear
              </Button>
              {hasDrawn && (
                <span className="text-sm text-green-600 flex items-center gap-1">
                  <Check className="h-4 w-4" />
                  Signature captured
                </span>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="type" className="mt-4">
          <div className="border rounded-lg p-4 bg-white">
            <Label htmlFor="typed-signature" className="text-sm text-muted-foreground mb-2 block">
              Type your full legal name as it appears on your ID
            </Label>
            <Input
              id="typed-signature"
              type="text"
              placeholder={customerName || "Enter your full name"}
              value={typedName}
              onChange={(e) => handleTypedNameChange(e.target.value)}
              className="text-xl font-signature"
              style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive" }}
            />
            {typedName && (
              <div className="mt-4 p-4 border rounded bg-gray-50">
                <p className="text-xs text-muted-foreground mb-2">Signature Preview:</p>
                <p 
                  className="text-3xl text-black"
                  style={{ fontFamily: "'Brush Script MT', 'Segoe Script', cursive" }}
                >
                  {typedName}
                </p>
              </div>
            )}
            {typedName && (
              <span className="text-sm text-green-600 flex items-center gap-1 mt-3">
                <Check className="h-4 w-4" />
                Signature captured
              </span>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        By signing above, you acknowledge that this electronic signature is legally binding and 
        equivalent to your handwritten signature. Your IP address and timestamp will be recorded 
        for verification purposes.
      </p>
    </div>
  );
}
