import {
  AVATAR_OPTIONS,
  BRAWLER_IDS,
  BRAWLERS,
  DEFAULT_CLUB_MEMBERS,
  DEFAULT_LEADERBOARD_RIVALS,
  GAME_MODES,
  MAX_PASS_TIER,
  PASS_REWARDS,
  SHOP_OFFERS,
  STAR_POWER_UNLOCK_LEVEL,
  TROPHY_ROAD_MILESTONES,
  getBrawlerSkin,
  getBrawlerStatsAtLevel,
  isBrawlerId,
  isGameModeId,
  type BrawlerId,
  type GameModeId
} from '../data';
import type { Engine } from '../core/Engine';
import type { MatchEndPayload } from '../combat/CombatTypes';
import type { AudioManager } from '../audio/AudioManager';
import type { IPlatformService } from '../platform/PlatformService';
import { PlayerState } from './PlayerState';
import type { LobbyScene } from './LobbyScene';

export interface UIManagerDeps {
  engine: Engine;
  lobbyScene: LobbyScene;
  audio: AudioManager;
  platform: IPlatformService;
}

export class UIManager {
  readonly state = new PlayerState();
  private readonly engine: Engine;
  private readonly lobbyScene: LobbyScene;
  private readonly audio: AudioManager;
  private readonly platform: IPlatformService;

  private selectedBrawlerKey: BrawlerId;
  private selectedModeKey: GameModeId;
  private toastTimer: number | null = null;
  private speechTimer: number | null = null;
  private damageVignetteTimer: number | null = null;
  private alertBannerTimer: number | null = null;
  private resetConfirmUntil = 0;

  private readonly mainMenu = document.getElementById('mainMenu')!;
  private readonly hud = document.getElementById('hud')!;
  private readonly previewContainer = document.getElementById('preview3DContainer')!;

  private readonly brawlersModal = document.getElementById('brawlersModal');
  private readonly passModal = document.getElementById('passModal');
  private readonly shopModal = document.getElementById('shopModal');
  private readonly clubModal = document.getElementById('clubModal');
  private readonly modeSelectModal = document.getElementById('modeSelectModal');
  private readonly profileModal = document.getElementById('profileModal');
  private readonly rulesModal = document.getElementById('rulesModal');
  private readonly gameOverModal = document.getElementById('gameOverModal');
  private readonly lootOpeningModal = document.getElementById('lootOpeningModal');
  private readonly pauseModal = document.getElementById('pauseModal');

  constructor(deps: UIManagerDeps) {
    this.engine = deps.engine;
    this.lobbyScene = deps.lobbyScene;
    this.audio = deps.audio;
    this.platform = deps.platform;

    this.selectedBrawlerKey = this.state.selectedBrawler;
    this.selectedModeKey = this.state.selectedMode;

    this.setupStageInteraction();
    this.setupNavigation();
    this.setupButtons();
    this.setupModals();
    this.setupLootClaim();
    this.setupBattleEventHooks();

    window.setInterval(() => this.updateDailyChestStatusUI(), 1000);
    this.updateLobbyUI();
    this.syncAudioButtons();
    this.syncSettingsUI();
  }

  showToast(message: string, icon = '⚠️'): void {
    const toastEl = document.getElementById('inGameToast');
    const iconEl = document.getElementById('toastIcon');
    const msgEl = document.getElementById('toastMessage');
    if (!toastEl || !iconEl || !msgEl) return;

    iconEl.textContent = icon;
    msgEl.textContent = message;
    toastEl.classList.remove('hidden');

    if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  private setupStageInteraction(): void {
    let isDragging = false;
    let prevX = 0;
    let dragDist = 0;

    const onStart = (clientX: number) => {
      isDragging = true;
      prevX = clientX;
      dragDist = 0;
      this.lobbyScene.setDragging(true);
    };

    const onMove = (clientX: number) => {
      if (!isDragging) return;
      const dx = clientX - prevX;
      prevX = clientX;
      dragDist += Math.abs(dx);
      this.lobbyScene.rotateBy(dx * 0.015);
    };

    const onEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      this.lobbyScene.setDragging(false);
      if (dragDist < 6) {
        this.triggerBrawlerInteraction();
      }
    };

    this.previewContainer.addEventListener('mousedown', (e) => onStart(e.clientX));
    window.addEventListener('mousemove', (e) => onMove(e.clientX));
    window.addEventListener('mouseup', onEnd);
    this.previewContainer.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 0) onStart(e.touches[0].clientX);
      },
      { passive: true }
    );
    window.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length > 0) onMove(e.touches[0].clientX);
      },
      { passive: true }
    );
    window.addEventListener('touchend', onEnd);
  }

  private triggerBrawlerInteraction(): void {
    this.lobbyScene.triggerJump(true);
    this.audio.playClick();

    const b = BRAWLERS[this.selectedBrawlerKey];
    const bubble = document.getElementById('speechBubble');
    const bubbleText = document.getElementById('speechBubbleText');
    if (b.quotes.length > 0 && bubble && bubbleText) {
      bubbleText.textContent = b.quotes[Math.floor(Math.random() * b.quotes.length)];
      bubble.classList.remove('hidden');
      if (this.speechTimer !== null) window.clearTimeout(this.speechTimer);
      this.speechTimer = window.setTimeout(() => bubble.classList.add('hidden'), 2600);
    }
  }

  private cycleSelectedBrawler(delta: number): void {
    const idx = BRAWLER_IDS.indexOf(this.selectedBrawlerKey);
    const nextIdx = (idx + delta + BRAWLER_IDS.length) % BRAWLER_IDS.length;
    this.selectedBrawlerKey = BRAWLER_IDS[nextIdx];
    this.state.selectedBrawler = this.selectedBrawlerKey;
    this.state.save();
    this.audio.playClick();
    this.updateLobbyUI();
  }

  private updateDailyChestStatusUI(): void {
    const ready = this.state.isDailyChestReady();
    const txt = this.state.getDailyCooldownText();
    const statusEl = document.getElementById('dailyChestStatus');
    const shopBtn = document.getElementById('shopClaimFreeBtn') as HTMLButtonElement | null;
    const shopBadge = document.getElementById('shopFreeBadge');

    if (statusEl) {
      statusEl.textContent = txt;
      statusEl.style.color = ready ? '#fef08a' : '#cbd5e1';
    }
    if (shopBtn) {
      shopBtn.textContent = ready ? 'ЗАБРАТЬ!' : txt;
      shopBtn.disabled = !ready;
      shopBtn.style.opacity = ready ? '1' : '0.65';
    }
    if (shopBadge) {
      shopBadge.style.display = ready ? 'block' : 'none';
    }
  }

  updateLobbyUI(): void {
    const s = this.state;

    const setText = (id: string, value: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    setText('playerNameDisplay', s.name);
    setText('playerLvlDisplay', `Ур. ${s.getPlayerLevel()}`);
    setText('playerTrophiesDisplay', s.trophies.toLocaleString());
    setText('playerStarsDisplay', s.stars.toLocaleString());
    setText('playerCoinsDisplay', s.coins.toLocaleString());
    setText('playerGemsDisplay', s.gems.toLocaleString());

    const nextTr = s.getNextTrophyMilestone();
    const trFill = document.getElementById('trophyProgressFill');
    if (trFill) {
      const roadPct = Math.min(100, Math.round((s.trophies / nextTr.trophies) * 100));
      trFill.style.width = `${Math.max(8, roadPct)}%`;
    }
    setText(
      'trophyRoadNextLabel',
      s.hasUnclaimedTrophyRoad() ? '🎁 ЗАБЕРИ!' : `ДО ${nextTr.trophies} 🏆`
    );
    document.getElementById('trophyRoadClaimDot')?.classList.toggle('hidden', !s.hasUnclaimedTrophyRoad());

    const selBrawler = BRAWLERS[this.selectedBrawlerKey];
    setText('profileAvatarIcon', s.customAvatar ?? selBrawler.avatarEmoji);

    const hasPassReward = s.hasUnclaimedPassReward();
    setText('passTierDisplay', `Ур. ${s.passTier}/${MAX_PASS_TIER}`);
    const passMiniFill = document.getElementById('passMiniFill');
    if (passMiniFill) passMiniFill.style.width = `${Math.min(100, s.passTokens)}%`;
    const passClaimNotice = document.getElementById('passClaimNotice');
    if (passClaimNotice) passClaimNotice.style.display = hasPassReward ? 'block' : 'none';

    const claimableQ = s.getClaimableQuestsCount();
    const qBadge = document.getElementById('questsCountBadge');
    if (qBadge) {
      qBadge.textContent = claimableQ > 0 ? `${claimableQ} 🎁` : `${s.quests.length}`;
      qBadge.style.background = claimableQ > 0 ? '#22c55e' : '#ef4444';
    }
    const leadQuest = s.quests.find((q) => q.progress >= q.target) ?? s.quests[0];
    if (leadQuest) {
      setText(
        'questPreviewText',
        leadQuest.progress >= leadQuest.target ? `✅ ${leadQuest.name}` : `«${leadQuest.name}»`
      );
      const rIcon = leadQuest.rewardType === 'coins' ? '💰' : leadQuest.rewardType === 'gems' ? '💎' : '⭐';
      setText(
        'questPreviewReward',
        leadQuest.progress >= leadQuest.target ? 'ЗАБРАТЬ!' : `+${leadQuest.rewardAmount} ${rIcon}`
      );
    }

    const hasTrReward = s.hasUnclaimedTrophyRoad();
    const hasAnyUpgrade = BRAWLER_IDS.some((k) => s.canUpgrade(k));
    document.getElementById('dockShopDot')?.classList.toggle('hidden', !s.isDailyChestReady());
    document.getElementById('dockBrawlersDot')?.classList.toggle('hidden', !hasAnyUpgrade);
    document
      .getElementById('dockRewardsDot')
      ?.classList.toggle('hidden', !(hasPassReward || claimableQ > 0 || hasTrReward));
    document.getElementById('tabDotPass')?.classList.toggle('hidden', !hasPassReward);
    document.getElementById('tabDotQuests')?.classList.toggle('hidden', claimableQ <= 0);
    document.getElementById('tabDotTrophy')?.classList.toggle('hidden', !hasTrReward);

    const modeCfg = GAME_MODES[this.selectedModeKey];
    setText('selectedModeIcon', modeCfg.icon);
    setText('selectedModeBadge', modeCfg.badge);
    setText('selectedModeTitle', modeCfg.title);
    setText('selectedModeMap', modeCfg.map);
    setText('playBtnSub', modeCfg.sub);
    document.querySelectorAll<HTMLElement>('#modesGrid .mode-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.mode === this.selectedModeKey);
    });

    this.updateDailyChestStatusUI();

    const lvl = s.getBrawlerLevel(this.selectedBrawlerKey);
    const stats = getBrawlerStatsAtLevel(this.selectedBrawlerKey, lvl);
    const skinId = s.getSelectedSkin(this.selectedBrawlerKey);
    const skinCfg = getBrawlerSkin(this.selectedBrawlerKey, skinId);

    setText('previewClass', `${selBrawler.title} • ${selBrawler.role.toUpperCase()}`);
    setText('previewPowerLevel', stats.isMaxLevel ? `СИЛА ${lvl} (МАКС)` : `СИЛА ${lvl}`);
    setText('previewName', skinId !== 'default' ? `${selBrawler.name} (${skinCfg.name})` : selBrawler.name);

    const miniStatsEl = document.getElementById('previewMiniStats');
    if (miniStatsEl) {
      miniStatsEl.innerHTML = `
        <span class="mini-stat-chip">❤️ ${stats.hp}</span>
        <span class="mini-stat-chip">💥 ${stats.burstDamage}</span>
      `;
    }

    const spBadge = document.getElementById('previewStarPowerBadge');
    if (spBadge) {
      if (stats.hasStarPower) {
        spBadge.textContent = `${selBrawler.starPower.icon} ${selBrawler.starPower.name}`;
        spBadge.classList.add('unlocked');
      } else {
        spBadge.textContent = '🔒 7 ур.';
        spBadge.classList.remove('unlocked');
      }
    }

    const fillEl = document.getElementById('powerProgressFill');
    const upgBtn = document.getElementById('upgradeBrawlerBtn');
    if (stats.isMaxLevel) {
      if (fillEl) fillEl.style.width = '100%';
      setText('powerProgressText', 'МАКСИМАЛЬНЫЙ УРОВЕНЬ!');
      setText('upgradeCostDisplay', '👑 МАКС.');
      if (upgBtn) {
        upgBtn.style.filter = 'brightness(0.85)';
        upgBtn.classList.remove('btn-pulse');
      }
    } else {
      const pct = Math.min(100, Math.round((s.stars / stats.upgradeStars) * 100));
      if (fillEl) fillEl.style.width = `${pct}%`;
      setText('powerProgressText', `${s.stars} / ${stats.upgradeStars} ⭐`);
      setText('upgradeCostDisplay', `💰 ${stats.upgradeCoins}`);
      if (upgBtn) {
        const can = s.canUpgrade(this.selectedBrawlerKey);
        upgBtn.style.filter = can ? 'brightness(1.1)' : 'brightness(0.85)';
        upgBtn.classList.toggle('btn-pulse', can);
      }
    }

    const stageCard = document.querySelector<HTMLElement>('.brawler-stage-card');
    if (stageCard) {
      stageCard.style.setProperty('--brawler-accent', selBrawler.rarityColor);
    }

    this.lobbyScene.setBrawler(this.selectedBrawlerKey, skinId, true);
  }

  private setActiveDockTab(tabId = 'navLobbyBtn'): void {
    document.querySelectorAll('.dock-item').forEach((btn) => btn.classList.remove('active'));
    document.getElementById(tabId)?.classList.add('active');
  }

  private closeAllModals(): void {
    [
      this.brawlersModal,
      this.passModal,
      this.shopModal,
      this.clubModal,
      this.modeSelectModal,
      this.profileModal,
      this.rulesModal,
      this.lootOpeningModal,
      this.pauseModal
    ].forEach((m) => m?.classList.add('hidden'));
  }

  private setupNavigation(): void {
    const switchTab = (tabId: string) => {
      this.audio.playClick();
      this.closeAllModals();
      this.setActiveDockTab(tabId);
      if (tabId === 'navShopBtn') this.shopModal?.classList.remove('hidden');
      else if (tabId === 'navBrawlersBtn') this.openBrawlersModal();
      else if (tabId === 'navPassBtn') this.openRewardsHub(null);
      else if (tabId === 'navDistrictBtn') this.openDistrictHub('club');
    };

    document.getElementById('navShopBtn')?.addEventListener('click', () => switchTab('navShopBtn'));
    document.getElementById('navBrawlersBtn')?.addEventListener('click', () => switchTab('navBrawlersBtn'));
    document.getElementById('navLobbyBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.closeAllModals();
      this.setActiveDockTab('navLobbyBtn');
    });
    document.getElementById('navPassBtn')?.addEventListener('click', () => switchTab('navPassBtn'));
    document.getElementById('navDistrictBtn')?.addEventListener('click', () => switchTab('navDistrictBtn'));
  }

  private syncAudioButtons(): void {
    const sfxText = this.audio.sfxEnabled ? '🔊 ВКЛ' : '🔇 ВЫКЛ';
    const musText = this.audio.musicEnabled ? '🎵 ВКЛ' : '🔇 ВЫКЛ';
    const volVal = String(Math.round(this.audio.volume * 100));

    const setText = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    const setSlider = (id: string, val: string) => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el) el.value = val;
    };

    setText('soundToggleBtn', sfxText);
    setText('pauseSfxBtn', sfxText);
    setText('musicToggleBtn', musText);
    setText('pauseMusicBtn', musText);
    setSlider('volumeSlider', volVal);
    setSlider('pauseVolumeSlider', volVal);
  }

  syncSettingsUI(): void {
    const profile = this.engine.quality.getProfile();
    const qBtn = document.getElementById('qualityToggleBtn');
    const pqBtn = document.getElementById('pauseQualityBtn');
    if (qBtn) qBtn.textContent = profile.label;
    if (pqBtn) pqBtn.textContent = profile.label;

    const shakeBtn = document.getElementById('shakeToggleBtn');
    if (shakeBtn) {
      shakeBtn.textContent = this.engine.quality.getScreenShake() ? '📳 ВКЛ' : '⏸️ ВЫКЛ';
    }

    const fpsBtn = document.getElementById('fpsToggleBtn');
    if (fpsBtn) {
      fpsBtn.textContent = this.engine.quality.getShowFps() ? '📊 ВКЛ' : '📊 ВЫКЛ';
    }

    const touchBtn = document.getElementById('touchModeToggleBtn');
    if (touchBtn) {
      touchBtn.textContent = this.engine.input.getTouchMode() === 'always' ? '🕹️ ВСЕГДА' : '📱 АВТО';
    }
    this.engine.input.syncTouchControlsVisibility();
  }

  startMatch(): void {
    this.closeAllModals();
    this.gameOverModal?.classList.add('hidden');
    this.mainMenu.classList.add('hidden');
    this.hud.classList.remove('hidden');

    const brawlerId = this.selectedBrawlerKey;
    const modeId = this.selectedModeKey;
    const skinId = this.state.getSelectedSkin(brawlerId);
    const level = this.state.getBrawlerLevel(brawlerId);

    this.platform.gameplayStart();
    this.audio.startMusic('battle');
    this.engine.switchScene('battle', {
      modeId,
      brawlerId,
      skinId,
      level,
      playerName: this.state.name
    });
    this.engine.events.emit('match:start', { modeId, brawlerId, skinId });
  }

  exitToLobby(): void {
    this.platform.gameplayStop();
    this.pauseModal?.classList.add('hidden');
    this.gameOverModal?.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.mainMenu.classList.remove('hidden');

    this.audio.startMusic('lobby');
    this.engine.switchScene('lobby', {
      brawlerId: this.selectedBrawlerKey,
      skinId: this.state.getSelectedSkin(this.selectedBrawlerKey)
    });
    this.updateLobbyUI();
  }

  private togglePause(): void {
    if (this.engine.getActiveMode() !== 'battle') return;
    const nextPaused = !this.engine.getPaused();
    this.engine.setPaused(nextPaused);
    this.syncAudioButtons();
    this.syncSettingsUI();
    this.pauseModal?.classList.toggle('hidden', !nextPaused);
  }

  private setupBattleEventHooks(): void {
    this.engine.events.on('input:pause', () => this.togglePause());
    this.engine.events.on('battle:killFeed', ({ killer, victim }) => this.addKillFeed(killer, victim));
    this.engine.events.on('battle:damageVignette', ({ isPoison }) => this.flashDamageOverlay(isPoison));
    this.engine.events.on('battle:alert', ({ text, durationMs }) => this.showMatchAlert(text, durationMs));
    this.engine.events.on('match:end', (payload) => this.showGameOver(payload));
  }

  private addKillFeed(killer: string, victim: string): void {
    const feed = document.getElementById('killFeed');
    if (!feed) return;
    const item = document.createElement('div');
    item.className = 'kill-feed-item';
    item.textContent = `💥 ${killer} уделал ${victim}!`;
    feed.appendChild(item);
    window.setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 3600);
  }

  private flashDamageOverlay(isPoison: boolean): void {
    const el = document.getElementById('damageVignette');
    if (!el) return;
    el.classList.remove('active', 'poison');
    void el.offsetWidth;
    el.classList.add('active');
    if (isPoison) el.classList.add('poison');
    if (this.damageVignetteTimer !== null) window.clearTimeout(this.damageVignetteTimer);
    this.damageVignetteTimer = window.setTimeout(() => {
      el.classList.remove('active', 'poison');
    }, 280);
  }

  private showMatchAlert(text: string, durationMs = 2400): void {
    const banner = document.getElementById('centerMatchBanner');
    if (!banner) return;
    banner.textContent = text;
    banner.classList.remove('hidden');
    if (this.alertBannerTimer !== null) window.clearTimeout(this.alertBannerTimer);
    this.alertBannerTimer = window.setTimeout(() => {
      banner.classList.add('hidden');
    }, durationMs);
  }

  private showGameOver(payload: MatchEndPayload): void {
    if (this.engine.getActiveMode() !== 'battle') return;

    this.platform.gameplayStop();
    this.audio.stopMusic();
    this.engine.setPaused(true);
    this.pauseModal?.classList.add('hidden');
    this.gameOverModal?.classList.remove('hidden');

    const { isVictory, rank, kills, cubesOrGems, quote, stats } = payload;

    let rewardCoins = 40;
    let rewardTrophies = 1;
    let rewardTokens = 25;

    const bannerEl = document.getElementById('resultBanner');
    const rankEl = document.getElementById('resultRank');
    const quoteEl = document.getElementById('resultQuote');

    if (isVictory) {
      if (bannerEl) {
        bannerEl.textContent = 'ПОБЕДА!';
        bannerEl.style.color = '#facc15';
      }
      if (rankEl) rankEl.textContent = 'ТОП #1 НА РАЙОНЕ';
      if (quoteEl) quoteEl.textContent = `«${quote}»`;
      this.audio.playVictory();
      rewardCoins = 140;
      rewardTrophies = 12;
      rewardTokens = 70;
      this.state.wins++;
    } else {
      if (bannerEl) {
        bannerEl.textContent = 'ОПАЧКИ!';
        bannerEl.style.color = '#ef4444';
      }
      if (rankEl) rankEl.textContent = `МЕСТО #${rank}`;
      if (quoteEl) quoteEl.textContent = '«Бывает, братуха... В следующий раз покажем им!»';
      this.audio.playDefeat();
      if (rank === 2) {
        rewardCoins = 95;
        rewardTrophies = 8;
        rewardTokens = 50;
      } else if (rank === 3) {
        rewardCoins = 75;
        rewardTrophies = 5;
        rewardTokens = 40;
      } else if (rank <= 5) {
        rewardCoins = 55;
        rewardTrophies = 3;
        rewardTokens = 30;
      }
    }

    this.state.recordMatchStats(isVictory, {
      kills: stats.kills,
      damageDealt: stats.damageDealt,
      boxesBroken: stats.boxesBroken,
      starsCollected: stats.starsCollected
    });
    this.state.addRewards(rewardCoins, 15, isVictory ? 2 : 0, rewardTrophies, rewardTokens);

    const accPct =
      stats.shotsFired > 0 ? Math.min(100, Math.round((stats.shotsHit / stats.shotsFired) * 100)) : 0;
    const durationSec = Math.round(stats.duration);

    const setEl = (id: string, text: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setEl('statKills', String(kills));
    setEl('statStars', String(cubesOrGems));
    setEl('statDamage', stats.damageDealt.toLocaleString());
    setEl('statExtra', `${accPct}% • ${durationSec}с`);

    const rewRow = document.getElementById('resultRewardsRow');
    if (rewRow) {
      rewRow.innerHTML = `
        <div class="result-reward-pill">🏆 +${rewardTrophies} Кубков</div>
        <div class="result-reward-pill">💰 +${rewardCoins} Монет</div>
        <div class="result-reward-pill">🎖️ +${rewardTokens} Пасс</div>
      `;
    }
  }

  private setupButtons(): void {
    document.getElementById('playBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.startMatch();
    });

    document.getElementById('resultReplayBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.startMatch();
    });

    document.getElementById('prevBrawlerBtn')?.addEventListener('click', () => this.cycleSelectedBrawler(-1));
    document.getElementById('nextBrawlerBtn')?.addEventListener('click', () => this.cycleSelectedBrawler(1));

    document.getElementById('openSkinsQuickBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openBrawlersModal(this.selectedBrawlerKey);
    });

    document.getElementById('upgradeBrawlerBtn')?.addEventListener('click', () => {
      const stats = getBrawlerStatsAtLevel(
        this.selectedBrawlerKey,
        this.state.getBrawlerLevel(this.selectedBrawlerKey)
      );
      if (stats.isMaxLevel) {
        this.showToast('Чувачок уже прокачан до максимума!', '👑');
        return;
      }
      if (this.state.upgradeBrawler(this.selectedBrawlerKey)) {
        this.audio.playUpgrade();
        this.triggerBrawlerInteraction();
        const newLvl = this.state.getBrawlerLevel(this.selectedBrawlerKey);
        this.showToast(
          newLvl === STAR_POWER_UNLOCK_LEVEL
            ? 'УРОВЕНЬ 7! Открыта уникальная ПАССИВКА бойца! 🌟'
            : 'Уровень силы повышен! HP, атака и ульта усилены!',
          newLvl === STAR_POWER_UNLOCK_LEVEL ? '🌟' : '⚡'
        );
        this.updateLobbyUI();
      } else {
        this.audio.playClick();
        this.showToast('Не хватает бабок 💰 или очков силы ⭐!', '❌');
      }
    });

    document.getElementById('profileWidgetBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openProfileModal();
    });

    document.getElementById('trophyRoadBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openRewardsHub('trophy');
    });

    document.getElementById('saveProfileNameBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('profileNameInput') as HTMLInputElement | null;
      const nextName = (inp?.value ?? '').trim();
      if (nextName.length >= 2) {
        this.state.name = nextName;
        this.state.save();
        this.audio.playCoin();
        this.updateLobbyUI();
        this.showToast(`Новое прозвище: ${nextName}!`, '✏️');
      } else {
        this.showToast('Введи имя от 2 символов!', '⚠️');
      }
    });

    document.getElementById('brawlPassBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openRewardsHub('pass');
    });

    document.getElementById('questsBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openRewardsHub('quests');
    });

    document.getElementById('dailyChestBtn')?.addEventListener('click', () => this.openDailyChest());
    document.getElementById('clubBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openDistrictHub('club');
    });

    document.getElementById('guideBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openSettingsHub('guide');
    });

    document.getElementById('settingsBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.openSettingsHub('settings');
    });

    const bindSfxToggle = (id: string) => {
      document.getElementById(id)?.addEventListener('click', () => {
        this.audio.toggleSfx();
        this.syncAudioButtons();
        if (this.audio.sfxEnabled) this.audio.playClick();
      });
    };
    const bindMusicToggle = (id: string) => {
      document.getElementById(id)?.addEventListener('click', () => {
        this.audio.toggleMusic();
        this.syncAudioButtons();
        this.audio.playClick();
      });
    };
    const bindVolume = (id: string) => {
      document.getElementById(id)?.addEventListener('input', (e) => {
        const input = e.target as HTMLInputElement;
        this.audio.setVolume(parseInt(input.value, 10) / 100);
        this.syncAudioButtons();
      });
    };

    bindSfxToggle('soundToggleBtn');
    bindSfxToggle('pauseSfxBtn');
    bindMusicToggle('musicToggleBtn');
    bindMusicToggle('pauseMusicBtn');
    bindVolume('volumeSlider');
    bindVolume('pauseVolumeSlider');

    const cycleQuality = () => {
      const next = this.engine.quality.cyclePreset();
      this.audio.playClick();
      this.syncSettingsUI();
      this.showToast(`Графика: ${this.engine.quality.getProfile().label}`, next === 'low' ? '🔋' : '✨');
    };
    document.getElementById('qualityToggleBtn')?.addEventListener('click', cycleQuality);
    document.getElementById('pauseQualityBtn')?.addEventListener('click', cycleQuality);

    document.getElementById('shakeToggleBtn')?.addEventListener('click', () => {
      this.engine.quality.setScreenShake(!this.engine.quality.getScreenShake());
      this.audio.playClick();
      this.syncSettingsUI();
    });

    document.getElementById('fpsToggleBtn')?.addEventListener('click', () => {
      const next = !this.engine.quality.getShowFps();
      this.engine.quality.setShowFps(next);
      document.getElementById('hudFpsBadge')?.classList.toggle('hidden', !next);
      this.audio.playClick();
      this.syncSettingsUI();
    });

    document.getElementById('touchModeToggleBtn')?.addEventListener('click', () => {
      this.engine.input.cycleTouchMode();
      this.audio.playClick();
      this.syncSettingsUI();
    });

    const resetBtn = document.getElementById('resetProgressBtn');
    resetBtn?.addEventListener('click', () => {
      const now = Date.now();
      if (now > this.resetConfirmUntil) {
        this.resetConfirmUntil = now + 3500;
        resetBtn.textContent = '⚠️ ТОЧНО СБРОСИТЬ?';
        this.showToast('Нажми еще раз в течение 3с для сброса прогресса', '⚠️');
        window.setTimeout(() => {
          if (Date.now() > this.resetConfirmUntil) resetBtn.textContent = '🗑️ СБРОС';
        }, 3600);
        return;
      }
      this.resetConfirmUntil = 0;
      resetBtn.textContent = '🗑️ СБРОС';
      this.state.resetToFresh();
      this.selectedBrawlerKey = this.state.selectedBrawler;
      this.selectedModeKey = this.state.selectedMode;
      this.audio.playClick();
      this.updateLobbyUI();
      this.showToast('Прогресс сброшен — начни путь с нуля!', '🔄');
    });

    document.getElementById('pauseBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.togglePause();
    });
    document.getElementById('closePauseBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.engine.getPaused()) this.togglePause();
    });
    document.getElementById('resumeMatchBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      if (this.engine.getPaused()) this.togglePause();
    });
    document.getElementById('exitMatchBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.exitToLobby();
    });

    document.getElementById('modeSelectBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.modeSelectModal?.classList.remove('hidden');
    });

    document.querySelectorAll<HTMLElement>('#modesGrid .mode-item').forEach((card) => {
      card.addEventListener('click', () => {
        const mode = card.dataset.mode;
        if (mode && isGameModeId(mode)) {
          this.audio.playClick();
          this.selectedModeKey = mode;
          this.state.selectedMode = mode;
          this.state.save();
          this.modeSelectModal?.classList.add('hidden');
          this.updateLobbyUI();
          this.showToast(`Выбран режим: ${GAME_MODES[mode].title}`, GAME_MODES[mode].icon);
        }
      });
    });

    document.getElementById('resultMenuBtn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.exitToLobby();
    });

    document.getElementById('superBtn')?.addEventListener('click', () => {
      this.engine.events.emit('input:super');
    });
  }

  private setupModals(): void {
    const closeAllAndReturnLobby = () => {
      this.closeAllModals();
      this.setActiveDockTab('navLobbyBtn');
    };

    const bindClose = (btnId: string, modalEl: HTMLElement | null) => {
      document.getElementById(btnId)?.addEventListener('click', () => {
        this.audio.playClick();
        modalEl?.classList.add('hidden');
        this.setActiveDockTab('navLobbyBtn');
      });
    };

    bindClose('closeBrawlersBtn', this.brawlersModal);
    bindClose('closePassBtn', this.passModal);
    bindClose('closeShopBtn', this.shopModal);
    bindClose('closeClubBtn', this.clubModal);
    bindClose('closeModeBtn', this.modeSelectModal);
    bindClose('closeProfileBtn', this.profileModal);
    bindClose('closeRulesBtn', this.rulesModal);
    bindClose('rulesOkBtn', this.rulesModal);

    [
      this.brawlersModal,
      this.passModal,
      this.shopModal,
      this.clubModal,
      this.modeSelectModal,
      this.profileModal,
      this.rulesModal
    ].forEach((modal) => {
      modal?.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.audio.playClick();
          closeAllAndReturnLobby();
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.mainMenu.classList.contains('hidden')) {
        const hasOpen = [
          this.brawlersModal,
          this.passModal,
          this.shopModal,
          this.clubModal,
          this.modeSelectModal,
          this.profileModal,
          this.rulesModal
        ].some((m) => m && !m.classList.contains('hidden'));
        if (hasOpen) {
          this.audio.playClick();
          closeAllAndReturnLobby();
        }
      }
    });

    document.querySelectorAll<HTMLElement>('#rewardsHubTabs .hub-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.audio.playClick();
        const rtab = tabBtn.dataset.rtab;
        this.openRewardsHub(rtab === 'quests' || rtab === 'trophy' ? rtab : 'pass');
      });
    });

    document.querySelectorAll<HTMLElement>('#districtHubTabs .hub-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.audio.playClick();
        this.openDistrictHub(tabBtn.dataset.dtab === 'top' ? 'top' : 'club');
      });
    });

    document.querySelectorAll<HTMLElement>('#settingsHubTabs .hub-tab').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        this.audio.playClick();
        this.openSettingsHub(tabBtn.dataset.stab === 'guide' ? 'guide' : 'settings');
      });
    });

    document.getElementById('shopDailyChestBtn')?.addEventListener('click', () => this.openDailyChest());
    document.getElementById('shopClaimFreeBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openDailyChest();
    });
    document.getElementById('buyBigBoxBtn')?.addEventListener('click', () =>
      this.buyChest(SHOP_OFFERS.bigBox.gemCost, SHOP_OFFERS.bigBox.coins, SHOP_OFFERS.bigBox.stars)
    );
    document.getElementById('buyMegaBoxBtn')?.addEventListener('click', () =>
      this.buyChest(SHOP_OFFERS.megaBox.gemCost, SHOP_OFFERS.megaBox.coins, SHOP_OFFERS.megaBox.stars)
    );
    document.getElementById('buyCoinsBtn')?.addEventListener('click', () => {
      if (this.state.gems >= SHOP_OFFERS.coinBag.gemCost) {
        this.state.gems -= SHOP_OFFERS.coinBag.gemCost;
        this.state.coins += SHOP_OFFERS.coinBag.coins;
        this.state.save();
        this.audio.playCoin();
        this.updateLobbyUI();
        this.showToast(`Куплен мешок бабок: +${SHOP_OFFERS.coinBag.coins.toLocaleString()} 💰!`, '💰');
      } else {
        this.showToast('Не хватает брюликов 💎!', '❌');
      }
    });
  }

  private renderBrawlerDetailStrip(key: BrawlerId): void {
    const strip = document.getElementById('brawlerDetailStrip');
    if (!strip) return;
    const b = BRAWLERS[key];
    const lvl = this.state.getBrawlerLevel(key);
    const st = getBrawlerStatsAtLevel(key, lvl);
    const atkDesc = b.burstCount > 1 ? `${b.damage} × ${b.burstCount} = ${st.burstDamage}` : `${st.damage}`;
    const sp = b.starPower;
    const selectedSkin = this.state.getSelectedSkin(key);
    const isActiveHero = this.selectedBrawlerKey === key;
    const canUp = this.state.canUpgrade(key);

    const skinsHtml = b.skins
      .map((sk) => {
        const unlocked = this.state.isSkinUnlocked(key, sk.id);
        const equipped = selectedSkin === sk.id;
        const priceLabel = equipped
          ? 'НАДЕТО'
          : unlocked
            ? 'ВЫБРАТЬ'
            : `${sk.costType === 'gems' ? '💎' : '💰'} ${sk.cost}`;
        return `
          <button class="skin-chip ${equipped ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-bkey="${key}" data-sid="${sk.id}">
            <span class="skin-swatch" style="background:${sk.preview};"></span>
            <span class="skin-name">${sk.name}</span>
            <span class="skin-price">${priceLabel}</span>
          </button>
        `;
      })
      .join('');

    const upgLabel = st.isMaxLevel
      ? '👑 МАКС. УР.'
      : canUp
        ? `⚡ УСИЛИТЬ (${st.upgradeStars}⭐ ${st.upgradeCoins}💰)`
        : `🔒 ${this.state.stars}/${st.upgradeStars}⭐`;

    strip.innerHTML = `
      <div class="detail-strip-top">
        <span class="detail-strip-name">${b.avatarEmoji} ${b.name} (${b.role})</span>
        <span style="color:${b.rarityColor}; font-size:0.74rem; font-weight:900;">${b.rarity.toUpperCase()} • СИЛА ${lvl}</span>
      </div>
      <div class="detail-strip-stats">
        <span class="detail-stat-pill">❤️ HP: ${st.hp}</span>
        <span class="detail-stat-pill">💥 Урон: ${atkDesc}</span>
        <span class="detail-stat-pill">🎯 Дальность: ${b.bulletRange}м</span>
        <span class="detail-stat-pill">👟 Скорость: ${b.speed}</span>
        <span class="detail-stat-pill">⏱️ КД: ${b.reloadTime}с</span>
      </div>
      <div class="detail-strip-skills">
        <div><b>Атака (${b.attackName}):</b> ${b.desc}</div>
        <div><b>⚡ Ульта (${b.superName}):</b> ${b.superDesc}</div>
        <div class="detail-sp-line ${st.hasStarPower ? 'unlocked' : ''}"><b>${sp.icon} Пассивка (${sp.name}${st.hasStarPower ? ' — АКТИВНА' : ' — с 7 ур.'}):</b> ${sp.desc}</div>
      </div>
      <div class="detail-skins-row">
        <span class="skins-row-label">🎨 Образы и скины:</span>
        <div class="skins-chips-wrap">${skinsHtml}</div>
      </div>
      <div class="detail-actions-bar">
        <button id="detailUpgradeBtn" class="brawl-btn btn-sm ${canUp ? 'btn-primary' : 'btn-info'}" style="flex:1; white-space:nowrap; font-size:0.72rem; ${st.isMaxLevel || !canUp ? 'opacity:0.75;' : ''}">${upgLabel}</button>
        <button id="detailSelectBtn" class="brawl-btn btn-sm ${isActiveHero ? 'btn-primary' : 'btn-secondary'}" style="white-space:nowrap; font-size:0.72rem;">${isActiveHero ? '✓ В БОЮ' : 'ВЫБРАТЬ'}</button>
      </div>
    `;

    document.getElementById('detailUpgradeBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (st.isMaxLevel) {
        this.showToast('Боец уже на максимальном уровне!', '👑');
        return;
      }
      if (this.state.upgradeBrawler(key)) {
        this.audio.playUpgrade();
        this.updateLobbyUI();
        this.openBrawlersModal(key);
        this.showToast(`${b.name} усилен до ур. ${this.state.getBrawlerLevel(key)}!`, '⚡');
      } else {
        this.audio.playClick();
        this.showToast('Не хватает бабок 💰 или звёзд ⭐!', '❌');
      }
    });

    document.getElementById('detailSelectBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.playClick();
      this.selectedBrawlerKey = key;
      this.state.selectedBrawler = key;
      this.state.save();
      this.updateLobbyUI();
      this.openBrawlersModal(key);
      this.showToast(`Боец выбран: ${b.name}!`, b.avatarEmoji);
    });

    strip.querySelectorAll<HTMLElement>('.skin-chip').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bKey = btn.dataset.bkey;
        const sId = btn.dataset.sid;
        if (!bKey || !isBrawlerId(bKey) || !sId) return;
        const sk = BRAWLERS[bKey].skins.find((item) => item.id === sId);
        const res = this.state.selectOrBuySkin(bKey, sk);
        if (res.ok && sk) {
          if (res.bought) this.audio.playCoin();
          else this.audio.playClick();
          this.selectedBrawlerKey = bKey;
          this.state.selectedBrawler = bKey;
          this.state.save();
          this.updateLobbyUI();
          this.openBrawlersModal(bKey);
          this.showToast(res.bought ? `Куплен образ «${sk.name}»!` : `Надет образ «${sk.name}»!`, '🎨');
        } else {
          this.audio.playClick();
          this.showToast(res.reason === 'gems' ? 'Не хватает брюликов 💎!' : 'Не хватает монет 💰!', '❌');
        }
      });
    });
  }

  private openBrawlersModal(focusKey: BrawlerId | null = null): void {
    this.setActiveDockTab('navBrawlersBtn');
    const grid = document.getElementById('brawlersGrid');
    const countEl = document.getElementById('brawlersCountTitle');
    if (!grid) return;

    if (countEl) countEl.textContent = String(BRAWLER_IDS.length);
    grid.innerHTML = '';

    this.renderBrawlerDetailStrip(focusKey ?? this.selectedBrawlerKey);

    for (const key of BRAWLER_IDS) {
      const b = BRAWLERS[key];
      const lvl = this.state.getBrawlerLevel(key);
      const stats = getBrawlerStatsAtLevel(key, lvl);
      const skinCfg = getBrawlerSkin(key, this.state.getSelectedSkin(key));
      const isSelected = key === this.selectedBrawlerKey;
      const canUp = this.state.canUpgrade(key);

      const card = document.createElement('div');
      card.className = `brawler-card ${isSelected ? 'selected' : ''}`;
      card.style.borderColor = isSelected ? '#38bdf8' : b.rarityColor;
      card.innerHTML = `
        ${isSelected ? '<span class="card-selected-pill">В БОЮ</span>' : ''}
        ${canUp ? '<span class="card-upgrade-dot">⚡ АП</span>' : ''}
        <div class="card-3d-badge">${b.avatarEmoji}</div>
        <div class="card-title">${b.name}</div>
        <div class="card-sub" style="color: ${b.rarityColor}; font-weight: bold;">${b.rarity.toUpperCase()} • ${b.role}</div>
        <div class="card-skin-tag" style="color:${skinCfg.preview};">🎨 ${skinCfg.name}</div>
        <div class="card-stats-preview">
          <span>❤️ ${stats.hp}</span>
          <span>💥 ${stats.burstDamage}</span>
          <span>⚡ ур.${lvl}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        this.audio.playClick();
        this.selectedBrawlerKey = key;
        this.state.selectedBrawler = key;
        this.state.save();
        this.updateLobbyUI();
        this.openBrawlersModal(key);
        this.showToast(`Выбран боец: ${b.name}!`, b.avatarEmoji);
      });

      grid.appendChild(card);
    }

    this.brawlersModal?.classList.remove('hidden');
  }

  private openRewardsHub(tab: 'pass' | 'quests' | 'trophy' | null): void {
    this.setActiveDockTab('navPassBtn');
    let chosenTab = tab;
    if (!chosenTab) {
      if (this.state.hasUnclaimedPassReward()) chosenTab = 'pass';
      else if (this.state.getClaimableQuestsCount() > 0) chosenTab = 'quests';
      else if (this.state.hasUnclaimedTrophyRoad()) chosenTab = 'trophy';
      else chosenTab = 'pass';
    }

    document.querySelectorAll<HTMLElement>('#rewardsHubTabs .hub-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rtab === chosenTab);
    });

    document.getElementById('rewardsTabPass')?.classList.toggle('hidden', chosenTab !== 'pass');
    document.getElementById('rewardsTabQuests')?.classList.toggle('hidden', chosenTab !== 'quests');
    document.getElementById('rewardsTabTrophy')?.classList.toggle('hidden', chosenTab !== 'trophy');

    const titleEl = document.getElementById('rewardsHubTitle');
    const subEl = document.getElementById('rewardsHubSub');
    if (titleEl && subEl) {
      if (chosenTab === 'quests') {
        titleEl.textContent = '📜 ДВОРОВЫЕ ЗАДАНИЯ';
        subEl.textContent = 'Выполняй поручения и сразу забирай награду';
      } else if (chosenTab === 'trophy') {
        titleEl.textContent = '🏆 ПУТЬ АВТОРИТЕТА';
        subEl.textContent = 'Копи кубки в боях и открывай сундуки и ранги';
      } else {
        titleEl.textContent = '🎟️ БЛАТНОЙ ПАСС • СЕЗОН 1';
        subEl.textContent = '15 уровней наград + бесконечный бонус-сейф';
      }
    }

    this.renderPassList();
    this.renderQuestsList();
    this.renderTrophyRoadList();
    this.updateLobbyUI();
    this.passModal?.classList.remove('hidden');
  }

  private renderTrophyRoadList(): void {
    const list = document.getElementById('trophyRoadList');
    if (!list) return;
    list.innerHTML = '';

    for (const m of TROPHY_ROAD_MILESTONES) {
      const unlocked = this.state.trophies >= m.trophies;
      const claimed = this.state.claimedTrophyRoad.includes(m.id);
      const item = document.createElement('div');
      item.className = `pass-tier-item ${unlocked ? 'unlocked' : ''} ${claimed ? 'claimed' : ''}`;
      const btnHtml = claimed
        ? '<span style="color: #64748b; font-size: 0.8rem;">ЗАБРАНО ✔️</span>'
        : unlocked
          ? `<button class="brawl-btn btn-primary btn-sm claim-tr-btn" data-trid="${m.id}">ЗАБРАТЬ!</button>`
          : `<span style="color: #94a3b8; font-size: 0.78rem;">🔒 ${m.trophies} 🏆</span>`;

      item.innerHTML = `
        <div class="pass-tier-num" style="width:auto; min-width:58px;">🏆 ${m.trophies}</div>
        <div class="pass-tier-reward">
          <span class="pass-reward-icon">${m.icon}</span>
          <span>${m.label}</span>
        </div>
        <div>${btnHtml}</div>
      `;
      list.appendChild(item);
    }

    list.querySelectorAll<HTMLElement>('.claim-tr-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.trid;
        if (id) this.claimTrophyMilestone(id);
      });
    });
  }

  private claimTrophyMilestone(id: string): void {
    const m = TROPHY_ROAD_MILESTONES.find((x) => x.id === id);
    if (!m || this.state.trophies < m.trophies || this.state.claimedTrophyRoad.includes(id)) return;
    this.state.claimedTrophyRoad.push(id);
    if (m.box) {
      this.state.save();
      this.passModal?.classList.add('hidden');
      this.triggerLootUnboxing(m.coins, m.stars, m.gems, `НАГРАДА ПУТИ (${m.trophies} 🏆)`);
    } else {
      this.state.addRewards(m.coins, m.stars, m.gems, 0, 0);
      this.audio.playQuestClaim();
      this.showToast(`Забрана награда за ${m.trophies} кубков!`, m.icon);
      this.openRewardsHub('trophy');
    }
    this.updateLobbyUI();
  }

  private renderQuestsList(): void {
    const list = document.getElementById('questsList');
    if (!list) return;
    list.innerHTML = '';

    this.state.quests.forEach((q, idx) => {
      const isDone = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      const rIcon = q.rewardType === 'coins' ? '💰' : q.rewardType === 'gems' ? '💎' : '⭐';

      const card = document.createElement('div');
      card.className = `quest-card ${isDone ? 'ready' : ''}`;
      card.innerHTML = `
        <div class="quest-icon">${q.icon}</div>
        <div class="quest-info">
          <div class="quest-name">${q.name}</div>
          <div class="quest-desc">${q.desc}</div>
          <div class="quest-bar-wrap">
            <div class="quest-bar-fill" style="width: ${pct}%; background: ${isDone ? '#22c55e' : '#0ea5e9'};"></div>
            <span class="quest-bar-text">${q.progress.toLocaleString()} / ${q.target.toLocaleString()}</span>
          </div>
        </div>
        ${
          isDone
            ? `<button class="brawl-btn btn-primary quest-claim-btn" data-qidx="${idx}">ЗАБРАТЬ +${q.rewardAmount}${rIcon}</button>`
            : `<div class="quest-reward-pill">+${q.rewardAmount} ${rIcon}</div>`
        }
      `;
      list.appendChild(card);
    });

    list.querySelectorAll<HTMLElement>('.quest-claim-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.qidx ?? '-1', 10);
        const rew = this.state.claimQuest(idx);
        if (rew) {
          this.audio.playQuestClaim();
          this.showToast('Награда за задание получена! Новое поручение готово!', '🎁');
          this.openRewardsHub('quests');
        }
      });
    });
  }

  private renderPassList(): void {
    const list = document.getElementById('passTrackList');
    const bonusRow = document.getElementById('passBonusRow');
    if (!list) return;
    list.innerHTML = '';

    if (bonusRow) {
      if (this.state.bonusBoxesReady > 0) {
        bonusRow.classList.remove('hidden');
        bonusRow.innerHTML = `
          <span>🎁 Доступно бонусных ящиков: <b>${this.state.bonusBoxesReady}</b></span>
          <button id="claimBonusPassBoxBtn" class="brawl-btn btn-primary btn-sm">ОТКРЫТЬ!</button>
        `;
        document.getElementById('claimBonusPassBoxBtn')?.addEventListener('click', () => {
          if (this.state.bonusBoxesReady > 0) {
            this.state.bonusBoxesReady--;
            this.state.save();
            this.passModal?.classList.add('hidden');
            this.triggerLootUnboxing(200, 60, 5, 'БОНУСНЫЙ ЯЩИК ПАССА');
            this.updateLobbyUI();
          }
        });
      } else {
        bonusRow.classList.add('hidden');
      }
    }

    for (const r of PASS_REWARDS) {
      const isUnlocked = this.state.passTier >= r.tier;
      const isClaimed = this.state.claimedPass.includes(r.tier);
      const item = document.createElement('div');
      item.className = `pass-tier-item ${isUnlocked ? 'unlocked' : ''} ${isClaimed ? 'claimed' : ''}`;
      const btnHtml = isClaimed
        ? '<span style="color: #64748b; font-size: 0.8rem;">ЗАБРАНО ✔️</span>'
        : isUnlocked
          ? `<button class="brawl-btn btn-primary btn-sm claim-pass-tier" data-tier="${r.tier}">ЗАБРАТЬ!</button>`
          : '<span style="color: #94a3b8; font-size: 0.8rem;">🔒 ЗАКРЫТО</span>';

      item.innerHTML = `
        <div class="pass-tier-num">#${r.tier}</div>
        <div class="pass-tier-reward">
          <span class="pass-reward-icon">${r.icon}</span>
          <span>${r.label}</span>
        </div>
        <div>${btnHtml}</div>
      `;
      list.appendChild(item);
    }

    list.querySelectorAll<HTMLElement>('.claim-pass-tier').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = parseInt(btn.dataset.tier ?? '0', 10);
        this.claimPassReward(tier);
      });
    });
  }

  private claimPassReward(tier: number): void {
    if (this.state.claimedPass.includes(tier) || this.state.passTier < tier) return;
    const reward = PASS_REWARDS.find((r) => r.tier === tier);
    if (!reward) return;
    this.state.claimedPass.push(tier);
    if (reward.box) {
      this.state.save();
      this.passModal?.classList.add('hidden');
      this.triggerLootUnboxing(reward.coins, reward.stars, reward.gems, `ПАСС УРОВЕНЬ #${tier}`);
    } else {
      this.state.addRewards(reward.coins, reward.stars, reward.gems, 0, 0);
      this.audio.playCoin();
      this.openRewardsHub('pass');
    }
    this.updateLobbyUI();
  }

  private setupLootClaim(): void {
    const modal = this.lootOpeningModal;
    if (!modal) return;
    const closeLoot = (e?: Event) => {
      e?.stopPropagation();
      if (modal.classList.contains('hidden')) return;
      this.audio.playCoin();
      modal.classList.add('hidden');
      this.updateLobbyUI();
    };
    document.getElementById('lootClaimBtn')?.addEventListener('click', closeLoot);
    modal.addEventListener('click', () => {
      const rewardsCont = document.getElementById('lootRewardsContainer');
      if (rewardsCont && !rewardsCont.classList.contains('hidden')) {
        closeLoot();
      }
    });
  }

  private openDailyChest(): void {
    if (!this.state.isDailyChestReady()) {
      this.audio.playClick();
      this.showToast(
        `Сундук перезаряжается (${this.state.getDailyCooldownText()}) — победа обнуляет таймер!`,
        '⏳'
      );
      return;
    }
    this.state.dailyChestReadyAt = Date.now() + 90 * 1000;
    this.state.save();
    this.updateDailyChestStatusUI();
    const offer = SHOP_OFFERS.dailyChest;
    this.triggerLootUnboxing(offer.coins, offer.stars, offer.bonusGems, offer.title);
  }

  private buyChest(gemCost: number, coins: number, stars: number): void {
    if (this.state.gems >= gemCost) {
      this.state.gems -= gemCost;
      this.state.save();
      this.shopModal?.classList.add('hidden');
      this.triggerLootUnboxing(coins, stars, 10, 'СУНДУК ИЗ МАЛИНЫ');
    } else {
      this.showToast('Не хватает брюликов 💎!', '❌');
    }
  }

  private triggerLootUnboxing(coins: number, stars: number, gems: number, title = 'ХАБАР С РАЙОНА'): void {
    const modal = this.lootOpeningModal;
    const chestAnim = document.getElementById('lootChestAnim');
    const rewardsCont = document.getElementById('lootRewardsContainer');
    const claimBtn = document.getElementById('lootClaimBtn');
    const lootTitle = document.getElementById('lootTitle');
    if (!modal || !chestAnim || !rewardsCont || !claimBtn || !lootTitle) return;

    lootTitle.textContent = title;
    chestAnim.classList.remove('hidden');
    rewardsCont.classList.add('hidden');
    claimBtn.classList.add('hidden');
    modal.classList.remove('hidden');
    this.audio.playBoxOpen();

    window.setTimeout(() => {
      chestAnim.classList.add('hidden');
      rewardsCont.innerHTML = `
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">💰</div>
          <div class="loot-reward-card-amount">+${coins}</div>
          <div style="font-size: 0.68rem; color: #94a3b8;">Монеты</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">⭐</div>
          <div class="loot-reward-card-amount">+${stars}</div>
          <div style="font-size: 0.68rem; color: #94a3b8;">Очки силы</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">💎</div>
          <div class="loot-reward-card-amount">+${gems}</div>
          <div style="font-size: 0.68rem; color: #94a3b8;">Брюлики</div>
        </div>
      `;
      rewardsCont.classList.remove('hidden');
      claimBtn.classList.remove('hidden');
      this.state.addRewards(coins, stars, gems, 0, 40);
      this.updateLobbyUI();
    }, 850);
  }

  private openProfileModal(): void {
    const s = this.state;
    const selB = BRAWLERS[this.selectedBrawlerKey];
    const currentEmoji = s.customAvatar ?? selB.avatarEmoji;

    const setText = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setText('profileAvatarBig', currentEmoji);
    const nameInp = document.getElementById('profileNameInput') as HTMLInputElement | null;
    if (nameInp) nameInp.value = s.name;
    setText('profileRankTitle', s.getRankTitle());
    setText('profileStatTrophies', s.trophies.toLocaleString());
    setText('profileStatWins', s.wins.toLocaleString());
    setText('profileStatBrawlers', `${BRAWLER_IDS.length} / ${BRAWLER_IDS.length}`);
    setText('profileStatKills', s.totalKills.toLocaleString());
    setText('profileStatMatches', s.matchesPlayed.toLocaleString());
    setText('profileStatDamage', s.totalDamage.toLocaleString());

    const picker = document.getElementById('avatarPickerRow');
    if (picker) {
      picker.innerHTML = AVATAR_OPTIONS.map((ic) => {
        const isActive = (ic === null && !s.customAvatar) || (ic !== null && s.customAvatar === ic);
        const label = ic === null ? '🔄' : ic;
        const title = ic === null ? 'Иконка текущего бойца' : 'Выбрать аватар';
        return `<button class="avatar-pick-btn ${isActive ? 'active' : ''}" data-av="${ic === null ? 'auto' : ic}" title="${title}">${label}</button>`;
      }).join('');
      picker.querySelectorAll<HTMLElement>('.avatar-pick-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          const val = btn.dataset.av;
          this.state.customAvatar = val === 'auto' ? null : (val ?? null);
          this.state.save();
          this.updateLobbyUI();
          this.openProfileModal();
        });
      });
    }

    this.profileModal?.classList.remove('hidden');
  }

  private openDistrictHub(tab: 'club' | 'top'): void {
    this.setActiveDockTab('navDistrictBtn');
    document.querySelectorAll<HTMLElement>('#districtHubTabs .hub-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.dtab === tab);
    });
    document.getElementById('districtTabClub')?.classList.toggle('hidden', tab !== 'club');
    document.getElementById('districtTabTop')?.classList.toggle('hidden', tab !== 'top');

    const titleEl = document.getElementById('districtHubTitle');
    if (titleEl) {
      titleEl.textContent = tab === 'top' ? '🏆 ТОП ПАЦАНОВ НА РАЙОНЕ' : '👑 ДВОРОВАЯ БАНДА';
    }

    const members = [
      ...DEFAULT_CLUB_MEMBERS.map((m) => ({ ...m, me: false })),
      { role: 'ТЫ', roleCls: 'elder' as const, name: this.state.name, trophies: this.state.trophies, me: true }
    ].sort((a, b) => b.trophies - a.trophies);

    const total = members.reduce((sum, m) => sum + m.trophies, 0);
    const totalEl = document.getElementById('clubTotalTrophies');
    if (totalEl) totalEl.textContent = `🏆 ${total.toLocaleString()}`;

    const clubList = document.getElementById('clubMembersList');
    if (clubList) {
      clubList.innerHTML = members
        .map(
          (m) => `
          <div class="club-member-row ${m.me ? 'me' : ''}">
            <span class="member-role ${m.roleCls}">${m.role}</span>
            <span class="member-name">${m.name}</span>
            <span class="member-trophies">🏆 ${m.trophies.toLocaleString()}</span>
          </div>
        `
        )
        .join('');
    }

    const rivals = [
      ...DEFAULT_LEADERBOARD_RIVALS.map((r) => ({ ...r, isMe: false })),
      { name: `${this.state.name} (Ты)`, trophies: this.state.trophies, isMe: true }
    ].sort((a, b) => b.trophies - a.trophies);

    const lbList = document.getElementById('leaderboardList');
    if (lbList) {
      lbList.innerHTML = rivals
        .map((entry, idx) => {
          const medal = idx === 0 ? '🥇 1' : idx === 1 ? '🥈 2' : idx === 2 ? '🥉 3' : `${idx + 1}`;
          return `
            <div class="leaderboard-item ${entry.isMe ? 'me' : ''}">
              <span class="leader-rank">${medal}</span>
              <span>${entry.name}</span>
              <span class="leader-trophies">🏆 ${entry.trophies.toLocaleString()}</span>
            </div>
          `;
        })
        .join('');
    }

    this.clubModal?.classList.remove('hidden');
  }

  private openSettingsHub(tab: 'settings' | 'guide'): void {
    document.querySelectorAll<HTMLElement>('#settingsHubTabs .hub-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.stab === tab);
    });
    document.getElementById('settingsTabSettings')?.classList.toggle('hidden', tab !== 'settings');
    document.getElementById('settingsTabGuide')?.classList.toggle('hidden', tab !== 'guide');

    const titleEl = document.getElementById('settingsHubTitle');
    if (titleEl) {
      titleEl.textContent = tab === 'guide' ? '📖 ПОНЯТИЯ И УПРАВЛЕНИЕ' : '⚙️ НАСТРОЙКИ ИГРЫ';
    }

    this.syncAudioButtons();
    this.syncSettingsUI();
    this.rulesModal?.classList.remove('hidden');
  }
}
