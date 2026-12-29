import React from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Ellipsis,
  History,
  House,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Sun,
  Undo2,
  User,
  X,
} from 'lucide-react';

const ICONS = {
  add: Plus,
  arrow_back: ArrowLeft,
  bar_chart: ChartColumn,
  calendar_today: CalendarDays,
  check_circle: CircleCheck,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  close: X,
  dark_mode: Moon,
  edit: Pencil,
  history: History,
  home: House,
  light_mode: Sun,
  logout: LogOut,
  more_horiz: Ellipsis,
  person: User,
  undo: Undo2,
};

/** Decorative icon, drawn by the app itself. Its size follows the font size, e.g. `text-[20px]`. */
export default function Icon({ name, className = '', strokeWidth = 2.25 }) {
  const Svg = ICONS[name];
  return (
    <Svg
      width="1em"
      height="1em"
      strokeWidth={strokeWidth}
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
    />
  );
}
