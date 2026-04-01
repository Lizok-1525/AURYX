"use client";

import { useState, useEffect } from "react";
import { Clock, CheckCircle2, Truck, Navigation, AlertCircle, ShoppingBag, Loader2, User, Phone, X, MapPin, ChevronRight, Plus, Check, Trash2, ChefHat } from "lucide-react";
import { db, auth, rtdb } from "@/lib/firebase";
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs } from "firebase/firestore";
import { ref, set } from "firebase/database";
import { onAuthStateChanged } from "firebase/auth";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";

const TrackingModal = dynamic(() => import("@/components/TrackingModal"), { 
  ssr: false,
  loading: () => null
});

// --- HELPER COMPONENTS FOR NEW DASHBOARD V4 ---

function formatDuration(ms: number) {
  if (ms < 0) ms = 0;
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function LiveTimer({ startTime, label, isRunning = true, endTime = null, color = "blue" }: { startTime: any, label: string, isRunning?: boolean, endTime?: any, color?: "blue" | "gold" | "emerald" | "rose" }) {
  const [elapsed, setElapsed] = useState("00:00:00");

  useEffect(() => {
    if (!startTime) return;
    
    const start = startTime.toMillis ? startTime.toMillis() : (startTime instanceof Date ? startTime.getTime() : (typeof startTime === 'number' ? startTime : new Date(startTime).getTime()));
    
    if (!isRunning && endTime) {
       const end = endTime.toMillis ? endTime.toMillis() : (endTime instanceof Date ? endTime.getTime() : (typeof endTime === 'number' ? endTime : new Date(endTime).getTime()));
       const diff = end - start;
       setElapsed(formatDuration(diff));
       return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const diff = now - start;
      setElapsed(formatDuration(diff));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime, isRunning, endTime]);

  const colorClasses = {
    blue: "text-[#00F3FF] neon-text-blue",
    gold: "text-brand-gold neon-text-orange",
    emerald: "text-emerald-400 neon-text-emerald",
    rose: "text-rose-500 neon-text-red"
  };

  return (
    <div className="flex flex-col">
       <span className="text-[7px] font-black text-white/20 tracking-[0.2em] uppercase mb-0.5">{label}</span>
       <span className={cn(
         "text-[14px] font-black tracking-tighter tabular-nums leading-none",
         isRunning ? colorClasses[color] : "text-white/40"
       )}>
         {elapsed}
       </span>
    </div>
  );
}

function PaymentIcon({ method, amount }: { method: string, amount: number }) {
  // Methods: 'CARD', 'CASH', 'PAYPAL', 'APPLE', 'GOOGLE'
  const iconMap: any = {
    'PAYPAL': 'https://www.vectorlogo.zone/logos/paypal/paypal-icon.svg',
    'CARD': 'https://www.vectorlogo.zone/logos/visa/visa-icon.svg',
    'CASH': 'https://www.svgrepo.com/show/490806/cash.svg',
    'APPLE': 'https://www.vectorlogo.zone/logos/apple_pay/apple_pay-official.svg',
    'GOOGLE': 'https://www.vectorlogo.zone/logos/google_pay/google_pay-icon.svg',
  };

  const iconUrl = iconMap[method?.toUpperCase()] || 'https://www.svgrepo.com/show/353609/credit-card.svg';

  return (
    <div className="flex items-center gap-3 mt-3">
       <div className="w-8 h-8 bg-white/5 rounded-xl flex items-center justify-center p-1.5 border border-white/10 group-hover:border-brand-gold/40 transition-all duration-700 shadow-2xl">
          <img src={iconUrl} alt={method} className="w-full h-full object-contain filter group-hover:brightness-125 transition-all duration-700" />
       </div>
       <div className="flex flex-col">
          <span className="text-[8px] font-black text-white/20 uppercase tracking-widest leading-none mb-1">{method}</span>
          <span className="text-[16px] font-black text-white group-hover:text-brand-gold duration-500 tabular-nums tracking-tighter leading-none">${amount?.toFixed(2)}</span>
       </div>
    </div>
  );
}

export default function OrdersDashboard() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'pending' | 'preparing' | 'delivery' | 'issues'>('pending');

  const [couriers, setCouriers] = useState<any[]>([]);
  const [showCourierModal, setShowCourierModal] = useState(false);
  const [selectedOrderForCourier, setSelectedOrderForCourier] = useState<string | null>(null);
  const [assigningCourier, setAssigningCourier] = useState(false);

  const [activeActionOrderId, setActiveActionOrderId] = useState<string | null>(null);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [selectedOrderForIncident, setSelectedOrderForIncident] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [showTrackingModal, setShowTrackingModal] = useState(false);
  const [selectedOrderForTracking, setSelectedOrderForTracking] = useState<any>(null);

  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user: any) => {
      if (!user) return;

      // Remove complex queries to avoid Firestore index errors
      // Sort and filter locally
      const q = query(
        collection(db, "orders"), 
        where("restaurantId", "==", user.uid)
      );

      const snapUnsubscribe = onSnapshot(q, (snapshot) => {
        let data = snapshot.docs.map(doc => ({ id: doc.id, ...(doc.data() as any) }));
        
        // Filter out completed and cancelled orders for the dashboard view
        data = data.filter(o => !['delivered', 'cancelled'].includes(o.status));
        
        // Sort by createdAt desc
        data.sort((a: any, b: any) => {
          const dateA = a.createdAt ? (a.createdAt.toMillis ? a.createdAt.toMillis() : Date.now()) : Date.now();
          const dateB = b.createdAt ? (b.createdAt.toMillis ? b.createdAt.toMillis() : Date.now()) : Date.now();
          return dateB - dateA;
        });

        setOrders(data);
        setLoading(false);
        setError(null);
      }, (err) => {
        console.error("Orders sync error:", err);
        setError("ERROR DE SINCRONIZACIÓN: VERIFIQUE CONEXIÓN AURYX");
        setLoading(false);
      });

      return () => snapUnsubscribe();
    });

    return () => unsubscribe();
  }, []);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const now = new Date();
      const updateData: any = {
        status: newStatus,
        updatedAt: now
      };

      // Record specialized timestamps for the live timers
      if (newStatus === 'preparing') {
        updateData.preparingStartedAt = now;
      } else if (newStatus === 'ready' || newStatus === 'dispatched') {
        const orderSnap = orders.find(o => o.id === orderId);
        if (!orderSnap?.readyAt) {
          updateData.readyAt = now; // Finished in Kitchen
        }
        if (newStatus === 'dispatched') {
          updateData.dispatchedAt = now; // Sent to courier
        }
      }

      await updateDoc(doc(db, "orders", orderId), updateData);

      await set(ref(rtdb, `live_orders/${orderId}`), {
        ...updateData,
        updatedAt: Date.now(),
        preparingStartedAt: updateData.preparingStartedAt ? Date.now() : (orders.find(o => o.id === orderId)?.preparingStartedAt?.toMillis?.() || null),
        readyAt: updateData.readyAt ? Date.now() : (orders.find(o => o.id === orderId)?.readyAt?.toMillis?.() || null),
        dispatchedAt: updateData.dispatchedAt ? Date.now() : (orders.find(o => o.id === orderId)?.dispatchedAt?.toMillis?.() || null),
      });
    } catch (error) {
      console.error("Error updating order:", error);
    }
  };

  const markAsIncident = async (reason: string) => {
    if (!selectedOrderForIncident) return;
    const orderId = selectedOrderForIncident;
    
    // Close modal immediately for better UX
    setShowIncidentModal(false);
    setSelectedOrderForIncident(null);

    try {
      await updateDoc(doc(db, "orders", orderId), {
        status: 'issue',
        issueReason: reason,
        hadIncident: true,
        updatedAt: new Date()
      });

      await set(ref(rtdb, `live_orders/${orderId}`), {
        status: 'issue',
        issueReason: reason,
        hadIncident: true,
        updatedAt: Date.now()
      });
    } catch (error) {
      console.error("Error marking as incident:", error);
    }
  };

  const markAsDelivered = async (orderId: string) => {
    try {
      const order = orders.find(o => o.id === orderId);
      const isIncidentFinished = order?.status === 'issue' || order?.hadIncident;
      const now = new Date();

      const updateData: any = {
        status: 'delivered',
        updatedAt: now,
        deliveredAt: now,
        // Ensure all tracking milestones are preserved
        preparingStartedAt: order?.preparingStartedAt || null,
        readyAt: order?.readyAt || null,
        dispatchedAt: order?.dispatchedAt || null,
      };

      if (isIncidentFinished) {
        updateData.incidentLabel = "PEDIDO CON INCIDENCIA Y ENTREGADO DOS VECES";
      }

      await updateDoc(doc(db, "orders", orderId), updateData);
      await set(ref(rtdb, `live_orders/${orderId}`), {
        ...updateData,
        updatedAt: Date.now(),
        deliveredAt: Date.now()
      });
    } catch (error) {
      console.error("Error marking as delivered:", orderId, error);
    }
  };

  const cancelOrder = async (orderId: string) => {
    try {
      if (!confirm("¿ESTÁ SEGURO QUE DESEA CANCELAR ESTE PEDIDO?")) return;
      
      const now = new Date();
      await updateDoc(doc(db, "orders", orderId), {
        status: 'cancelled',
        updatedAt: now,
        cancelledAt: now
      });

      await set(ref(rtdb, `live_orders/${orderId}`), {
        status: 'cancelled',
        updatedAt: Date.now(),
        cancelledAt: Date.now()
      });
    } catch (error) {
           console.error("Error cancelling order:", error);
    }
  };

  const openCourierModal = async (orderId: string) => {
    setSelectedOrderForCourier(orderId);
    setShowCourierModal(true);
    try {
      // Fetch active couriers
      const q = query(collection(db, "users"), where("role", "==", "courier"), where("isActive", "==", true));
      const snapshot = await getDocs(q);
      const couriersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCouriers(couriersList);
    } catch (error) {
      console.error("Error fetching couriers:", error);
    }
  };

  const assignCourier = async (courier: any) => {
    if (!selectedOrderForCourier) return;
    const orderId = selectedOrderForCourier;
    
    // Close modal immediately for better UX
    setShowCourierModal(false);
    setSelectedOrderForCourier(null);
    
    setAssigningCourier(true);
    try {
      const newStatus = 'dispatched';
      const now = new Date();
      
      // Calculate preparation duration if moving from kitchen
      const order = orders.find(o => o.id === orderId);
      const prevAssignments = order?.assignmentCount || 0;
      const prevHistory = order?.courierHistory || [];

      const newHistoryEntry = {
        courierId: courier.id,
        courierName: courier.fullName || courier.name || "Repartidor",
        assignedAt: now
      };
      
      const updateData: any = {
        status: newStatus,
        courierId: courier.id,
        courierName: courier.fullName || courier.name || "Repartidor",
        courierPhone: courier.phone || "",
        updatedAt: now,
        readyAt: order?.readyAt || now, 
        dispatchedAt: now,
        assignmentCount: prevAssignments + 1,
        courierHistory: [...prevHistory, newHistoryEntry]
      };

      await updateDoc(doc(db, "orders", orderId), updateData);

      await set(ref(rtdb, `live_orders/${orderId}`), {
        ...updateData,
        updatedAt: Date.now(),
        readyAt: (order?.readyAt || now).getTime(),
        dispatchedAt: Date.now()
      });
    } catch (error) {
      console.error("Error asignando repartidor:", error);
    } finally {
      setAssigningCourier(false);
    }
  };

  const openTracking = (order: any) => {
    setSelectedOrderForTracking(order);
    setShowTrackingModal(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col h-[80vh] items-center justify-center text-white/20">
        <div className="relative mb-12">
            <Loader2 className="animate-spin h-20 w-20 text-brand-gold drop-shadow-[0_0_20px_rgba(197,160,89,0.5)]" />
            <div className="absolute inset-x-0 -bottom-4 h-1 bg-brand-gold/20 rounded-full overflow-hidden">
                <motion.div 
                    initial={{ x: "-100%" }}
                    animate={{ x: "100%" }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="h-full bg-brand-gold shadow-gold-glow w-1/2"
                />
            </div>
        </div>
        <p className="text-sm font-black uppercase tracking-[0.5em] animate-pulse text-brand-gold/60">SINCRONIZANDO PROTOCOLO AURYX</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col h-[70vh] items-center justify-center">
        <div className="bg-rose-500/10 border border-rose-500/30 p-12 rounded-[3.5rem] text-center max-w-lg soft-glow-card glow-red">
          <AlertCircle className="h-20 w-20 text-rose-500 mx-auto mb-8 animate-bounce icon-high-visibility text-white" strokeWidth={3} />
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-4 text-high-visibility">SISTEMA ENCRIPTADO O FUERA DE LÍNEA</h2>
          <p className="text-rose-500/60 font-black uppercase tracking-[0.2em] text-[11px] leading-relaxed">
            {error}. El núcleo de datos no responde. Reinicie la terminal o verifique sus credenciales de comercio.
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-10 bg-rose-500 text-white font-black uppercase tracking-[0.4em] py-5 px-10 rounded-2xl hover:bg-rose-600 transition-all soft-glow-button"
          >
            REINTENTAR ENLACE
          </button>
        </div>
      </div>
    );
  }

  // Handle incoming or pending statuses
  const pendingOrders = orders.filter(o => ['incoming', 'pending'].includes(o.status));
  const activeOrders = orders.filter(o => o.status === 'preparing' || o.status === 'ready');
  const deliveryOrders = orders.filter(o => ['dispatched', 'picked_up', 'delivering'].includes(o.status));
  const issueOrders = orders.filter(o => o.status === 'issue' || o.status === 'incidencia');

  return (
    <div className="space-y-12 pb-24 lg:pb-0">
      {/* Header Section with Illumination */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative p-8 rounded-[3rem] bg-white/[0.02] border border-white/5 overflow-hidden soft-glow-card">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-brand-gold/5 to-transparent pointer-events-none"></div>
        <div className="relative z-10">
          <h1 className="text-4xl font-black tracking-tighter flex items-center uppercase">
            <ShoppingBag className="mr-5 text-brand-gold h-10 w-10 drop-shadow-[0_0_15px_rgba(197,160,89,0.5)]" />
            <span className="text-white text-high-visibility">PANEL</span> 
            <span className="gold-gradient-text ml-3">OPERATIVO</span>
          </h1>
          <p className="text-white/80 font-black uppercase tracking-[0.4em] text-[11px] mt-3 ml-1 text-high-visibility">Ecosistema Auryx • Sincronización Global</p>
        </div>
        
        <div className="relative z-10 flex items-center">
           <div className="group flex items-center px-8 py-3.5 rounded-full bg-black/60 text-brand-gold text-[11px] font-black uppercase tracking-[0.2em] glow-gold-orange transition-all duration-500 hover:scale-105 cursor-pointer">
             <span className="relative flex h-2.5 w-2.5 mr-4 mt-0.5">
               <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-gold opacity-75"></span>
               <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-gold shadow-gold-glow"></span>
             </span>
             <span className="neon-text-gold">SISTEMA MAESTRO ACTIVO</span>
           </div>
        </div>
      </div>

      {/* Mobile Navigation Tabs - Redesigned for High Quality */}
      <div className="xl:hidden flex p-2.5 bg-black/60 backdrop-blur-3xl rounded-[2.2rem] border border-white/10 sticky top-24 z-30 shadow-2xl overflow-x-auto no-scrollbar decoration-none soft-glow-card">
        {[
          { id: 'pending', label: 'Pendientes', count: pendingOrders.length },
          { id: 'preparing', label: 'Cocina', count: activeOrders.length },
          { id: 'delivery', label: 'Reparto', count: deliveryOrders.length },
          { id: 'issues', label: 'Problemas', count: issueOrders.length },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex-1 flex items-center justify-center py-4 px-6 rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest transition-all duration-700 relative min-w-[140px] whitespace-nowrap soft-glow-button",
              activeTab === tab.id ? "text-brand-dark" : "text-white/30 hover:text-white"
            )}
          >
            {activeTab === tab.id && (
              <motion.div layoutId="tab-bg-premium" className="absolute inset-0 bg-brand-gold shadow-[0_0_25px_rgba(197,160,89,0.4)] rounded-[1.8rem] glow-gold-orange" />
            )}
            <span className="relative z-10 flex items-center gap-2">
              {tab.label}
              {tab.count > 0 && (
                <span className={cn(
                  "px-2.5 py-1 rounded-lg text-[10px] font-black border",
                  activeTab === tab.id ? "bg-brand-dark/10 border-brand-dark/20 text-brand-dark" : "bg-white/5 border-white/10 text-white/30"
                )}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      {/* Kanban Grid - Desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
        
        {/* Columna: Pendientes */}
        <section className={cn("flex flex-col gap-6 relative", activeTab !== 'pending' && "hidden xl:flex")}>
           <div className="absolute inset-0 halo-blue rounded-[3rem] -z-10"></div>
           <div className="flex items-center justify-between px-6 py-4 bg-black/40 border border-white/20 rounded-3xl glow-blue backdrop-blur-md soft-glow-card">
              <h2 className="text-[12px] font-black neon-text-blue uppercase tracking-[0.4em] flex items-center text-high-visibility">
                <Clock className="w-5 h-5 mr-4 text-white drop-shadow-[0_0_12px_rgba(0,243,255,0.8)] icon-high-visibility" /> PENDIENTES
              </h2>
              <span className="text-[11px] font-black text-white bg-[rgba(0,243,255,0.15)] px-5 py-2 rounded-2xl border border-[rgba(0,243,255,0.5)] glow-blue animate-pulse text-high-visibility soft-glow-button">{pendingOrders.length}</span>
           </div>
           
           <div className="space-y-6">
              {pendingOrders.length === 0 ? (
                <div className="bg-black/40 border border-white/20 rounded-[3rem] py-24 flex flex-col items-center justify-center glow-white relative overflow-hidden soft-glow-card">
                   <div className="absolute inset-0 halo-white pointer-events-none"></div>
                    <div className="w-20 h-20 rounded-3xl bg-white/[0.05] flex items-center justify-center mb-6 glow-white shadow-2xl border border-white/20">
                     <Clock className="w-10 h-10 text-white icon-high-visibility" />
                   </div>
                   <p className="text-[12px] font-black uppercase tracking-[0.4em] text-white text-high-visibility opacity-60">BANDEJA VACÍA</p>
                </div>
              ) : (
                pendingOrders.map(order => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={order.id} 
                    onClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    onDoubleClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    className="group relative glass-premium rounded-[2.5rem] overflow-hidden hover:border-[#00F3FF]/30 transition-all duration-700 glow-blue soft-glow-card cursor-pointer"
                  >
                    {/* Segmento decorativo lateral */}
                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-[#00F3FF]/60 z-20 shadow-[0_0_15px_rgba(0,243,255,0.4)]" />
                    
                    <div className="p-7 pl-12 flex items-center justify-between gap-10 relative z-10">
                        {/* Bloque de Información Izquierdo */}
                        <div className="flex-1 min-w-0">
                            {/* Primera Fila: ID y Dirección */}
                             <div className="flex items-center gap-6 mb-4">
                                <span className="text-[10px] font-black neon-text-blue uppercase tracking-[0.3em] bg-black/60 px-5 py-2 rounded-full border border-white/10 shadow-lg glow-blue">
                                   PENDIENTE • #{order.orderNumber || order.id?.slice(-6).toUpperCase()}
                                </span>
                                <div className="flex items-center gap-3 flex-1 min-w-0 font-black">
                                   <MapPin className="w-5 h-5 text-[#00F3FF]/60 shrink-0" />
                                   <p className="text-[12px] text-white/70 uppercase leading-relaxed tracking-wide line-clamp-2">
                                      {order.dropoffAddress || order.deliveryAddress}
                                   </p>
                                </div>
                             </div>

                            {/* Segunda Fila: Monto y Cronómetros */}
                            <div className="flex items-center gap-10">
                               {/* Pago */}
                               <div className="flex items-center gap-4 px-1 bg-white/[0.03] rounded-2xl pr-5 py-1">
                                  <div className="w-9 h-9 flex items-center justify-center p-1.5 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                                     <img 
                                        src={order.paymentMethod === 'PAYPAL' ? 'https://www.vectorlogo.zone/logos/paypal/paypal-icon.svg' : 
                                             order.paymentMethod === 'CASH' ? 'https://www.svgrepo.com/show/490806/cash.svg' : 
                                             'https://www.vectorlogo.zone/logos/visa/visa-icon.svg'} 
                                        alt={order.paymentMethod}
                                        className="w-full h-full object-contain"
                                     />
                                  </div>
                                  <span className="text-[20px] font-black text-white tabular-nums tracking-tighter shadow-sm">${(order.totalPrice || order.total || 0).toFixed(2)}</span>
                               </div>

                               {/* Cronómetros */}
                               <div className="flex items-center gap-10">
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.3em] mb-1 text-high-visibility">Wait Time</span>
                                     <LiveTimer 
                                         startTime={order.createdAt} 
                                         label="" 
                                         color="blue" 
                                         isRunning={true} 
                                     />
                                  </div>
                               </div>
                            </div>
                        </div>

                        {/* Botones de Control Derecho */}
                        <div className="flex items-center" onClick={(e) => { e.stopPropagation(); setActiveActionOrderId(activeActionOrderId === order.id ? null : order.id); }}>
                            <AnimatePresence mode="wait">
                               {activeActionOrderId === order.id ? (
                                  <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    className="flex flex-col gap-2"
                                  >
                                     <button 
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          cancelOrder(order.id);
                                       }}
                                       className="px-6 py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                     >
                                        <Trash2 className="w-4 h-4" />
                                        CANCELAR PEDIDO
                                     </button>
                                     <button 
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          updateOrderStatus(order.id, 'preparing');
                                       }}
                                       className="px-6 py-3 bg-[#00F3FF]/10 hover:bg-[#00F3FF] text-[#00F3FF] hover:text-black border border-[#00F3FF]/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                     >
                                        <ChefHat className="w-4 h-4" />
                                        PASAR A COCINA
                                     </button>
                                  </motion.div>
                               ) : (
                                  <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-brand-gold/20 group-hover:text-brand-gold transition-all duration-500 shadow-inner"
                                  >
                                     <ChevronRight className="w-6 h-6 transform group-hover:translate-x-1 transition-transform" />
                                  </motion.div>
                               )}
                            </AnimatePresence>
                         </div>
                      </div>
                  </motion.div>
                ))
              )}
           </div>
        </section>

        {/* Columna: Cocina */}
        <section className={cn("flex flex-col gap-6 relative", activeTab !== 'preparing' && "hidden xl:flex")}>
           <div className="absolute inset-0 halo-blue rounded-[3rem] -z-10"></div>
           <div className="flex items-center justify-between px-6 py-4 bg-black/40 border border-white/20 rounded-3xl glow-blue backdrop-blur-md soft-glow-card">
              <h2 className="text-[12px] font-black neon-text-blue uppercase tracking-[0.4em] flex items-center text-high-visibility">
                <Truck className="w-5 h-5 mr-4 text-white drop-shadow-[0_0_12px_rgba(0,243,255,0.8)] icon-high-visibility" /> COCINA
              </h2>
              <span className="text-[11px] font-black text-white bg-[rgba(0,243,255,0.15)] px-5 py-2 rounded-2xl border border-[rgba(0,243,255,0.5)] glow-blue animate-pulse text-high-visibility soft-glow-button">{activeOrders.length}</span>
           </div>
           
           <div className="space-y-6">
              {activeOrders.length === 0 ? (
                <div className="bg-black/40 border border-white/20 rounded-[3rem] py-24 flex flex-col items-center justify-center glow-white relative overflow-hidden">
                   <div className="absolute inset-0 halo-white pointer-events-none"></div>
                   <div className="w-20 h-20 rounded-3xl bg-white/[0.05] flex items-center justify-center mb-6 glow-white">
                     <Truck className="w-10 h-10 text-white icon-high-visibility" />
                   </div>
                   <p className="text-[12px] font-black uppercase tracking-[0.4em] text-white text-high-visibility">COCINA LISTA</p>
                </div>
              ) : (
                activeOrders.map(order => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={order.id} 
                    onClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    onDoubleClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    className="group relative glass-gold-premium rounded-[2.5rem] overflow-hidden hover:border-brand-gold/30 transition-all duration-700 glow-gold soft-glow-card cursor-pointer"
                  >
                    {/* Segmento decorativo lateral */}
                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-brand-gold/80 z-20 shadow-[0_0_15px_rgba(255,193,7,0.4)]" />
                    
                    <div className="p-7 pl-12 flex items-center justify-between gap-10 relative z-10">
                        {/* Bloque de Información Izquierdo */}
                        <div className="flex-1 min-w-0">
                            {/* Primera Fila: ID y Dirección */}
                             <div className="flex items-center gap-6 mb-4">
                                <span className="text-[10px] font-black neon-text-gold uppercase tracking-[0.3em] bg-black/60 px-5 py-2 rounded-full border border-white/10 shadow-lg glow-gold">
                                   COCCIÓN • #{order.orderNumber || order.id?.slice(-6).toUpperCase()}
                                </span>
                                <div className="flex items-center gap-3 flex-1 min-w-0 font-black">
                                   <MapPin className="w-5 h-5 text-brand-gold/60 shrink-0" />
                                   <p className="text-[12px] text-white/70 uppercase leading-relaxed tracking-wide line-clamp-2">
                                      {order.dropoffAddress || order.deliveryAddress}
                                   </p>
                                </div>
                             </div>

                            {/* Segunda Fila: Monto y Cronómetros */}
                            <div className="flex items-center gap-10">
                               {/* Pago */}
                               <div className="flex items-center gap-4 px-1 bg-white/[0.03] rounded-2xl pr-5 py-1">
                                  <div className="w-9 h-9 flex items-center justify-center p-1.5 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                                     <img 
                                        src={order.paymentMethod === 'PAYPAL' ? 'https://www.vectorlogo.zone/logos/paypal/paypal-icon.svg' : 
                                             order.paymentMethod === 'CASH' ? 'https://www.svgrepo.com/show/490806/cash.svg' : 
                                             'https://www.vectorlogo.zone/logos/visa/visa-icon.svg'} 
                                        alt={order.paymentMethod}
                                        className="w-full h-full object-contain"
                                     />
                                  </div>
                                  <span className="text-[20px] font-black text-white tabular-nums tracking-tighter shadow-sm">${(order.totalPrice || order.total || 0).toFixed(2)}</span>
                               </div>

                               {/* Cronómetros */}
                               <div className="flex items-center gap-10">
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.3em] mb-1 text-high-visibility">Cooking Timer</span>
                                     <LiveTimer 
                                         startTime={order.preparingStartedAt || order.createdAt} 
                                         label="" 
                                         color="gold" 
                                         isRunning={true} 
                                     />
                                  </div>
                               </div>
                            </div>
                        </div>

                        {/* Botones de Control Derecho */}
                        <div className="flex items-center" onClick={(e) => { e.stopPropagation(); setActiveActionOrderId(activeActionOrderId === order.id ? null : order.id); }}>
                            <AnimatePresence mode="wait">
                               {activeActionOrderId === order.id ? (
                                  <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20 }}
                                    className="flex flex-col gap-2"
                                  >
                                     <button 
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          cancelOrder(order.id);
                                       }}
                                       className="px-6 py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                     >
                                        <Trash2 className="w-4 h-4" />
                                        CANCELAR PEDIDO
                                     </button>
                                     <button 
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          openCourierModal(order.id);
                                       }}
                                       className="px-6 py-3 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                     >
                                        <Truck className="w-4 h-4" />
                                        ASIGNAR REPARTIDOR
                                     </button>
                                  </motion.div>
                               ) : (
                                  <motion.div 
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-brand-gold/20 group-hover:text-brand-gold transition-all duration-500 shadow-inner"
                                  >
                                     <ChevronRight className="w-6 h-6 transform group-hover:translate-x-1 transition-transform" />
                                  </motion.div>
                               )}
                            </AnimatePresence>
                         </div>
                    </div>
                  </motion.div>
                ))
              )}
           </div>
        </section>

        {/* Columna: Reparto */}
        <section className={cn("flex flex-col gap-6 relative", activeTab !== 'delivery' && "hidden xl:flex")}>
           <div className="absolute inset-0 halo-blue rounded-[3rem] -z-10"></div>
           <div className="flex items-center justify-between px-6 py-4 bg-black/40 border border-white/20 rounded-3xl glow-blue backdrop-blur-md soft-glow-card">
              <h2 className="text-[12px] font-black neon-text-blue uppercase tracking-[0.4em] flex items-center text-high-visibility">
                <Navigation className="w-5 h-5 mr-4 text-white drop-shadow-[0_0_12px_rgba(0,243,255,0.8)] icon-high-visibility" /> EN REPARTO
              </h2>
              <span className="text-[11px] font-black text-white bg-[rgba(0,243,255,0.15)] px-5 py-2 rounded-2xl border border-[rgba(0,243,255,0.5)] glow-blue animate-pulse text-high-visibility soft-glow-button">{deliveryOrders.length}</span>
           </div>
           
           <div className="space-y-6">
              {deliveryOrders.length === 0 ? (
                <div className="bg-black/40 border border-white/20 rounded-[3rem] py-24 flex flex-col items-center justify-center glow-white relative overflow-hidden soft-glow-card">
                   <div className="absolute inset-0 halo-white pointer-events-none"></div>
                   <div className="w-20 h-20 rounded-3xl bg-white/[0.05] flex items-center justify-center mb-6 glow-white soft-glow-button">
                     <Navigation className="w-10 h-10 text-white icon-high-visibility" />
                   </div>
                   <p className="text-[12px] font-black uppercase tracking-[0.4em] text-white text-high-visibility">SIN PEDIDOS ACTIVOS</p>
                </div>
              ) : (
                deliveryOrders.map(order => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={order.id} 
                    onClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    onDoubleClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    className="group relative glass-premium rounded-[2.5rem] overflow-hidden hover:border-emerald-500/30 transition-all duration-700 glow-emerald soft-glow-card cursor-pointer"
                  >
                    {/* Segmento decorativo lateral */}
                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-emerald-500/80 z-20 shadow-[0_0_15px_rgba(16,185,129,0.4)]" />
                    
                    <div className="p-7 pl-12 flex items-center justify-between gap-10 relative z-10">
                        {/* Bloque de Información Izquierdo */}
                        <div className="flex-1 min-w-0">
                            {/* Primera Fila: ID y Dirección */}
                             <div className="flex items-center gap-6 mb-4">
                                <span className="text-[10px] font-black neon-text-emerald uppercase tracking-[0.3em] bg-black/60 px-5 py-2 rounded-full border border-white/10 shadow-lg glow-emerald">
                                   TRÁNSITO • #{order.orderNumber || order.id?.slice(-6).toUpperCase()}
                                </span>
                                <div className="flex items-center gap-3 flex-1 min-w-0 font-black">
                                   <MapPin className="w-5 h-5 text-emerald-500/60 shrink-0" />
                                   <p className="text-[12px] text-white/70 uppercase leading-relaxed tracking-wide line-clamp-2">
                                      {order.dropoffAddress || order.deliveryAddress}
                                   </p>
                                </div>
                             </div>

                            {/* Segunda Fila: Monto y Cronómetros */}
                            <div className="flex items-center gap-10">
                               {/* Pago */}
                               <div className="flex items-center gap-4 px-1 bg-white/[0.03] rounded-2xl pr-5 py-1">
                                  <div className="w-9 h-9 flex items-center justify-center p-1.5 bg-black/40 rounded-xl border border-white/5 shadow-inner">
                                     <img 
                                        src={order.paymentMethod === 'PAYPAL' ? 'https://www.vectorlogo.zone/logos/paypal/paypal-icon.svg' : 
                                             order.paymentMethod === 'CASH' ? 'https://www.svgrepo.com/show/490806/cash.svg' : 
                                             'https://www.vectorlogo.zone/logos/visa/visa-icon.svg'} 
                                        alt={order.paymentMethod}
                                        className="w-full h-full object-contain"
                                     />
                                  </div>
                                  <span className="text-[20px] font-black text-white tabular-nums tracking-tighter shadow-sm">${(order.totalPrice || order.total || 0).toFixed(2)}</span>
                               </div>

                               {/* Cronómetros */}
                               <div className="flex items-center gap-10">
                                  <div className="flex flex-col">
                                     <span className="text-[8px] font-black text-white/30 uppercase tracking-[0.3em] mb-1 text-high-visibility">Transit Live</span>
                                     <LiveTimer 
                                         startTime={order.assignedAt || order.preparedAt || order.updatedAt} 
                                         label="" 
                                         color="blue" 
                                         isRunning={true} 
                                     />
                                  </div>
                               </div>
                            </div>
                        </div>

                        {/* Botones de Control Derecho */}
                        <div className="flex items-center gap-4">
                            <div className="flex items-center" onClick={(e) => { e.stopPropagation(); setActiveActionOrderId(activeActionOrderId === order.id ? null : order.id); }}>
                                <AnimatePresence mode="wait">
                                   {activeActionOrderId === order.id ? (
                                      <motion.div 
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        className="flex flex-col gap-2"
                                      >
                                         <button 
                                           onClick={(e) => {
                                              e.stopPropagation();
                                              cancelOrder(order.id);
                                           }}
                                           className="px-6 py-3 bg-rose-500/10 hover:bg-rose-500 text-rose-500 hover:text-white border border-rose-500/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                         >
                                            <Trash2 className="w-4 h-4" />
                                            CANCELAR PEDIDO
                                         </button>
                                         <button 
                                           onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedOrderForIncident(order.id);
                                              setShowIncidentModal(true);
                                           }}
                                           className="px-6 py-3 bg-amber-500/10 hover:bg-amber-500 text-amber-500 hover:text-white border border-amber-500/30 rounded-xl transition-all duration-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-3 soft-glow-button"
                                         >
                                            <AlertCircle className="w-4 h-4" />
                                            MARCAR INCIDENCIA
                                         </button>
                                      </motion.div>
                                   ) : (
                                      <motion.div 
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:bg-brand-gold/20 group-hover:text-brand-gold transition-all duration-500 shadow-inner"
                                      >
                                         <ChevronRight className="w-6 h-6 transform group-hover:translate-x-1 transition-transform" />
                                      </motion.div>
                                   )}
                                </AnimatePresence>
                            </div>

                            <button 
                               onClick={(e) => {
                                  e.stopPropagation();
                                  markAsDelivered(order.id);
                               }}
                               className="w-14 h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-brand-dark shadow-[0_10px_30px_rgba(16,185,129,0.3)] transition-all duration-500 flex items-center justify-center active:scale-95 soft-glow-button"
                            >
                               <Check size={32} strokeWidth={4} className="icon-high-visibility" />
                            </button>
                         </div>
                    </div>
                  </motion.div>
                ))
              )}
           </div>
        </section>

        {/* Columna: Incidencias */}
        <section className={cn("flex flex-col gap-6 relative", activeTab !== 'issues' && "hidden xl:flex")}>
           <div className="absolute inset-0 halo-red rounded-[3rem] -z-10"></div>
           <div className="flex items-center justify-between px-6 py-4 bg-black/40 border border-white/10 rounded-3xl glow-red backdrop-blur-md soft-glow-card">
              <h2 className="text-[12px] font-black neon-text-red uppercase tracking-[0.4em] flex items-center text-high-visibility">
                <AlertCircle className="w-5 h-5 mr-4 text-[#FF2E2E] animate-pulse drop-shadow-[0_0_12px_rgba(255,46,46,0.8)] icon-high-visibility" /> INCIDENCIAS
              </h2>
              <span className="text-[11px] font-black text-white bg-rose-500/40 px-5 py-2 rounded-2xl border border-rose-500/50 glow-red animate-pulse text-high-visibility soft-glow-button">{issueOrders.length}</span>
           </div>
           
           <div className="space-y-6">
              {issueOrders.length === 0 ? (
                <div className="bg-black/40 border border-white/20 rounded-[3rem] py-24 flex flex-col items-center justify-center glow-white relative overflow-hidden soft-glow-card">
                   <div className="absolute inset-0 halo-white pointer-events-none"></div>
                   <div className="w-20 h-20 rounded-3xl bg-white/[0.05] flex items-center justify-center mb-6 glow-white soft-glow-button">
                     <CheckCircle2 className="w-10 h-10 text-white icon-high-visibility" />
                   </div>
                   <p className="text-[12px] font-black uppercase tracking-[0.4em] text-white text-high-visibility">FLUJO OPTIMIZADO</p>
                </div>
              ) : (
                issueOrders.map(order => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    key={order.id} 
                    onClick={() => {
                        setSelectedOrderForDetails(order);
                        setShowDetailsModal(true);
                    }}
                    className="group glass-gold-premium rounded-[2rem] p-6 shadow-2xl relative overflow-hidden transition-all duration-700 glow-red soft-glow-card cursor-pointer w-full max-w-[380px] mx-auto"
                  >
                    <div className="absolute inset-0 bg-rose-500/[0.03] pointer-events-none group-hover:bg-rose-500/[0.05] duration-1000"></div>
                    
                    <div className="flex justify-between items-center mb-5 relative z-10">
                        <span className="text-[10px] font-black text-white/40 tracking-[0.2em] bg-white/[0.03] px-4 py-1.5 rounded-lg group-hover:text-brand-gold transition-colors text-high-visibility">
                          #{order?.id?.slice(-6).toUpperCase()}
                       </span>
                       <span className="text-xl font-black text-white tracking-widest drop-shadow-[0_0_10px_rgba(255,46,46,0.4)] text-high-visibility">${(order.totalPrice || order.total || 0).toFixed(2)}</span>
                    </div>
                    
                    <div className="bg-black/80 border border-rose-500/80 rounded-[1.5rem] p-5 mb-5 shadow-inner relative z-10 group-hover:glow-red transition-all duration-700 backdrop-blur-md overflow-hidden soft-glow-card">
                       <div className="absolute inset-0 bg-rose-500/20 pointer-events-none"></div>
                       <header className="flex items-center gap-3 mb-3 relative z-10">
                          <AlertCircle className="w-5 h-5 text-[#FF2E2E] shadow-red-glow-strong icon-high-visibility" />
                          <p className="text-[9px] font-black neon-text-red uppercase tracking-[0.4em] text-high-visibility">Reporte de Anomalía Crítica</p>
                       </header>
                       <p className="text-[11px] text-white/70 uppercase font-bold leading-tight tracking-normal line-clamp-2 relative z-10 text-high-visibility">{order.issueReason || order.incidentReason || 'Error Crítico sin Especificar'}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 relative z-10">
                       <button 
                         onClick={(e) => {
                           e.stopPropagation();
                           openCourierModal(order.id);
                         }}
                         className="bg-brand-gold/10 hover:bg-brand-gold text-brand-gold hover:text-brand-dark border border-brand-gold/30 text-[9px] font-black py-4 rounded-xl transition-all duration-700 uppercase tracking-[0.3em] active:scale-95 flex justify-center items-center soft-glow-button"
                       >
                         REASIGNAR
                       </button>
                       <button 
                         onClick={(e) => {
                           e.stopPropagation();
                           markAsDelivered(order.id);
                         }}
                         className="bg-emerald-500 hover:bg-emerald-400 text-brand-dark text-[9px] font-black py-4 rounded-xl transition-all duration-700 shadow-[0_10px_20px_rgba(16,185,129,0.3)] uppercase tracking-[0.3em] active:scale-95 flex justify-center items-center soft-glow-button"
                       >
                         FORZAR CIERRE
                       </button>
                    </div>
                  </motion.div>
                ))
              )}
           </div>
        </section>
      </div>

      {/* Courier Assignment Modal */}
      <AnimatePresence>
        {showCourierModal && (
           <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/90 backdrop-blur-xl" 
                onClick={() => setShowCourierModal(false)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                className="relative bg-brand-surface border border-brand-gold/20 w-full max-w-xl rounded-[3rem] shadow-[0_0_100px_rgba(197,160,89,0.1)] overflow-hidden p-10"
              >
                 <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-brand-gold/5 blur-[120px] -mr-48 -mt-48 rounded-full pointer-events-none"></div>
                 <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-brand-gold/3 blur-[100px] -ml-32 -mb-32 rounded-full pointer-events-none"></div>

                 <div className="flex justify-between items-start mb-10 relative z-10">
                    <div>
                       <h2 className="text-3xl font-black text-white uppercase tracking-tighter text-high-visibility">
                          Logística <span className="text-brand-gold italic">Auryx</span>
                       </h2>
                       <p className="text-white/80 text-[11px] font-black uppercase tracking-[0.3em] mt-3 text-high-visibility">Agentes de entrega disponibles en tiempo real.</p>
                    </div>
                    <button 
                      onClick={() => setShowCourierModal(false)} 
                      className="p-4 bg-white/5 hover:bg-brand-gold/20 rounded-full text-white/40 hover:text-brand-gold transition-all duration-500 active:scale-90"
                    >
                       <X className="w-6 h-6" />
                    </button>
                 </div>
                 
                 <div className="space-y-4 relative z-10 max-h-[55vh] overflow-y-auto pr-3 custom-scrollbar">
                    {couriers.length === 0 ? (
                       <div className="text-center py-24 px-8 bg-white/[0.01] rounded-[2.5rem] border border-white/5 flex flex-col items-center">
                          <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-6">
                            <Truck className="w-10 h-10 text-white/10" />
                          </div>
                          <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.3em]">Red de repartidores inactiva</p>
                       </div>
                    ) : (
                       couriers.map(courier => (
                          <div 
                            key={courier.id} 
                            onClick={() => assignCourier(courier)}
                            className="group flex flex-row items-center justify-between p-6 bg-white/[0.02] hover:bg-brand-gold/10 border border-white/5 hover:border-brand-gold/30 rounded-[2rem] cursor-pointer transition-all duration-700 active:scale-[0.97] soft-glow-card"
                          >
                             <div className="flex items-center gap-6">
                               <div className="relative">
                                  <div className="w-16 h-16 rounded-2xl bg-brand-dark border border-white/5 flex items-center justify-center text-brand-gold shadow-2xl group-hover:shadow-gold-glow transition-all duration-700 soft-glow-button">
                                     <User className="w-8 h-8" />
                                  </div>
                                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-brand-gold rounded-full border-4 border-brand-surface soft-glow-button"></div>
                               </div>
                               <div>
                                  <h3 className="text-base font-black text-white group-hover:text-brand-gold transition-colors uppercase tracking-[0.1em] text-high-visibility">{courier.name || courier.fullName}</h3>
                                  <div className="flex items-center mt-2.5">
                                     <span className="text-[10px] font-black text-brand-gold uppercase tracking-[0.2em] flex items-center text-high-visibility">
                                        <Phone className="w-3.5 h-3.5 mr-2 icon-high-visibility" />
                                        {courier.phone || "Canal Seguro"}
                                     </span>
                                  </div>
                               </div>
                             </div>
                             
                             <div className="h-12 w-12 rounded-full bg-white/5 group-hover:bg-brand-gold flex items-center justify-center text-transparent group-hover:text-brand-dark transition-all duration-500 transform translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 shadow-[0_0_20px_rgba(197,160,89,0.4)] soft-glow-button">
                                <CheckCircle2 className="w-7 h-7" />
                             </div>
                          </div>
                       ))
                    )}
                 </div>
              </motion.div>
           </div>
        )}
      </AnimatePresence>

      {/* Incident Modal */}
      <AnimatePresence>
        {showIncidentModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl" 
              onClick={() => setShowIncidentModal(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="relative bg-brand-surface border border-rose-500/20 w-full max-w-xl rounded-[3rem] shadow-[0_0_100px_rgba(244,63,94,0.1)] overflow-hidden p-10"
            >
              <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-rose-500/5 blur-[120px] -mr-48 -mt-48 rounded-full pointer-events-none"></div>

              <div className="flex justify-between items-start mb-10 relative z-10">
                <div>
                  <h2 className="text-3xl font-black text-white uppercase tracking-tighter">
                     Reportar <span className="text-rose-500 italic">Incidencia</span>
                  </h2>
                  <p className="text-white/30 text-[11px] font-black uppercase tracking-[0.3em] mt-3">Gestión de interrupciones en el servicio.</p>
                </div>
                <button 
                  onClick={() => setShowIncidentModal(false)} 
                  className="p-4 bg-white/5 hover:bg-rose-500/20 rounded-full text-white/40 hover:text-rose-500 transition-all duration-500 active:scale-90"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4 relative z-10">
                {[
                  { id: 1, label: "Error de Logística (Ruta)", value: "PROBLEMA EN RUTA", icon: Navigation },
                  { id: 2, label: "Falla en Destino (Entrega)", value: "PROBLEMA EN ENTREGA", icon: MapPin },
                  { id: 3, label: "Inconsistencia de Pedido", value: "PEDIDO INCOMPLETO", icon: AlertCircle }
                ].map((option) => (
                  <button
                    key={option.id}
                    onClick={() => markAsIncident(option.value)}
                    className="w-full text-left p-8 bg-white/[0.02] hover:bg-rose-500/10 border border-white/5 hover:border-rose-500/30 rounded-[2.2rem] transition-all duration-700 active:scale-[0.98] group soft-glow-card"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-6">
                         <div className="w-14 h-14 rounded-2xl bg-brand-dark border border-white/5 flex items-center justify-center text-rose-500/40 group-hover:text-rose-500 group-hover:shadow-[0_0_20px_rgba(244,63,94,0.2)] transition-all duration-700 soft-glow-button">
                            <option.icon className="w-7 h-7" />
                         </div>
                         <span className="text-sm font-black text-white/50 group-hover:text-white tracking-[0.1em] uppercase transition-colors text-high-visibility">{option.label}</span>
                      </div>
                      <ChevronRight className="w-7 h-7 text-white/5 group-hover:text-rose-500 transform transition-all duration-700 group-hover:translate-x-3 icon-high-visibility" />
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <TrackingModal 
        isOpen={showTrackingModal} 
        onClose={() => setShowTrackingModal(false)} 
        order={selectedOrderForTracking} 
      />

      <OrderDetailsModal 
        isOpen={showDetailsModal} 
        onClose={() => setShowDetailsModal(false)} 
        order={selectedOrderForDetails}
        onReportIncident={(id) => {
           setSelectedOrderForIncident(id);
           setShowIncidentModal(true);
        }}
        onReassign={(id) => {
           openCourierModal(id);
        }}
        onStatusUpdate={updateOrderStatus}
        onCancelOrder={cancelOrder}
        onMarkDelivered={markAsDelivered}
      />
    </div>
  );
}

function OrderDetailsModal({ 
  isOpen, 
  onClose, 
  order, 
  onReportIncident, 
  onReassign,
  onStatusUpdate,
  onCancelOrder,
  onMarkDelivered
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  order: any,
  onReportIncident?: (id: string) => void,
  onReassign?: (id: string) => void,
  onStatusUpdate?: (id: string, status: string) => void,
  onCancelOrder?: (id: string) => void,
  onMarkDelivered?: (id: string) => void
}) {
  if (!order) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/95 backdrop-blur-3xl" 
            onClick={onClose}
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            className="relative bg-[#080808] border border-white/10 w-full max-w-2xl rounded-[3.5rem] shadow-2xl overflow-hidden p-0 soft-glow-card"
          >
             {/* Header */}
             <div className="p-10 border-b border-white/5 bg-gradient-to-r from-brand-gold/5 via-transparent to-transparent">
                <div className="flex justify-between items-start">
                   <div>
                      <div className="flex items-center gap-4 mb-2">
                        <span className="text-[10px] font-black text-brand-gold bg-brand-gold/10 px-4 py-1.5 rounded-full border border-brand-gold/20 uppercase tracking-[0.3em]">Protocolo Auryx</span>
                        <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">#{order.id?.slice(-8).toUpperCase()}</span>
                      </div>
                      <h2 className="text-4xl font-black text-white uppercase tracking-tighter">
                         DETALLES DEL <span className="gold-gradient-text">PEDIDO</span>
                      </h2>
                   </div>
                   <button 
                     onClick={onClose} 
                     className="p-4 bg-white/5 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-all soft-glow-button"
                   >
                      <X className="w-6 h-6" />
                   </button>
                </div>
             </div>

             {/* Content */}
             <div className="p-10 max-h-[70vh] overflow-y-auto custom-scrollbar space-y-10">
                {/* Cliente & Contacto */}
                <section>
                   <h3 className="text-[11px] font-black text-white/20 uppercase tracking-[0.5em] mb-6">Información del Cliente</h3>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl flex items-center gap-5">
                         <div className="w-14 h-14 rounded-2xl bg-brand-gold/10 flex items-center justify-center text-brand-gold">
                            <User size={24} />
                         </div>
                         <div>
                            <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Nombre Completo</p>
                            <p className="text-lg font-black text-white uppercase tracking-tight">{order.customerName || "Cliente Auryx"}</p>
                         </div>
                      </div>
                      <div className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl flex items-center gap-5">
                         <div className="w-14 h-14 rounded-2xl bg-[#00F3FF]/10 flex items-center justify-center text-[#00F3FF]">
                            <Phone size={24} />
                         </div>
                         <div>
                            <p className="text-[8px] font-black text-white/30 uppercase tracking-widest mb-1">Contacto Directo</p>
                            <p className="text-lg font-black text-[#00F3FF] tabular-nums tracking-tight">{order.customerPhone || "Sin número registrado"}</p>
                         </div>
                      </div>
                   </div>
                </section>

                {/* Localización */}
                <section>
                   <h3 className="text-[11px] font-black text-white/20 uppercase tracking-[0.5em] mb-6">Ubicación de Entrega</h3>
                   <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[2.5rem] flex items-start gap-6">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                         <MapPin size={24} />
                      </div>
                      <div>
                         <p className="text-xl font-black text-white uppercase tracking-tight leading-snug">
                            {order.dropoffAddress || order.deliveryAddress}
                         </p>
                         <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mt-3">Zona de Operación: {order.zone || "No Especificada"}</p>
                      </div>
                   </div>
                </section>

                {/* Tiempos & Cronometría */}
                <section>
                   <h3 className="text-[11px] font-black text-white/20 uppercase tracking-[0.5em] mb-6">Cronometría Operativa</h3>
                   <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-black/40 border border-white/5 p-5 rounded-2xl">
                         <LiveTimer startTime={order.createdAt} label="Total Transcurrido" color="blue" />
                      </div>
                      <div className="bg-black/40 border border-white/5 p-5 rounded-2xl">
                         <LiveTimer 
                            startTime={order.preparingStartedAt} 
                            label="Tiempo Cocina" 
                            color="gold" 
                            isRunning={order.status === 'preparing'}
                            endTime={order.readyAt}
                         />
                      </div>
                      <div className="bg-black/40 border border-white/5 p-5 rounded-2xl">
                         <LiveTimer 
                            startTime={order.dispatchedAt} 
                            label="Tiempo Reparto" 
                            color="emerald" 
                            isRunning={order.status === 'dispatched' || order.status === 'delivering' || order.status === 'picked_up'}
                            endTime={order.deliveredAt}
                         />
                      </div>
                      <div className="bg-black/40 border border-white/5 p-5 rounded-2xl">
                         <span className="text-[7px] font-black text-white/20 tracking-[0.2em] uppercase mb-0.5">Estado Global</span>
                         <span className="block text-[14px] font-black text-[#FFBF00] tracking-tighter uppercase">{order.status}</span>
                      </div>
                   </div>
                </section>

                {/* Incidencias & Reasignaciones */}
                <section>
                   <div className="flex items-center justify-between mb-6">
                      <h3 className="text-[11px] font-black text-white/20 uppercase tracking-[0.5em]">Historial de Reparto</h3>
                      <div className="flex items-center gap-2 px-4 py-1.5 bg-white/5 rounded-full border border-white/10">
                         <span className="text-[9px] font-black text-white/40 uppercase tracking-widest">Asignaciones:</span>
                         <span className="text-[11px] font-black text-white">{order.assignmentCount || 1}</span>
                      </div>
                   </div>
                   
                   <div className="space-y-3">
                      {order.courierHistory && order.courierHistory.length > 0 ? (
                        order.courierHistory.map((h: any, i: number) => (
                           <div key={i} className="flex items-center justify-between p-5 bg-white/[0.02] border border-white/5 rounded-2xl">
                              <div className="flex items-center gap-4">
                                 <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20">
                                    <Truck size={18} />
                                 </div>
                                 <div>
                                    <p className="text-[12px] font-black text-white uppercase">{h.courierName}</p>
                                    <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mt-0.5">Asignado: {h.assignedAt?.toDate?.().toLocaleString() || new Date(h.assignedAt).toLocaleString()}</p>
                                 </div>
                              </div>
                              {order.hadIncident && i === order.courierHistory.length - 1 && (
                                 <div className="flex items-center gap-2 text-rose-500 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20">
                                    <AlertCircle size={14} />
                                    <span className="text-[9px] font-black uppercase tracking-widest">INCIDENCIA REPORTADA</span>
                                 </div>
                              )}
                           </div>
                        ))
                      ) : (
                        <div className="flex items-center gap-4 p-5 bg-white/[0.02] border border-white/5 rounded-2xl">
                           <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/20">
                              <User size={18} />
                           </div>
                           <div>
                              <p className="text-[12px] font-black text-white uppercase">{order.courierName || "Sin Repartidor"}</p>
                              <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mt-0.5">Asignación Inicial</p>
                           </div>
                        </div>
                      )}
                      
                      {order.hadIncident && (
                         <div className="mt-6 p-6 bg-rose-500/10 border border-rose-500/30 rounded-[2rem] glow-red">
                            <div className="flex items-center gap-3 mb-3">
                               <AlertCircle className="text-rose-500" size={20} />
                               <span className="text-[11px] font-black text-rose-500 uppercase tracking-[0.3em]">Detalle de Incidencia</span>
                            </div>
                            <p className="text-white font-black uppercase tracking-tight text-lg">{order.issueReason || "Problema en el servicio"}</p>
                         </div>
                      )}
                   </div>
                 </section>
              </div>

              <div className="p-8 border-t border-white/5 bg-black/40 flex flex-wrap gap-4">
                <button 
                  onClick={onClose}
                  className="flex-1 min-w-[140px] bg-white/5 hover:bg-white/10 text-white font-black uppercase tracking-[0.4em] py-4 rounded-2xl transition-all soft-glow-button"
                >
                  CERRAR
                </button>

                {/* Cancel Action */}
                {!['delivered', 'cancelled', 'issue'].includes(order.status) && onCancelOrder && (
                   <button 
                     onClick={() => {
                        onClose();
                        onCancelOrder(order.id);
                     }}
                     className="px-8 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 font-black uppercase tracking-[0.3em] py-4 rounded-2xl transition-all soft-glow-button"
                   >
                     CANCELAR
                   </button>
                )}

                {/* Status Transitions */}
                {['incoming', 'pending'].includes(order.status) && onStatusUpdate && (
                   <button 
                     onClick={() => {
                        onClose();
                        onStatusUpdate(order.id, 'preparing');
                     }}
                     className="flex-[2] min-w-[200px] bg-[#00F3FF] text-black font-black uppercase tracking-[0.4em] py-4 rounded-2xl transition-all shadow-[0_0_30px_rgba(0,243,255,0.4)] soft-glow-button"
                   >
                     INICIAR PREPARACIÓN
                   </button>
                )}

                {order.status === 'preparing' && onStatusUpdate && (
                   <button 
                     onClick={() => {
                        onClose();
                        onStatusUpdate(order.id, 'ready');
                     }}
                     className="flex-[2] min-w-[200px] bg-brand-gold text-brand-dark font-black uppercase tracking-[0.4em] py-4 rounded-2xl transition-all shadow-gold-glow-large soft-glow-button"
                   >
                     LISTO PARA REPARTO
                   </button>
                )}

                {['ready', 'dispatched', 'delivering', 'picked_up'].includes(order.status) && onMarkDelivered && (
                   <button 
                     onClick={() => {
                        onClose();
                        onMarkDelivered(order.id);
                     }}
                     className="flex-[2] min-w-[200px] bg-emerald-500 text-black font-black uppercase tracking-[0.4em] py-4 rounded-2xl transition-all shadow-[0_0_30px_rgba(16,185,129,0.4)] soft-glow-button"
                   >
                     FINALIZAR ENTREGA
                   </button>
                )}

                {['preparing', 'ready', 'dispatched', 'delivering', 'picked_up'].includes(order.status) && onReportIncident && (
                   <button 
                     onClick={() => {
                        onClose();
                        onReportIncident(order.id);
                     }}
                     className="px-6 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 font-black uppercase tracking-[0.3em] py-4 rounded-2xl transition-all soft-glow-button"
                   >
                     INCIDENCIA
                   </button>
                )}

                {order.status === 'issue' && onReassign && (
                   <button 
                     onClick={() => {
                        onClose();
                        onReassign(order.id);
                     }}
                     className="flex-[2] min-w-[200px] bg-brand-gold text-brand-dark font-black uppercase tracking-[0.4em] py-4 rounded-2xl transition-all shadow-gold-glow-large soft-glow-button"
                   >
                     REASIGNAR REPARTIDOR
                   </button>
                )}
             </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
