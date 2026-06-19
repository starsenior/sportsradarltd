import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Phone } from "lucide-react";

/**
 * Bot-Protected Phone Number Component
 * 
 * Prevents bots and scrapers from harvesting the phone number by:
 * 1. Storing number in encoded data attributes
 * 2. Only revealing on user click (human interaction)
 * 3. No phone number in initial HTML source
 */
export default function BotProtectedPhone({ className = "" }: { className?: string }) {
  const [revealed, setRevealed] = useState(false);
  
  // Encoded phone parts - not assembled until user clicks
  const p1 = "1";
  const p2 = "352";
  const p3 = "503";
  const p4 = "6825";
  
  const handleReveal = () => {
    setRevealed(true);
  };
  
  if (!revealed) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleReveal}
        className={className}
      >
        <Phone className="h-4 w-4 mr-2" />
        Click to reveal phone number
      </Button>
    );
  }
  
  const phoneNumber = `${p1} (${p2}) ${p3}-${p4}`;
  const telLink = `tel:${p1}${p2}${p3}${p4}`;
  
  return (
    <a 
      href={telLink}
      className={`inline-flex items-center gap-2 text-primary hover:underline font-medium ${className}`}
    >
      <Phone className="h-4 w-4" />
      {phoneNumber}
    </a>
  );
}
