"use client";

import { useEffect, useState, useRef } from "react";
import { rtdb } from "@/lib/firebase";
import { ref, onValue, off } from "firebase/database";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Navigation, Phone, User, X, Clock, Navigation2, Activity, Shield, Store, Loader2, Maximize2, Layers } from "lucide-react";
import dynamic from "next/dynamic";
import "leaflet/dist/leaflet.css";

import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";

interface TrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
}

// Helper component that will only be rendered inside MapContainer on the client
function MapRefocuser({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (center && map) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

export default function TrackingModal({ isOpen, onClose, order }: TrackingModalProps) {
  const [courierLocation, setCourierLocation] = useState<{lat: number, lng: number} | null>(null);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [L, setL] = useState<any>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      import("leaflet").then((leaflet) => {
        setL(leaflet.default);
        setIsMapReady(true);
      });
    }
  }, []);

  useEffect(() => {
    if (!order?.courierId || !isOpen) return;

    const locRef = ref(rtdb, `live_locations/${order.courierId}`);
    const unsubscribe = onValue(locRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setCourierLocation({ lat: data.lat, lng: data.lng });
        setLastUpdate(data.timestamp);
      }
    });

    return () => off(locRef, "value", unsubscribe);
  }, [order?.courierId, isOpen]);

  if (!isOpen) return null;

  const defaultCenter: [number, number] = [6.2442, -75.5812]; // Default location (Medellin)
  const currentPos: [number, number] = courierLocation ? [courierLocation.lat, courierLocation.lng] : defaultCenter;

  const courierIcon = L ? new L.Icon({
    iconUrl: "https://cdn-icons-png.flaticon.com/512/854/854878.png", // Delivery icon
    iconSize: [45, 45],
    iconAnchor: [22, 45],
    popupAnchor: [0, -45],
    className: "glow-gold-icon"
  }) : null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-0 md:p-4">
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
        className="relative bg-brand-surface border border-white/10 w-full max-w-6xl h-full md:h-[85vh] md:rounded-[4rem] shadow-[0_0_150px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col md:flex-row transition-all duration-700"
      >
        {/* Real Dynamic Map - Luxury Tech Edition */}
        <div className="flex-1 h-[45vh] md:h-full bg-black relative group overflow-hidden">
           
           {/* Map Mask Gradients for Premium Look */}
           <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/80 to-transparent z-10 pointer-events-none"></div>
           <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent z-10 pointer-events-none"></div>
           <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-black/80 to-transparent z-10 pointer-events-none"></div>

           {/* Interactive Overlay Info */}
           <div className="absolute top-10 left-10 z-20 flex gap-4">
              <div className="bg-black/60 backdrop-blur-xl border border-brand-gold/20 px-6 py-3 rounded-2xl flex items-center gap-4 shadow-2xl">
                 <div className="w-2.5 h-2.5 rounded-full bg-brand-gold shadow-gold-glow animate-ping"></div>
                 <span className="text-[10px] font-black text-brand-gold uppercase tracking-[0.4em]">SISTEMA LIVE ACTIVO</span>
              </div>
              <div className="bg-black/60 backdrop-blur-xl border border-white/10 px-6 py-3 rounded-2xl flex items-center gap-4 shadow-2xl hidden md:flex">
                 <Layers size={14} className="text-white/40" />
                 <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em]">CAPA SATELITAL AURYX</span>
              </div>
           </div>

           <div className="absolute bottom-10 right-10 z-20">
              <button className="bg-brand-gold text-brand-dark p-4 rounded-2xl shadow-gold-glow active:scale-90 transition-all">
                 <Maximize2 size={20} />
              </button>
           </div>

           {/* Leaflet Map Logic */}
           {isMapReady && (
             <div className="h-full w-full grayscale contrast-[1.2] invert brightness-[0.8] mix-blend-screen opacity-90 transition-all duration-1000">
               <MapContainer 
                 center={currentPos} 
                 zoom={16} 
                 scrollWheelZoom={true} 
                 className="h-full w-full"
                 zoomControl={false}
               >
                 <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; CARTO'
                 />
                 {courierLocation && courierIcon && (
                    <Marker position={currentPos} icon={courierIcon}>
                       <Popup>
                          <div className="bg-brand-dark p-2 rounded-lg font-black text-[10px] text-brand-gold uppercase">
                             COURIER: {order?.courierName}
                          </div>
                       </Popup>
                    </Marker>
                 )}
                 <MapRefocuser center={currentPos} />
               </MapContainer>
             </div>
           )}

           {/* Loading State Overlay */}
           {!courierLocation && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-30">
                 <div className="text-center">
                    <Loader2 className="w-16 h-16 text-brand-gold animate-spin mx-auto mb-8 drop-shadow-[0_0_20px_rgba(197,160,89,0.8)]" />
                    <h4 className="text-brand-gold font-black uppercase text-[12px] tracking-[0.6em] animate-pulse">TRIANGULACIÓN GPS SATELITAL...</h4>
                    <p className="text-white/20 text-[9px] font-black uppercase mt-4 tracking-widest">Estableciendo enlace con terminal móvil #492</p>
                 </div>
              </div>
           )}
        </div>

        {/* Intelligence Sidebar - Premium Dark Layout */}
        <div className="w-full md:w-[450px] p-8 md:p-14 flex flex-col justify-between relative bg-[#050505] overflow-y-auto no-scrollbar border-t md:border-t-0 md:border-l border-white/5">
           <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-brand-gold/5 blur-[150px] rounded-full pointer-events-none"></div>

           <div>
              <div className="flex justify-between items-start mb-16">
                 <div className="relative">
                    <div className="flex items-center gap-3 mb-4">
                       <div className="w-2 h-2 rounded-full bg-brand-gold shadow-gold-glow"></div>
                       <span className="text-[10px] font-black text-brand-gold/60 uppercase tracking-[0.4em]">CÓDIGO: {order?.id?.slice(-8).toUpperCase()}</span>
                    </div>
                    <h3 className="text-4xl font-black text-white uppercase tracking-tighter leading-none">
                       TRACKING <br />
                       <span className="gold-gradient-text">BIOMÉTRICO</span>
                    </h3>
                 </div>
                 <button 
                   onClick={onClose}
                   className="p-5 bg-white/5 hover:bg-brand-gold text-white/40 hover:text-brand-dark rounded-3xl transition-all duration-500 active:scale-90 group"
                 >
                    <X className="w-6 h-6 transform group-hover:rotate-90 duration-500" />
                 </button>
              </div>

              <div className="space-y-12">
                 <div className="relative p-8 bg-black/40 border border-brand-gold/20 rounded-[2.5rem] shadow-gold-glow flex items-center gap-6 overflow-hidden group hover:border-brand-gold/40 transition-all duration-700">
                    <div className="absolute inset-0 bg-gradient-to-r from-brand-gold/10 to-transparent pointer-events-none"></div>
                    <div className="w-16 h-16 rounded-2xl bg-brand-gold flex items-center justify-center text-brand-dark shadow-gold-glow relative z-10">
                       <Navigation2 className="w-8 h-8 fill-brand-dark" />
                    </div>
                    <div className="relative z-10">
                       <p className="text-[10px] font-black text-brand-gold uppercase tracking-[0.3em] mb-2 opacity-80">ESTADO DEL VECTOR</p>
                       <p className="text-xl font-black text-white uppercase tracking-wider group-hover:neon-text-gold duration-700">
                          {order?.status === 'dispatched' ? 'Rumbo al Comercio' : 'Rumbo al Cliente'}
                       </p>
                    </div>
                 </div>

                 <div className="grid grid-cols-1 gap-10">
                    <div className="flex items-center gap-8 group">
                       <div className="w-16 h-16 rounded-[1.5rem] bg-white/5 border border-white/10 flex items-center justify-center text-white/20 group-hover:text-brand-gold group-hover:border-brand-gold/30 group-hover:glow-gold transition-all duration-700">
                          <User size={28} />
                       </div>
                       <div>
                          <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.4em] mb-2">Operador Logístico</p>
                          <p className="text-lg font-black text-white uppercase tracking-widest text-high-visibility">{order?.courierName || 'IDENTIFICANDO...'}</p>
                       </div>
                    </div>

                    <div className="flex items-center gap-8 group">
                       <div className="w-16 h-16 rounded-[1.5rem] bg-white/5 border border-white/10 flex items-center justify-center text-white/20 group-hover:text-brand-gold group-hover:border-brand-gold/30 group-hover:glow-gold transition-all duration-700">
                          <Phone size={28} />
                       </div>
                       <div>
                          <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.4em] mb-2">Línea de Enlace</p>
                          <p className="text-lg font-black text-white uppercase tracking-widest text-high-visibility">{order?.courierPhone || 'ENCRIPTADA'}</p>
                       </div>
                    </div>

                    <div className="flex items-center gap-8 p-8 bg-white/[0.02] rounded-[2.5rem] border border-white/5 group hover:bg-white/[0.04] transition-all duration-700 relative overflow-hidden">
                       <div className="absolute top-0 right-0 w-2 h-full bg-brand-gold/20 transform skew-x-12 translate-x-1 group-hover:bg-brand-gold transition-all duration-700"></div>
                       <Clock className="text-brand-gold w-8 h-8 animate-pulse shadow-gold-glow" />
                       <div>
                          <p className="text-[11px] font-black text-white/20 uppercase tracking-[0.4em] mb-2">Última Transmisión</p>
                          <p className="text-sm font-black text-brand-gold uppercase tracking-[0.2em] leading-none">
                            {lastUpdate ? new Date(lastUpdate).toLocaleTimeString() : 'Buscando satélite...'}
                          </p>
                       </div>
                    </div>
                 </div>
              </div>
           </div>

           <div className="mt-20 flex flex-col gap-6">
              <div className="flex items-center gap-4 px-4 py-3 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                 <Shield className="w-4 h-4 text-emerald-500" />
                 <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Canal Zero-Knowledge v2.1</span>
              </div>
              <button 
                 onClick={onClose}
                 className="w-full bg-white hover:bg-brand-gold text-brand-dark font-black uppercase text-[12px] tracking-[0.6em] py-7 rounded-[2rem] transition-all duration-700 shadow-[0_20px_50px_rgba(0,0,0,0.5)] active:scale-95 glow-white hover:glow-gold"
              >
                 FINALIZAR VISTA
              </button>
           </div>
        </div>
      </motion.div>

      <style jsx global>{`
        .glow-gold-icon {
          filter: drop-shadow(0 0 15px rgba(197, 160, 89, 0.9)) brightness(1.2);
        }
        .leaflet-container {
          background: #000 !important;
        }
        .leaflet-popup-content-wrapper {
          background: #050505 !important;
          color: white !important;
          border: 1px solid rgba(197, 160, 89, 0.3);
          border-radius: 1rem !important;
        }
        .leaflet-popup-tip {
          background: #050505 !important;
          border: 1px solid rgba(197, 160, 89, 0.3);
        }
      `}</style>
    </div>
  );
}
