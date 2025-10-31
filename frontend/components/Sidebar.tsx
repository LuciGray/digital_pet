"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Sidebar() {
  const pathname = usePathname();

  const navItem = (href: string, label: string, emoji: string) => {
    const active = pathname === href;
    return (
      <Link
        href={href}
        className={
          "flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-all " +
          (active
            ? "bg-gradient-to-r from-blue-500 to-pink-500 text-white shadow-md"
            : "text-gray-700 hover:bg-blue-50")
        }
      >
        <span className="text-xl">{emoji}</span>
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <aside className="w-full md:w-64 flex-shrink-0 p-4 md:p-6 border-r border-gray-100 bg-white">
      <div className="space-y-2">
        {navItem("/pet", "Pet Info", "📘")}
        {navItem("/mint", "Mint Pet", "🎨")}
      </div>
    </aside>
  );
}


