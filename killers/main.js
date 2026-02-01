import { CameraSystem } from './systems/CameraSystem.js';
import { PlayerSystem } from './systems/PlayerSystem.js';
import { EnemySystem } from './systems/EnemySystem.js';
import { CombatSystem } from './systems/CombatSystem.js';
import { StaminaSystem } from './systems/StaminaSystem.js';
import { UISystem } from './systems/UISystem.js';
import { InputSystem } from './systems/InputSystem.js';
import { SceneBuilder } from './systems/SceneBuilder.js';

class RitualDuel {
    constructor() {
        this.canvas = document.getElementById('renderCanvas');
        this.engine = new BABYLON.Engine(this.canvas, true, {
            preserveDrawingBuffer: true,
            stencil: true
        });
        
        this.scene = null;
        this.systems = {};
        this.gameState = {
            playerStamina: 100,
            enemyStamina: 100,
            playerHealth: 100,
            enemyHealth: 100,
            playerState: 'IDLE',
            enemyState: 'IDLE',
            combatActive: true,
            deltaTime: 0,
            lastTime: performance.now()
        };
        
        this.init();
    }
    
    async init() {
        this.scene = new BABYLON.Scene(this.engine);
        this.scene.clearColor = new BABYLON.Color3(0.1, 0.1, 0.12);
        this.scene.gravity = new BABYLON.Vector3(0, -9.81, 0);
        this.scene.collisionsEnabled = true;
        
        const sceneBuilder = new SceneBuilder(this.scene);
        const sceneData = sceneBuilder.build();
        
        this.systems.input = new InputSystem(this.canvas);
        this.systems.camera = new CameraSystem(this.scene, sceneData.playerSpawn);
        this.systems.stamina = new StaminaSystem(this.gameState);
        this.systems.player = new PlayerSystem(
            this.scene,
            sceneData.playerSpawn,
            this.systems.input,
            this.systems.camera,
            this.gameState
        );
        this.systems.enemy = new EnemySystem(
            this.scene,
            sceneData.enemySpawn,
            this.systems.player,
            this.gameState
        );
        this.systems.combat = new CombatSystem(
            this.scene,
            this.systems.player,
            this.systems.enemy,
            this.systems.stamina,
            this.gameState
        );
        this.systems.ui = new UISystem(this.gameState);
        
        this.systems.player.setEnemy(this.systems.enemy);
        
        this.engine.runRenderLoop(() => this.update());
        
        window.addEventListener('resize', () => {
            this.engine.resize();
        });
    }
    
    update() {
        const currentTime = performance.now();
        this.gameState.deltaTime = (currentTime - this.gameState.lastTime) / 1000;
        this.gameState.lastTime = currentTime;
        
        const dt = Math.min(this.gameState.deltaTime, 0.1);
        
        this.systems.input.update(dt);
        this.systems.player.update(dt);
        this.systems.enemy.update(dt);
        this.systems.combat.update(dt);
        this.systems.stamina.update(dt);
        this.systems.camera.update(dt);
        this.systems.ui.update(dt);
        
        this.scene.render();
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new RitualDuel();
});
