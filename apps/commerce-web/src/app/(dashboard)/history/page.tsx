"use client";

import { useState, useEffect } from "react";
import { 
  History as HistoryIcon, 
  Search, 
  Filter, 
  Download, 
  User, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  X,
  MapPin,
  Phone,
  Truck,
  Calendar,
  CreditCard,
  DollarSign,
  Share2
} from "lucide-react";
import { db, auth } from "@/lib/firebase";
import { collection, query, where, onSnapshot, Timestamp, orderBy, getDocs, limit } from "firebase/firestore";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export default function HistoryPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [activeSearch, setActiveSearch] = useState(false);

  
  // Date Filters
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d.toISOString().split('T')[0];
  });

  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const [appliedStartDate, setAppliedStartDate] = useState(startDate);
  const [appliedEndDate, setAppliedEndDate] = useState(endDate);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);

    const start = new Date(appliedStartDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(appliedEndDate);
    end.setHours(23, 59, 59, 999);


    const q = query(
      collection(db, "orders"), 
      where("restaurantId", "==", user.uid),
      where("status", "in", ["delivered", "cancelled"]),
      where("createdAt", ">=", Timestamp.fromDate(start)),
      where("createdAt", "<=", Timestamp.fromDate(end)),
      orderBy("createdAt", "desc"),
      limit(300)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      let data = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
      setOrders(data);
      setLoading(false);
    }, (err) => {
      console.error("History sync error:", err);
      // Local filtering fallback if indexing is missing
      const fallbackQuery = query(
        collection(db, "orders"), 
        where("restaurantId", "==", user.uid),
        where("status", "in", ["delivered", "cancelled"])
      );
      getDocs(fallbackQuery).then(snap => {
        let allData = snap.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
        const filtered = allData.filter(o => {
          const date = o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
          return date >= start && date <= end;
        });
        setOrders(filtered);
        setLoading(false);
      });
    });

    return () => unsubscribe();
  }, [appliedStartDate, appliedEndDate]);

  const handleApplyFilters = () => {
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    setShowFilters(false);
  };

  const filteredOrders = orders.filter(order => 
    order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (order.customerName || order.clientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (order.orderNumber || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatTime = (timestamp: any) => {
    if (!timestamp) return null;
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  };

  const calculateDuration = (start: any, end: any) => {
    if (!start || !end) return "N/A";
    const startTime = start.toDate ? start.toDate().getTime() : new Date(start).getTime();
    const endTime = end.toDate ? end.toDate().getTime() : new Date(end).getTime();
    const diff = endTime - startTime;
    if (diff < 0) return "0m";
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const getPaymentIcon = (method: string) => {
    switch (method?.toUpperCase()) {
      case 'CARD': return <CreditCard size={18} />;
      case 'PAYPAL': return <Share2 size={18} />;
      case 'CASH': return <DollarSign size={18} />;
      default: return <CreditCard size={18} />;
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center">
        <div className="relative">
          <Loader2 className="animate-spin h-14 w-14 text-gold-500 mb-6" />
          <div className="absolute inset-0 blur-2xl bg-gold-500/20 animate-pulse"></div>
        </div>
        <p className="text-xl font-black gold-gradient-text tracking-[0.2em] animate-pulse uppercase">Sincronizando Archivos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white p-6 sm:p-10 font-sans selection:bg-gold-500/30">
      <div className="max-w-[1400px] mx-auto space-y-12">
        
        {/* Top Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 group">
          <div className="space-y-4">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4"
            >
              <h1 className="text-5xl sm:text-7xl font-black tracking-tighter uppercase leading-none">
                Registro <span className="gold-gradient-text italic font-serif lowercase tracking-normal">Histórico</span>
              </h1>
            </motion.div>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="space-y-1"
            >
                <p className="text-white/40 font-bold uppercase tracking-[0.2em] text-[12px] max-w-xl leading-relaxed">
                  Análisis Retrospectivo de Transacciones Completadas • {new Date(startDate).toLocaleDateString()} - {new Date(endDate).toLocaleDateString()}
                </p>
                <p className="text-brand-gold/60 text-[10px] uppercase font-black tracking-widest">Mostrando {filteredOrders.length} registros</p>
            </motion.div>
          </div>

          <div className="flex flex-col items-end gap-3 self-end lg:self-center">
             <div className="flex items-center gap-3 px-6 py-2 bg-white/[0.02] border border-white/5 rounded-full backdrop-blur-md">
                <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">Session Status</span>
                <span className="w-2 h-2 rounded-full bg-gold-500 shadow-gold-glow animate-pulse"></span>
                <span className="text-xs font-black uppercase tracking-widest text-white/80">Synchronized</span>
             </div>
          </div>
        </div>

        {/* Action Bar: Search, Filters, Export */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 relative group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-gold-500 transition-colors" size={20} />
                <input 
                    type="text" 
                    placeholder="Buscar por ID, Número de Orden o Cliente..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-[#0A0A0A] border border-white/10 rounded-2xl py-6 pl-16 pr-8 text-white text-sm font-bold tracking-wide focus:outline-none focus:border-gold-500/50 focus:ring-1 focus:ring-gold-500/20 transition-all placeholder:text-white/10 shadow-inner"
                />
            </div>
            <div className="lg:col-span-4 flex gap-4">
                <button 
                    onClick={() => setShowFilters(!showFilters)}
                    className={cn(
                        "flex-1 flex items-center justify-center gap-3 px-8 py-6 rounded-2xl text-xs font-black uppercase tracking-widest transition-all group",
                        showFilters ? "bg-gold-500 text-black shadow-gold-glow" : "bg-[#1A1A1A] border border-white/5 text-white/60 hover:text-white hover:border-white/20"
                    )}
                >
                    <Filter size={18} className={cn("transition-colors", showFilters ? "text-black" : "text-white/30 group-hover:text-gold-500")} />
                    Filtros
                </button>
                <button className="flex-1 flex items-center justify-center gap-3 px-8 py-6 bg-gold-500 rounded-2xl text-black hover:bg-gold-400 transition-all font-black uppercase tracking-widest text-xs shadow-gold-glow group">
                    <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
                    Export
                </button>
            </div>
        </div>

        {/* Date Filters Expandable */}
        <AnimatePresence>
            {showFilters && (
                <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mb-8"
                >
                    <div className="p-8 bg-white/[0.02] border border-white/5 rounded-3xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-2">Fecha Inicio</label>
                            <div className="relative">
                                <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-gold-500" size={16} />
                                <input 
                                    type="date" 
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full bg-black border border-white/10 rounded-xl py-4 pl-14 pr-5 text-sm font-black text-white focus:border-gold-500 transition-all"
                                />
                            </div>
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] ml-2">Fecha Fin</label>
                            <div className="relative">
                                <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 text-gold-500" size={16} />
                                <input 
                                    type="date" 
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full bg-black border border-white/10 rounded-xl py-4 pl-14 pr-5 text-sm font-black text-white focus:border-gold-500 transition-all"
                                />
                            </div>
                        </div>
                        <div className="lg:col-span-2 flex items-end gap-4">
                            <button 
                                onClick={handleApplyFilters}
                                className="px-8 py-4 bg-gold-500 text-black text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-gold-400 transition-all flex items-center gap-2"
                            >
                                <Search size={14} />
                                Aplicar Filtros
                            </button>
                            <button 
                                onClick={() => {
                                    setStartDate(new Date().toISOString().split('T')[0]);
                                    setEndDate(new Date().toISOString().split('T')[0]);
                                }}
                                className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-gold-500 transition-all"
                            >
                                Reestablecer a Hoy
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Desktop Headers */}
        <div className="hidden lg:grid grid-cols-12 gap-8 px-10 pb-4">
            <div className="col-span-3 text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Perfil Cliente</div>
            <div className="col-span-2 text-[10px] font-black text-white/20 uppercase tracking-[0.3em] text-center">Ticket / Orden</div>
            <div className="col-span-3 text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Cronología Ejecución</div>
            <div className="col-span-2 text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Estado Final</div>
            <div className="col-span-2 text-[10px] font-black text-white/20 uppercase tracking-[0.3em] text-right">Monto Operativo</div>
        </div>

        {/* Orders List Container */}
        <div className="space-y-6">
          <AnimatePresence mode="popLayout">
            {filteredOrders.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-black/40 border border-white/10 rounded-[3rem] py-40 flex flex-col items-center justify-center soft-glow-card relative overflow-hidden"
              >
                 <div className="absolute inset-0 halo-white pointer-events-none opacity-20"></div>
                 <HistoryIcon className="w-20 h-20 mb-8 text-white/10 rotate-12" />
                 <p className="text-sm font-black uppercase tracking-[0.5em] text-white/30">Sin registros para estas fechas</p>
              </motion.div>
            ) : (
              filteredOrders.map((order, idx) => (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="group relative p-8 rounded-[2rem] bg-white/[0.02] border border-white/10 hover:border-gold-500/50 transition-all duration-500 cursor-pointer overflow-hidden shadow-2xl"
                >
                  <div className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-gold-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-gold-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
                  {/* Accent Side Border */}
                  <div className={cn(
                    "absolute left-0 top-0 bottom-0 w-1.5 transition-all duration-500",
                    order.status === 'delivered' ? "bg-gold-500 shadow-gold-glow" : "bg-rose-500 shadow-red-glow",
                    order.incidentLabel && "bg-rose-500"
                  )} />

                  {/* Customer Profile */}
                  <div className="lg:col-span-3 flex items-center gap-6">
                    <div className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center bg-white/[0.03] border border-white/10 transition-all group-hover:border-gold-500/50 shadow-xl",
                        order.incidentLabel && "border-rose-500/20 bg-rose-500/5"
                    )}>
                        <User size={24} className={cn(
                            "text-white/30 group-hover:text-gold-500 transition-colors",
                            order.incidentLabel && "text-rose-500"
                        )} />
                    </div>
                    <div>
                        <h4 className="text-lg font-black text-white uppercase tracking-tight group-hover:text-gold-500 transition-colors leading-tight">{order.customerName || order.clientName || "Cliente Auryx"}</h4>
                        <p className={cn(
                            "text-[10px] font-black uppercase tracking-widest mt-1",
                            order.incidentLabel ? "text-rose-500 animate-pulse" : "text-white/20"
                        )}>
                            {order.incidentLabel ? "Incidencias Detectadas" : "Registro Verificado"}
                        </p>
                    </div>
                  </div>

                  {/* Ticket ID */}
                  <div className="lg:col-span-2 flex justify-center">
                    <div className="px-5 py-2.5 bg-black border border-white/5 rounded-xl group-hover:border-gold-500/30 transition-all shadow-inner">
                        <span className="text-xs font-black text-gold-500 tracking-[0.15em] uppercase">
                            {order.orderNumber ? `#${order.orderNumber}` : `ID-${order.id.slice(-6).toUpperCase()}`}
                        </span>
                    </div>
                  </div>

                  {/* Chronology */}
                  <div className="lg:col-span-3 flex flex-col justify-center gap-1.5">
                    <div className="flex items-center gap-2 text-white/60">
                        <Clock size={14} className="text-gold-500" />
                        <span className="text-[11px] font-black tracking-widest uppercase">
                            {(order.deliveredAt?.toDate?.() || order.createdAt?.toDate?.() || new Date()).toLocaleDateString('es-ES', { 
                                day: '2-digit', month: 'short', year: 'numeric' 
                            })} | {formatTime(order.deliveredAt || order.createdAt)}
                        </span>
                    </div>
                    <p className="text-[9px] font-bold text-white/20 uppercase tracking-[0.2em] ml-6">
                        {order.incidentLabel ? "Flujo con Interrupción" : "Operación Exitosa"}
                    </p>
                  </div>

                  {/* Deployment Status */}
                  <div className="lg:col-span-2 flex items-center gap-3">
                    <span className={cn(
                        "w-2.5 h-2.5 rounded-full shadow-lg transition-all",
                        order.status === 'delivered' ? "bg-gold-500 shadow-gold-glow" : "bg-rose-500 shadow-red-glow",
                        order.incidentLabel && "bg-rose-500 animate-ping"
                    )}></span>
                    <span className={cn(
                        "text-[11px] font-black uppercase tracking-[0.2em]",
                        order.status === 'delivered' ? "text-gold-500/80 group-hover:text-gold-500" : "text-rose-500/80 group-hover:text-rose-500",
                        order.incidentLabel && "text-rose-500"
                    )}>
                        {order.status === 'delivered' ? "COMPLETADO" : "CANCELADO"}
                    </span>
                  </div>

                  {/* Metric (Price) */}
                  <div className="lg:col-span-2 text-right">
                    <p className="text-3xl font-black text-white group-hover:gold-gradient-text transition-all tracking-tighter">
                        ${(order.totalPrice || order.total || order.amount || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>

                  </div>
                  </div>

                  {/* Incident Footer Overlay */}
                  {order.incidentLabel && (
                    <div className="mt-4 pt-4 border-t border-rose-500/10 flex items-center gap-3 relative z-10">
                        <AlertCircle size={14} className="text-rose-500" />
                        <span className="text-[10px] font-black text-rose-500/60 uppercase tracking-widest">{order.incidentLabel}</span>
                    </div>
                  )}
                  
                  {/* Shimmer Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 pointer-events-none" />
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* --- ORDER DETAIL MODAL --- */}
        <AnimatePresence>
            {selectedOrder && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }} 
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-black/95 backdrop-blur-2xl" 
                        onClick={() => setSelectedOrder(null)}
                    />
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 40 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 40 }}
                        className="relative bg-[#0A0A0A] border border-white/10 w-full max-w-3xl rounded-[3rem] shadow-[0_0_100px_rgba(197,160,89,0.1)] overflow-hidden"
                    >
                        {/* Status Header */}
                        <div className={cn(
                            "h-2 w-full",
                            selectedOrder.status === 'delivered' ? "bg-gold-500 shadow-gold-glow" : "bg-rose-500 shadow-red-glow"
                        )}></div>

                        <div className="p-10 space-y-10">
                            {/* Header Section */}
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <h2 className="text-3xl font-black uppercase tracking-tighter">
                                        DETALLE <span className="gold-gradient-text italic font-serif lowercase tracking-normal">Propulsor</span>
                                    </h2>
                                    <div className="flex items-center gap-4">
                                        <span className="px-4 py-1.5 bg-white/5 border border-white/10 rounded-full text-[10px] font-black text-gold-500 tracking-widest uppercase">
                                            ORDEN #{selectedOrder.orderNumber || selectedOrder.id.slice(-6).toUpperCase()}
                                        </span>
                                        <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em]">{selectedOrder.id}</span>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setSelectedOrder(null)}
                                    className="p-4 bg-white/5 hover:bg-gold-500/20 rounded-full text-white/40 hover:text-gold-500 transition-all duration-500"
                                >
                                    <X size={24} />
                                </button>
                            </div>

                            {/* Info Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                {/* Left Column: Client & Address */}
                                <div className="space-y-8">
                                    <div className="space-y-4">
                                        <h3 className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em]">Información Destinatario</h3>
                                        <div className="flex items-center gap-5">
                                            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-gold-500 shadow-xl">
                                                <User size={24} />
                                            </div>
                                            <div>
                                                <p className="text-xl font-black text-white uppercase tracking-tight">{selectedOrder.customerName || selectedOrder.clientName || "Cliente"}</p>
                                                <div className="flex items-center gap-2 mt-1 text-white/40">
                                                    <Phone size={12} />
                                                    <span className="text-xs font-bold tracking-widest">{selectedOrder.customerPhone || selectedOrder.clientPhone || "No Registrado"}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em]">Dirección de Entrega</h3>
                                        <div className="p-6 bg-white/[0.02] border border-white/10 rounded-2xl flex items-start gap-4 soft-glow-card">
                                            <MapPin className="text-gold-500 mt-1 shrink-0" size={18} />
                                            <p className="text-sm font-bold text-white/70 leading-relaxed uppercase tracking-wide">
                                                {selectedOrder.dropoffAddress || selectedOrder.deliveryAddress || "Dirección Auryx"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em]">Transacción Económica</h3>
                                        <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-6 shadow-inner soft-glow-card">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/20 flex items-center justify-center text-gold-500 shadow-glow-sm">
                                                        {getPaymentIcon(selectedOrder.paymentMethod)}
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-white/30 uppercase tracking-widest leading-none">Método</p>
                                                        <p className="text-sm font-black text-white uppercase tracking-widest mt-1">{selectedOrder.paymentMethod || 'EFECTIVO'}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] font-black text-white/30 uppercase tracking-widest leading-none">Monto Total</p>
                                                    <p className="text-3xl font-black text-gold-500 tracking-tighter mt-1 whitespace-nowrap">
                                                        ${(selectedOrder.totalPrice || selectedOrder.total || selectedOrder.amount || 0).toFixed(2)}
                                                    </p>

                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Column: Metrics & History */}
                                <div className="space-y-8">
                                    <div className="space-y-4">
                                        <h3 className="text-[9px] font-black text-white/20 uppercase tracking-[0.4em]">Tiempos de Ejecución</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-5 bg-white/[0.02] border border-white/10 rounded-2xl soft-glow-card">
                                                <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-2">Preparación Cocina</p>
                                                <p className="text-xl font-black text-[#00F3FF] tabular-nums tracking-tighter">
                                                    {calculateDuration(selectedOrder.preparingStartedAt, selectedOrder.readyAt)}
                                                </p>
                                            </div>
                                            <div className="p-5 bg-white/[0.02] border border-white/10 rounded-2xl soft-glow-card">
                                                <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-2">Tiempo Reparto</p>
                                                <p className="text-xl font-black text-emerald-500 tabular-nums tracking-tighter">
                                                    {calculateDuration(selectedOrder.dispatchedAt, selectedOrder.deliveredAt)}
                                                </p>
                                            </div>
                                            <div className="col-span-2 p-5 bg-gold-500/5 border border-gold-500/10 rounded-2xl soft-glow-card">
                                                <p className="text-[8px] font-black text-gold-500/50 uppercase tracking-widest mb-2">Ciclo de Vida Total</p>
                                                <div className="flex items-center justify-between">
                                                    <p className="text-2xl font-black text-white tabular-nums tracking-tighter">
                                                        {calculateDuration(selectedOrder.createdAt, selectedOrder.deliveredAt)}
                                                    </p>
                                                    <Clock size={20} className="text-gold-500 opacity-30" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Incident Section */}
                                    {(selectedOrder.issueReason || selectedOrder.incidentLabel) && (
                                        <div className="space-y-4">
                                            <h3 className="text-[9px] font-black text-rose-500 uppercase tracking-[0.4em]">Estado de Incidencias</h3>
                                            <div className="p-6 bg-rose-500/5 border border-rose-500/20 rounded-2xl flex items-center gap-4 soft-glow-card glow-red">
                                                <AlertCircle size={22} className="text-rose-500 shrink-0" />
                                                <div className="space-y-1">
                                                    <p className="text-[12px] font-black text-white uppercase tracking-widest leading-none">
                                                        Detectada Interrupción
                                                    </p>
                                                    <p className="text-[11px] font-black text-rose-500 uppercase tracking-widest leading-relaxed">
                                                        {selectedOrder.issueReason || selectedOrder.incidentLabel}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Courier History & Attempts */}
                                    <div className="space-y-6">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[10px] font-black text-white/30 uppercase tracking-widest">Protocolo de Asignación</p>
                                            <div className="px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/20 text-[10px] font-black text-gold-500 uppercase shadow-glow-sm">
                                                {selectedOrder.courierHistory?.length || 1} { (selectedOrder.courierHistory?.length || 1) === 1 ? 'Asignación' : 'Asignaciones' }
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-3">
                                            {selectedOrder.courierHistory && selectedOrder.courierHistory.length > 0 ? (
                                                selectedOrder.courierHistory.map((h: any, i: number) => (
                                                    <motion.div 
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: i * 0.1 }}
                                                        key={i} 
                                                        className="group/item flex items-center justify-between p-5 bg-white/[0.02] border border-white/10 rounded-2xl hover:bg-white/[0.04] transition-all soft-glow-card"
                                                    >
                                                        <div className="flex items-center gap-5">
                                                            <div className="w-12 h-12 rounded-xl bg-gold-500 text-black flex items-center justify-center font-black text-lg shadow-gold-glow">
                                                                {i + 1}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-black text-white uppercase tracking-tight">{h.courierName}</p>
                                                                <div className="flex items-center gap-2 mt-0.5">
                                                                    <Clock size={10} className="text-white/20" />
                                                                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Protocolo: {formatTime(h.assignedAt)}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {i === selectedOrder.courierHistory.length - 1 && (
                                                            <div className="flex flex-col items-end gap-1">
                                                                <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">Responsable Final</span>
                                                                <Truck size={14} className="text-emerald-500 opacity-50" />
                                                            </div>
                                                        )}
                                                    </motion.div>
                                                ))
                                            ) : (
                                                <div className="flex items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-2xl soft-glow-card">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 rounded-xl bg-gold-500 text-black flex items-center justify-center font-black text-lg shadow-gold-glow">
                                                            1
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-black text-white uppercase tracking-tight">{selectedOrder.courierName || "Repartidor Auryx"}</p>
                                                            <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest mt-0.5">Asignación Directa</p>
                                                        </div>
                                                    </div>
                                                    <Truck size={16} className="text-gold-500 opacity-30" />
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Footer Buttons */}
                            <div className="flex justify-end pt-8 border-t border-white/5">
                                <button 
                                    onClick={() => setSelectedOrder(null)}
                                    className="px-14 py-6 bg-gold-500 text-black font-black uppercase tracking-[0.3em] text-[11px] rounded-2xl hover:bg-gold-400 transition-all active:scale-95 shadow-gold-glow soft-glow-button"
                                >
                                    Cerrar Expediente
                                </button>
                            </div>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>

        {/* Global Stats Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-12 border-t border-white/5 mt-20">
            <div className="space-y-3">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Resumen Económico</p>
                <div className="flex items-baseline gap-3">
                    <h3 className="text-4xl font-black text-gold-500 tracking-tighter">
                        €{orders.reduce((acc, o) => acc + (o.totalPrice || o.total || o.amount || 0), 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </h3>
                    <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest tracking-tighter">Acumulado</span>
                </div>
            </div>
            <div className="space-y-3 border-l border-white/5 pl-8">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Eficiencia Promedio</p>
                <div className="flex items-baseline gap-3">
                    <h3 className="text-4xl font-black text-white tracking-tighter">24m</h3>
                    <span className="text-[10px] font-black text-white/30 uppercase tracking-widest tracking-tighter">Optimizado</span>
                </div>
            </div>
            <div className="space-y-3 border-l border-white/5 pl-8">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Salud Operativa</p>
                <div className="flex items-center gap-3">
                    <h3 className="text-4xl font-black text-white tracking-tighter">A+</h3>
                    <div className="w-12 h-1 bg-gold-500 rounded-full shadow-gold-glow"></div>
                </div>
            </div>
            <div className="space-y-3 border-l border-white/5 pl-8">
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] uppercase">Sincronización</p>
                <div className="flex flex-col gap-3">
                    <h3 className="text-4xl font-black text-white tracking-tighter">99.9%</h3>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
