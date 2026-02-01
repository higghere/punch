export class SceneBuilder {
    constructor(scene) {
        this.scene = scene;
    }
    
    build() {
        this.createLighting();
        const arena = this.createArena();
        const spawns = this.createSpawnPoints();
        
        return {
            arena: arena,
            playerSpawn: spawns.player,
            enemySpawn: spawns.enemy
        };
    }
    
    createLighting() {
        const hemisphericLight = new BABYLON.HemisphericLight(
            'hemiLight',
            new BABYLON.Vector3(0, 1, 0),
            this.scene
        );
        hemisphericLight.intensity = 0.4;
        hemisphericLight.diffuse = new BABYLON.Color3(0.6, 0.65, 0.7);
        hemisphericLight.groundColor = new BABYLON.Color3(0.2, 0.2, 0.25);
        
        const directionalLight = new BABYLON.DirectionalLight(
            'dirLight',
            new BABYLON.Vector3(-1, -2, -1),
            this.scene
        );
        directionalLight.position = new BABYLON.Vector3(10, 15, 10);
        directionalLight.intensity = 0.7;
        directionalLight.diffuse = new BABYLON.Color3(0.9, 0.85, 0.8);
        
        const shadowGenerator = new BABYLON.ShadowGenerator(1024, directionalLight);
        shadowGenerator.useBlurExponentialShadowMap = true;
        shadowGenerator.blurKernel = 32;
        
        const pointLight = new BABYLON.PointLight(
            'pointLight',
            new BABYLON.Vector3(0, 3, 0),
            this.scene
        );
        pointLight.intensity = 0.3;
        pointLight.diffuse = new BABYLON.Color3(0.8, 0.7, 0.6);
        pointLight.range = 20;
        
        return shadowGenerator;
    }
    
    createArena() {
        const ground = BABYLON.MeshBuilder.CreateGround('ground', {
            width: 20,
            height: 20
        }, this.scene);
        
        const groundMaterial = new BABYLON.StandardMaterial('groundMat', this.scene);
        groundMaterial.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.35);
        groundMaterial.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        ground.material = groundMaterial;
        ground.receiveShadows = true;
        ground.checkCollisions = true;
        
        const circle = BABYLON.MeshBuilder.CreateDisc('circle', {
            radius: 4,
            tessellation: 64
        }, this.scene);
        circle.rotation.x = Math.PI / 2;
        circle.position.y = 0.01;
        
        const circleMaterial = new BABYLON.StandardMaterial('circleMat', this.scene);
        circleMaterial.diffuseColor = new BABYLON.Color3(0.4, 0.35, 0.3);
        circleMaterial.emissiveColor = new BABYLON.Color3(0.05, 0.04, 0.03);
        circleMaterial.alpha = 0.8;
        circle.material = circleMaterial;
        
        const wallHeight = 3;
        const wallThickness = 0.2;
        const arenaSize = 10;
        
        const walls = [];
        
        const wallPositions = [
            { pos: new BABYLON.Vector3(0, wallHeight / 2, arenaSize / 2), rot: 0, size: arenaSize },
            { pos: new BABYLON.Vector3(0, wallHeight / 2, -arenaSize / 2), rot: 0, size: arenaSize },
            { pos: new BABYLON.Vector3(arenaSize / 2, wallHeight / 2, 0), rot: Math.PI / 2, size: arenaSize },
            { pos: new BABYLON.Vector3(-arenaSize / 2, wallHeight / 2, 0), rot: Math.PI / 2, size: arenaSize }
        ];
        
        const wallMaterial = new BABYLON.StandardMaterial('wallMat', this.scene);
        wallMaterial.diffuseColor = new BABYLON.Color3(0.25, 0.25, 0.3);
        wallMaterial.specularColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        
        wallPositions.forEach((config, index) => {
            const wall = BABYLON.MeshBuilder.CreateBox(`wall${index}`, {
                width: config.size,
                height: wallHeight,
                depth: wallThickness
            }, this.scene);
            
            wall.position = config.pos;
            wall.rotation.y = config.rot;
            wall.material = wallMaterial;
            wall.checkCollisions = true;
            walls.push(wall);
        });
        
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const radius = 4.5;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            
            const pillar = BABYLON.MeshBuilder.CreateCylinder(`pillar${i}`, {
                diameter: 0.3,
                height: wallHeight,
                tessellation: 12
            }, this.scene);
            
            pillar.position = new BABYLON.Vector3(x, wallHeight / 2, z);
            pillar.material = wallMaterial;
            pillar.checkCollisions = true;
        }
        
        this.scene.fogMode = BABYLON.Scene.FOGMODE_LINEAR;
        this.scene.fogColor = new BABYLON.Color3(0.1, 0.1, 0.12);
        this.scene.fogStart = 10;
        this.scene.fogEnd = 25;
        
        return {
            ground: ground,
            walls: walls,
            circle: circle
        };
    }
    
    createSpawnPoints() {
        return {
            player: new BABYLON.Vector3(0, 0, -2),
            enemy: new BABYLON.Vector3(0, 0, 2)
        };
    }
}
