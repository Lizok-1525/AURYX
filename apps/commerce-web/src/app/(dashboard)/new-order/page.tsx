"use client";

import { useState, useEffect } from "react";
import { 
  PackageOpen, 
  MapPin, 
  Share2, 
  Search, 
  Plus, 
  Minus,
  Trash2, 
  Loader2, 
  Check, 
  User, 
  Phone, 
  Navigation, 
  ShoppingBag,
  Zap,
  Clock,
  Navigation2,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  Package,
  DollarSign,
  ClipboardList,
  X
} from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, getDoc, doc, query, where, onSnapshot } from "firebase/firestore";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function NewOrderPage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Client Side State
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [dropoffAddress, setDropoffAddress] = useState("");
  
  // Product Selection State
  const [products, setProducts] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'CASH' | 'PAYPAL'>('CARD');

  // Fetch Products
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "products"), 
      where("commerceId", "==", user.uid),
      where("isAvailable", "==", true)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProducts(data);
    });

    return () => unsubscribe();
  }, []);

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addItem = (product: any) => {
    setSelectedItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeItem = (productId: string) => {
    setSelectedItems(prev => {
      const existing = prev.find(item => item.id === productId);
      if (!existing) return prev;
      if (existing.quantity > 1) {
        return prev.map(item => item.id === productId ? { ...item, quantity: item.quantity - 1 } : item);
      }
      return prev.filter(item => item.id !== productId);
    });
  };

  const totalAmount = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
        alert("POR FAVOR SELECCIONE AL MENOS UN PRODUCTO");
        return;
    }
    setLoading(true);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Acceso denegado. Terminal no autenticada.");

      const commerceSnap = await getDoc(doc(db, "commerces", user.uid));
      const commerceData = commerceSnap.data();

      const shipmentContent = selectedItems.map(item => `${item.quantity}x ${item.name}`).join(", ");

      const orderData = {
        restaurantId: user.uid,
        restaurantName: commerceData?.name || "Comercio Auryx",
        restaurantAddress: commerceData?.address || "",
        restaurantPhone: commerceData?.phone || "",
        restaurantLogo: commerceData?.logo || "",
        customerName,
        customerPhone,
        dropoffAddress,
        deliveryAddress: dropoffAddress,
        shipmentContent,
        items: selectedItems,
        totalPrice: totalAmount,
        declaredValue: totalAmount.toString(),
        specialInstructions,
        paymentMethod,
        orderNumber: Math.floor(40000 + Math.random() * 9000).toString(),
        status: "pending",
        type: "manual",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDoc(collection(db, "orders"), orderData);

      setSuccess(true);
      // Reset fields
      setCustomerName("");
      setCustomerPhone("");
      setDropoffAddress("");
      setSelectedItems([]);
      setSpecialInstructions("");
      setSearchTerm("");
      setTimeout(() => setSuccess(false), 5000);
    } catch (error) {
      console.error("Error al transmitir orden:", error);
      alert("ERROR CRÍTICO: FALLO EN PROTOCOLO DE TRANSMISIÓN");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-12 pb-24 relative px-4">
      {/* Background Illumination */}
      <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-brand-gold/15 rounded-full blur-[200px] pointer-events-none opacity-60 animate-pulse"></div>

      {/* Header Panel */}
      <div className="flex items-start justify-between relative z-10 mb-10">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-0.5 bg-brand-gold"></div>
            <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-brand-gold/80">MANUAL DISPATCH V4.1</span>
          </div>
          <p className="text-white text-3xl font-light tracking-[0.2em] mb-1">REALIZAR</p>
          <h1 className="text-6xl sm:text-8xl font-black italic tracking-tighter uppercase leading-none gold-gradient-text drop-shadow-[0_0_35px_rgba(197,160,89,0.8)]">
            PEDIDO NITIDO
          </h1>
          <div className="flex items-center gap-3 mt-4">
            <Zap className="w-3 h-3 text-brand-gold animate-pulse" />
            <span className="text-white/40 font-bold uppercase tracking-[0.3em] text-[10px]">TERMINAL DE VENTAS SINCRONIZADA</span>
          </div>
        </div>
        
        <div className="hidden lg:block">
            <div className="bg-[#0A0A0A]/60 backdrop-blur-xl border border-brand-gold/20 rounded-full px-8 py-4 flex items-center gap-4 shadow-2xl">
                <ShieldCheck className="w-4 h-4 text-brand-gold" />
                <span className="text-[10px] font-black text-white/80 tracking-[0.2em]">SISTEMA DE SEGURIDAD AURYX</span>
            </div>
        </div>
      </div>

      <AnimatePresence>
        {success && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-10 right-10 z-[100] glass-gold-premium p-8 rounded-[2.5rem] nitido-border glow-emerald shadow-2xl flex items-center gap-6"
          >
            <div className="w-14 h-14 bg-emerald-500 text-black rounded-2xl flex items-center justify-center">
                <Check size={32} strokeWidth={3} />
            </div>
            <div>
                <h3 className="text-xl font-black text-white tracking-tighter uppercase">ORDEN TRANSMITIDA</h3>
                <p className="text-emerald-400/60 text-[10px] font-black uppercase tracking-[0.3em]">PROCESANDO ASIGNACIÓN DE REPARTIDOR</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-8 relative z-10">
        
        {/* Left Section: Product Selector */}
        <div className="xl:col-span-8 flex flex-col gap-8">
            <div className="space-y-8">
                {/* Search & Results Panel */}
                <div className="flex items-center gap-6">
                    <ShoppingBag className="text-brand-gold h-12 w-12 drop-shadow-[0_0_15px_rgba(197,160,89,0.5)]" />
                    <div>
                        <h3 className="text-2xl font-black text-white uppercase tracking-widest text-high-visibility">SELECCIÓN DE PRODUCTOS</h3>
                        <p className="text-brand-gold/50 text-[10px] font-black tracking-[0.4em] uppercase">Módulo de Despacho Rápido</p>
                    </div>
                </div>

                {/* Highly Prominent Search Bar */}
                <div className="relative group w-full">
                    <div className="absolute inset-0 bg-brand-gold/5 blur-2xl rounded-full opacity-0 group-focus-within:opacity-100 transition-opacity duration-1000"></div>
                    <div className="relative bg-white/[0.03] backdrop-blur-3xl border border-white/5 group-focus-within:border-brand-gold/40 rounded-full px-12 py-7 soft-glow-card">
                        <Search className="absolute left-7 top-1/2 -translate-y-1/2 text-brand-gold h-7 w-7 drop-shadow-[0_0_8px_rgba(197,160,89,0.5)]" />
                        <input 
                            type="text" 
                            placeholder="BUSCAR EN EL MENÚ GASTRONÓMICO..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-transparent border-none text-white text-base font-black uppercase tracking-[0.2em] focus:ring-0 outline-none placeholder:text-white/10"
                        />
                        {searchTerm && (
                            <button type="button" onClick={() => setSearchTerm("")} className="absolute right-7 top-1/2 -translate-y-1/2 text-white/20 hover:text-white">
                                <X size={20} />
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Product Grid - Compact List Style */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-4 custom-scrollbar">
                {filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                        <motion.div 
                            key={product.id}
                            whileHover={{ scale: 1.02 }}
                            onClick={() => addItem(product)}
                            className="group bg-[#0A0A0A] border border-white/5 rounded-2xl p-4 flex items-center justify-between cursor-pointer hover:border-brand-gold/40 hover:bg-white/[0.02] transition-all soft-glow-card"
                        >
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-[#050505] rounded-2xl flex items-center justify-center border border-white/10 overflow-hidden shadow-2xl group-hover:glow-gold transition-all duration-700">
                                    {product.imageUrl ? (
                                        <img src={product.imageUrl} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                    ) : (
                                        <Package className="text-white/20" size={24} />
                                    )}
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-white uppercase tracking-wider text-high-visibility">{product.name}</h4>
                                    <p className="text-[10px] font-black text-brand-gold tracking-[0.2em] mt-1">${product.price?.toFixed(2)}</p>
                                </div>
                            </div>
                            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-brand-gold group-hover:text-brand-dark transition-all duration-500 shadow-2xl soft-glow-button">
                                <Plus size={20} />
                            </div>
                        </motion.div>
                    ))
                ) : (
                    <div className="col-span-2 py-20 text-center space-y-4">
                        <div className="w-16 h-16 bg-white/[0.02] rounded-full flex items-center justify-center mx-auto border border-white/5">
                            <Search className="text-white/10" size={30} />
                        </div>
                        <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em]">SIN COINCIDENCIAS</p>
                    </div>
                )}
            </div>

            {/* Logistics Form */}
            <div className="bg-gradient-to-br from-[#070707] to-black rounded-[3rem] p-10 border border-white/5 space-y-10 soft-glow-card">
                <div className="flex items-center gap-6">
                    <div className="w-14 h-14 bg-[#050505] rounded-2xl flex items-center justify-center border border-brand-gold/30 shadow-gold-glow">
                        <MapPin className="w-6 h-6 text-brand-gold" />
                    </div>
                    <div>
                        <h3 className="text-xl font-black text-white tracking-tighter uppercase">LOGÍSTICA DE DESTINO</h3>
                        <p className="text-brand-gold/50 text-[9px] font-black tracking-[0.3em] uppercase">DATOS DEL RECEPTOR FINAL</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                        <label className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] ml-2">Nombre del Receptor</label>
                        <input 
                            type="text" 
                            required 
                            value={customerName} 
                            onChange={e=>setCustomerName(e.target.value)}
                            className="w-full bg-white border-none rounded-2xl px-6 py-5 text-black text-[11px] font-black uppercase tracking-widest focus:ring-4 focus:ring-brand-gold/20 transition-all shadow-xl"
                            placeholder="NOMBRE COMPLETO"
                        />
                    </div>
                    <div className="space-y-3">
                        <label className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] ml-2">Teléfono / Terminal</label>
                        <input 
                            type="tel" 
                            required 
                            value={customerPhone} 
                            onChange={e=>setCustomerPhone(e.target.value)}
                            className="w-full bg-white border-none rounded-2xl px-6 py-5 text-black text-[11px] font-black uppercase tracking-widest focus:ring-4 focus:ring-brand-gold/20 transition-all shadow-xl"
                            placeholder="+PV..."
                        />
                    </div>
                </div>

                <div className="space-y-3">
                    <label className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] ml-2">Punto de Desembarque</label>
                    <textarea 
                        required 
                        value={dropoffAddress} 
                        onChange={e=>setDropoffAddress(e.target.value)}
                        rows={3}
                        className="w-full bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-5 text-white text-[11px] font-black uppercase tracking-widest focus:border-brand-gold/50 transition-all shadow-inner resize-none placeholder:text-white/10"
                        placeholder="DIRECCIÓN EXACTA E INDICACIONES DE ACCESO..."
                    />
                </div>

                {/* Payment Method Selection */}
                <div className="space-y-4">
                    <label className="text-[9px] font-black text-brand-gold uppercase tracking-[0.4em] ml-2">Método de Pago</label>
                    <div className="grid grid-cols-3 gap-4">
                        {[
                            { id: 'CARD', label: 'TARJETA', icon: CreditCard },
                            { id: 'PAYPAL', label: 'PAYPAL', icon: Share2 },
                            { id: 'CASH', label: 'EFECTIVO', icon: DollarSign },
                        ].map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => setPaymentMethod(m.id as any)}
                                className={cn(
                                    "flex flex-col items-center gap-3 p-5 rounded-3xl border transition-all duration-500",
                                    paymentMethod === m.id 
                                        ? "bg-brand-gold border-brand-gold text-brand-dark shadow-gold-glow-sm" 
                                        : "bg-white/[0.02] border-white/5 text-white/40 hover:border-white/20"
                                )}
                            >
                                <m.icon size={20} />
                                <span className="text-[9px] font-black tracking-widest">{m.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>

        {/* Right Section: Order Summary (MANIFIESTO) */}
        <div className="xl:col-span-4 h-full">
            <div className="bg-gradient-to-br from-[#121212] to-black rounded-[2.5rem] p-8 border border-brand-gold/20 relative overflow-hidden flex flex-col h-full min-h-[750px] shadow-2xl soft-glow-card">
                {/* Subtle Backdrop Glow */}
                <div className="absolute inset-0 bg-gradient-to-b from-brand-gold/5 to-transparent pointer-events-none opacity-30"></div>
                
                {/* Manifest Header */}
                <div className="flex items-center gap-5 mb-10 relative z-10">
                    <div className="w-14 h-14 bg-black rounded-2xl flex items-center justify-center border border-white/10 shadow-gold-glow-sm">
                        <ShoppingBag className="text-brand-gold" size={24} />
                    </div>
                    <div>
                        <h3 className="text-2xl font-black text-white tracking-widest uppercase">MANIFIESTO</h3>
                        <p className="text-brand-gold/60 text-[9px] font-black tracking-[0.4em] uppercase">CARGA Y SELECCIÓN</p>
                    </div>
                </div>

                {/* Manifest Badge */}
                <div className="inline-block px-6 py-2 bg-brand-gold text-brand-dark text-[9px] font-black uppercase tracking-[0.5em] rounded-full mx-auto mb-10 shadow-gold-glow-sm">
                    MODO DESPACHO ACTIVO
                </div>

                {/* Resumen de Carga Area */}
                <div className="flex-1 flex flex-col bg-black/40 rounded-[2rem] border border-white/5 p-6 relative z-10">
                    <div className="flex items-center justify-between mb-8 opacity-40">
                        <h4 className="text-[10px] font-black text-white uppercase tracking-[0.4em]">RESUMEN DE CARGA</h4>
                        <CreditCard size={14} />
                    </div>

                    <div className="flex-1 flex flex-col overflow-hidden">
                        <AnimatePresence mode="popLayout">
                            {selectedItems.length > 0 ? (
                                <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                                    {selectedItems.map((item) => (
                                        <motion.div 
                                            layout
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            key={item.id}
                                            className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-center justify-between"
                                        >
                                            <div className="flex-1">
                                                <h4 className="text-[10px] font-black text-white uppercase tracking-tight">{item.name}</h4>
                                                <p className="text-[9px] font-bold text-brand-gold/60">€{item.price?.toFixed(2)}</p>
                                            </div>
                                            <div className="flex items-center gap-3 bg-black/40 rounded-xl px-2 py-1 border border-white/5">
                                                <button type="button" onClick={() => removeItem(item.id)} className="text-white/40 hover:text-brand-gold p-1 transition-colors">
                                                    <Minus size={12} />
                                                </button>
                                                <span className="text-[10px] font-black text-white min-w-[15px] text-center">{item.quantity}</span>
                                                <button type="button" onClick={() => addItem(item)} className="text-white/40 hover:text-brand-gold p-1 transition-colors">
                                                    <Plus size={12} />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-10">
                                    <div className="w-20 h-20 rounded-full border border-white/10 flex items-center justify-center">
                                        <Package size={40} strokeWidth={1} />
                                    </div>
                                    <p className="text-[10px] font-black text-white uppercase tracking-[0.5em]">MANIFIESTO VACÍO</p>
                                </div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Total Area exactly like the image */}
                    <div className="mt-8 pt-8 border-t border-white/5 flex flex-col gap-2">
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-brand-gold uppercase tracking-[0.4em]">VALOR TOTAL</span>
                            <div className="flex items-baseline justify-between">
                                <h2 className="text-5xl font-black text-white tracking-widest drop-shadow-2xl">
                                    €{totalAmount.toFixed(2)}
                                </h2>
                                <div className="text-right">
                                    <p className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em] leading-tight">
                                        + FEE LOGÍSTICO<br />
                                        AURYX PROTECT®
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Buttons exactly like the image */}
                <div className="mt-10 grid grid-cols-12 gap-4 relative z-10">
                    <button 
                        type="button" 
                        onClick={() => {
                            setCustomerName(""); setCustomerPhone(""); setDropoffAddress("");
                            setSelectedItems([]); setSpecialInstructions(""); setSearchTerm("");
                        }}
                        className="col-span-5 py-6 rounded-2xl border border-white/10 text-[9px] font-black text-white/40 uppercase tracking-[0.4em] hover:bg-white/5 hover:text-white transition-all active:scale-95 soft-glow-button"
                    >
                        LIMPIAR
                    </button>
                    <button 
                        type="submit" 
                        disabled={loading || selectedItems.length === 0}
                        className="col-span-7 py-6 rounded-2xl bg-[#EAB308] text-black text-[10px] font-black uppercase tracking-[0.4em] shadow-[0_20px_40px_rgba(234,179,8,0.2)] hover:bg-[#FACC15] hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-20 flex items-center justify-center gap-3 soft-glow-button"
                    >
                        {loading ? <Loader2 className="animate-spin" size={18} /> : (
                            <>
                                <MapPin size={14} fill="black" /> ASIGNAR RUTA
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
      </form>
    </div>
  );
}
