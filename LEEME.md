# Debate a Muerte: Todos por el Poder — Temporada 1

Para jugar: abre **JUGAR_BoliviaLuchaLibre.html** con doble clic (Chrome o Edge). Haz un clic o presiona una tecla para que suene el audio.

## La historia
La democracia colapsó: las elecciones presidenciales ya no se deciden en las urnas, sino a puño limpio en un cuadrilátero clandestino, sin inmunidad parlamentaria ni guardaespaldas. Cuatro candidatos dispuestos a todo se enfrentan en una campaña sucia a golpes para quedarse con la **Silla Presidencial**.

## Candidatos
- **El Pollo** — vuela bajo, cacarea promesas y picotea por el poder. Se puede cambiar de ropa: traje con banda o chaleco rojo (tecla **C** al elegirlo, o en Opciones).
- **Quico** — traje fino, sonrisa de campaña y promesas falsas.
- **La Garantía** — mano dura, orden y palo para todo el que proteste.
- **El Kencha** — experto en traicionar alianzas y sembrar la mala suerte en el ring.
- **Cholitas Luchadoras:** La Cholita del Chicote, La Diablada Roja, La Cholita Dorada y La Cholita Canela.

## Modos
- **Temporada 1 (Historia):** 4 luchas hasta la Gran Final en la Jaula de Acero.
- **Exhibición vs CPU** y **2 Jugadores**, con 4 tipos de lucha: Normal, Reglas Extremas, Último en Pie y Jaula de Acero. Todas a 3 rondas.

## Reglas Extremas
Ponte junto a las cuerdas y presiona **L**: se abre la ruleta **DEBAJO DEL RING** (silla, martillo, mesa, kendo, tolete, barril). Elige con las flechas y saca el objeto con **J** o **L** (**K** cancela). La mesa se arma en el ring: un golpe fuerte cerca... ¡a través de la mesa!

## Controles (1 jugador)
Flechas/WASD mover · J golpe (3 = combo) · K patada · L agarre/cubrir · SHIFT correr · ESPACIO especial/remate · O burla · P pausa.

## En el ring
- Un **árbitro** se mueve por el ring, cuenta los toques y levanta la mano del ganador.
- Antes de cada lucha hay un **cara a cara** con voces.
- Cada luchador tiene su **celebración de victoria**.

## Novedades de la campaña
- **Reloj por ronda** (`ROUND_TIME` en `src/data.js`, 75 s): a los 10 s suena "Últimos diez segundos…"; en 0 gana quien tenga más vida ("Se cerraron las urnas"). Con la misma vida es **empate técnico**; si tras la ronda 3 siguen empatados en rondas, hay **voto dirimidor**.
- **Objetos que caen al ring** en cualquier modo (`ITEM_EVERY`): la **urna** es un arma (agarrar = tomar/lanzar, puñetazo = ¡URNAZO!; si se rompe vuelan papeletas) y el **bono** recupera vida al pisarlo.
- **Aprobación popular**: la barra especial sube con el público (golpes grandes, provocaciones, bonos).
- **Portada de periódico** "EL CUADRILÁTERO" anunciando al nuevo presidente al ganar una lucha libre o la final de la historia.

## Voces de las cholitas (`assets/audio/cholitas/`)
| Clip | Cuándo suena |
|---|---|
| `vs_pollo`, `vs_garantia`, `vs_kencha`, `vs_quico` | En el cara a cara, según el rival (después del presentador) |
| `hurt_1..4` | Al bajar del 60 % y del 25 % de vida, o a veces con un golpe fuerte (al azar, sin repetir, 7 s de espera) |
| `victory` | "¡La pollera me la respetas!" al ganar |

Textos en `CHOLITA_VS` y `CHOLITA_HURT` (`src/data.js`). Cortes: `herramientas/cortar_cholitas.py` (grabación original en `herramientas/fuentes_audio/`).

## Voz del presentador (`assets/audio/announcer/`)
| Clip | Cuándo suena |
|---|---|
| `ann_select_screen` | Al entrar a la selección de personaje |
| `ann_name_<id>` | Al elegir a Quico / La Garantía / El Kencha / El Pollo |
| `select_diablada_roja`, `select_cholita_canela`, `select_cholita_dorada` | Al elegir a esas cholitas (claves `ann_name_diabla/canela/dorada`) |
| `intro_diablada_roja`, `intro_cholita_canela`, `intro_cholita_dorada` | Entrada al ring de esas cholitas (claves `ann_pres_diabla/canela/dorada`) |
| `ann_intro1..3` | Intro del torneo |
| `ann_pres_<id>` | Entrada al ring de cada candidato (termina con su nombre) |
| `ann_round1..3` | Inicio de cada ronda (espera a que termine la frase anterior) |
| `ann_ko` | Gana por "último en pie" |
| `ann_win_<id>` | Anuncio del ganador |
| `ann_gameover` | Pantalla de derrota / continuar (falta grabarlo) |
| `ann_last10`, `ann_timeup`, `ann_draw` | Cargados; el juego aún no tiene cronómetro ni doble KO |

IDs: `ingeniero` = Quico, `general` = La Garantía, `capataz` = El Kencha, `condor` = El Pollo.
El eco de estadio se aplica en el juego (Web Audio); súbelo o bájalo con `ANNOUNCER_ECHO` en `src/data.js`.
Los cortes se hacen con `herramientas/cortar_presentador.py`.

## Para modificar (VS Code)
- `index.html` abre el juego por partes (usa la extensión Live Server). `build.py` genera el archivo único.
- `src/data.js` luchadores, frases, historia · `src/rig.js` animación de sprites · `src/referee.js` árbitro · `src/modes.js` reglas y ruleta · `src/match.js` el combate.
- `assets/spr/` cuadros de cada luchador · `assets/audio/` música, efectos y voces.
- `herramientas/`: recorte de sprites (`frames.py`, `sprites.py`), árbitro (`referee.py`), voces (`voces_kokoro.py`), música (`music.py`).

## Versión 6 — todo en pixel art
- Arenas nuevas dibujadas en pixel art con la misma cámara del juego (`herramientas/arena_px.py`): público con banderas y carteles, pantalla gigante, rampa, vallas, ring tricolor. Ya no hay partes en 3D.
- Animaciones nuevas de las hojas de sprites: golpe recibido, caída, en el suelo, levantándose, trepando la jaula, silla, martillo, barril y mesa.
- Árbitro nuevo con sus sprites: cuenta de rodillas golpeando la lona, señala y levanta la mano del ganador.
- Objetos (silla, mesa, barril...) y efectos (chispas, humo, sombras) también en pixel art.
- Recorte de hojas nuevas: `herramientas/frames2.py` (rectángulos a mano, quita la malla de la jaula).
