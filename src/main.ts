import '@fontsource/russo-one/cyrillic-400.css';
import '@fontsource/russo-one/latin-400.css';
import '@fontsource/comfortaa/cyrillic-700.css';
import '@fontsource/comfortaa/latin-700.css';
import '@fontsource/lilita-one/latin-400.css';
import './ui/styles/index.css';

import { Engine, EventBus, InputManager, QualityManager, type GameEventMap } from './core';
import { AudioManager } from './audio';
import { createPlatformService } from './platform';
import { BattleScene, LobbyScene, UIManager } from './ui';

async function bootstrap(): Promise<void> {
  const container = document.getElementById('game-container') ?? document.body;

  const platform = createPlatformService();
  await platform.init();

  const events = new EventBus<GameEventMap>();
  const quality = new QualityManager();
  const input = new InputManager(events);
  const audio = new AudioManager();
  platform.setAdStateHandler?.((adOpen) => audio.setAdMuted(adOpen));

  const engine = new Engine({ container, events, quality, input });
  const lobbyScene = new LobbyScene();
  const battleScene = new BattleScene({ engine, audio });

  engine.registerScene(lobbyScene);
  engine.registerScene(battleScene);

  const ui = new UIManager({ engine, lobbyScene, audio, platform });

  engine.switchScene('lobby', {
    brawlerId: ui.state.selectedBrawler,
    skinId: ui.state.getSelectedSkin(ui.state.selectedBrawler)
  });
  engine.start();
  platform.ready();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
  });
} else {
  void bootstrap();
}
