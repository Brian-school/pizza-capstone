// Where the order service lives.
//   ''  (default)  same origin: this page is served by the Spring Boot app, or by dev-server.mjs,
//                  which forwards /api to the backend. No CORS needed.
//   'http://localhost:8080'  a separate origin. The backend must then allow CORS for this page's origin.
window.SSGP_CONFIG = { apiBase: '' };
