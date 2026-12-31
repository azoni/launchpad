import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// our own text sizes (globals.css), so that "text-title text-white" keeps both
const twMerge = extendTailwindMerge({ extend: { theme: { text: ["hero", "title", "head", "sub"] } } });

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
