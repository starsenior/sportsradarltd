import { createContext, useContext, useState, useEffect, ReactNode } from "react";

// Purchase item in cart
export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  category: string;
  freeShipping?: boolean;
}

// Rental item in cart
export interface RentalCartItem {
  id: string; // Unique ID for this rental item (productId + timestamp)
  productId: number;
  productProductId: string; // The SKU/product ID string
  rentalProductId: number;
  name: string;
  image?: string;
  rentalType: 'daily' | 'weekly';
  startDate: string;
  rentalDays: number;
  endDate: string;
  dailyRate: number;
  weeklyRate: number;
  deposit: number;
  subtotal: number; // Rental cost (not including deposit)
  purchasePrice: number;
  accessories: RentalAccessory[];
}

export interface RentalAccessory {
  bundleId: number;
  accessoryProductId: number;
  accessoryName: string;
  accessoryImage: string;
  dailyRate: number;
  weeklyRate: number;
  subtotal: number;
}

interface CartContextType {
  // Purchase items
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (productId: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
  
  // Rental items
  rentalItems: RentalCartItem[];
  addRentalItem: (item: Omit<RentalCartItem, "id">) => string; // Returns the generated ID
  removeRentalItem: (id: string) => void;
  updateRentalItem: (id: string, updates: Partial<RentalCartItem>) => void;
  clearRentalItems: () => void;
  
  // Combined totals
  totalRentalItems: number;
  totalRentalSubtotal: number; // Just rental fees
  totalRentalDeposit: number; // Total deposits
  totalRentalGrandTotal: number; // Rental fees + deposits
  
  // Grand totals (purchases + rentals)
  combinedItemCount: number;
  hasRentals: boolean;
  hasPurchases: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  // Purchase items state
  const [items, setItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem("cart");
    return saved ? JSON.parse(saved) : [];
  });

  // Rental items state
  const [rentalItems, setRentalItems] = useState<RentalCartItem[]>(() => {
    const saved = localStorage.getItem("rentalCart");
    return saved ? JSON.parse(saved) : [];
  });

  // Persist purchase items
  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(items));
  }, [items]);

  // Persist rental items
  useEffect(() => {
    localStorage.setItem("rentalCart", JSON.stringify(rentalItems));
  }, [rentalItems]);

  // Purchase item functions
  const addItem = (item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === item.productId
            ? { ...i, quantity: i.quantity + (item.quantity || 1) }
            : i
        );
      }
      return [...prev, { ...item, quantity: item.quantity || 1 }];
    });
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const updateQuantity = (productId: number, quantity: number) => {
    if (quantity <= 0) {
      removeItem(productId);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  // Rental item functions
  const addRentalItem = (item: Omit<RentalCartItem, "id">): string => {
    const id = `rental-${item.productId}-${Date.now()}`;
    setRentalItems((prev) => [...prev, { ...item, id }]);
    return id;
  };

  const removeRentalItem = (id: string) => {
    setRentalItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateRentalItem = (id: string, updates: Partial<RentalCartItem>) => {
    setRentalItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...updates } : i))
    );
  };

  const clearRentalItems = () => {
    setRentalItems([]);
  };

  // Calculate purchase totals
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Calculate rental totals
  const totalRentalItems = rentalItems.length;
  const totalRentalSubtotal = rentalItems.reduce((sum, item) => {
    const accessoriesSubtotal = item.accessories.reduce((acc, a) => acc + a.subtotal, 0);
    return sum + item.subtotal + accessoriesSubtotal;
  }, 0);
  const totalRentalDeposit = rentalItems.reduce((sum, item) => sum + item.deposit, 0);
  const totalRentalGrandTotal = totalRentalSubtotal + totalRentalDeposit;

  // Combined totals
  const combinedItemCount = totalItems + totalRentalItems;
  const hasRentals = rentalItems.length > 0;
  const hasPurchases = items.length > 0;

  return (
    <CartContext.Provider
      value={{
        // Purchase items
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
        
        // Rental items
        rentalItems,
        addRentalItem,
        removeRentalItem,
        updateRentalItem,
        clearRentalItems,
        
        // Rental totals
        totalRentalItems,
        totalRentalSubtotal,
        totalRentalDeposit,
        totalRentalGrandTotal,
        
        // Combined
        combinedItemCount,
        hasRentals,
        hasPurchases,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
