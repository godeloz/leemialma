/* Conexión con Supabase.
   La clave publicable puede estar aquí: lo que cada quien puede ver o cambiar
   lo deciden las reglas de la base de datos. NUNCA pongas aquí una clave
   secreta (sb_secret_… o service_role): este repositorio es público. */
window.LMA_CONFIG = {
  url: 'https://ifcflwwyvmnsvlklojel.supabase.co',
  clave: 'sb_publishable_S3r40Ye-2XoFc4dhCjDJ3w_3uIMVXoy'
};
if (/^sb_secret_/.test(window.LMA_CONFIG.clave)) {
  window.LMA_CONFIG.clave = '';
  console.error('config.js tiene una clave secreta. Quítala y cámbiala en Supabase cuanto antes.');
}
