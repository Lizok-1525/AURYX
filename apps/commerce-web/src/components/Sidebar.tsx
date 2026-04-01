"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  PlusCircle, 
  History, 
  Settings, 
  LogOut, 
  Headset, 
  X, 
  Package,
  Zap,
  Activity,
  ShieldCheck,
  Disc,
  BarChart3,
  Globe,
  Database
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface SidebarProps {
  onSignOut: () => void;
  onItemClick?: () => void;
  className?: string;
}

export function Sidebar({ onSignOut, onItemClick, className }: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard },
    { label: "Operations", href: "/new-order", icon: Zap },
    { label: "Strategic Planning", href: "/history", icon: BarChart3 },
    { label: "Market Data", href: "/menu", icon: Globe },
    { label: "Security", href: "/settings", icon: ShieldCheck },
  ];

  return (
    <div className={cn("flex h-full w-full flex-col bg-[#050505] border-r border-white/5 backdrop-blur-3xl relative overflow-hidden", className)}>
      {/* Ambient background glow */}
      <div className="absolute top-0 left-0 w-full h-96 bg-gold-500/10 blur-[150px] pointer-events-none opacity-40 animate-pulse" />
      
      {/* Brand Header - Enterprise Command Style */}
      <div className="flex h-32 items-center justify-between px-10 relative z-20">
        <div className="flex flex-col">
             <h1 className="text-2xl font-black tracking-[0.4em] text-white leading-none mb-2">
               AURYX
             </h1>
             <span className="text-[8px] font-black text-gold-500/60 tracking-[0.4em] uppercase opacity-90">
                ENTERPRISE <span className="text-white/30">COMMAND</span>
             </span>
        </div>
        <button onClick={onItemClick} className="lg:hidden p-3 rounded-xl bg-white/5 text-white/50 hover:text-white transition-colors">
          <X size={20} />
        </button>
      </div>
      
      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-8 scrollbar-premium relative z-20">
        <nav className="px-6 space-y-4">
            {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                <Link
                    key={item.href}
                    href={item.href}
                    onClick={onItemClick}
                     className={cn(
                     "group relative flex items-center px-8 py-5 text-[10px] font-black uppercase tracking-[0.3em] rounded-2xl transition-all duration-500 overflow-hidden",
                     isActive 
                         ? "text-gold-500" 
                         : "text-white/40 hover:text-white"
                     )}
                >
                    {/* Active Accent - Left line from image */}
                    {isActive && (
                        <motion.div 
                            layoutId="sidebar-active-line"
                            className="absolute left-0 top-3 bottom-3 w-1 bg-gold-500 rounded-r-full shadow-gold-glow"
                        />
                    )}

                    <Icon className={cn(
                    "mr-6 h-5 w-5 flex-shrink-0 transition-all duration-500 group-hover:scale-110",
                    isActive ? "text-gold-500 drop-shadow-[0_0_10px_rgba(255,191,0,0.5)]" : "text-white/10 group-hover:text-gold-500/50"
                    )} />
                    
                    <span className="relative z-10">{item.label}</span>
                </Link>
                );
            })}
        </nav>

        {/* Tactical Info Section */}
        <div className="px-10 mt-16 space-y-8">
             <div className="space-y-4">
                <p className="text-[7px] font-black text-white/10 uppercase tracking-[0.5em] px-2 mb-6">Tactical Status</p>
                
                <div className="flex items-center gap-4 px-4 py-3 bg-white/[0.02] rounded-xl border border-white/5">
                    <Database size={14} className="text-gold-500/40" />
                    <div className="flex flex-col">
                        <span className="text-[8px] font-black text-white/50 uppercase tracking-widest">Core Database</span>
                        <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Synchronized</span>
                    </div>
                </div>

                <div className="flex items-center gap-4 px-4 py-3 bg-white/[0.02] rounded-xl border border-white/5">
                    <Activity size={14} className="text-emerald-500/40" />
                    <div className="flex flex-col">
                        <span className="text-[8px] font-black text-white/50 uppercase tracking-widest">Global Node</span>
                        <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">Load 4.2%</span>
                    </div>
                </div>
             </div>
        </div>
      </div>

      {/* Primary Action Button - New initiative (from image) */}
      <div className="px-8 mb-8 relative z-20">
          <Link 
            href="/new-order"
            className="flex items-center justify-center gap-3 w-full py-5 bg-gold-500 rounded-xl text-black font-black text-[10px] uppercase tracking-[0.2em] shadow-gold-glow hover:bg-gold-400 transition-all active:scale-95"
          >
             <PlusCircle size={16} />+ New Initiative
          </Link>
      </div>

      {/* Footer / Logout */}
      <div className="px-6 py-8 border-t border-white/5 bg-black/40 relative z-20">
        <div className="flex flex-col gap-4">
            <Link 
                href="/support"
                className="flex items-center gap-4 px-8 py-2 text-[10px] font-black text-white/30 hover:text-white transition-all uppercase tracking-widest group"
            >
                <Headset size={18} className="group-hover:text-gold-500 transition-colors" />
                Support
            </Link>
            <button
                onClick={onSignOut}
                className="flex items-center gap-4 px-8 py-2 text-[10px] font-black text-white/30 hover:text-rose-500 transition-all uppercase tracking-widest group"
            >
                <LogOut size={18} className="group-hover:text-rose-500 transition-colors" />
                Sign Out
            </button>
        </div>
      </div>
    </div>
  );
}
