"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { db, auth } from "@/lib/firebase";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  addDoc, 
  updateDoc, 
  serverTimestamp, 
  orderBy, 
  limit, 
  getDocs,
  setDoc,
  increment,
  Timestamp
} from "firebase/firestore";
import { 
  MessageSquare, 
  Send, 
  User as UserIcon, 
  Search as SearchIcon, 
  Plus, 
  X,
  CheckCheck,
  MoreVertical,
  ChevronLeft,
  Users as UsersIcon,
  Sparkles,
  Command,
  ArrowRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Phone
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

interface Chat {
  id: string;
  participants: string[];
  participantDetails: {
    [key: string]: {
      name: string;
      role: string;
      photoUrl?: string;
    };
  };
  lastMessage: string;
  lastActivity: Timestamp | null;
  unreadCountAdmin: number;
  unreadCountUser: number;
  supportType: 'CLIENT' | 'COURIER' | 'MERCHANT' | 'COMMERCE';
  isImportant?: boolean;
}

interface Message {
  id: string;
  senderId: string;
  text: string;
  createdAt: Timestamp | null;
  read: boolean;
  senderRole?: string;
}

interface AppUser {
  id: string;
  fullName: string;
  role: string;
  email?: string;
  lastLogin?: Timestamp;
}

export default function ChatSupportPage() {
  const [activeTab, setActiveTab] = useState<'chats' | 'users'>('chats');
  const [chats, setChats] = useState<Chat[]>([]);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [userSearchText, setUserSearchText] = useState("");
  const [foundUsers, setFoundUsers] = useState<AppUser[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  // Subscripción a los chats activos
  useEffect(() => {
    const q = query(
      collection(db, "chats"),
      orderBy("lastActivity", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
      setChats(data);
      setLoading(false);
    }, (error) => {
      console.error("Chats subscription error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Subscripción a los mensajes del chat seleccionado
  useEffect(() => {
    if (!selectedChat) return;

    const q = query(
      collection(db, "chats", selectedChat.id, "messages"),
      orderBy("createdAt", "asc"),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message));
      setMessages(msgs);
      setTimeout(() => scrollToBottom(), 100);
      
      // Mark as read only if there are unread messages for admin
      if (selectedChat.unreadCountAdmin > 0) {
        markAsRead(selectedChat.id);
      }
    });

    return () => unsubscribe();
  }, [selectedChat?.id]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  const markAsRead = async (chatId: string) => {
    try {
      await updateDoc(doc(db, "chats", chatId), {
        unreadCountAdmin: 0
      });
    } catch (error) {
      console.error("Error marking messages as read:", error);
    }
  };

  const toggleImportant = async (chat: Chat) => {
    try {
      await updateDoc(doc(db, "chats", chat.id), {
        isImportant: !chat.isImportant
      });
    } catch (error) {
      console.error("Error toggling important:", error);
    }
  };

  const deleteChat = async (chatId: string) => {
    if (!confirm("¿Deseas eliminar permanentemente este chat? Esta acción borrará el registro para ti.")) return;
    try {
      // Usamos un soft-delete o borramos directo. Para admin, marcar como isDeleted: true es más seguro.
      await updateDoc(doc(db, "chats", chatId), {
        isDeleted: true,
        participants: [] 
      });
      setSelectedChat(null);
    } catch (error) {
      console.error("Error deleting chat:", error);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !selectedChat || !auth.currentUser) return;

    const text = newMessage.trim();
    setNewMessage("");

    try {
      const chatRef = doc(db, "chats", selectedChat.id);
      const messagesRef = collection(db, "chats", selectedChat.id, "messages");

      await addDoc(messagesRef, {
        senderId: auth.currentUser.uid,
        text,
        createdAt: serverTimestamp(),
        read: false,
        senderRole: 'admin'
      });

      await updateDoc(chatRef, {
        lastMessage: text,
        lastActivity: serverTimestamp(),
        unreadCountUser: increment(1)
      });
    } catch (error) {
      console.error("Error sending message:", error);
    }
  };

  const searchUsersInDb = async (role?: string) => {
    const text = userSearchText.trim();
    setSearchLoading(true);
    try {
      let q;
      if (text) {
        q = query(
          collection(db, "users"),
          where("fullName", ">=", text),
          where("fullName", "<=", text + '\uf8ff'),
          limit(20)
        );
      } else if (role) {
        q = query(
          collection(db, "users"),
          where("role", "==", role),
          limit(50)
        );
      } else {
        q = query(collection(db, "users"), limit(50));
      }
      
      const querySnapshot = await getDocs(q);
      let docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AppUser));
      
      // Secondary filter if both searching and role filtering
      if (role && text) {
        docs = docs.filter(d => d.role === role);
      }
      
      setFoundUsers(docs);
    } catch (error) {
      console.error("Error searchUsersInDb:", error);
    } finally {
      setSearchLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      searchUsersInDb(roleFilter || undefined);
    }
  }, [activeTab, roleFilter]);

  const startNewChat = async (user: AppUser) => {
    if (!auth.currentUser) return;

    const existing = chats.find(c => c.participants.includes(user.id));
    if (existing) {
      setSelectedChat(existing);
      setActiveTab('chats');
      return;
    }

    try {
      const chatId = [user.id, "ADMIN"].sort().join("_");
      const chatData: any = {
        id: chatId,
        participants: [user.id, "ADMIN"],
        participantDetails: {
          ["ADMIN"]: {
            name: "Soporte Central Auryx",
            role: "admin"
          },
          [user.id]: {
            name: user.fullName || "Usuario",
            role: user.role || "client"
          }
        },
        lastMessage: "Chat iniciado por administración.",
        lastActivity: serverTimestamp(),
        unreadCountAdmin: 0,
        unreadCountUser: 1,
        supportType: user.role === 'commerce' ? 'MERCHANT' : (user.role || 'CLIENT').toUpperCase()
      };

      await setDoc(doc(db, "chats", chatId), chatData);
      
      const messagesRef = collection(db, "chats", chatId, "messages");
      await addDoc(messagesRef, {
        senderId: auth.currentUser.uid,
        text: "AURYX Company listo para trabajar",
        createdAt: serverTimestamp(),
        read: false,
        senderRole: 'admin'
      });

      setSelectedChat(chatData);
      setActiveTab('chats');
    } catch (error) {
      console.error("Error startNewChat:", error);
    }
  };

  const getOtherParticipant = (chat: Chat) => {
    const otherId = chat.participants.find(id => id !== "ADMIN");
    return chat.participantDetails[otherId || ""] || { name: "Usuario", role: "..." };
  };

  const filteredChats = useMemo(() => {
    let result = chats.filter(c => !(c as any).isDeleted);
    if (searchQuery) {
      result = result.filter(chat => {
        const other = getOtherParticipant(chat);
        return other.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
               chat.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());
      });
    }
    // Sort important ones first
    return result.sort((a, b) => (b.isImportant ? 1 : 0) - (a.isImportant ? 1 : 0));
  }, [chats, searchQuery]);

  const handleForward = async (targetChat: Chat) => {
    if (!forwardingMsg || !auth.currentUser) return;
    try {
      const messagesRef = collection(db, "chats", targetChat.id, "messages");
      await addDoc(messagesRef, {
        senderId: auth.currentUser.uid,
        text: `[Reenviado]: ${forwardingMsg.text}`,
        createdAt: serverTimestamp(),
        read: false,
        senderRole: 'admin'
      });
      await updateDoc(doc(db, "chats", targetChat.id), {
        lastMessage: forwardingMsg.text,
        lastActivity: serverTimestamp(),
        unreadCountUser: increment(1)
      });
      setForwardingMsg(null);
      alert("Mensaje reenviado");
    } catch (error) {
      console.error("Error forwarding message:", error);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-8rem)] bg-gray-950 border border-white/5 rounded-[40px] overflow-hidden shadow-2xl relative">
      <div className={cn(
        "w-full lg:w-[380px] border-r border-white/5 bg-gray-950/50 backdrop-blur-xl flex flex-col z-20 transition-all",
        selectedChat ? "hidden lg:flex" : "flex"
      )}>
        <div className="p-8 pb-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
              <div className="p-2 bg-indigo-500 rounded-2xl shadow-lg shadow-indigo-500/20">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
              Chat Support
            </h2>
            <div className="flex gap-2">
              <button className="p-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl transition-all border border-white/5">
                <Filter className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex bg-white/5 p-1.5 rounded-3xl mb-6">
            <button 
              onClick={() => setActiveTab('chats')}
              className={cn(
                "flex-1 py-3 px-4 rounded-2xl text-xs font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-2",
                activeTab === 'chats' ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/20" : "text-gray-500 hover:text-gray-300"
              )}
            >
              <Sparkles className={cn("w-3.5 h-3.5", activeTab === 'chats' ? "animate-pulse" : "")} />
              Chats
              {chats.some(c => c.unreadCountAdmin > 0) && (
                <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-bounce ml-1"></span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('users')}
              className={cn(
                "flex-1 py-3 px-4 rounded-2xl text-xs font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-2",
                activeTab === 'users' ? "bg-white text-black" : "text-gray-500 hover:text-gray-300"
              )}
            >
              <UsersIcon className="w-3.5 h-3.5" />
              Directorio
            </button>
          </div>

          <div className="relative group">
            <SearchIcon className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-indigo-400 transition-colors" />
            <input 
              type="text" 
              placeholder={activeTab === 'chats' ? "Buscar conversaciones..." : "Nombre del usuario..."}
              value={activeTab === 'chats' ? searchQuery : userSearchText}
              onChange={(e) => activeTab === 'chats' ? setSearchQuery(e.target.value) : setUserSearchText(e.target.value)}
              onKeyDown={(e) => activeTab === 'users' && e.key === 'Enter' && searchUsersInDb(roleFilter || undefined)}
              className="w-full bg-white/5 border border-white/5 rounded-[24px] py-4 pl-12 pr-6 text-sm text-gray-200 placeholder-gray-600 focus:bg-white/10 focus:border-indigo-500/50 outline-none transition-all"
            />
          </div>

          {activeTab === 'users' && (
            <div className="flex gap-2 mt-4 overflow-x-auto pb-2 scrollbar-hide">
              {[
                { label: 'Todos', value: null },
                { label: 'Clientes', value: 'client' },
                { label: 'Repartidores', value: 'courier' },
                { label: 'Comercios', value: 'commerce' }
              ].map((f) => (
                <button
                  key={f.label}
                  onClick={() => setRoleFilter(f.value)}
                  className={cn(
                    "whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    roleFilter === f.value 
                      ? "bg-white text-black" 
                      : "bg-white/5 text-gray-500 hover:text-gray-300"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 pt-2 scrollbar-hide">
          <AnimatePresence mode="wait">
            {activeTab === 'chats' ? (
              <motion.div key="chats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                {loading ? (
                  <div className="flex flex-col items-center justify-center p-20 gap-4 opacity-50">
                    <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-[10px] font-bold uppercase tracking-widest">Sincronizando</span>
                  </div>
                ) : filteredChats.length === 0 ? (
                  <div className="text-center py-20 opacity-40">
                    <MessageSquare className="w-8 h-8 mx-auto mb-4" />
                    <p className="text-xs font-medium">No hay chats activos</p>
                  </div>
                ) : (
                  filteredChats.map((chat) => {
                    const other = getOtherParticipant(chat);
                    const isActive = selectedChat?.id === chat.id;
                    return (
                      <motion.div 
                        key={chat.id}
                        onClick={() => forwardingMsg ? handleForward(chat) : setSelectedChat(chat)}
                        className={cn(
                          "p-5 rounded-[28px] cursor-pointer transition-all border group/item",
                          isActive ? "bg-white/[0.08] border-white/10 shadow-2xl" : "bg-transparent border-transparent hover:bg-white/5",
                          forwardingMsg && "ring-2 ring-indigo-500 ring-offset-2 ring-offset-gray-950 animate-pulse"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-14 h-14 rounded-2xl flex items-center justify-center border relative",
                            isActive ? "bg-white text-black border-white" : "bg-gray-900 border-white/5"
                          )}>
                            <UserIcon className="w-7 h-7" />
                            {chat.isImportant && (
                              <div className="absolute -top-1 -right-1 bg-amber-500 text-black rounded-full p-1 border-2 border-gray-950">
                                <Sparkles className="w-2.5 h-2.5" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1">
                              <h3 className={cn("text-sm font-black truncate", isActive ? "text-white" : "text-gray-200")}>{other.name}</h3>
                              <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-gray-500 font-medium">{chat.lastActivity ? format(chat.lastActivity.toDate(), "HH:mm") : ""}</span>
                                  <div className="flex items-center gap-1.5 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); toggleImportant(chat); }}
                                      className={cn("p-1.5 rounded-lg hover:bg-white/10 transition-colors", chat.isImportant ? "text-amber-500" : "text-gray-600")}
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); deleteChat(chat.id); }}
                                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-gray-600 hover:text-rose-500 transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <p className={cn("text-xs truncate max-w-[140px] opacity-60", chat.unreadCountAdmin > 0 && "opacity-100 text-indigo-400 font-bold")}>{chat.lastMessage}</p>
                              <div className={cn(
                                "text-[8px] font-black uppercase px-2 py-0.5 rounded border",
                                chat.supportType === 'COURIER' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                                (chat.supportType === 'MERCHANT' || (chat.supportType as string) === 'COMMERCE') ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                                "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
                              )}>{(chat.supportType as string) === 'COMMERCE' ? 'MERCHANT' : chat.supportType}</div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </motion.div>
            ) : (
              <motion.div key="users" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                {foundUsers.map((user) => (
                  <div key={user.id} onClick={() => startNewChat(user)} className="p-5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-[32px] cursor-pointer transition-all flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center border border-white/5 transition-all group-hover:scale-105",
                        user.role === 'courier' ? "bg-amber-500/10 border-amber-500/20" :
                        user.role === 'commerce' ? "bg-emerald-500/10 border-emerald-500/20" :
                        "bg-indigo-500/10 border-indigo-500/20"
                      )}>
                        <UserIcon className={cn(
                          "w-6 h-6",
                          user.role === 'courier' ? "text-amber-500" :
                          user.role === 'commerce' ? "text-emerald-500" :
                          "text-indigo-400"
                        )} />
                      </div>
                      <div>
                        <p className="text-sm font-black text-white">{user.fullName}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-none">
                            {user.role === 'commerce' ? 'Merchant' : user.role || 'Client'}
                          </p>
                          <span className="w-1 h-1 bg-gray-800 rounded-full"></span>
                          <p className="text-[10px] text-gray-700 font-medium truncate max-w-[120px]">{user.email || user.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-700 group-hover:text-white transition-all transform group-hover:translate-x-1" />
                  </div>
                ))}
                {foundUsers.length === 0 && (
                  <div className="text-center py-20 opacity-40">
                    <UsersIcon className="w-8 h-8 mx-auto mb-4" />
                    <p className="text-xs font-medium px-10">Busca a un usuario en el directorio para iniciar soporte</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className={cn(
        "flex-1 flex flex-col bg-[#050505] overflow-hidden transition-all",
        !selectedChat ? "hidden lg:flex" : "flex"
      )}>
        {selectedChat ? (
          <>
            <div className="p-8 border-b border-white/5 bg-gray-950/80 backdrop-blur-3xl flex items-center justify-between z-30">
              <div className="flex items-center gap-5">
                <button onClick={() => setSelectedChat(null)} className="lg:hidden p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/5"><ChevronLeft className="w-6 h-6 text-white" /></button>
                <div className="w-14 h-14 rounded-2xl bg-white text-black flex items-center justify-center shadow-2xl ring-4 ring-white/5">
                  <UserIcon className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight leading-none mb-1.5 flex items-center gap-2">
                    {getOtherParticipant(selectedChat).name}
                    <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  </h3>
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">{selectedChat.supportType}</p>
                </div>
              </div>
              <button className="p-3 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-2xl border border-white/5"><MoreVertical className="w-5 h-5" /></button>
            </div>

            <div ref={scrollRef} className="flex-1 p-8 overflow-y-auto space-y-8 bg-[radial-gradient(circle_at_50%_0%,_rgba(99,102,241,0.05)_0%,_transparent_60%)] scrollbar-hide">
              {messages.map((msg) => {
                const isMe = msg.senderId === auth.currentUser?.uid || msg.senderRole === 'admin';
                return (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} key={msg.id} className={cn("flex gap-4 group/msg", isMe ? "flex-row-reverse" : "flex-row")}>
                    <div className={cn("max-w-[70%] flex flex-col", isMe ? "items-end" : "items-start")}>
                      <div className={cn("px-7 py-4 rounded-[32px] text-sm leading-relaxed shadow-2xl transition-all relative", isMe ? "bg-indigo-600 text-white rounded-tr-none" : "bg-white/5 text-gray-200 rounded-tl-none border border-white/5")}>
                        {msg.text}
                        <div className={cn(
                          "absolute -bottom-6 flex items-center gap-3 opacity-0 group-hover/msg:opacity-100 transition-opacity whitespace-nowrap bg-gray-950/80 px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md z-10",
                          isMe ? "right-0" : "left-0"
                        )}>
                          <button onClick={() => setForwardingMsg(msg)} className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-1.5 hover:text-white transition-colors">
                            <ArrowRight className="w-3 h-3" /> Reenviar
                          </button>
                        </div>
                      </div>
                      <div className={cn("flex items-center gap-2 mt-2 px-1 opacity-40 group-hover/msg:opacity-100", isMe ? "flex-row-reverse" : "flex-row")}>
                        <span className="text-[10px] font-black text-gray-600 uppercase">{msg.createdAt ? format(msg.createdAt.toDate(), "HH:mm") : ""}</span>
                        {isMe && <CheckCheck className={cn("w-3.5 h-3.5", msg.read ? "text-indigo-400" : "text-gray-700")} />}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {forwardingMsg && (
              <div className="px-8 py-3 bg-indigo-600/20 border-b border-indigo-500/30 flex items-center justify-between">
                <p className="text-xs text-indigo-300 font-bold flex items-center gap-2">
                  <ArrowRight className="w-4 h-4" /> Reenviando mensaje... Selecciona un chat a la izquierda.
                </p>
                <button onClick={() => setForwardingMsg(null)} className="text-xs font-black text-white hover:text-rose-400">CANCELAR</button>
              </div>
            )}

            <div className="p-8 bg-gray-950/80 backdrop-blur-3xl border-t border-white/5 relative">
              {showEmojiPicker && (
                <div className="absolute bottom-full left-8 mb-4 p-4 bg-gray-900 border border-white/10 rounded-[32px] shadow-3xl grid grid-cols-6 gap-3 z-50 animate-in fade-in slide-in-from-bottom-2">
                  {['🔥', '👍', '❤️', '✅', '🚀', '🙌', '⭐', '📍', '📦', '🚲', '🍕', '🎉'].map(emoji => (
                    <button 
                      key={emoji} 
                      onClick={() => { setNewMessage(prev => prev + emoji); setShowEmojiPicker(false); }}
                      className="text-xl hover:scale-125 transition-transform p-1"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-4 items-center">
                <button 
                  type="button"
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="w-16 h-16 bg-white/5 hover:bg-white/10 text-gray-400 rounded-3xl flex items-center justify-center transition-all border border-white/5"
                >
                  <Sparkles className="w-6 h-6" />
                </button>
                <input 
                  type="text" 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Responde aquí..." 
                  className="flex-1 bg-white/[0.03] border border-white/5 rounded-[32px] px-8 py-5 text-sm text-gray-100 focus:bg-white/5 focus:border-indigo-500/50 outline-none transition-all shadow-inner"
                />
                <button type="submit" disabled={!newMessage.trim()} className="w-16 h-16 bg-white hover:bg-gray-100 disabled:opacity-20 text-black rounded-3xl flex items-center justify-center transition-all shadow-2xl active:scale-90 flex-shrink-0">
                  <Send className="w-6 h-6" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center relative overflow-hidden">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="w-32 h-32 bg-white/[0.03] border border-white/5 rounded-[48px] flex items-center justify-center mb-10 mx-auto shadow-2xl backdrop-blur-xl group">
                <MessageSquare className="w-16 h-16 text-indigo-500/30 group-hover:text-indigo-500 transition-all duration-500" />
              </div>
              <h3 className="text-4xl font-black text-white mb-4 tracking-tighter">Support Central</h3>
              <p className="text-gray-500 max-w-sm mx-auto mb-10 text-sm leading-relaxed font-medium">Gestiona las consultas en tiempo real de comercios, repartidores y clientes.</p>
              <button 
                onClick={() => setActiveTab('users')}
                className="bg-white text-black px-10 py-4 rounded-[24px] font-bold text-sm tracking-tighter transition-all shadow-3xl shadow-white/10 hover:shadow-white/20 active:scale-95 flex items-center gap-3 mx-auto"
              >
                <Plus className="w-5 h-5" />
                Nueva Conversación
              </button>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
