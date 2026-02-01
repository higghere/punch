export class CameraSystem {
    constructor(scene, spawnPosition) {
        this.scene = scene;
        
        this.camera = new BABYLON.UniversalCamera(
            'playerCamera',
            new BABYLON.Vector3(spawnPosition.x, spawnPosition.y + 1.7, spawnPosition.z),
            scene
        );
        
        this.camera.minZ = 0.1;
        this.camera.maxZ = 100;
        this.camera.fov = 0.8;
        this.camera.speed = 0;
        this.camera.angularSensibility = 2000;
        
        this.camera.attachControl(scene.getEngine().getRenderingCanvas(), false);
        
        this.baseYaw = 0;
        this.yaw = 0;
        this.pitch = 0;
        this.maxYawOffset = Math.PI * 0.33;
        
        this.playerPosition = new BABYLON.Vector3(spawnPosition.x, spawnPosition.y, spawnPosition.z);
        this.enemyPosition = null;
        
        this.mouseSensitivity = 0.002;
    }
    
    setEnemyPosition(position) {
        this.enemyPosition = position;
    }
    
    updateFromInput(movementX, movementY) {
        this.yaw -= movementX * this.mouseSensitivity;
        this.pitch -= movementY * this.mouseSensitivity;
        
        this.pitch = Math.max(-Math.PI * 0.25, Math.min(Math.PI * 0.25, this.pitch));
        
        if (this.enemyPosition) {
            const toEnemy = this.enemyPosition.subtract(this.playerPosition);
            const enemyAngle = Math.atan2(toEnemy.x, toEnemy.z);
            
            const relativeYaw = this.yaw - enemyAngle;
            let normalizedYaw = relativeYaw % (Math.PI * 2);
            if (normalizedYaw > Math.PI) normalizedYaw -= Math.PI * 2;
            if (normalizedYaw < -Math.PI) normalizedYaw += Math.PI * 2;
            
            if (normalizedYaw > this.maxYawOffset) {
                this.yaw = enemyAngle + this.maxYawOffset;
            } else if (normalizedYaw < -this.maxYawOffset) {
                this.yaw = enemyAngle - this.maxYawOffset;
            }
        }
    }
    
    updatePosition(position) {
        this.playerPosition.copyFrom(position);
        this.camera.position.x = position.x;
        this.camera.position.y = position.y + 1.7;
        this.camera.position.z = position.z;
    }
    
    getForwardVector() {
        return new BABYLON.Vector3(
            Math.sin(this.yaw),
            0,
            Math.cos(this.yaw)
        ).normalize();
    }
    
    getRightVector() {
        return new BABYLON.Vector3(
            Math.cos(this.yaw),
            0,
            -Math.sin(this.yaw)
        ).normalize();
    }
    
    getYaw() {
        return this.yaw;
    }
    
    update(dt) {
        const rotation = BABYLON.Quaternion.RotationYawPitchRoll(this.yaw, this.pitch, 0);
        this.camera.rotationQuaternion = rotation;
    }
}
