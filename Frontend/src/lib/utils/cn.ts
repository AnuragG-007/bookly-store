import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges class names with clsx (conditional classes) then resolves
 * conflicting Tailwind utility classes with tailwind-merge, so the last
 * conflicting class wins instead of both being applied.
 *
 * cn("px-2 py-1", condition && "px-4") -> "py-1 px-4"
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
