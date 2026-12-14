# Pendientes de Pagine

Lista de mejoras acordadas con fval85 el 14 de diciembre de 2026. Cuando diga "pendientes", se retoman desde aquí.
Estado actual: versión 0.7 publicada (catálogo, pantalla principal, lector, voz, traducción, Mis palabras y avance). Instalada en el celular.

## Prioridad recomendada
1. [ ] 📲 Instalarla como app y leer sin internet: service worker, descargar libros para leer sin conexión y actualización automática cuando haya versión nueva. (Paso 4 del plan original.)
2. [ ] 🃏 Repaso de Mis palabras tipo tarjetas: ver la palabra, adivinar y voltear; las que se fallan salen más seguido.
3. [ ] ☁️ Guardar todo con la cuenta de Google: botón "Entrar con Google"; al cambiar de teléfono e iniciar sesión vuelve el avance, Mis palabras, Mi biblioteca y Ajustes. Opción recomendada: Supabase con inicio de sesión de Google (sincroniza al momento entre teléfono y PC). Alternativa: respaldo en el propio Google Drive del usuario. Ambas piden configurar una vez un proyecto en Google Cloud.

## Otras ideas
4. [ ] 📗 Modo bilingüe: un toque muestra el párrafo traducido al español debajo del original.
5. [ ] 🟢 Nivel de dificultad por libro (fácil, medio, difícil).
6. [ ] 🖍️ Subrayar con colores y notas, con vista de todo lo marcado por libro.
7. [ ] 🔎 Buscar una palabra o frase dentro del libro.
8. [ ] 🎯 Meta diaria de lectura (por ejemplo 15 min) con aviso al cumplirla.
9. [ ] 🌍 Más idiomas: español e inglés (agregar "es" y "en" en LANGS de scripts/build_catalog.py, scripts/build_books.py y app.js).
