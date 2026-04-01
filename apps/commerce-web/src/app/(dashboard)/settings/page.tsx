"use client";

import { useState, useEffect } from "react";
import { 
  Settings as SettingsIcon, 
  Store, 
  Bell, 
  Smartphone, 
  Save, 
  Loader2, 
  Check, 
  MapPin, 
  Shield, 
  Activity, 
  Laptop, 
  Smartphone as PhoneIcon, 
  ChevronRight, 
  ShoppingBag, 
  Clock, 
  ShieldAlert,
  Zap,
  Globe,
  Wifi,
  Lock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { auth, db } from "@/lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("profile");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  
  // Profile Data
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [photoURL, setPhotoURL] = useState("");

  useEffect(() => {
    const fetchUserData = async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setCompanyName(data.companyName || data.fullName || "ESTABLECIMIENTO");
          setPhone(data.phone || "");
          setDescription(data.description || "SIN DESCRIPCIÓN");
          setAddress(data.address || "UBICACIÓN NO REGISTRADA");
          setPhotoURL(data.photoURL || "");
        }
      } catch (err) {
        console.error("Error fetching user Data:", err);
      }
    };
    fetchUserData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) return;

    setLoading(true);
    try {
        await updateDoc(doc(db, "users", user.uid), {
            phone,
            updatedAt: new Date()
        });
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
        console.error("Error updating profile", err);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto space-y-12 pb-24 relative">
      {/* Background Illumination */}
      <div className="absolute -top-40 -left-40 w-[600px] h-[600px] bg-brand-gold/5 rounded-full blur-[200px] pointer-events-none opacity-40"></div>
      
      {/* Premium Header Container */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10 relative z-10 px-4">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-1 bg-brand-gold rounded-full"></div>
            <span className="text-[10px] font-black uppercase tracking-[0.5em] text-brand-gold/60">CORPORATE SUITE v4.0</span>
          </div>
          <h1 className="text-5xl sm:text-7xl font-black text-white tracking-tighter uppercase leading-none text-high-visibility">
            CONTROL <br />
            <span className="gold-gradient-text">ESTRATÉGICO</span>
          </h1>
          <p className="text-white/80 font-black uppercase tracking-[0.4em] text-[11px] mt-6 flex items-center gap-3 text-high-visibility">
             <Activity className="w-4 h-4 text-brand-gold icon-high-visibility" /> GESTIÓN DE SEGURIDAD Y PERFIL EMPRESARIAL
          </p>
        </div>
        
        <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
                <p className="text-[9px] font-black text-white/20 uppercase tracking-widest mb-1">PROTECCIÓN ACTIVA</p>
                <p className="text-[11px] font-black text-white uppercase tracking-tighter">ENCRIPTACIÓN AES-256</p>
            </div>
            <div className="w-20 h-20 rounded-[2.5rem] bg-brand-gold flex items-center justify-center shadow-gold-glow border border-white/20">
              <Lock className="w-8 h-8 text-black" />
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 relative z-10">
        
        {/* Navigation Sidebar */}
        <div className="lg:col-span-4 space-y-8">
            <div className="flex flex-col gap-3 glass-gold-premium rounded-[3.5rem] p-8 border border-white/5 soft-glow-card">
                {[
                    { id: 'profile', label: 'Establecimiento', icon: Store },
                    { id: 'notifs', label: 'Transmisiones', icon: Bell },
                    { id: 'devices', label: 'Seguridad', icon: Shield },
                ].map((item) => (
                    <button 
                        key={item.id}
                        onClick={() => setActiveSection(item.id)}
                        className={cn(
                            "w-full flex items-center gap-6 p-6 rounded-[2rem] transition-all duration-700 group relative soft-glow-button",
                            activeSection === item.id 
                            ? "bg-brand-gold text-brand-dark shadow-gold-glow scale-[1.02]" 
                            : "text-white/30 hover:text-white hover:bg-white/5"
                        )}
                    >
                        <div className={cn(
                            "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-700",
                            activeSection === item.id ? "bg-black/10" : "bg-white/5 group-hover:bg-brand-gold/10 group-hover:text-brand-gold"
                        )}>
                           <item.icon size={22} className={cn("transition-transform duration-700", activeSection === item.id && "scale-110")} />
                        </div>
                        <div className="text-left">
                            <p className={cn("text-[11px] font-black uppercase tracking-[0.2em] text-high-visibility", activeSection === item.id ? "text-brand-dark" : "text-white")}>{item.label}</p>
                        </div>
                    </button>
                ))}
            </div>
            
            <div className="glass-gold-premium rounded-[3.5rem] p-10 nitido-border relative overflow-hidden group border-brand-gold/10 soft-glow-card">
                <div className="absolute top-0 right-0 w-40 h-40 bg-brand-gold/5 blur-[80px] rounded-full group-hover:bg-brand-gold/10 transition-all duration-700"></div>
                <div className="w-14 h-14 bg-brand-gold/10 rounded-2xl flex items-center justify-center mb-8 border border-brand-gold/20 soft-glow-button">
                    <ShieldAlert className="w-8 h-8 text-brand-gold" />
                </div>
                <h4 className="text-white font-black text-sm uppercase tracking-[0.2em] mb-3">Soporte VIP</h4>
                <p className="text-[11px] font-bold text-white/30 uppercase tracking-[0.15em] leading-loose mb-10">
                    Acceso prioritario a nuestro departamento de ingeniería para ajustes estructurales de su establecimiento.
                </p>
                <button type="button" className="w-full py-5 bg-white/5 hover:bg-white/10 rounded-2xl text-brand-gold text-[10px] font-black uppercase tracking-[0.4em] transition-all flex items-center justify-center gap-3 border border-white/5 soft-glow-button">
                    CONTACTAR <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>

        {/* Actionable Content Area */}
        <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {/* PROFILE SECTION */}
              {activeSection === 'profile' && (
                <motion.form 
                  key="profile"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -30 }}
                  onSubmit={handleSubmit} 
                  className="glass-gold-premium rounded-[4rem] p-10 sm:p-20 nitido-border shadow-3xl space-y-16 relative overflow-hidden border-brand-gold/5 soft-glow-card"
                >
                    <div className="absolute -top-20 -right-20 w-[600px] h-[600px] bg-brand-gold/5 blur-[200px] rounded-full pointer-events-none"></div>

                    {/* Establishment ID Card */}
                    <div className="flex flex-col sm:flex-row items-center gap-12 relative z-10 pb-16 border-b border-white/5">
                        <div className="relative group">
                            <div className="w-40 h-40 rounded-[3.5rem] bg-gradient-to-tr from-brand-gold to-[#E2C27D] p-1.5 shadow-gold-glow transition-transform duration-1000 group-hover:rotate-6 soft-glow-card">
                                <div className="w-full h-full rounded-[3.2rem] bg-brand-dark flex items-center justify-center overflow-hidden relative soft-glow-card">
                                    {photoURL ? (
                                        <img src={photoURL} alt="Commerce" className="w-full h-full object-cover" />
                                    ) : (
                                        <Store size={48} className="text-brand-gold/40" />
                                    )}
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-300">
                                        <Shield size={32} className="text-brand-gold scale-75 group-hover:scale-100 transition-all duration-700" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="text-center sm:text-left flex-1">
                            <h2 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tighter mb-4 leading-none">{companyName}</h2>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
                                <div className="flex items-center gap-2 px-6 py-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-[9px] font-black tracking-[0.2em] uppercase soft-glow-button">
                                    <Zap className="w-3 h-3 fill-current" /> PARTNER VERIFICADO
                                </div>
                                <span className="text-white/20 text-[9px] font-black uppercase tracking-[0.3em]">ID: {auth.currentUser?.uid.slice(0, 10)}...</span>
                            </div>
                        </div>
                    </div>

                    {/* Data Fields Interface */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-12 relative z-10">
                        <div className="space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <label className="text-[11px] font-black text-brand-gold uppercase tracking-[0.5em] text-high-visibility">Identidad</label>
                                <Lock size={12} className="text-brand-gold/60 icon-high-visibility" />
                            </div>
                            <div className="relative group">
                                <input 
                                    type="text" 
                                    readOnly
                                    value={companyName}
                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[2rem] px-10 py-6 text-white text-xs font-black uppercase tracking-[0.2em] cursor-not-allowed transition-all text-high-visibility soft-glow-card"
                                />
                            </div>
                        </div>

                        <div className="space-y-6">
                            <label className="text-[11px] font-black text-brand-gold uppercase tracking-[0.5em] ml-2 text-high-visibility">Contacto Directo</label>
                            <div className="relative group overflow-hidden rounded-[2rem] soft-glow-card">
                                <input 
                                    type="tel" 
                                    required
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="NÚMERO TELEFÓNICO"
                                    className="w-full bg-brand-dark/20 border border-white/20 rounded-[2rem] px-10 py-6 text-white text-xs font-black uppercase tracking-[0.2em] focus:outline-none focus:glow-gold-orange transition-all hover:bg-white/[0.05] placeholder:text-white/10 text-high-visibility"
                                />
                                <div className="absolute right-8 top-1/2 -translate-y-1/2 text-brand-gold/40 group-focus-within:text-brand-gold transition-colors">
                                    <PhoneIcon size={18} className="icon-high-visibility" />
                                </div>
                            </div>
                        </div>

                        <div className="sm:col-span-2 space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <label className="text-[11px] font-black text-brand-gold uppercase tracking-[0.5em] text-high-visibility">Descripción Operativa</label>
                                <Lock size={12} className="text-brand-gold/60 icon-high-visibility" />
                            </div>
                            <div className="relative">
                                <textarea 
                                    rows={3}
                                    readOnly
                                    value={description}
                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[3rem] px-10 py-8 text-white/50 text-xs font-black uppercase tracking-[0.2em] cursor-not-allowed resize-none leading-loose text-high-visibility soft-glow-card"
                                />
                            </div>
                        </div>

                        <div className="sm:col-span-2 space-y-6">
                             <div className="flex items-center justify-between px-2">
                                <label className="text-[11px] font-black text-brand-gold uppercase tracking-[0.5em] text-high-visibility">Geolocalización Máster</label>
                                <Lock size={12} className="text-brand-gold/60 icon-high-visibility" />
                            </div>
                             <div className="relative group">
                                <input 
                                    type="text"
                                    readOnly 
                                    value={address}
                                    className="w-full bg-white/[0.03] border border-white/10 rounded-[2rem] px-10 py-6 pr-24 text-white text-xs font-black uppercase tracking-[0.2em] cursor-not-allowed text-high-visibility soft-glow-card"
                                />
                                <div className="absolute right-6 top-1/2 -translate-y-1/2 p-4 bg-white/[0.05] rounded-2xl soft-glow-button">
                                    <MapPin size={22} className="text-brand-gold icon-high-visibility" />
                                </div>
                             </div>
                        </div>
                    </div>

                    {/* Admin Protocol Alert */}
                    <div className="bg-black/40 border border-brand-gold/10 rounded-[3rem] p-10 flex items-start gap-10 relative z-10 backdrop-blur-3xl transform hover:scale-[1.01] transition-all soft-glow-card">
                        <div className="w-16 h-16 bg-brand-gold text-black rounded-3xl flex items-center justify-center shrink-0 shadow-gold-glow soft-glow-button">
                            <Shield className="w-8 h-8" />
                        </div>
                        <div>
                            <h5 className="text-brand-gold font-black text-xs uppercase tracking-[0.3em] mb-3">Protocolo de Integridad de Datos</h5>
                            <p className="text-[11px] font-bold text-white/40 uppercase tracking-[0.15em] leading-relaxed">
                                Los campos de identidad y ubicación son inmutables por motivos de seguridad contractual. Contacte a Soporte Corporativo para actualizaciones estructurales.
                            </p>
                        </div>
                    </div>

                    <div className="pt-16 flex items-center justify-between border-t border-white/5 relative z-10">
                        <div className="hidden sm:block">
                            <div className="flex items-center gap-3">
                                <Globe className="w-4 h-4 text-brand-gold/20" />
                                <p className="text-[9px] font-black text-white/10 uppercase tracking-[0.5em]">AURYX INFRASTRUCTURE NODE 402</p>
                            </div>
                        </div>
                        <button 
                            type="submit"
                            disabled={loading}
                            className={cn(
                                "w-full sm:w-auto px-16 py-7 rounded-[2.5rem] font-black uppercase tracking-[0.5em] text-[11px] transition-all duration-700 flex items-center justify-center gap-6 overflow-hidden relative group soft-glow-button",
                                success ? "bg-emerald-500 text-white" : "bg-brand-gold text-brand-dark shadow-gold-glow-large hover:scale-105 active:scale-95"
                            )}
                        >
                            <AnimatePresence mode="wait">
                                {loading ? (
                                    <motion.div key="loading" initial={{ opacity:0 }} animate={{ opacity:1 }} className="flex items-center gap-3">
                                        <Loader2 className="animate-spin" size={20} /> ANALIZANDO...
                                    </motion.div>
                                ) : success ? (
                                    <motion.div key="success" initial={{ scale:0 }} animate={{ scale:1 }} className="flex items-center gap-3">
                                        <Check size={20} strokeWidth={4} /> ACTUALIZADO
                                    </motion.div>
                                ) : (
                                    <motion.div key="save" initial={{ opacity:0 }} animate={{ opacity:1 }} className="flex items-center gap-3">
                                        <Save size={20} /> SINCRONIZAR DATOS
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </button>
                    </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* NOTIFICATIONS SECTION */}
            <AnimatePresence mode="wait">
              {activeSection === 'notifs' && (
                <motion.div 
                  key="notifs"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  className="glass-gold-premium rounded-[4rem] p-10 sm:p-20 nitido-border shadow-3xl space-y-16 soft-glow-card"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-10 border-b border-white/5 pb-16">
                    <div>
                        <h3 className="text-4xl font-black text-white uppercase tracking-tighter mb-2">LOGS DE TRANSMISIÓN</h3>
                        <p className="text-white/20 text-[10px] font-black tracking-[0.4em] uppercase">MONITOREO DE EVENTOS EN TIEMPO REAL</p>
                    </div>
                    <div className="px-8 py-4 bg-brand-gold/5 text-brand-gold border border-brand-gold/10 rounded-[2rem] text-[10px] font-black tracking-[0.3em] uppercase flex items-center gap-4 glow-gold-orange soft-glow-button">
                       <span className="w-2 h-2 bg-brand-gold rounded-full animate-ping shadow-gold-glow"></span>
                       LINK ACTIVO
                    </div>
                  </div>
                  
                  <div className="space-y-8">
                    {[
                      {
                        title: "Nuevo pedido detectado",
                        desc: "Pedido ORD-4592 requiere procesamiento prioritario.",
                        time: "02:14 PM",
                        icon: ShoppingBag,
                        color: "text-brand-gold bg-brand-gold/5 border-brand-gold/10"
                      },
                      {
                        title: "Incidencia en despacho",
                        desc: "ORD-4588 reporta anomalía en dirección de entrega.",
                        time: "11:05 AM",
                        icon: ShieldAlert,
                        color: "text-rose-500 bg-rose-500/5 border-rose-500/10"
                      },
                      {
                        title: "Soporte Corporativo",
                        desc: "Un agente ha respondido a su ticket de seguridad.",
                        time: "AYER",
                        icon: Activity,
                        color: "text-blue-400 bg-blue-400/5 border-blue-400/10"
                      },
                      {
                         title: "Actualización Pendiente",
                         desc: "Nueva versión del protocolo de seguridad disponible.",
                         time: "REGISTRO",
                         icon: Zap,
                         color: "text-indigo-400 bg-indigo-400/5 border-indigo-400/10"
                      }
                    ].map((notif, i) => (
                      <motion.div 
                        key={i}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.1 }}
                        className="flex items-start gap-10 p-10 bg-white/[0.02] border border-white/5 rounded-[3rem] hover:glow-gold-orange hover:bg-brand-gold/5 transition-all duration-700 cursor-pointer group relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-brand-gold/5 blur-[60px] opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        
                        <div className={cn("w-20 h-20 rounded-[2rem] flex items-center justify-center shrink-0 border transition-all duration-700 group-hover:scale-110 group-hover:rotate-3 soft-glow-button", notif.color)}>
                          <notif.icon size={32} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-lg font-black text-white uppercase tracking-tighter group-hover:text-brand-gold transition-colors">{notif.title}</h4>
                            <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">{notif.time}</span>
                          </div>
                          <p className="text-xs font-bold text-white/30 uppercase tracking-[0.15em] leading-relaxed group-hover:text-white/60 transition-colors">{notif.desc}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="pt-10 flex justify-center">
                    <button className="px-10 py-5 bg-white/5 rounded-2xl text-[10px] font-black text-white/40 uppercase tracking-[0.5em] hover:text-brand-gold hover:bg-brand-gold/5 border border-white/5 transition-all duration-700 soft-glow-button">CARGAR HISTORIAL COMPLETO</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* DEVICES SECTION */}
            <AnimatePresence mode="wait">
              {activeSection === 'devices' && (
                <motion.div 
                  key="devices"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="glass-gold-premium rounded-[4rem] p-10 sm:p-20 nitido-border shadow-3xl space-y-16"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-10 border-b border-white/5 pb-16">
                    <div>
                        <h3 className="text-4xl font-black text-white uppercase tracking-tighter mb-2 text-high-visibility">NODOS DE ACCESO</h3>
                        <p className="text-white/20 text-[10px] font-black tracking-[0.4em] uppercase text-high-visibility">AUDITORÍA DE SEGURIDAD PERIMETRAL</p>
                    </div>
                    <div className="px-8 py-3 bg-emerald-500/5 text-emerald-500 border border-emerald-500/10 rounded-full text-[10px] font-black tracking-[0.3em] uppercase soft-glow-button">
                       CIFRADO END-TO-END ACTIVO
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div className="bg-brand-gold/5 border border-brand-gold/10 p-10 rounded-[2.5rem] flex items-center gap-8 soft-glow-card">
                        <Wifi className="w-10 h-10 text-brand-gold/40 icon-high-visibility" />
                        <div>
                            <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 text-high-visibility">TRÁFICO TOTAL</p>
                            <p className="text-xl font-black text-white uppercase text-high-visibility">OPTIMIZADO</p>
                        </div>
                     </div>
                     <div className="bg-brand-gold/5 border border-brand-gold/10 p-10 rounded-[2.5rem] flex items-center gap-8 soft-glow-card">
                        <Shield className="w-10 h-10 text-brand-gold/40 icon-high-visibility" />
                        <div>
                            <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 text-high-visibility">AUTENTICACIÓN</p>
                            <p className="text-xl font-black text-white uppercase text-high-visibility">SFA ACTIVE</p>
                        </div>
                     </div>
                  </div>
                  
                  <div className="space-y-8">
                    {[
                      {
                        name: "Estación de Master",
                        device: "Windows Pro • Chrome Corporate",
                        location: "Caracas, VE",
                        ip: "190.201.32.14",
                        status: "ACTIVA AHORA",
                        statusColor: "text-brand-gold hover:shadow-gold-glow",
                        icon: Laptop,
                        current: true
                      },
                      {
                        name: "Terminal Móvil Business",
                        device: "Auryx Commerce Hub v4.0",
                        location: "Miami, FL",
                        ip: "72.102.19.102",
                        status: "HACE 12 MIN",
                        statusColor: "text-white/40",
                        icon: PhoneIcon,
                        current: false
                      }
                    ].map((device, i) => (
                      <motion.div 
                        key={i}
                        className={cn(
                          "flex flex-col sm:flex-row items-center gap-12 p-12 rounded-[3.5rem] border transition-all duration-1000 group relative overflow-hidden soft-glow-card",
                          device.current ? "bg-brand-gold/5 glow-gold-orange" : "bg-white/[0.02] border-white/5 hover:glow-gold-orange"
                        )}
                      >
                        <div className={cn(
                            "w-24 h-24 rounded-[2.5rem] flex items-center justify-center shrink-0 transition-all duration-700 soft-glow-button",
                            device.current ? "bg-brand-gold text-black shadow-gold-glow" : "bg-white/5 text-white/10 group-hover:bg-brand-gold/20 group-hover:text-brand-gold"
                        )}>
                          <device.icon size={36} className="icon-high-visibility" />
                        </div>
                        
                        <div className="flex-1 min-w-0 text-center sm:text-left">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-4">
                            <h4 className="text-2xl font-black text-white uppercase tracking-tighter">{device.name}</h4>
                            {device.current && (
                                <span className="px-6 py-1.5 bg-brand-gold text-black text-[9px] font-black rounded-full uppercase tracking-[0.4em] shadow-gold-glow-sm soft-glow-button">SISTEMA MAESTRO</span>
                            )}
                          </div>
                          <p className="text-[11px] font-bold text-white/20 uppercase tracking-[0.2em] mb-6">{device.device} • ADDR: {device.ip}</p>
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-10">
                            <div className="flex items-center gap-3 text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">
                                <MapPin size={16} className="text-brand-gold" />
                                {device.location}
                            </div>
                            <div className={cn("text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-3", device.statusColor)}>
                                <span className={cn("w-3 h-3 rounded-full", device.current ? "bg-brand-gold shadow-gold-glow-strong animate-pulse" : "bg-white/10")}></span>
                                {device.status}
                            </div>
                          </div>
                        </div>

                        {!device.current && (
                           <button className="px-12 py-5 bg-rose-500/5 text-rose-500 border border-rose-500/10 rounded-3xl text-[10px] font-black uppercase tracking-[0.3em] hover:bg-rose-500 hover:text-white transition-all duration-700 shadow-2xl mt-8 sm:mt-0 soft-glow-button">CERRAR NODO</button>
                        )}
                      </motion.div>
                    ))}
                  </div>

                  <div className="pt-16 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-10">
                    <p className="text-[11px] font-black text-white/10 uppercase tracking-[0.5em] text-high-visibility">CERTIFICACIÓN DE SEGURIDAD OPERATIVA AURYX SYSTEMS</p>
                    <button className="px-12 py-6 bg-rose-600/10 text-rose-500 hover:bg-rose-600 hover:text-white border border-rose-600/20 rounded-[2.5rem] transition-all duration-1000 uppercase tracking-[0.5em] text-[10px] font-black shadow-rose-950/20 shadow-2xl soft-glow-button">
                        FINALIZAR ACCESOS CONCURRENTES
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
