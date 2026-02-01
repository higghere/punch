export class UISystem {
    constructor(gameState) {
        this.gameState = gameState;
        
        this.staminaFill = document.getElementById('stamina-fill');
        this.staminaText = document.getElementById('stamina-text');
        this.enemyStaminaFill = document.getElementById('enemy-stamina-fill');
        
        this.guardIndicator = document.getElementById('guard-zone');
        this.guardDrain = document.getElementById('guard-drain');
        
        this.playerStateDisplay = document.getElementById('player-state');
        this.enemyStateDisplay = document.getElementById('enemy-state');
        this.comboDisplay = document.getElementById('combo-count');
        
        this.telegraphIndicator = document.getElementById('telegraph-indicator');
        this.tunnelVision = document.getElementById('tunnel-vision');
        
        this.lastTelegraphState = false;
    }
    
    updateStamina() {
        const playerStamina = Math.max(0, Math.min(100, this.gameState.playerStamina));
        const enemyStamina = Math.max(0, Math.min(100, this.gameState.enemyStamina));
        
        this.staminaFill.style.width = `${playerStamina}%`;
        this.staminaText.textContent = Math.floor(playerStamina);
        
        this.enemyStaminaFill.style.width = `${enemyStamina}%`;
        
        if (playerStamina <= 0) {
            this.tunnelVision.style.opacity = '0.6';
        } else if (playerStamina < 30) {
            this.tunnelVision.style.opacity = `${0.3 * (1 - playerStamina / 30)}`;
        } else {
            this.tunnelVision.style.opacity = '0';
        }
    }
    
    updateGuard(player) {
        const guardZone = player.getGuardZone();
        
        if (guardZone) {
            this.guardIndicator.textContent = guardZone;
            this.guardIndicator.style.color = '#44ff44';
        } else {
            this.guardIndicator.textContent = 'NONE';
            this.guardIndicator.style.color = '#888';
        }
    }
    
    updateState(player) {
        this.playerStateDisplay.textContent = this.gameState.playerState;
        this.enemyStateDisplay.textContent = this.gameState.enemyState;
        this.comboDisplay.textContent = player.getComboCount();
    }
    
    updateTelegraph(enemy) {
        const isTelegraphing = enemy.isTelegraphingAttack();
        
        if (isTelegraphing && !this.lastTelegraphState) {
            this.telegraphIndicator.style.opacity = '1';
        } else if (!isTelegraphing && this.lastTelegraphState) {
            this.telegraphIndicator.style.opacity = '0';
        }
        
        this.lastTelegraphState = isTelegraphing;
    }
    
    update(dt) {
        this.updateStamina();
    }
}
