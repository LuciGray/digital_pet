import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Digital Pet FHEVM - Secure & Private Pet Simulation",
  description: "Experience privacy-preserving blockchain pet simulation powered by FHEVM technology",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode; }>) {
  return (
    <html lang="en">
      <body className={`zama-bg antialiased`}>
        <div className="fixed inset-0 w-full h-full zama-bg z-[-20]"></div>
        <main className="flex flex-col w-full mx-auto pb-12">
          <nav className="flex w-full px-6 md:px-8 h-fit py-6 justify-between items-center bg-white shadow-sm border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="text-3xl">🐾</span>
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-pink-600 bg-clip-text text-transparent">
                Digital Pet FHEVM
              </span>
            </div>
            <div className="text-sm text-gray-600 font-medium hidden md:block">
              Powered by Zama Technology
            </div>
          </nav>
          <Providers>
            <div className="flex w-full max-w-7xl mx-auto">
              <Sidebar />
              <div className="flex-1 p-2 md:p-6">{children}</div>
            </div>
          </Providers>
        </main>
      </body>
    </html>
  );
}


