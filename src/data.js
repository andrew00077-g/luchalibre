// =====================================================================
//  DEBATE A MUERTE: TODOS POR EL PODER — datos del juego
// =====================================================================
const W = 1280, H = 720;
const FONT = '"Arial Black", "Trebuchet MS", Impact, Arial, sans-serif';
const BOL = { red: 0xd52b1e, yellow: 0xf9e300, green: 0x007934 };
const CSS = { red: '#ff3b30', yellow: '#ffd60a', green: '#20c05a', gold: '#f7d046' };

// ---- Cámara 3D usada para renderizar las arenas (proyección mundo -> pantalla)
const CAM = [1.5454560484432254, 0, 0, 0, 0, 2.6605595207539725, -0.24966487672734608, -0.24954007548929188, 0, -0.6856057226558314, -0.9688487753598505, -0.9683644720479984, 0, -6.817172125870372, 12.217982848599572, 12.411825396538287];
const MAT_Y = 1.2;                      // altura de la lona (m)
const RING = { x0: -2.62, x1: 2.62, z0: -2.45, z1: 2.55, post: 3.05 };
function proj(x, y, z) {
  const e = CAM;
  const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Wc = e[3] * x + e[7] * y + e[11] * z + e[15];
  return { x: (X / Wc * 0.5 + 0.5) * W, y: (1 - (Y / Wc * 0.5 + 0.5)) * H };
}
// Presentador: después de la presentación de cada luchador, ¿dice también el nombre (voz del juego)?
// En false: los audios ann_pres_* ya terminan con el nombre (Quico, La Garantía, El Kencha, El Pollo).
const ANNOUNCER_SAYS_NAME = false;
// Eco de estadio para las frases del presentador (ann_*): 0 = seco, 0.35 = arena, 0.6 = mucho eco
const ANNOUNCER_ECHO = 0.35;
// ---- Mezcla de audio
const BGM_TRACK = 'm_bgm';          // música de fondo principal (combate): assets/audio/m_bgm.mp3, en bucle
const BGM_NORMAL_VOLUME = 0.28;     // volumen normal de la música
const BGM_DUCK_VOLUME = 0.07;       // volumen de la música mientras suena cualquier voz ("ducking")
const VOICE_GAIN = 1.6;             // amplificación del canal de voces (presentador + luchadores), 1.4–1.6
// Duración de cada ronda en segundos (al llegar a 0 gana quien tenga más vida; igual = empate técnico)
const ROUND_TIME = 75;
// Objetos que caen al ring (urna y bono): cada cuántos segundos aprox.
const ITEM_EVERY = 16;
// cámara cercana de combate: zoom extra sobre el plano general y punto de mira
const HARDCAM = { zoom: 1.333, cy: 452, follow: 0.35 };
// ---- Capas de dibujo (render pipeline). Orden fijo:
//  1 fondo/público  2 ring + cuerdas traseras  3 luchadores y árbitro ordenados por Y de los pies  4 cuerdas delanteras  5 luces/viñeta
const LAYER = { far: -10, crowdFx: -9, ringOut: -6, ring: -5, shadow: -4, cageBack: -4.8, actors: 100, cageFront: 595, front: 600, light: 610, vignette: 620 };
// profundidad de una entidad: según la Y en pantalla de sus pies sobre la lona (mayor Y = más adelante)
function ySort(x, z, bias = 0) { return LAYER.actors + proj(x, MAT_Y, z).y * 0.05 + bias; }
function pxPerM(x, z, y = MAT_Y) { return proj(x, y, z).y - proj(x, y + 1, z).y; }

// ---- Luchadores (sprites en assets/spr; "moves" = qué juego de llaves especiales usa)
const CHARS = {
  condor: {
    key: 'condor', name: 'EL POLLO', short: 'POLLO', nick: 'Vuela bajo y cacarea promesas', hero: true, skins: ['condor', 'condor_b'], skinNames: ['TRAJE CON BANDA', 'CHALECO ROJO'],
    nat: 1, theme: 'm_condor', color: 0xf9e300, moves: 'condor',
    stats: { fuerza: 7, velocidad: 9, resistencia: 8 }, hp: 100, power: 1.0, speed: 1.12,
    finisher: 'ALETAZO PRESIDENCIAL', signature: 'VOTO CRUZADO',
    bio: 'El peso pluma veloz listo para dar la sorpresa en la arena.',
    from: 'La Paz, Bolivia', weight: '92 kg', catch: '¡BOLIVIA! ¡BOLIVIA! ¡BOLIVIA!'
  },
  capataz: {
    key: 'capataz', name: 'EL KENCHA', short: 'KENCHA', nick: 'Traiciona alianzas y trae la kencha',
    nat: 1, theme: 'm_capataz', color: 0x2fa84f, moves: 'capataz',
    stats: { fuerza: 9, velocidad: 6, resistencia: 9 }, hp: 110, power: 1.18, speed: 0.9,
    finisher: 'VOTO DE CASTIGO', signature: 'CAMBIO DE BANCADA',
    bio: 'El retador impredecible que cambia las reglas del combate.',
    from: 'La Paz, Bolivia', weight: '102 kg', catch: '¡CARAJO, NO PUEDO PERDER!'
  },
  ingeniero: {
    key: 'ingeniero', name: 'QUICO', short: 'QUICO', nick: 'Traje fino y promesas falsas',
    nat: 1, theme: 'm_ingeniero', color: 0x5ad1ff, moves: 'ingeniero',
    stats: { fuerza: 7, velocidad: 8, resistencia: 7 }, hp: 100, power: 0.98, speed: 1.06,
    finisher: 'DECRETO SUPREMO', signature: 'PROMESA DE CAMPAÑA',
    bio: 'El estratega de traje fino y sonrisa de campaña.',
    from: 'Cochabamba, Bolivia', weight: '86 kg', catch: '¡SI PIERDO ME VOY A USA!'
  },
  general: {
    key: 'general', name: 'LA GARANTÍA', short: 'GARANTÍA', nick: 'Mano dura y palo al que proteste',
    nat: 1, theme: 'm_general', color: 0x7cae5a, moves: 'general',
    stats: { fuerza: 9, velocidad: 7, resistencia: 10 }, hp: 125, power: 1.12, speed: 0.98,
    finisher: 'ESTADO DE SITIO', signature: 'TOQUE DE QUEDA',
    bio: 'El luchador de mano dura y disciplina en el ring.',
    from: 'Santa Cruz, Bolivia', weight: '105 kg', catch: '¡YO SOY LA GARANTÍA!'
  },
  chicote: {
    key: 'chicote', name: 'LA CHOLITA DEL CHICOTE', short: 'CHICOTE', nick: 'Cholitas Luchadoras', cholita: true,
    nat: 1, theme: 'm_cholitas', color: 0x5bb8f0, moves: 'ingeniero',
    stats: { fuerza: 7, velocidad: 8, resistencia: 8 }, hp: 100, power: 1.02, speed: 1.04,
    finisher: 'REMOLINO DE POLLERA', signature: 'CHICOTAZO',
    bio: 'Pollera naranja, sombrero y chicote. Nadie le gana en El Alto.',
    from: 'El Alto, Bolivia', weight: '70 kg', catch: '¡CARAJO, NO PUEDO PERDER CON ESTE SONSO!'
  },
  diabla: {
    key: 'diabla', name: 'LA DIABLADA ROJA', short: 'DIABLADA', nick: 'Cholitas Luchadoras', cholita: true,
    nat: 1, theme: 'm_cholitas', color: 0xe8332a, moves: 'condor',
    stats: { fuerza: 7, velocidad: 10, resistencia: 6 }, hp: 92, power: 0.98, speed: 1.16,
    finisher: 'VUELO INFERNAL', signature: 'PATADA DIABLADA',
    bio: 'Máscara de la Diablada de Oruro y trenzas al viento. Vuela desde las cuerdas.',
    from: 'Oruro, Bolivia', weight: '62 kg', catch: '¡CARAJO, NO PUEDO PERDER CON ESTE SONSO!'
  },
  dorada: {
    key: 'dorada', name: 'LA CHOLITA DORADA', short: 'DORADA', nick: 'Cholitas Luchadoras', cholita: true,
    nat: 1, theme: 'm_cholitas', color: 0xf5d020, moves: 'capataz',
    stats: { fuerza: 8, velocidad: 8, resistencia: 7 }, hp: 98, power: 1.06, speed: 1.02,
    finisher: 'AVALANCHA DORADA', signature: 'GIRO DE MANTA',
    bio: 'Manta dorada con flecos y pollera roja. Gira como en la entrada folklórica.',
    from: 'Potosí, Bolivia', weight: '68 kg', catch: '¡CARAJO, NO PUEDO PERDER CON ESTE SONSO!'
  },
  canela: {
    key: 'canela', name: 'LA CHOLITA CANELA', short: 'CANELA', nick: 'Cholitas Luchadoras', cholita: true,
    nat: 1, theme: 'm_cholitas', color: 0xff8a2a, moves: 'general',
    stats: { fuerza: 9, velocidad: 7, resistencia: 8 }, hp: 104, power: 1.1, speed: 0.98,
    finisher: 'SLAM DE LA FERIA', signature: 'GRITO DE GUERRA',
    bio: 'Chompa café y pollera naranja. Levanta a cualquiera como bulto de la feria.',
    from: 'Cochabamba, Bolivia', weight: '74 kg', catch: '¡CARAJO, NO PUEDO PERDER CON ESTE SONSO!'
  }
};
const CHAR_ORDER = ['condor', 'capataz', 'ingeniero', 'general', 'chicote', 'diabla', 'dorada', 'canela'];

const ARENAS = {
  mina: { key: 'mina', name: 'COLISEO MINERO', place: 'Cerro Rico de Potosí', tint: 0xffe2c8, crowd: 0.8, crowdTint: 0xa89a90, beam: 0xffc98a },
  chacaltaya: { key: 'chacaltaya', name: 'NOCHE EN LA CUMBRE', place: 'Chacaltaya · 5.300 m', tint: 0xdce6ff, crowd: 0.85, crowdTint: 0x8e98bc, beam: 0xbcd4ff },
  estadio: { key: 'estadio', name: 'GRAN FINAL', place: 'Estadio Hernando Siles · La Paz', tint: 0xffffff, crowd: 1.0, crowdTint: 0xa6a8bc, beam: 0xffe2b0 }
};
const ARENA_ORDER = ['mina', 'chacaltaya', 'estadio'];
// Escenario y rampa (coordenadas del render 3D)
const STAGE = { x: -4.1, y: 1.0, z: -13.2, rampEndZ: -4.6, pyroL: [-6.9, 1.6, -13.9], pyroR: [3.9, 1.6, -13.9] };

// ---- Modo historia: Temporada 1 · La campaña sucia
const STORY = [
  { arena: 'mina', opp: 'capataz', diff: 0.32, mode: 'extreme', title: 'PRIMARIA 1 · SOCAVÓN SLAM',
    intro: [
      ['condor', 'Ya no hay urnas: la Silla Presidencial se gana a puño limpio. Mi campaña empieza aquí, en Potosí.'],
      ['capataz', '¿Alianza? Claro que sí... hasta que me des la espalda. ¡Carajo, no puedo perder!'],
      ['condor', 'Reglas extremas: busca lo que quieras debajo del ring... ¡igual te gano!']
    ],
    after: ['capataz', '¡Carajo...! Te traicioné y perdí igual. El que sigue es Quico... ¡cuidado con sus promesas!'] },
  { arena: 'chacaltaya', opp: 'ingeniero', diff: 0.5, mode: 'lastman', title: 'PRIMARIA 2 · NOCHE EN LA CUMBRE',
    intro: [
      ['ingeniero', 'Te prometo el oro y el moro... si te tiras al piso ahora mismo.'],
      ['condor', 'A 5.300 metros el aire es poco... ¡pero me sobran ganas de gobernar!'],
      ['ingeniero', 'Aquí no hay cuenta de tres: el último en pie se queda con los votos.']
    ],
    after: ['ingeniero', 'Bueno... promesa rota. Las Cholitas Luchadoras te esperan en la mina. ¡Suerte!'] },
  { arena: 'mina', opp: 'chicote', diff: 0.62, mode: 'normal', title: 'DEBATE 3 · LAS CHOLITAS LUCHADORAS',
    intro: [
      ['chicote', '¿Tú vienes a pedirme el voto? ¡Carajo, no puedo perder con este sonso!'],
      ['condor', 'Con todo respeto, cholita... ¡que gane el mejor candidato!'],
      ['chicote', '¡La mejor candidata, querrás decir! ¡Saca tus propuestas, digo, tus puños!']
    ],
    after: ['chicote', 'Peleas bien, sonso. El último rival es La Garantía: tiene la silla en el estadio. ¡Ganale!'] },
  { arena: 'estadio', opp: 'general', diff: 0.78, mode: 'cage', title: 'GRAN FINAL · LA SILLA PRESIDENCIAL',
    intro: [
      ['general', '¡Alto ahí! La silla se queda conmigo. Mano dura, orden... ¡y palo al que proteste!'],
      ['condor', 'Cuarenta mil votantes gritando. ¡Bolivia! ¡Bolivia! ¡Bolivia!'],
      ['general', 'Te encerré en una JAULA DE ACERO. Sin inmunidad y sin guardaespaldas. ¡Circulen!']
    ],
    after: ['general', '¡Fraude! ¡Exijo recuento de votos! Esto no termina aquí... Volveré en la Temporada 2...'] }
];

// ---- Provocaciones antes de la lucha (cómic) y celebraciones de victoria
// líneas especiales según el rival (audio propio): clave de audio y subtítulo
// Si un enfrentamiento tiene audios propios, en el cara a cara SOLO se dicen esos audios (en el orden 'ord').
const TALK_VS = {
  general_condor: { key: 't2_general_condor', ord: 1, text: '¡Yo soy la garantía! Si te quieres torcer... ¡ten de eso!' },
  condor_general: { key: 't2_condor_general', ord: 2, text: 'Pareces un loquito hablando en TikTok... pero ¡Bolivia, Bolivia, Bolivia! Siempre Bolivia.' },
  // '_any' = contra cualquier rival (si hay una línea especial para ese rival, se usa la especial)
  general_any: { key: 't2_general_any', ord: 1, text: '¡Les voy a dar batalla, carajo! No les voy a dejar ganar.' },
  condor_any: { key: 't2_condor_any', ord: 2, text: '¡Bolivia, Bolivia, Bolivia! Siempre Bolivia.' },
  capataz_any: { key: 't2_capataz_any', ord: 1, text: '¡Carajo! No me vas a ganar ni en cien días.' },
  ingeniero_any: { key: 't2_ingeniero_any', ord: 2, text: 'Ven pues, ¿tú qué? Ya te voy a dar tu mamadera.' }
};
// frases de derrota con audio propio (lose_<luchador>.mp3)
// ---- cholitas: frase del cara a cara según el rival (audio en assets/audio/cholitas/)
const CHOLITA_VS = {
  condor: { key: 'cho_vs_pollo', text: 'En serio, ¿por este hemos votado?' },
  general: { key: 'cho_vs_garantia', text: 'Este sonso solo se sienta.' },
  capataz: { key: 'cho_vs_kencha', text: 'Siempre participas y siempre pierdes.' },
  ingeniero: { key: 'cho_vs_quico', text: 'Tú solo apareces en elecciones.' }
};
const CHOLITA_HURT = [
  { key: 'cho_hurt_1', text: '¡No puedo perder con este sonso!' },
  { key: 'cho_hurt_2', text: '¡A mí no me vas a engañar con tus promesas!' },
  { key: 'cho_hurt_3', text: '¡Más fuerza tienen mis trenzas que tus golpes!' },
  { key: 'cho_hurt_4', text: '¿Qué vas a gobernar si ni aguantas un sopapo?' }
];
const LOSE_TXT = { ingeniero: 'No pude ganar... mejor me voy a Estados Unidos.' };
function talkVs(a, b) { return TALK_VS[a + '_' + b] || TALK_VS[a + '_any'] || null; }
const TALK = {
  apodo: { condor: 'Pollo', capataz: 'Kencha', ingeniero: 'Quico', general: 'Garantía', chicote: 'Pollerita', diabla: 'Diablita', dorada: 'Sombrerito', canela: 'Trencitas' },
  apodoIcon: { condor: 'ico_pajarito', capataz: 'ico_barbita', ingeniero: 'ico_corbata', general: 'ico_silbatito', chicote: 'ico_pollera', diabla: 'ico_mascara', dorada: 'ico_sombrero', canela: 'ico_trenzas' },
  t1: {
    condor: '¿Así que tú eres el famoso {a}? ¡Hoy te bajo del ring!',
    capataz: '¡Mira quién vino, {a}! ¡Te voy a dar una lección!',
    ingeniero: 'Escúchame, {a}: esta lucha la gano en un dos por tres.',
    general: '¡Alto ahí, {a}! Documentos, por favor.',
    chicote: '¡Ven acá, {a}, que te enseño a respetar la pollera!',
    diabla: '¡Oye {a}, hoy bailas con la Diablada!',
    dorada: '¡Ay {a}, te voy a hacer girar como trompo!',
    canela: '¡{a}, te voy a cargar como bulto de la feria!'
  },
  // la frase de cada uno (la dice antes de luchar)
  t2: Object.fromEntries(Object.keys(CHARS).map(k => [k, CHARS[k].catch])),
  t2Icon: { condor: 'ico_bandera', capataz: 'ico_trofeo', ingeniero: 'ico_avion', general: 'ico_placa', chicote: 'FACE', diabla: 'FACE', dorada: 'FACE', canela: 'FACE' },
  t2Cap: { condor: '¡BOLIVIA!', capataz: '¡NO PUEDE PERDER!', ingeniero: 'DESTINO: USA', general: 'LA GARANTÍA', chicote: '¿ESTE SONSO?', diabla: '¿ESTE SONSO?', dorada: '¿ESTE SONSO?', canela: '¿ESTE SONSO?' }
};
const ICONS = ['ico_pajarito', 'ico_barbita', 'ico_corbata', 'ico_silbatito', 'ico_pollera', 'ico_mascara', 'ico_sombrero', 'ico_trenzas', 'ico_bandera', 'ico_trofeo', 'ico_avion', 'ico_placa'];

// ---- Tipos de lucha
const MODES = {
  normal: { name: 'LUCHA NORMAL', short: 'NORMAL', desc: 'Gana por cuenta de 3.' },
  extreme: { name: 'REGLAS EXTREMAS', short: 'EXTREMAS', desc: 'Sin descalificación: sillas, kendos, toletes, radios, barriles... ¡y una mesa! L junto a un arma para tomarla, J para golpear, L para lanzarla.' },
  lastman: { name: 'ÚLTIMO EN PIE', short: 'ÚLTIMO EN PIE', desc: 'No hay cuenta de 3: derriba a tu rival y que no se levante antes de la cuenta de 10.' },
  cage: { name: 'JAULA DE ACERO', short: 'JAULA', desc: 'Gana por cuenta de 3 o escapando: L pegado a la jaula para trepar. ¡Agárralo (L) para bajarlo!' }
};
const MODE_ORDER = ['normal', 'extreme', 'lastman', 'cage'];

const DIFFS = [{ name: 'FÁCIL', v: 0.3 }, { name: 'NORMAL', v: 0.55 }, { name: 'DIFÍCIL', v: 0.82 }];

// ---- Guardado
const SAVE_KEY = 'bolivia_lucha_t1';
const Save = {
  data: null,
  fresh() { return { story: 0, champion: false, wins: 0, seenIntro: false, music: true, sfx: true, voice: true, gfx3d: true }; },
  load() { try { const s = localStorage.getItem(SAVE_KEY); this.data = Object.assign(this.fresh(), s ? JSON.parse(s) : {}); } catch (e) { this.data = this.fresh(); } return this.data; },
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { } },
  reset() { const keep = { music: this.data.music, sfx: this.data.sfx, voice: this.data.voice, gfx3d: this.data.gfx3d }; this.data = Object.assign(this.fresh(), keep); this.save(); }
};
Save.load();
