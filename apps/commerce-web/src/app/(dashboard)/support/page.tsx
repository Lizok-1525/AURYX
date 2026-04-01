"use client";

import { useEffect, useState, useRef } from "react";
import { db, auth } from "@/lib/firebase";
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  serverTimestamp, 
  orderBy, 
  doc, 
  setDoc,
  getDoc,
  increment,
  Timestamp
} from "firebase/firestore";
import { 
  Send, 
  Headset, 
  CheckCheck,
  Clock,
  Sparkles,
  LifeBuoy,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: Timestamp | null;
  read: boolean;
  senderRole?: string;
}

export default function MerchantSupportPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [chatId, setChatId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged(async (user) => {
      if (user) {
        const id = [user.uid, "ADMIN"].sort().join("_");
        setChatId(id);

        const chatRef = doc(db, "chats", id);
        const docSnap = await getDoc(chatRef);
        
        if (!docSnap.exists()) {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          const userData = userDoc.data();
          await setDoc(chatRef, {
            id,
            participants: [user.uid, "ADMIN"],
            participantDetails: {
              [user.uid]: {
                name: userData?.fullName || "Comercio",
                role: "merchant"
              },
              "ADMIN": {
                name: "Soporte Central Auryx",
                role: "admin"
              }
            },
            lastMessage: "Contacto inicial.",
            lastActivity: serverTimestamp(),
            unreadCountAdmin: 1,
            unreadCountUser: 0,
            supportType: "MERCHANT"
          });
        }

        const q = query(
          collection(db, "chats", id, "messages"),
          orderBy("createdAt", "asc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
          const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
          setMessages(msgs);
          setLoading(false);
          setTimeout(() => scrollToBottom(), 100);
          
          updateDoc(chatRef, { unreadCountUser: 0 });
        });

        return () => unsubscribe();
      }
    });

    return () => unsubAuth();
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !chatId || !auth.currentUser) return;

    const text = newMessage.trim();
    setNewMessage("");

    try {
      await addDoc(collection(db, "chats", chatId, "messages"), {
        senderId: auth.currentUser.uid,
        text,
        createdAt: serverTimestamp(),
        read: false,
        senderRole: 'merchant'
      });

      await updateDoc(doc(db, "chats", chatId), {
        lastMessage: text,
        lastActivity: serverTimestamp(),
        unreadCountAdmin: increment(1)
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col glass-gold-premium rounded-[3rem] overflow-hidden glow-blue shadow-2xl relative border-white/5 transition-all duration-700">
      {/* Dynamic Background Illumination */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-gold-500/5 rounded-full blur-[120px] pointer-events-none opacity-50"></div>

      {/* Premium Header */}
      <div className="p-6 sm:p-10 bg-black/40 backdrop-blur-3xl border-b border-white/5 flex items-center justify-between z-10 transition-all">
        <div className="flex items-center gap-8">
          <div className="w-20 h-20 rounded-[2.5rem] bg-gold-500 text-black flex items-center justify-center glow-gold-sm hover:glow-gold transition-all duration-500 relative border border-gold-400/50">
            <Headset className="w-10 h-10 drop-shadow-[0_0_8px_rgba(0,0,0,0.5)]" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-[5px] border-black shadow-emerald-glow animate-pulse"></div>
          </div>
          <div>
            <h1 className="text-3xl font-black neon-text-blue tracking-tighter leading-none mb-3 uppercase text-high-visibility">CANAL VIP</h1>
            <div className="flex items-center gap-4">
               <span className="text-[10px] font-black text-[#00F3FF] uppercase tracking-[0.3em] opacity-100 neon-text-blue text-high-visibility">CONEXIÓN ENCRIPTADA</span>
              <span className="w-1.5 h-1.5 bg-white/20 rounded-full"></span>
              <div className="flex items-center gap-2 text-white/80 text-high-visibility">
                <Clock className="w-4 h-4 icon-high-visibility" />
                <span className="text-[10px] font-black uppercase tracking-widest ">Respuesta Prioritaria</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 sm:p-12 space-y-10 scrollbar-hide scroll-smooth relative"
      >
        {loading ? (
          <div className="flex flex-col justify-center items-center h-full gap-6 opacity-30">
            <Loader2 className="w-12 h-12 text-gold-500 animate-spin" />
            <span className="text-[10px] font-black uppercase tracking-[0.5em] gold-gradient-text">Establishing Link...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-8 glow-white relative overflow-hidden rounded-[3rem] bg-black/40">
            <div className="absolute inset-0 halo-white pointer-events-none"></div>
            <div className="w-28 h-28 bg-white/[0.05] border border-white/20 rounded-[3rem] flex items-center justify-center mb-10 shadow-2xl relative group glow-white">
              <Sparkles className="w-12 h-12 text-white icon-high-visibility transition-colors duration-700" />
              <div className="absolute inset-0 bg-white/5 blur-3xl rounded-full opacity-50"></div>
            </div>
            <h3 className="text-3xl font-black text-white mb-4 tracking-tighter uppercase text-high-visibility">Asistencia Ejecutiva</h3>
            <p className="text-white/80 text-xs font-black uppercase tracking-widest max-w-sm mx-auto leading-loose text-high-visibility">
              Resuelva consultas operativas, técnicas o financieras directamente con nuestro equipo de ingenieros corporativos.
            </p>
          </div>
        ) : (
          <div className="space-y-12">
            <AnimatePresence mode="popLayout">
              {messages.map((msg, idx) => {
                const isMe = msg.senderId === auth.currentUser?.uid || msg.senderRole === 'merchant';
                return (
                  <motion.div 
                    initial={{ opacity: 0, x: isMe ? 20 : -20, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    key={msg.id} 
                    className={cn(
                      "flex group",
                      isMe ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[80%] md:max-w-[65%] flex flex-col",
                      isMe ? "items-end" : "items-start"
                    )}>
                       <div className={cn(
                        "px-8 py-5 rounded-[2.5rem] text-[15px] font-black leading-relaxed shadow-2xl relative overflow-hidden uppercase tracking-wide transition-all duration-500 text-high-visibility",
                        isMe 
                          ? "bg-[#00F3FF] text-black rounded-tr-none shadow-blue-glow-strong" 
                          : "bg-black/80 text-white rounded-tl-none border border-white/20 backdrop-blur-xl glow-white-sm"
                      )}>
                        {msg.text}
                      </div>
                      <div className={cn(
                        "flex items-center gap-3 mt-3 px-2 opacity-30 group-hover:opacity-60 transition-opacity duration-500",
                        isMe ? "flex-row-reverse" : "flex-row"
                      )}>
                        <span className="text-[9px] font-black text-white uppercase tracking-widest">
                          {msg.createdAt ? format(msg.createdAt.toDate(), "HH:mm") : "..." }
                        </span>
                         {isMe && (
                          <CheckCheck className={cn("w-4 h-4 transition-all duration-500", msg.read ? "text-[#00F3FF] drop-shadow-[0_0_10px_rgba(0,243,255,1)]" : "text-white/20")} />
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 sm:p-10 bg-black/60 backdrop-blur-3xl border-t border-white/5 relative z-10">
        <form onSubmit={handleSendMessage} className="flex gap-6 items-center max-w-5xl mx-auto">
          <div className="flex-1 relative group">
            <input 
              type="text" 
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="CONSIGNE SU CONSULTA AQUÍ..." 
              className="w-full bg-white/[0.03] border border-white/5 rounded-[2rem] px-8 sm:px-10 py-5 sm:py-6 text-xs font-black uppercase tracking-[0.2em] text-white placeholder:text-white/20 focus:bg-white/[0.05] focus:glow-blue outline-none transition-all shadow-inner"
            />
          </div>
           <button 
            type="submit"
            disabled={!newMessage.trim()}
            className="w-16 h-16 sm:w-20 sm:h-20 bg-[#00F3FF] hover:bg-white disabled:opacity-20 text-black rounded-[2rem] flex items-center justify-center transition-all duration-700 shadow-blue-glow active:scale-95 flex-shrink-0 group glow-blue"
          >
            <Send className="w-7 h-7 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-500" />
          </button>
        </form>
      </div>
    </div>
  );
}
