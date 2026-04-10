import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    setDoc, 
    addDoc, 
    collection, 
    onSnapshot, 
    query, 
    orderBy, 
    serverTimestamp, 
    updateDoc, 
    increment 
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyCHVh74WUSx-5DCmo_bISkPdcMVKaHqIdo",
    authDomain: "auryx-company.firebaseapp.com",
    projectId: "auryx-company",
    storageBucket: "auryx-company.firebasestorage.app",
    messagingSenderId: "211761445544",
    appId: "1:211761445544:web:c4f416387dc67c04da209d"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');
const chatAuthOverlay = document.getElementById('chat-auth-overlay');
const typingIndicator = document.getElementById('typing-indicator');
const userIdDisplay = document.getElementById('user-id-display');
const chatWidgetContainer = document.getElementById('chat-widget-container');
const chatToggleBtn = document.getElementById('chat-toggle-btn');
const closeWidgetBtn = document.getElementById('close-widget');
const resetChatBtn = document.getElementById('reset-chat');
const logoutChatBtn = document.getElementById('logout-chat');

const authInitialView = document.getElementById('auth-initial-view');
const authLoginView = document.getElementById('auth-login-view');
const authRegisterView = document.getElementById('auth-register-view');

const btnShowLogin = document.getElementById('btn-show-login');
const btnShowRegister = document.getElementById('btn-show-register');
const btnBackAuths = document.querySelectorAll('.btn-back-auth');

const chatLoginForm = document.getElementById('chat-login-form');
const chatRegisterForm = document.getElementById('chat-register-form');

const loginError = document.getElementById('login-error');
const registerError = document.getElementById('register-error');

function showAuthView(viewId) {
    if (authInitialView) authInitialView.style.display = 'none';
    if (authLoginView) authLoginView.style.display = 'none';
    if (authRegisterView) authRegisterView.style.display = 'none';
    
    const view = document.getElementById(viewId);
    if (view) view.style.display = 'block';
}

if (btnShowLogin) btnShowLogin.addEventListener('click', () => showAuthView('auth-login-view'));
if (btnShowRegister) btnShowRegister.addEventListener('click', () => showAuthView('auth-register-view'));

btnBackAuths.forEach(btn => {
    btn.addEventListener('click', () => showAuthView('auth-initial-view'));
});

if (chatLoginForm) {
    chatLoginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-password').value;
        const btnSubmit = document.getElementById('btn-submit-login');
        
        try {
            btnSubmit.disabled = true;
            btnSubmit.innerText = "Accediendo...";
            loginError.innerText = "";
            await signInWithEmailAndPassword(auth, email, pass);
            chatLoginForm.reset();
        } catch (error) {
            console.error("Login error:", error);
            loginError.innerText = "Credenciales inválidas";
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Acceder";
        }
    });
}

if (chatRegisterForm) {
    chatRegisterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const pass = document.getElementById('register-password').value;
        const btnSubmit = document.getElementById('btn-submit-register');
        
        try {
            btnSubmit.disabled = true;
            btnSubmit.innerText = "Creando cuenta...";
            registerError.innerText = "";
            const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
            const user = userCredential.user;
            
            await updateProfile(user, { displayName: name });
            
            // Register into firestore
            await setDoc(doc(db, "users", user.uid), {
                uid: user.uid,
                name: name,
                email: email,
                role: 'client',
                createdAt: serverTimestamp()
            });
            
            chatRegisterForm.reset();
        } catch (error) {
            console.error("Register error:", error);
            if (error.code === 'auth/email-already-in-use') {
                registerError.innerText = "El correo ya está registrado";
            } else if (error.code === 'auth/weak-password') {
                registerError.innerText = "La contraseña es muy débil";
            } else {
                registerError.innerText = "Error al crear cuenta";
            }
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerText = "Registrarme";
        }
    });
}

let currentUserId = null;
let currentChatId = null;
let unsubscribeChat = null;

// Widget Toggle Logic
function toggleChat() {
    chatWidgetContainer.classList.toggle('open');
    if (chatWidgetContainer.classList.contains('open')) {
        scrollToBottom();
        chatInput.focus();
    }
}

async function resetChat() {
    if (!currentChatId) return;

    const confirmReset = confirm("¿Estás seguro de que deseas borrar toda la conversación y empezar de nuevo?");
    if (!confirmReset) return;

    try {
        // Clear local storage
        localStorage.removeItem('auryx_support_chat_id');
        
        // Stop listener
        if (unsubscribeChat) {
            unsubscribeChat();
            unsubscribeChat = null;
        }

        // Reset state
        currentChatId = null;
        chatMessages.innerHTML = `
            <div class="message received">
                Chat reiniciado. ¿En qué podemos ayudarte ahora?
                <span class="message-time">Soporte</span>
            </div>
        `;
        
        console.log("Chat reset successful");
    } catch (error) {
        console.error("Error resetting chat:", error);
        alert("Hubo un error al reiniciar el chat. Por favor, intenta de nuevo.");
    }
}

if (chatToggleBtn) chatToggleBtn.addEventListener('click', toggleChat);
if (closeWidgetBtn) closeWidgetBtn.addEventListener('click', toggleChat);
if (resetChatBtn) resetChatBtn.addEventListener('click', resetChat);

if (logoutChatBtn) {
    logoutChatBtn.addEventListener('click', async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Error al cerrar sesión:", error);
        }
    });
}

// Persistent session logic
currentChatId = localStorage.getItem('auryx_support_chat_id');

onAuthStateChanged(auth, async (user) => {
    if (user && !user.isAnonymous) {
        currentUserId = user.uid;
        const displayName = user.displayName || user.email.split('@')[0];
        userIdDisplay.innerText = `${displayName}`;
        console.log("Authenticated as:", user.uid);
        
        chatInput.disabled = false;
        document.getElementById('btn-send').disabled = false;
        chatInput.placeholder = "Escribe tu mensaje...";
        
        if (chatAuthOverlay) chatAuthOverlay.style.display = 'none';
        if (logoutChatBtn) logoutChatBtn.style.display = 'block';
        chatMessages.style.display = 'flex';

        if (currentChatId) {
            setupChatListener(currentChatId);
        }
    } else {
        console.log("Usuario no autenticado (o es anónimo).");
        currentUserId = null;
        userIdDisplay.innerText = "No autenticado";
        
        chatInput.disabled = true;
        document.getElementById('btn-send').disabled = true;
        chatInput.placeholder = "Inicia sesión para chatear";
        
        chatMessages.style.display = 'none';
        if (chatAuthOverlay) chatAuthOverlay.style.display = 'flex';
        if (logoutChatBtn) logoutChatBtn.style.display = 'none';
        showAuthView('auth-initial-view');
        
        if (unsubscribeChat) {
            unsubscribeChat();
            unsubscribeChat = null;
        }
    }
});

async function sendMessage(text) {
    if (!currentUserId) return;

    if (!currentChatId) {
        // Create new chat session
        currentChatId = `SUPPORT_WEB_${currentUserId}`;
        localStorage.setItem('auryx_support_chat_id', currentChatId);

        const chatData = {
            id: currentChatId,
            participants: [currentUserId, "ADMIN"],
            participantDetails: {
                "ADMIN": { name: "Soporte Central Auryx", role: "admin" },
                [currentUserId]: { name: userIdDisplay.innerText || "Visitante Web", role: "client" }
            },
            lastMessage: text,
            lastActivity: serverTimestamp(),
            unreadCountAdmin: 1,
            unreadCountUser: 0,
            supportType: 'CLIENT',
            createdAt: serverTimestamp()
        };

        await setDoc(doc(db, "chats", currentChatId), chatData);
        setupChatListener(currentChatId);
    }

    const messagesRef = collection(db, "chats", currentChatId, "messages");
    await addDoc(messagesRef, {
        senderId: currentUserId,
        text: text,
        createdAt: serverTimestamp(),
        read: false,
        senderRole: 'client'
    });

    await updateDoc(doc(db, "chats", currentChatId), {
        lastMessage: text,
        lastActivity: serverTimestamp(),
        unreadCountAdmin: increment(1)
    });
}

function setupChatListener(chatId) {
    const q = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
    
    unsubscribeChat = onSnapshot(q, (snapshot) => {
        chatMessages.innerHTML = ''; // Clear and rebuild to avoid duplicates in this simple version
        snapshot.forEach((doc) => {
            const data = doc.data();
            appendMessage(data.text, data.senderId === currentUserId ? 'sent' : 'received', data.createdAt);
        });
        scrollToBottom();
    });

    // Check for admin typing or status updates if needed
    onSnapshot(doc(db, "chats", chatId), (doc) => {
        const data = doc.data();
        if (data && data.unreadCountUser > 0) {
            updateDoc(doc.ref, { unreadCountUser: 0 });
        }
    });
}

function appendMessage(text, type, timestamp) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${type}`;
    
    let timeStr = '...';
    if (timestamp) {
        const date = timestamp.toDate();
        timeStr = date.getHours() + ":" + String(date.getMinutes()).padStart(2, '0');
    }

    msgDiv.innerHTML = `
        ${text}
        <span class="message-time">${timeStr}</span>
    `;
    chatMessages.appendChild(msgDiv);
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (text) {
        sendMessage(text);
        chatInput.value = '';
    }
});
