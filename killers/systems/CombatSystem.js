export class CombatSystem {
    constructor(scene, player, enemy, staminaSystem, gameState) {
        this.scene = scene;
        this.player = player;
        this.enemy = enemy;
        this.stamina = staminaSystem;
        this.gameState = gameState;
        
        this.missStaminaPenalty = 1.5;
        this.blockedAttackPenalty = 1.8;
        
        this.lastPlayerAttack = null;
        this.lastEnemyAttack = null;
        
        this.damageFlash = document.getElementById('damage-flash');
    }
    
    processPlayerAttack(dt) {
        const attack = this.player.getCurrentAttack();
        
        if (!attack || attack === this.lastPlayerAttack) {
            return;
        }
        
        if (attack.phase === 'ACTIVE' && attack.hit && attack.timer < dt * 2) {
            this.lastPlayerAttack = attack;
            
            const enemyGuard = this.enemy.getGuardZone();
            const isGuarded = this.enemy.isCurrentlyGuarding() && enemyGuard === attack.zone;
            
            let damage = attack.damage;
            let staminaCost = attack.actualCost;
            
            if (isGuarded) {
                const guardEfficiency = this.stamina.getGuardEfficiency('enemy');
                damage *= (1 - 0.8 * guardEfficiency);
                staminaCost *= this.blockedAttackPenalty;
                
                this.stamina.consume('player', staminaCost);
                this.stamina.consume('enemy', attack.damage * 0.3);
            } else {
                this.stamina.consume('player', staminaCost);
                this.enemy.takeDamage(damage);
            }
            
            this.flashDamage();
        } else if (attack.phase === 'RECOVERY' && !attack.hit && attack !== this.lastPlayerAttack) {
            this.lastPlayerAttack = attack;
            this.stamina.consume('player', attack.actualCost * this.missStaminaPenalty);
        }
    }
    
    processEnemyAttack(dt) {
        const attack = this.enemy.getCurrentAttack();
        
        if (!attack || attack === this.lastEnemyAttack) {
            return;
        }
        
        if (attack.phase === 'ACTIVE' && attack.hit && attack.timer < dt * 2) {
            this.lastEnemyAttack = attack;
            
            const playerGuard = this.player.getGuardZone();
            const isGuarded = this.player.isGuarding() && playerGuard === attack.zone;
            
            let damage = attack.damage;
            let staminaCost = attack.staminaCost;
            
            if (isGuarded) {
                const guardEfficiency = this.stamina.getGuardEfficiency('player');
                damage *= (1 - 0.8 * guardEfficiency);
                staminaCost *= this.blockedAttackPenalty;
                
                this.stamina.consume('enemy', staminaCost);
                this.stamina.consume('player', attack.damage * 0.3);
            } else {
                this.stamina.consume('enemy', staminaCost);
                
                if (this.stamina.isExhausted('player')) {
                    damage *= 1.4;
                }
                
                this.player.takeDamage(damage);
            }
            
            this.flashDamage();
        } else if (attack.phase === 'RECOVERY' && !attack.hit && attack !== this.lastEnemyAttack) {
            this.lastEnemyAttack = attack;
            this.stamina.consume('enemy', attack.staminaCost * this.missStaminaPenalty);
        }
    }
    
    processGuarding(dt) {
        if (this.player.isGuarding()) {
            this.stamina.applyGuardDrain('player', dt);
        } else {
            this.stamina.resetGuardTime('player');
        }
        
        if (this.enemy.isCurrentlyGuarding()) {
            this.stamina.applyGuardDrain('enemy', dt);
        } else {
            this.stamina.resetGuardTime('enemy');
        }
    }
    
    flashDamage() {
        this.damageFlash.style.opacity = '0.3';
        setTimeout(() => {
            this.damageFlash.style.opacity = '0';
        }, 100);
    }
    
    update(dt) {
        this.processPlayerAttack(dt);
        this.processEnemyAttack(dt);
        this.processGuarding(dt);
    }
}
