window.addEventListener("load", function () {
  const navbar = document.querySelector(".navbar");
  document.body.style.paddingTop = navbar.offsetHeight + "px";
});

console.log("AURYX COMPANY JL lista con Bootstrap 🚀");

function initMap() {
  // Centro por defecto (ejemplo Madrid)
  const centro = { lat: 40.4168, lng: -3.7038 };

  const map = new google.maps.Map(document.getElementById("map"), {
    zoom: 13,
    center: centro,
  });

  // Restaurantes (ejemplo)
  const restaurantes = [
    { lat: 40.417, lng: -3.703, nombre: "Restaurante A" },
    { lat: 40.42, lng: -3.71, nombre: "Tienda B" },
  ];

  restaurantes.forEach((lugar) => {
    new google.maps.Marker({
      position: { lat: lugar.lat, lng: lugar.lng },
      map: map,
      title: lugar.nombre,
    });
  });

  // Intentar obtener ubicación del usuario
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((position) => {
      const ubicacionUsuario = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };

      map.setCenter(ubicacionUsuario);

      new google.maps.Marker({
        position: ubicacionUsuario,
        map: map,
        title: "Tu ubicación",
        icon: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png",
      });
    });
  }
}

const content = {
  entrega: "Estarás siempre informado del estado de tu pedido en tiempo real.",
  recompensas: "Puntos canjeables, promociones exclusivas y delivery gratuito.",
  reparto: "Entrega garantizada en tiempos récord con seguimiento en vivo.",
  problemas:
    "Confirmamos tu pedido y garantizamos solución inmediata ante cualquier incidencia.",
  vip: "Acceso prioritario a lanzamientos, promociones VIP y beneficios exclusivos.",
};

const buttons = document.querySelectorAll(".luxury-card");
const text = document.getElementById("benefit-text");

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    // quitar active
    buttons.forEach((btn) => btn.classList.remove("active"));

    // activar actual
    button.classList.add("active");

    const key = button.getAttribute("data-content");

    // animación suave
    text.style.opacity = 0;

    setTimeout(() => {
      text.innerText = content[key];
      text.style.opacity = 1;
    }, 200);
  });
});

document.addEventListener("DOMContentLoaded", function () {
  const cards = document.querySelectorAll(".luxury-card");

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = "1";
          entry.target.style.transform = "translateY(0)";
        }
      });
    },
    { threshold: 0.2 },
  );

  cards.forEach((card) => {
    card.style.opacity = "0";
    card.style.transform = "translateY(60px)";
    card.style.transition = "all 0.8s ease";
    observer.observe(card);
  });
});

document.addEventListener("scroll", () => {
  const cta = document.querySelector(".auryx-cta");

  if (!cta) return;

  const position = cta.getBoundingClientRect().top;

  if (position < window.innerHeight - 100) {
    cta.style.opacity = "1";
    cta.style.transform = "translateY(0)";
  }
});

// =====================
// COOKIE BANNER
// =====================
function acceptCookies() {
  localStorage.setItem("cookiesAccepted", "true");
  const banner = document.getElementById("cookie-banner");
  if(banner) banner.style.display = "none";
}

function rejectCookies() {
  localStorage.setItem("cookiesAccepted", "false");
  const banner = document.getElementById("cookie-banner");
  if(banner) banner.style.display = "none";
}

document.addEventListener("DOMContentLoaded", function () {
  if (!localStorage.getItem("cookiesAccepted")) {
    const bannerHTML = `
      <div id="cookie-banner" class="cookie-banner" style="display: none;">
        <p>
          Usamos cookies para mejorar tu experiencia. 
          <a href="politica-cookies.html">Leer más</a>
        </p>
        <div>
          <button onclick="acceptCookies()">Aceptar</button>
          <button onclick="rejectCookies()">Rechazar</button>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML('beforeend', bannerHTML);
    const bannerEl = document.getElementById("cookie-banner");
    if(bannerEl) bannerEl.style.display = "flex";
  }
});
