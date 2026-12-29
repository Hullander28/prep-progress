/* Prep & Progress — optional cloud backup (Supabase).
   Never put the service_role / secret key here. The publishable (anon) key is meant for the client and is protected by Row Level Security. */
(function (root) {
  root.PPConfig = {
    SUPABASE_URL: "https://hoeoggwkdsqkoaabvdfa.supabase.co",
    SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvZW9nZ3drZHNxa29hYWJ2ZGZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1NDc1MjAsImV4cCI6MjExNDEyMzUyMH0.WGuWN9krAEQu2SgAyl2vPDiMNU0lng1hXwCI-2DRiDQ",
    REDIRECT_URL: "https://hullander28.github.io/prep-progress/",
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
