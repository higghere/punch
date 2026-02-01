export class EnemySystem {
    constructor(scene, spawnPosition, player, gameState) {
        this.scene = scene;
        this.player = player;
        this.gameState = gameState;
        
        this.position = new BABYLON.Vector3(spawnPosition.x, spawnPosition.y, spawnPosition.z);
        this.velocity = new BABYLON.Vector3.Zero();
        
        this.mesh = BABYLON.MeshBuilder.CreateCapsule('enemy', {
            radius: 0.4,
            height: 1.8
        }, scene);
        this.mesh.position = this.position.clone();
        this.mesh.position.y += 0.9;
        
        const material = new BABYLON.StandardMaterial('enemyMat', scene);
        material.diffuseColor = new BABYLON.Color3(0.8, 0.3, 0.3);
        material.emissiveColor = new BABYLON.Color3(0.1, 0.05, 0.05);
        this.mesh.material = material;
        
        this.headMarker = BABYLON.MeshBuilder.CreateSphere('enemyHead', {
            diameter: 0.3
        }, scene);
        this.headMarker.parent = this.mesh;
        this.headMarker.position.y = 0.7;
        this.headMarker.material = material;
        
        this.shoulderMarkerL = BABYLON.MeshBuilder.CreateSphere('shoulderL', {
            diameter: 0.15
        }, scene);
        this.shoulderMarkerL.parent = this.mesh;
        this.shoulderMarkerL.position.set(-0.3, 0.4, 0);
        this.shoulderMarkerL.material = material;
        
        this.shoulderMarkerR = BABYLON.MeshBuilder.CreateSphere('shoulderR', {
            diameter: 0.15
        }, scene);
        this.shoulderMarkerR.parent = this.mesh;
        this.shoulderMarkerR.position.set(0.3, 0.4, 0);
        this.shoulderMarkerR.material = material;
        
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.nextStateDelay = 0;
        
        this.currentAttack = null;
        this.guardZone = null;
        this.isGuarding = false;
        
        this.moveSpeed = 2.0;
        this.preferredDistance = 2.2;
        this.minDistance = 1.8;
        this.maxDistance = 2.8;
        
        this.attackCooldown = 0;
        this.minAttackDelay = 1.2;
        this.maxAttackDelay = 2.5;
        
        this.telegraphTimer = 0;
        this.telegraphDuration = 0.35;
        this.isTelegraphing = false;
        this.nextAttack = null;
        
        this.aggression = 0.6;
        this.defensiveness = 0.3;
        this.retreatThreshold = 30;
        this.pressureThreshold = 40;
        
        this.attacks = {
            ARM_HEAD: {
                type: 'ARM',
                zone: 'HEAD',
                damage: 14,
                staminaCost: 12,
                startup: 0.3,
                active: 0.15,
                recovery: 0.4,
                range: 1.8
            },
            ARM_UPPER: {
                type: 'ARM',
                zone: 'UPPER',
                damage: 16,
                staminaCost: 14,
                startup: 0.35,
                active: 0.18,
                recovery: 0.45,
                range: 1.6
            },
            ARM_LOWER: {
                type: 'ARM',
                zone: 'LOWER',
                damage: 13,
                staminaCost: 11,
                startup: 0.4,
                active: 0.2,
                recovery: 0.5,
                range: 1.5
            },
            LEG_HEAD: {
                type: 'LEG',
                zone: 'HEAD',
                damage: 23,
                staminaCost: 19,
                startup: 0.5,
                active: 0.15,
                recovery: 0.6,
                range: 1.9
            },
            LEG_UPPER: {
                type: 'LEG',
                zone: 'UPPER',
                damage: 20,
                staminaCost: 17,
                startup: 0.45,
                active: 0.18,
                recovery: 0.55,
                range: 1.7
            },
            LEG_LOWER: {
                type: 'LEG',
                zone: 'LOWER',
                damage: 18,
                staminaCost: 15,
                startup: 0.4,
                active: 0.2,
                recovery: 0.5,
                range: 1.6
            }
        };
    }
    
    evaluateState() {
        const playerPos = this.player.getPosition();
        const distance = BABYLON.Vector3.Distance(this.position, playerPos);
        
        if (this.gameState.enemyStamina < this.retreatThreshold) {
            return 'RETREAT';
        }
        
        if (this.gameState.playerStamina < this.pressureThreshold) {
            if (Math.random() < 0.7) {
                return 'PRESSURE';
            }
        }
        
        if (distance < this.minDistance) {
            return 'BACK_OFF';
        }
        
        if (distance > this.maxDistance) {
            return 'APPROACH';
        }
        
        if (this.attackCooldown <= 0 && this.gameState.enemyStamina > 50) {
            if (Math.random() < this.aggression) {
                return 'TELEGRAPH';
            }
        }
        
        if (Math.random() < this.defensiveness) {
            return 'GUARD';
        }
        
        return 'MAINTAIN_DISTANCE';
    }
    
    executeState(dt) {
        const playerPos = this.player.getPosition();
        const toPlayer = playerPos.subtract(this.position);
        const distance = toPlayer.length();
        const dirToPlayer = toPlayer.normalize();
        
        this.velocity = new BABYLON.Vector3.Zero();
        
        switch (this.state) {
            case 'IDLE':
                if (this.stateTimer > this.nextStateDelay) {
                    this.state = this.evaluateState();
                    this.stateTimer = 0;
                    this.nextStateDelay = 0.3 + Math.random() * 0.4;
                }
                break;
                
            case 'APPROACH':
                this.velocity = dirToPlayer.scale(this.moveSpeed);
                if (distance <= this.preferredDistance) {
                    this.state = 'IDLE';
                }
                break;
                
            case 'BACK_OFF':
                this.velocity = dirToPlayer.scale(-this.moveSpeed * 0.8);
                if (distance >= this.preferredDistance) {
                    this.state = 'IDLE';
                }
                break;
                
            case 'MAINTAIN_DISTANCE':
                if (distance < this.preferredDistance - 0.2) {
                    this.velocity = dirToPlayer.scale(-this.moveSpeed * 0.6);
                } else if (distance > this.preferredDistance + 0.2) {
                    this.velocity = dirToPlayer.scale(this.moveSpeed * 0.6);
                } else {
                    const circleDir = new BABYLON.Vector3(-dirToPlayer.z, 0, dirToPlayer.x);
                    this.velocity = circleDir.scale(this.moveSpeed * 0.5 * (Math.random() > 0.5 ? 1 : -1));
                }
                
                if (this.stateTimer > 1.5) {
                    this.state = 'IDLE';
                }
                break;
                
            case 'RETREAT':
                this.velocity = dirToPlayer.scale(-this.moveSpeed * 1.2);
                this.isGuarding = true;
                this.guardZone = ['HEAD', 'UPPER', 'LOWER'][Math.floor(Math.random() * 3)];
                
                if (this.gameState.enemyStamina > 60) {
                    this.state = 'IDLE';
                    this.isGuarding = false;
                    this.guardZone = null;
                }
                break;
                
            case 'PRESSURE':
                this.velocity = dirToPlayer.scale(this.moveSpeed * 1.3);
                if (this.stateTimer > 0.8) {
                    if (this.gameState.enemyStamina > 40) {
                        this.state = 'TELEGRAPH';
                    } else {
                        this.state = 'IDLE';
                    }
                }
                break;
                
            case 'GUARD':
                this.isGuarding = true;
                const zones = ['HEAD', 'UPPER', 'LOWER'];
                this.guardZone = zones[Math.floor(Math.random() * zones.length)];
                
                if (this.stateTimer > 0.6 + Math.random() * 0.8) {
                    this.state = 'IDLE';
                    this.isGuarding = false;
                    this.guardZone = null;
                }
                break;
                
            case 'TELEGRAPH':
                this.startTelegraph();
                this.state = 'TELEGRAPHING';
                break;
                
            case 'TELEGRAPHING':
                this.updateTelegraph(dt);
                break;
                
            case 'ATTACKING':
                this.updateAttack(dt);
                break;
        }
    }
    
    startTelegraph() {
        this.isTelegraphing = true;
        this.telegraphTimer = 0;
        
        const attackTypes = ['ARM', 'LEG'];
        const zones = ['HEAD', 'UPPER', 'LOWER'];
        
        let weights = [1, 1, 1];
        if (this.gameState.playerStamina < 30) {
            weights = [2, 1.5, 1];
        }
        
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        let rand = Math.random() * totalWeight;
        let selectedZone = 2;
        
        for (let i = 0; i < weights.length; i++) {
            rand -= weights[i];
            if (rand <= 0) {
                selectedZone = i;
                break;
            }
        }
        
        const attackType = attackTypes[Math.floor(Math.random() * attackTypes.length)];
        const zone = zones[selectedZone];
        
        this.nextAttack = `${attackType}_${zone}`;
        
        const originalEmissive = this.mesh.material.emissiveColor.clone();
        const telegraphEmissive = new BABYLON.Color3(0.3, 0.1, 0.1);
        
        BABYLON.Animation.CreateAndStartAnimation(
            'telegraph',
            this.mesh.material,
            'emissiveColor',
            60,
            parseInt(this.telegraphDuration * 60),
            originalEmissive,
            telegraphEmissive,
            0
        );
        
        if (zone === 'HEAD') {
            this.headMarker.scaling = new BABYLON.Vector3(1.3, 1.3, 1.3);
        } else if (zone === 'UPPER') {
            this.shoulderMarkerL.scaling = new BABYLON.Vector3(1.4, 1.4, 1.4);
            this.shoulderMarkerR.scaling = new BABYLON.Vector3(1.4, 1.4, 1.4);
        }
    }
    
    updateTelegraph(dt) {
        this.telegraphTimer += dt;
        
        if (this.telegraphTimer >= this.telegraphDuration) {
            this.isTelegraphing = false;
            this.startAttack(this.nextAttack);
            
            this.headMarker.scaling = new BABYLON.Vector3(1, 1, 1);
            this.shoulderMarkerL.scaling = new BABYLON.Vector3(1, 1, 1);
            this.shoulderMarkerR.scaling = new BABYLON.Vector3(1, 1, 1);
        }
    }
    
    startAttack(attackKey) {
        const attack = this.attacks[attackKey];
        if (!attack) return;
        
        if (this.gameState.enemyStamina < attack.staminaCost) {
            this.state = 'IDLE';
            return;
        }
        
        this.currentAttack = {
            ...attack,
            phase: 'STARTUP',
            timer: 0,
            hit: false
        };
        
        this.state = 'ATTACKING';
        this.stateTimer = 0;
        
        this.attackCooldown = this.minAttackDelay + Math.random() * (this.maxAttackDelay - this.minAttackDelay);
    }
    
    updateAttack(dt) {
        if (!this.currentAttack) {
            this.state = 'IDLE';
            return;
        }
        
        this.currentAttack.timer += dt;
        
        if (this.currentAttack.phase === 'STARTUP') {
            if (this.currentAttack.timer >= this.currentAttack.startup) {
                this.currentAttack.phase = 'ACTIVE';
                this.currentAttack.timer = 0;
            }
        } else if (this.currentAttack.phase === 'ACTIVE') {
            if (!this.currentAttack.hit) {
                const distance = BABYLON.Vector3.Distance(this.position, this.player.getPosition());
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
    
    applyMovement(dt) {
        this.position.addInPlace(this.velocity.scale(dt));
        
        const playerPos = this.player.getPosition();
        const toPlayer = playerPos.subtract(this.position);
        const distance = toPlayer.length();
        
        if (distance < 1.0) {
            const pushback = toPlayer.normalize().scale(-1);
            this.position.addInPlace(pushback.scale(0.5 * dt));
        }
        
        this.mesh.position.x = this.position.x;
        this.mesh.position.z = this.position.z;
        this.mesh.position.y = this.position.y + 0.9;
        
        const dirToPlayer = toPlayer.normalize();
        const targetRotation = Math.atan2(dirToPlayer.x, dirToPlayer.z);
        this.mesh.rotation.y = targetRotation;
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
    
    isCurrentlyGuarding() {
        return this.isGuarding;
    }
    
    isTelegraphingAttack() {
        return this.isTelegraphing;
    }
    
    getTelegraphProgress() {
        return this.telegraphTimer / this.telegraphDuration;
    }
    
    takeDamage(damage) {
        this.gameState.enemyHealth = Math.max(0, this.gameState.enemyHealth - damage);
    }
    
    update(dt) {
        this.stateTimer += dt;
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);
        
        this.executeState(dt);
        this.applyMovement(dt);
        
        this.gameState.enemyState = this.state;
    }
}
