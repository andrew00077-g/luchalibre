// =====================================================================
//  CONFIGURACIÓN DE PHASER — salida nativa 1920x1080 (16:9)
//  Todo el juego se diseña en coordenadas lógicas de 1280x720 (W, H) y cada cámara se
//  amplía x1.5 (UI_ZOOM). Así la interfaz y el texto se dibujan con la resolución real de
//  1080p (suavizados), y el pixel art de las arenas (rejilla de 2) cae justo en 3 píxeles: nítido.
// =====================================================================
const RW = 1920, RH = 1080, UI_ZOOM = RW / W;

// texto HD: todo texto se rasteriza a la resolución real de salida
(() => {
  const F = Phaser.GameObjects.GameObjectFactory.prototype, orig = F.text;
  F.text = function (x, y, txt, style) { return orig.call(this, x, y, txt, Object.assign({ resolution: UI_ZOOM }, style || {})); };
})();

// cada escena: cámara principal x1.5 centrada en el área lógica
function fitCamera(scene) {
  const cam = scene.cameras && scene.cameras.main; if (!cam) return;
  cam.setZoom(UI_ZOOM).centerOn(W / 2, H / 2);
}
// pixel art nítido: las texturas de arena (dibujadas en rejilla x2) sin suavizado
function crispTextures(game) {
  for (const a of ARENA_ORDER) for (const s of ['_far', '_ring', '_front']) {
    const t = game.textures.get(a + s); if (t && t.key !== '__MISSING') t.setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

window.game = new Phaser.Game({
  type: location.search.includes('canvas') ? Phaser.CANVAS : Phaser.AUTO,
  parent: 'game', width: RW, height: RH, backgroundColor: '#000000',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, roundPixels: false },
  input: { activePointers: 5 },
  scene: [BootScene, TitleScene, IntroScene, MenuScene, OptionsScene, ControlsScene, SelectScene, StoryScene, MatchScene, HUDScene, VictoryScene, NewsScene, ResultScene, EndingScene],
  callbacks: {
    postBoot: (game) => {
      for (const sc of game.scene.scenes) {
        sc.sys.events.on('start', () => { fitCamera(sc); crispTextures(game); });
        sc.sys.events.on('create', () => fitCamera(sc));   // por si la escena tocó la cámara al crearse
      }
    }
  }
});
