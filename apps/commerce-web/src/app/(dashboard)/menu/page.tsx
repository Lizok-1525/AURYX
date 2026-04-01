"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Loader2, Package, ChevronRight, Filter, Info, Eye, EyeOff, LayoutGrid, List } from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function MenuPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("TODOS");
  const [viewMode, setViewMode] = useState<"compact" | "grid">("compact");

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "products"), 
      where("commerceId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      data.sort((a: any, b: any) => a.name.localeCompare(b.name));
      setProducts(data);
      setLoading(false);
    }, (err) => {
      console.error("Products sync error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const toggleProductAvailability = async (productId: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, "products", productId), {
        isAvailable: !currentStatus
      });
    } catch (error) {
      console.error("Error toggling product status:", error);
    }
  };

  const categories = ["TODOS", ...Array.from(new Set(products.map(p => (p.category || "GENERAL").toUpperCase())))];

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         p.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === "TODOS" || (p.category || "GENERAL").toUpperCase() === activeCategory;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center bg-illumination">
        <div className="relative">
          <Loader2 className="animate-spin h-14 w-14 text-brand-gold mb-6" />
          <div className="absolute inset-0 blur-2xl bg-brand-gold/20 animate-pulse outline-none"></div>
        </div>
        <p className="text-xl font-black gold-gradient-text tracking-[0.2em] animate-pulse uppercase">Sincronizando Inventario...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 max-w-[1800px] mx-auto animate-in fade-in duration-700 bg-illumination px-4 md:px-8">
      {/* Header Section - Modernized based on mockup */}
      <div className="flex flex-col gap-6 pt-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center bg-white/[0.03] border border-white/10 rounded-lg">
                <Package size={16} className="text-brand-gold shadow-gold-glow-sm" />
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white tracking-widest uppercase flex items-center">
                CATÁLOGO <span className="ml-3 gold-gradient-text gold-glow-text">CORPORATIVO</span>
              </h1>
            </div>
            <p className="text-[10px] md:text-[11px] font-bold text-white/40 uppercase tracking-[0.4em] pl-11">
              CONTROL EDITORIAL Y DISPONIBILIDAD DE INVENTARIO.
            </p>
          </div>

          {/* Minimalist Search Bar from Mockup */}
          <div className="relative group max-w-md w-full soft-glow-button rounded-full overflow-hidden">
            <input 
              type="text" 
              placeholder="BUSCAR PRODUCTO..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-black/40 border border-white/10 rounded-full py-3.5 pl-6 pr-14 text-white text-[10px] font-black uppercase tracking-widest focus:border-brand-gold/50 focus:bg-white/[0.05] outline-none transition-all placeholder:text-white/20"
            />
            <Search className="absolute right-6 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-brand-gold transition-colors" size={16} />
          </div>
        </div>

        {/* Global Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-white/5">
           <div className="flex items-center gap-2">
              <span className="text-[9px] font-black text-white/30 uppercase tracking-[0.3em] mr-2">Vista:</span>
              <button 
                onClick={() => setViewMode("compact")}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === "compact" ? "bg-brand-gold/20 text-brand-gold border border-brand-gold/30" : "text-white/30 hover:text-white"
                )}
              >
                <List size={16} />
              </button>
              <button 
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === "grid" ? "bg-brand-gold/20 text-brand-gold border border-brand-gold/30" : "text-white/30 hover:text-white"
                )}
              >
                <LayoutGrid size={16} />
              </button>
           </div>

           <button className="px-6 py-2.5 bg-brand-gold/10 border border-brand-gold/30 text-brand-gold rounded-full flex items-center gap-2 hover:bg-brand-gold hover:text-black transition-all active:scale-95 group soft-glow-button">
              <Plus size={16} className="stroke-[3px]" />
              <span className="text-[9px] font-black uppercase tracking-widest">NUEVO PRODUCTO</span>
           </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Compact Category Navigation */}
        <div className="lg:w-64 flex-shrink-0">
           <div className="bg-black/40 border border-white/10 rounded-3xl p-5 sticky top-8 glass-gold-premium overflow-hidden soft-glow-card">
              <div className="absolute inset-0 halo-white pointer-events-none opacity-5"></div>
              <div className="flex items-center gap-3 mb-6 px-1">
                 <Filter size={12} className="text-brand-gold" />
                 <h2 className="text-[9px] font-black text-white/40 uppercase tracking-[0.4em]">SECCIONES</h2>
              </div>
              
              <div className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 no-scrollbar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={cn(
                      "group flex items-center justify-between px-4 py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap lg:whitespace-normal flex-shrink-0 lg:flex-shrink-1 soft-glow-button",
                      activeCategory === cat 
                        ? "bg-brand-gold text-black shadow-gold-glow-sm"
                        : "text-white/40 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10"
                    )}
                  >
                    <span>{cat}</span>
                    <ChevronRight size={12} className={cn("hidden lg:block transition-transform", activeCategory === cat ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0 group-hover:translate-x-0 group-hover:opacity-30")} />
                  </button>
                ))}
              </div>
           </div>
        </div>

        {/* Product Roster - High Density Premium Cards */}
        <div className="flex-1">
          {filteredProducts.length === 0 ? (
            <div className="bg-black/40 border border-white/5 rounded-[3rem] py-32 flex flex-col items-center justify-center text-center px-6 glass-gold-premium relative overflow-hidden">
               <div className="absolute inset-0 halo-gold pointer-events-none opacity-10"></div>
               <div className="w-16 h-16 bg-brand-gold/10 rounded-3xl flex items-center justify-center mb-6 border border-brand-gold/20">
                  <Package className="w-6 h-6 text-brand-gold" />
               </div>
               <h3 className="text-lg font-black text-white mb-2 uppercase tracking-widest">SIN PRODUCTOS</h3>
               <p className="text-white/40 text-[9px] font-bold uppercase tracking-[0.2em] max-w-xs leading-relaxed">
                 NO SE ENCONTRARON REGISTROS EN ESTA CATEGORÍA.
               </p>
            </div>
          ) : (
            <div className={cn(
              "grid gap-4 transition-all duration-500",
              viewMode === "compact" 
                ? "grid-cols-1 md:grid-cols-2 2xl:grid-cols-3" 
                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5"
            )}>
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product, idx) => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, delay: idx * 0.02 }}
                    key={product.id} 
                    className={cn(
                      "group relative flex flex-col bg-black/80 rounded-3xl border border-white/10 overflow-hidden transition-all duration-500 hover:border-brand-gold/50 shadow-2xl soft-glow-card",
                      !product.isAvailable && "opacity-60 saturate-50 grayscale-[0.5]",
                      viewMode === "compact" ? "min-h-[160px]" : "aspect-[4/5]"
                    )}
                  >
                    {/* Glow Halo Effect */}
                    <div className="absolute inset-0 bg-gradient-to-br from-brand-gold/0 via-brand-gold/[0.02] to-brand-gold/0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    
                    {viewMode === "compact" ? (
                      /* COMPACT VIEW - AS REQUESTED IN IMAGE */
                      <div className="p-6 flex flex-col h-full justify-between">
                        <div className="flex justify-between items-start gap-4">
                           <div className="space-y-1">
                              <h3 className="text-[13px] font-black text-white uppercase tracking-wider group-hover:text-brand-gold transition-colors leading-tight">
                                {product.name}
                              </h3>
                              <p className="text-[9px] font-bold text-white/30 uppercase tracking-[0.2em] line-clamp-1">
                                {product.description || product.category || "GENERAL"}
                              </p>
                           </div>
                           <div className="text-right">
                              <span className="text-[13px] font-black gold-gradient-text gold-glow-text">
                                ${product.price?.toFixed(2)}
                              </span>
                           </div>
                        </div>

                        <div className="border-t border-white/5 pt-4 mt-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                               <div className={cn(
                                 "w-1.5 h-1.5 rounded-full",
                                 product.isAvailable ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]"
                               )} />
                               <span className="text-[9px] font-black text-white/40 uppercase tracking-[0.3em]">
                                 ESTADO OPERATIVO
                               </span>
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleProductAvailability(product.id, product.isAvailable);
                              }}
                              className={cn(
                                "relative inline-flex h-5 w-10 items-center rounded-full transition-all duration-500 border border-white/10",
                                product.isAvailable ? "bg-brand-gold shadow-gold-glow-sm" : "bg-white/5"
                              )}
                            >
                              <span
                                className={cn(
                                  "inline-block h-3.5 w-3.5 transform rounded-full transition-all duration-500",
                                  product.isAvailable ? "translate-x-5.5 bg-black" : "translate-x-1 bg-white/20"
                                )}
                              />
                            </button>
                        </div>
                      </div>
                    ) : (
                      /* GRID VIEW - REFINED */
                      <>
                        <div className="relative aspect-square w-full bg-[#0a0a0a] overflow-hidden group-hover:bg-[#111]">
                           {product.imageUrl ? (
                             <img 
                               src={product.imageUrl} 
                               alt={product.name} 
                               className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-70 group-hover:opacity-100"
                             />
                           ) : (
                             <div className="w-full h-full flex flex-col items-center justify-center">
                                <Package className="text-white/5" size={40} />
                             </div>
                           )}
                           
                           <div className="absolute top-4 right-4 z-10">
                              <div className="px-3 py-1 bg-black/90 backdrop-blur-md border border-brand-gold/40 rounded-full text-brand-gold text-[10px] font-black tracking-tighter">
                                 ${product.price?.toFixed(2)}
                              </div>
                           </div>
                        </div>

                        <div className="p-4 flex flex-col flex-1 justify-between">
                          <div className="space-y-1">
                            <h3 className="text-[11px] font-black text-white uppercase tracking-tight line-clamp-2 leading-snug group-hover:text-brand-gold transition-colors">
                              {product.name}
                            </h3>
                            <span className="text-[8px] font-black text-brand-gold/40 uppercase tracking-widest">{product.category || "GENERAL"}</span>
                          </div>

                          <div className="pt-3 flex items-center justify-end">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleProductAvailability(product.id, product.isAvailable);
                              }}
                              className={cn(
                                "flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all text-[8px] font-black uppercase tracking-widest",
                                product.isAvailable 
                                  ? "bg-brand-gold/10 border-brand-gold/30 text-brand-gold" 
                                  : "bg-white/5 border-white/10 text-white/20"
                              )}
                            >
                              {product.isAvailable ? <Eye size={10} /> : <EyeOff size={10} />}
                              {product.isAvailable ? "ACTIVO" : "OCULTO"}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
