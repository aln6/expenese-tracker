import React from 'react';
import {
  Car,
  Coffee,
  Film,
  HeartPulse,
  Home,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react';

const ICON_MAP = {
  Food: Utensils,
  Transport: Car,
  Bills: ReceiptText,
  Shopping: ShoppingBag,
  Other: Sparkles,
  Health: HeartPulse,
  Coffee: Coffee,
  Groceries: ShoppingCart,
  Rent: Home,
  Entertainment: Film,
};

export default function CategoryIcon({ category, className = 'w-5 h-5', strokeWidth = 1.9 }) {
  const IconComponent = ICON_MAP[String(category || 'Other')] || Tag;
  return <IconComponent className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
