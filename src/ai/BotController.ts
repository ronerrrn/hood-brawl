export type BotBehaviorState = 'roam' | 'loot' | 'chase' | 'kite' | 'retreat' | 'ambush';

export interface BotPerception {
  nearestEnemyDist: number;
  hasLineOfSight: boolean;
  inPoisonZone: boolean;
  hpRatio: number;
}

export interface BotMoveIntent {
  moveX: number;
  moveZ: number;
  shouldFire: boolean;
  shouldSuper: boolean;
  aimAngle: number;
}

export interface IBotController {
  readonly state: BotBehaviorState;
  evaluate(dt: number, perception: BotPerception): BotMoveIntent;
}

/**
 * Stage 1 scaffold for autonomous brawler AI (to be populated with full 3D bot logic in Stage 2).
 */
export class BotController implements IBotController {
  state: BotBehaviorState = 'roam';

  evaluate(_dt: number, perception: BotPerception): BotMoveIntent {
    if (perception.hpRatio < 0.3) {
      this.state = 'retreat';
    } else if (perception.hasLineOfSight && perception.nearestEnemyDist < 28) {
      this.state = 'chase';
    } else {
      this.state = 'roam';
    }
    return {
      moveX: 0,
      moveZ: 0,
      shouldFire: false,
      shouldSuper: false,
      aimAngle: 0
    };
  }
}
