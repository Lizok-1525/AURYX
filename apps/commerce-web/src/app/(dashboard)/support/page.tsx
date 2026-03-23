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
  Command,
  ArrowRight,
  ShieldCheck,
  ChevronLeft,
  LifeBuoy,
  MessageSquare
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
            unreadCountAdmin: 1, // To notify admin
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
    <div className="max-w-4xl mx-auto h-[calc(100vh-10rem)] flex flex-col bg-[#050505] border border-white/5 rounded-[40px] overflow-hidden shadow-2xl relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[400px] h-[200px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none opacity-50"></div>

      <div className="p-8 bg-gray-950/50 backdrop-blur-3xl border-b border-white/5 flex items-center justify-between z-10 transition-all">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 rounded-[24px] bg-white text-black flex items-center justify-center shadow-2xl shadow-white/5 ring-4 ring-white/5 relative">
            <LifeBuoy className="w-8 h-8" />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-4 border-gray-950"></div>
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter leading-none mb-2">Soporte Merchant</h1>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Soporte Online</span>
              <span className="w-1 h-1 bg-gray-800 rounded-full"></span>
              <div className="flex items-center gap-1.5 text-gray-500">
                <Clock className="w-3.5 h-3.5" />
                <span className="text-[10px] font-bold">Respuesta en ~5 min</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-8 space-y-8 bg-[radial-gradient(circle_at_bottom,_rgba(99,102,241,0.03)_0%,_transparent_70%)] scrollbar-hide scroll-smooth"
      >
        {loading ? (
          <div className="flex flex-col justify-center items-center h-full gap-4 opacity-50">
            <div className="w-10 h-10 border-4 border-white/10 border-t-indigo-500 rounded-full animate-spin"></div>
            <span className="text-[10px] font-black uppercase tracking-widest">Conectando...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-24 h-24 bg-white/[0.02] border border-white/5 rounded-[40px] flex items-center justify-center mb-8 shadow-2xl">
              <Sparkles className="w-10 h-10 text-indigo-500/20" />
            </div>
            <h3 className="text-2xl font-black text-white mb-3 tracking-tighter">¡Bienvenido al Soporte Directo!</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto leading-relaxed">
              Resuelve tus dudas sobre facturación, visibilidad de tu local o soporte técnico en minutos.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === auth.currentUser?.uid || msg.senderRole === 'merchant';
            return (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                key={msg.id} 
                className={cn(
                  "flex group",
                  isMe ? "justify-end" : "justify-start"
                )}
              >
                <div className={cn(
                  "max-w-[75%] flex flex-col",
                  isMe ? "items-end" : "items-start"
                )}>
                  <div className={cn(
                    "px-7 py-4 rounded-[32px] text-[14px] leading-relaxed shadow-xl",
                    isMe 
                      ? "bg-indigo-600 text-white rounded-tr-none" 
                      : "bg-white/5 text-gray-200 rounded-tl-none border border-white/5"
                  )}>
                    {msg.text}
                  </div>
                  <div className={cn(
                    "flex items-center gap-2 mt-2 px-1 opacity-40",
                    isMe ? "flex-row-reverse" : "flex-row"
                  )}>
                    <span className="text-[9px] font-black text-gray-600 uppercase">
                      {msg.createdAt ? format(msg.createdAt.toDate(), "HH:mm") : "..."}
                    </span>
                    {isMe && (
                      <CheckCheck className={cn("w-3.5 h-3.5", msg.read ? "text-indigo-400" : "text-gray-700")} />
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      <div className="p-8 bg-gray-950/80 backdrop-blur-3xl border-t border-white/5">
        <form onSubmit={handleSendMessage} className="flex gap-5 items-center">
          <input 
            type="text" 
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Escribe tu mensaje..." 
            className="flex-1 bg-white/[0.03] border border-white/5 rounded-[28px] px-8 py-5 text-sm text-gray-100 placeholder-gray-600 focus:bg-white/5 focus:border-indigo-500/50 outline-none transition-all shadow-inner"
          />
          <button 
            type="submit"
            disabled={!newMessage.trim()}
            className="w-16 h-16 bg-white hover:bg-gray-100 disabled:opacity-20 text-black rounded-[24px] flex items-center justify-center transition-all shadow-2xl active:scale-95 flex-shrink-0"
          >
            <Send className="w-6 h-6" />
          </button>
        </form>
      </div>
    </div>
  );
}
