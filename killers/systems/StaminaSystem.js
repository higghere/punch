export class StaminaSystem {
    constructor(gameState) {
        this.gameState = gameState;
        
        this.maxStamina = 100;
        this.regenRate = 8;
        this.regenDelay = 0.8;
        
        this.playerRegenTimer = 0;
        this.enemyRegenTimer = 0;
        
        this.guardDrainRate = 5;
        this.guardEfficiencyDecay = 1.2;
        
        this.playerGuardTime = 0;
        this.enemyGuardTime = 0;
    }
    
    consume(entity, amount) {
        if (entity === 'player') {
            this.gameState.playerStamina = Math.max(0, this.gameState.playerStamina - amount);
            this.playerRegenTimer = 0;
        } else if (entity === 'enemy') {
            this.gameState.enemyStamina = Math.max(0, this.gameState.enemyStamina - amount);
            this.enemyRegenTimer = 0;
        }
    }
    
    getStamina(entity) {
        if (entity === 'player') {
            return this.gameState.playerStamina;
        } else if (entity === 'enemy') {
            return this.gameState.enemyStamina;
        }
        return 0;
    }
    
    isExhausted(entity) {
        return this.getStamina(entity) <= 0;
    }
    
    canPerformAction(entity, cost) {
        return this.getStamina(entity) >= cost;
    }
    
    applyGuardDrain(entity, dt) {
        let drain = this.guardDrainRate * dt;
        
        if (entity === 'player') {
            this.playerGuardTime += dt;
            drain *= (1 + this.playerGuardTime * this.guardEfficiencyDecay);
            this.consume('player', drain);
        } else if (entity === 'enemy') {
            this.enemyGuardTime += dt;
            drain *= (1 + this.enemyGuardTime * this.guardEfficiencyDecay);
            this.consume('enemy', drain);
        }
    }
    
    resetGuardTime(entity) {
        if (entity === 'player') {
            this.playerGuardTime = 0;
        } else if (entity === 'enemy') {
            this.enemyGuardTime = 0;
        }
    }
    
    getGuardEfficiency(entity) {
        const guardTime = entity === 'player' ? this.playerGuardTime : this.enemyGuardTime;
        const efficiency = Math.max(0.4, 1 - (guardTime * 0.15));
        return efficiency;
    }
    
    update(dt) {
        this.playerRegenTimer += dt;
        this.enemyRegenTimer += dt;
        
        if (this.playerRegenTimer >= this.regenDelay) {
            this.gameState.playerStamina = Math.min(
                this.maxStamina,
                this.gameState.playerStamina + this.regenRate * dt
            );
        }
        
        if (this.enemyRegenTimer >= this.regenDelay) {
            this.gameState.enemyStamina = Math.min(
                this.maxStamina,
                this.gameState.enemyStamina + this.regenRate * dt
            );
        }
    }
}
