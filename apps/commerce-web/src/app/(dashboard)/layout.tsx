"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import { getDoc, doc } from "firebase/firestore";
import { Sidebar } from "@/components/Sidebar";
import { Menu, X, Bell, Settings, User, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function CommerceLayout({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (currentUser) {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists() && userDoc.data().role === "commerce") {
            setLoading(false);
            return;
          }
        }
        await signOut(auth);
        router.push("/login");
      } catch (error) {
        console.error("Auth sync error (Commerce):", error);
        if (!currentUser) {
          router.push("/login");
        }
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#050505]">
         <motion.div 
           animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
           transition={{ duration: 2, repeat: Infinity }}
           className="h-16 w-16 rounded-full border-2 border-gold-500 shadow-gold-glow flex items-center justify-center relative overflow-hidden"
         >
           <div className="absolute inset-0 bg-gold-500/10 animate-pulse"></div>
           <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold-500 border-t-transparent shadow-gold-glow-strong"></div>
         </motion.div>
      </div>
    );
  }

  const topNavItems = [
    { label: "ANALYTICS", href: "/analytics" },
    { label: "REPORTS", href: "/history", active: pathname === "/history" },
    { label: "INVENTORY", href: "/menu" },
  ];

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden relative selection:bg-gold-500/30 font-sans">
      
      {/* Desktop Sidebar */}
      <div className="hidden lg:block w-[320px] h-full border-r border-white/5 shadow-2xl relative z-30">
        <Sidebar onSignOut={() => { signOut(auth); router.push("/login"); }} />
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-[100] flex">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="absolute inset-0 bg-black/95 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 350, damping: 35 }}
              className="relative w-80 max-w-[85vw] h-full shadow-2xl border-r border-white/10"
            >
              <Sidebar 
                onSignOut={() => { signOut(auth); router.push("/login"); }} 
                onItemClick={() => setIsSidebarOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#050505] relative overflow-hidden">
        
        {/* Top Navbar - As seen in Image */}
        <header className="h-24 bg-[#0A0A0A]/40 backdrop-blur-2xl border-b border-white/5 px-8 lg:px-12 flex items-center justify-between relative z-20">
            {/* Left: Branding & Mobile Toggle */}
            <div className="flex items-center gap-6">
                <button 
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden p-3 bg-white/5 hover:bg-gold-500/10 text-white/50 hover:text-gold-500 rounded-xl transition-all"
                >
                    <Menu size={22} />
                </button>
                <div className="lg:hidden">
                    <h1 className="text-xl font-black tracking-[0.3em] text-white">AURYX</h1>
                </div>
                
                {/* Desktop Top Links */}
                <nav className="hidden lg:flex items-center gap-12 ml-4">
                    {topNavItems.map((item) => (
                        <Link 
                            key={item.label} 
                            href={item.href}
                            className={cn(
                                "text-[12px] font-black tracking-[0.2em] transition-all hover:text-gold-500",
                                item.active ? "text-gold-500 relative py-2" : "text-white/40"
                            )}
                        >
                            {item.label}
                            {item.active && (
                                <motion.div 
                                    layoutId="top-nav-active"
                                    className="absolute -bottom-6 left-0 right-0 h-0.5 bg-gold-500 shadow-gold-glow"
                                />
                            )}
                        </Link>
                    ))}
                </nav>
            </div>

            {/* Right: Actions & User */}
            <div className="flex items-center gap-8">
                <div className="hidden sm:flex items-center gap-6">
                    <button className="p-2 text-white/30 hover:text-gold-500 transition-colors relative">
                        <Bell size={20} />
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-gold-500 rounded-full shadow-gold-glow"></span>
                    </button>
                    <button className="p-2 text-white/30 hover:text-gold-500 transition-colors">
                        <Settings size={20} />
                    </button>
                </div>
                
                <div className="flex items-center gap-4 pl-6 border-l border-white/5">
                    <div className="flex flex-col items-end hidden sm:block">
                        <span className="text-[10px] font-black text-white/80 tracking-widest uppercase">Commerce Admin</span>
                        <span className="text-[8px] font-black text-gold-500/60 tracking-[0.3em] uppercase">Verified Account</span>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 flex items-center justify-center overflow-hidden soft-glow-button group cursor-pointer">
                        <img 
                          src={`https://ui-avatars.com/api/?name=${auth.currentUser?.email || 'A'}&background=c5a059&color=000&bold=true`} 
                          alt="User" 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                    </div>
                </div>
            </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto scrollbar-premium relative">
          <div className="p-6 lg:p-12 animate-in fade-in slide-in-from-bottom-6 duration-1000">
            {children}
          </div>
          
          {/* Background Decorations */}
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gold-500/5 blur-[150px] pointer-events-none -z-10" />
        </main>
      </div>
    </div>
  );
}
