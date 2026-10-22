#!/usr/bin/env node
/**
 * Genera un par de llaves VAPID para los avisos push (D-45). Las imprime en pantalla: cópialas a
 * .env.local y a Vercel. NO las guardes en archivos que se suban a git.
 * Uso: npm run vapid
 */
import webpush from "web-push";

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log("Copia estas líneas a .env.local y a Vercel (Settings → Environment Variables):\n");
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log("VAPID_SUBJECT=mailto:tu-correo@ultracem.com");
console.log("\nLa privada es secreta: no la compartas ni la subas al repositorio.");
