/* K-Shop Pass — language pack registry.
   Each language is its own file under assets/js/i18n/<code>.js and registers
   itself on window.I18N[code]; app.js loads the one the visitor picks.
   English (en.js) is always loaded because its sentence templates drive the
   calculators; English page copy lives in the HTML itself. */
window.I18N = window.I18N || {};
