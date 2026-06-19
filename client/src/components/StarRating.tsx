import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: number;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
}

export default function StarRating({
  rating,
  maxRating = 5,
  size = 20,
  interactive = false,
  onRatingChange,
}: StarRatingProps) {
  const handleClick = (value: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(value);
    }
  };

  return (
    <div className="flex gap-0.5">
      {Array.from({ length: maxRating }, (_, i) => i + 1).map((value) => (
        <Star
          key={value}
          size={size}
          className={`${
            value <= rating
              ? "fill-yellow-400 text-yellow-400"
              : "fill-none text-gray-300"
          } ${interactive ? "cursor-pointer hover:scale-110 transition" : ""}`}
          onClick={() => handleClick(value)}
        />
      ))}
    </div>
  );
}
