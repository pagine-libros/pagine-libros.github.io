# Pendientes de Pagine

Lista de mejoras acordadas con fval85 el 14 de diciembre de 2026. Cuando diga "pendientes", se retoman desde aquí.
Estado actual: versión 0.7 publicada (catálogo, pantalla principal, lector, voz, traducción, Mis palabras y avance). Instalada en el celular.

## Prioridad recomendada
1. [x] (v0.9) 📲 Instalarla como app y leer sin internet: service worker, descargar libros para leer sin conexión y actualización automática cuando haya versión nueva. (Paso 4 del plan original.)
2. [x] (v0.10) 🃏 Repaso de Mis palabras tipo tarjetas: ver la palabra, adivinar y voltear; las que se fallan salen más seguido.
3. [x] (v0.17) ☁️ Copia de seguridad en la nube (v0.8, 15 dic):
   - [x] "Entrar con Google" en Ajustes y copia en Google Drive (carpeta oculta de la app): automática 1 vez al día y botón manual.
   - [x] Restaurar al cambiar de teléfono (al entrar ofrece cargar la copia encontrada).
   - [x] Copia en archivo: descargar y cargar.
   - [x] ID de cliente de Google puesto en config.js (v0.17, 15 dic).
   - [ ] Si se quiere OneDrive en vez de Google Drive: cambiar a cuenta Microsoft (MSAL).
   - Más adelante quizá: Supabase para sincronizar al momento entre aparatos.
## Otras ideas
4. [x] (v0.11) 📗 Modo bilingüe: un toque muestra el párrafo traducido al español debajo del original.
5. [x] (v0.12) 🟢 Nivel de dificultad por libro (fácil, medio, difícil).
6. [x] (v0.12) 🖍️ Subrayar con colores y notas, con vista de todo lo marcado por libro.
7. [x] (v0.11) 🔎 Buscar una palabra o frase dentro del libro.
8. [x] (v0.11) 🎯 Meta diaria de lectura (por ejemplo 15 min) con aviso al cumplirla.
9. [x] (v0.13) 🌍 Más idiomas: español e inglés (agregar "es" y "en" en LANGS de scripts/build_catalog.py, scripts/build_books.py y app.js).

## Diseño decidido (14 dic)
10. [x] (v0.16) 🏳️ Selector de idioma en la barra de arriba:
   - Botón en la **esquina derecha** de la barra (no pegado a "Pagine"), con bandera y siglas: «🇮🇹 IT ▾».
   - Al tocarlo se abre un menú: 🇮🇹 Italiano · 🇪🇸 Español · 🇬🇧 English (el activo resaltado).
   - Quitar la tarjeta grande de Inicio («Clásicos en italiano…» con las banderas).
   - Bocetos: bocetos/idioma-A.png (menú) y bocetos/idioma-C.png (siglas).
11. [x] (v0.16) 📖 «Continuar leyendo» como lista compacta (boceto bocetos/continuar-A.png):
   - Una tarjeta con hasta 3 libros empezados en filas: portada chica, título, autor, cuándo, barra de avance, capítulo y botón ▶.
   - Si hay más de 3: «Ver todos (N)» abre Biblioteca → Leyendo. Reemplaza la tarjeta grande y el estante «Seguir leyendo».
   - Barra inferior con 4 botones (sin Buscar) y categorías encima de la búsqueda en Inicio.

## Ideas nuevas (15 dic), hechas en la versión 0.18
12. [x] 📊 Estadísticas: minutos por semana, libros terminados, palabras aprendidas y racha. Va como pestaña «📊 Progreso» en Biblioteca (junto a Libros, Palabras y Subrayados); tocar la meta diaria en Inicio también lleva ahí.
13. [x] 🔤 Repasar escuchando: dentro del Repaso de palabras, al empezar se elige «👀 Leer» o «👂 Escuchar» (la app dice la palabra y uno adivina el significado).
14. [x] 📚 Listas de lectura sugeridas («Para empezar», «Clásicos cortos»…): estantes en Inicio debajo de Continuar leyendo y una sección «Listas» en Categorías.
15. [x] 🌙 Temporizador para dormir: botón 🌙 en la barra de escuchar del lector (15, 30, 45 min o fin del capítulo).

## Notas técnicas
- La carpeta books pesa ~815 MB (it 1113, es 914, en 1203). GitHub Pages admite hasta 1 GB: antes de sumar más libros o idiomas, bajar el tope de inglés (PER_LANG en scripts/build_books.py) o mover los libros a otro alojamiento.
