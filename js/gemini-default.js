/* Optional default Gemini key for Prep & Progress.
   A deploy step may replace the empty string with a key from a GitHub Actions secret.
   Do not commit a real key. A key the user saves in You overrides this one. */
(function (root) {
  root.PPGeminiDefault = "";
})(typeof globalThis !== "undefined" ? globalThis : this);
