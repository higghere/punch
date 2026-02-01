export class PlayerSystem {
    constructor(scene, spawnPosition, inputSystem, cameraSystem, gameState) {
        this.scene = scene;
        this.input = inputSystem;
        this.camera = cameraSystem;
        this.gameState = gameState;
        
        this.position = new BABYLON.Vector3(spawnPosition.x, spawnPosition.y, spawnPosition.z);
        this.velocity = new BABYLON.Vector3.Zero();
        
        this.mesh = BABYLON.MeshBuilder.CreateCapsule('player', {
            radius: 0.4,
            height: 1.8
        }, scene);
        this.mesh.position = this.position.clone();
        this.mesh.position.y += 0.9;
        this.mesh.isVisible = false;
        
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.comboCount = 0;
        this.lastAttackTime = 0;
        this.comboWindow = 0.6;
        
        this.currentAttack = null;
        this.guardZone = null;
        
        this.moveSpeed = 2.5;
        this.strafeSpeed = 2.0;
        this.dodgeSpeed = 8.0;
        this.dodgeDuration = 0.25;
        this.dodgeCost = 25;
        
        this.enemy = null;
        this.engagementDistance = 2.5;
        
        this.attacks = {
            ARM_HEAD: {
                type: 'ARM',
                zone: 'HEAD',
                damage: 15,
                staminaCost: 12,
                startup: 0.3,
                active: 0.15,
                recovery: 0.4,
                range: 1.8
            },
            ARM_UPPER: {
                type: 'ARM',
                zone: 'UPPER',
                damage: 18,
                staminaCost: 15,
                startup: 0.35,
                active: 0.18,
                recovery: 0.45,
                range: 1.6
            },
            ARM_LOWER: {
                type: 'ARM',
                zone: 'LOWER',
                damage: 14,
                staminaCost: 11,
                startup: 0.4,
                active: 0.2,
                recovery: 0.5,
                range: 1.5
            },
            LEG_HEAD: {
                type: 'LEG',
                zone: 'HEAD',
                damage: 25,
                staminaCost: 20,
                startup: 0.5,
                active: 0.15,
                recovery: 0.6,
                range: 1.9
            },
            LEG_UPPER: {
                type: 'LEG',
                zone: 'UPPER',
                damage: 22,
                staminaCost: 18,
                startup: 0.45,
                active: 0.18,
                recovery: 0.55,
                range: 1.7
            },
            LEG_LOWER: {
                type: 'LEG',
                zone: 'LOWER',
                damage: 20,
                staminaCost: 16,
                startup: 0.4,
                active: 0.2,
                recovery: 0.5,
                range: 1.6
            }
        };
    }
    
    setEnemy(enemy) {
        this.enemy = enemy;
    }
    
    handleInput(dt) {
        const mouseMovement = this.input.getMouseMovement();
        this.camera.updateFromInput(mouseMovement.x, mouseMovement.y);
        
        if (this.state === 'IDLE' || this.state === 'MOVING' || this.state === 'GUARDING') {
            const guardZone = this.input.getActiveGuard();
            
            if (guardZone) {
                this.state = 'GUARDING';
                this.guardZone = guardZone;
            } else if (this.state === 'GUARDING') {
                this.state = 'IDLE';
                this.guardZone = null;
            }
            
            if (this.input.isKeyPressed('shift') && this.gameState.playerStamina >= this.dodgeCost) {
                this.startDodge();
                return;
            }
            
            if (this.input.consumeMousePress('left')) {
                this.startAttack('ARM');
                return;
            }
            
            if (this.input.consumeMousePress('right')) {
                this.startAttack('LEG');
                return;
            }
        }
    }
    
    startAttack(attackType) {
        if (this.comboCount >= 3) {
            return;
        }
        
        if (this.comboCount > 0 && this.gameState.playerStamina < 60) {
            return;
        }
        
        const targetZone = this.input.getTargetZone();
        const attackKey = `${attackType}_${targetZone}`;
        const attack = this.attacks[attackKey];
        
        if (!attack) return;
        
        const comboMultiplier = 1 + (this.comboCount * 0.25);
        const staminaCost = attack.staminaCost * comboMultiplier;
        
        if (this.gameState.playerStamina < staminaCost) {
            return;
        }
        
        this.currentAttack = {
            ...attack,
            actualCost: staminaCost,
            phase: 'STARTUP',
            timer: 0,
            hit: false
        };
        
        this.state = 'ATTACKING';
        this.stateTimer = 0;
        
        const currentTime = performance.now() / 1000;
        if (currentTime - this.lastAttackTime <= this.comboWindow) {
            this.comboCount++;
        } else {
            this.comboCount = 1;
        }
        this.lastAttackTime = currentTime;
    }
    
    startDodge() {
        this.state = 'DODGING';
        this.stateTimer = 0;
        this.gameState.playerStamina -= this.dodgeCost;
        
        const forward = this.camera.getForwardVector();
        const right = this.camera.getRightVector();
        
        let dodgeDir = new BABYLON.Vector3.Zero();
        
        if (this.input.isKeyPressed('w')) dodgeDir.addInPlace(forward);
        if (this.input.isKeyPressed('s')) dodgeDir.subtractInPlace(forward);
        if (this.input.isKeyPressed('a')) dodgeDir.subtractInPlace(right);
        if (this.input.isKeyPressed('d')) dodgeDir.addInPlace(right);
        
        if (dodgeDir.lengthSquared() < 0.01) {
            dodgeDir = forward.scale(-1);
        }
        
        this.velocity = dodgeDir.normalize().scale(this.dodgeSpeed);
    }
    
    updateMovement(dt) {
        if (this.state === 'DODGING' || this.state === 'ATTACKING') {
            return;
        }
        
        const forward = this.camera.getForwardVector();
        const right = this.camera.getRightVector();
        
        let movement = new BABYLON.Vector3.Zero();
        
        if (this.input.isKeyPressed('w')) {
            movement.addInPlace(forward.scale(this.moveSpeed));
        }
        if (this.input.isKeyPressed('s')) {
            movement.subtractInPlace(forward.scale(this.moveSpeed * 0.7));
        }
        if (this.input.isKeyPressed('a')) {
            movement.subtractInPlace(right.scale(this.strafeSpeed));
        }
        if (this.input.isKeyPressed('d')) {
            movement.addInPlace(right.scale(this.strafeSpeed));
        }
        
        if (this.gameState.playerStamina <= 0) {
            movement.scaleInPlace(0.5);
        }
        
        this.velocity = movement;
        
        if (movement.lengthSquared() > 0.01) {
            this.state = 'MOVING';
        } else if (this.state === 'MOVING') {
            this.state = 'IDLE';
        }
    }
    
    updateAttack(dt) {
        if (this.state !== 'ATTACKING' || !this.currentAttack) {
            return;
        }
        
        this.currentAttack.timer += dt;
        
        if (this.currentAttack.phase === 'STARTUP') {
            if (this.currentAttack.timer >= this.currentAttack.startup) {
                this.currentAttack.phase = 'ACTIVE';
                this.currentAttack.timer = 0;
            }
        } else if (this.currentAttack.phase === 'ACTIVE') {
            if (!this.currentAttack.hit && this.enemy) {
                const distance = BABYLON.Vector3.Distance(this.position, this.enemy.getPosition());
                if (distance <= this.currentAttack.range) {
                    this.currentAttack.hit = true;
                }
            }
            
            if (this.currentAttack.timer >= this.currentAttack.active) {
                this.currentAttack.phase = 'RECOVERY';
                this.currentAttack.timer = 0;
            }
        } else if (this.currentAttack.phase === 'RECOVERY') {
            if (this.currentAttack.timer >= this.currentAttack.recovery) {
                this.state = 'IDLE';
                this.currentAttack = null;
            }
        }
    }
    
    updateDodge(dt) {
        if (this.state !== 'DODGING') {
            return;
        }
        
        this.stateTimer += dt;
        
        if (this.stateTimer >= this.dodgeDuration) {
            this.state = 'IDLE';
            this.velocity = new BABYLON.Vector3.Zero();
        }
    }
    
    applyMovement(dt) {
        this.position.addInPlace(this.velocity.scale(dt));
        
        if (this.enemy) {
            const toEnemy = this.enemy.getPosition().subtract(this.position);
            const distance = toEnemy.length();
            
            if (distance < 1.0) {
                const pushback = toEnemy.normalize().scale(-1);
                this.position.addInPlace(pushback.scale(0.5 * dt));
            }
        }
        
        this.mesh.position.x = this.position.x;
        this.mesh.position.z = this.position.z;
        this.mesh.position.y = this.position.y + 0.9;
        
        this.camera.updatePosition(this.position);
        
        if (this.enemy) {
            this.camera.setEnemyPosition(this.enemy.getPosition());
        }
    }
    
    getPosition() {
        return this.position.clone();
    }
    
    getState() {
        return this.state;
    }
    
    getCurrentAttack() {
        return this.currentAttack;
    }
    
    getGuardZone() {
        return this.guardZone;
    }
    
    isGuarding() {
        return this.state === 'GUARDING';
    }
    
    getComboCount() {
        return this.comboCount;
    }
    
    resetCombo() {
        this.comboCount = 0;
    }
    
    takeDamage(damage) {
        this.gameState.playerHealth = Math.max(0, this.gameState.playerHealth - damage);
    }
    
    update(dt) {
        this.handleInput(dt);
        this.updateMovement(dt);
        this.updateAttack(dt);
        this.updateDodge(dt);
        this.applyMovement(dt);
        
        this.gameState.playerState = this.state;
    }
}
