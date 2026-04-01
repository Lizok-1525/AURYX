      <!doctype html>
      <html lang="es">
      <?php include 'inc/head.inc.php'; ?>

      <body>
        <?php include 'inc/navbar.inc.php'; ?>
        <!-- SERVICIOS -->
        <div class="content">
          <div class="container text-center py-5 bg-light">
            <h2 class="mb-5">Nuestros Servicios</h2>
            <div class="row g-4">
              <div class="col-md-4">
                <div class="card shadow h-100">
                  <div class="card-body">
                    <h5 class="card-title">Reparto Profesional</h5>
                    <p class="card-text">Entrega rápida, segura y eficiente.</p>
                  </div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="card shadow h-100">
                  <div class="card-body">
                    <h5 class="card-title">Colaboración Comercial</h5>
                    <p class="card-text">
                      Impulsamos tu restaurante con estrategia.
                    </p>
                  </div>
                </div>
              </div>

              <div class="col-md-4">
                <div class="card shadow h-100">
                  <div class="card-body">
                    <h5 class="card-title">Servicios por Ubicación</h5>
                    <p class="card-text">
                      Mostramos restaurantes cercanos en tiempo real.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div class="container my-5">
              <h2 class="text-center mb-4">Servicios Disponibles Cerca de Ti</h2>

              <div id="map" style="height:500px;" class="rounded shadow"></div>
            </div>
          </div>

        </div>
        <script async
          src="https://maps.googleapis.com/maps/api/js?key=AIzaSyDMC-2oo0dVW2wr0CXOVXKRXLow8eIjMNE&callback=initMap">
        </script>

        <a href="https://wa.me/34TU_NUMERO" class="whatsapp-float">💬</a>

        <!-- Bootstrap JS -->
        <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>

        <!-- Custom JS -->
        <script src="js/script.js"></script>
      </body>

      </html>