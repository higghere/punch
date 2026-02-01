export class InputSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.keys = {};
        this.mouse = {
            left: false,
            right: false,
            leftPressed: false,
            rightPressed: false,
            movementX: 0,
            movementY: 0
        };
        
        this.guard = {
            Q: false,
            E: false,
            R: false
        };
        
        this.targetZone = {
            Q: false,
            E: false,
            R: false
        };
        
        this.pointerLocked = false;
        
        this.setupListeners();
    }
    
    setupListeners() {
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
        document.addEventListener('mousedown', (e) => this.onMouseDown(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        
        document.addEventListener('pointerlockchange', () => {
            this.pointerLocked = document.pointerLockElement === this.canvas;
        });
    }
    
    async requestPointerLock() {
        if (document.pointerLockElement !== this.canvas) {
            try {
                await this.canvas.requestPointerLock();
            } catch (e) {
                // Pointer lock will be requested on first click
            }
        }
    }
    
    onKeyDown(e) {
        this.keys[e.key.toLowerCase()] = true;
        
        const key = e.key.toUpperCase();
        if (key === 'Q' || key === 'E' || key === 'R') {
            this.guard[key] = true;
        }
    }
    
    onKeyUp(e) {
        this.keys[e.key.toLowerCase()] = false;
        
        const key = e.key.toUpperCase();
        if (key === 'Q' || key === 'E' || key === 'R') {
            this.guard[key] = false;
            this.targetZone[key] = false;
        }
    }
    
    onMouseDown(e) {
        if (!this.pointerLocked) {
            this.requestPointerLock();
            return;
        }
        
        if (e.button === 0) {
            this.mouse.left = true;
            this.mouse.leftPressed = true;
        } else if (e.button === 2) {
            this.mouse.right = true;
            this.mouse.rightPressed = true;
        }
        
        e.preventDefault();
    }
    
    onMouseUp(e) {
        if (e.button === 0) {
            this.mouse.left = false;
        } else if (e.button === 2) {
            this.mouse.right = false;
        }
    }
    
    onMouseMove(e) {
        if (this.pointerLocked) {
            this.mouse.movementX = e.movementX || 0;
            this.mouse.movementY = e.movementY || 0;
        }
    }
    
    isKeyPressed(key) {
        return this.keys[key.toLowerCase()] || false;
    }
    
    isGuarding(zone) {
        return this.guard[zone] || false;
    }
    
    getActiveGuard() {
        if (this.guard.Q) return 'HEAD';
        if (this.guard.E) return 'UPPER';
        if (this.guard.R) return 'LOWER';
        return null;
    }
    
    consumeMousePress(button) {
        if (button === 'left') {
            const pressed = this.mouse.leftPressed;
            this.mouse.leftPressed = false;
            return pressed;
        } else if (button === 'right') {
            const pressed = this.mouse.rightPressed;
            this.mouse.rightPressed = false;
            return pressed;
        }
        return false;
    }
    
    getTargetZone() {
        if (this.keys['q']) return 'HEAD';
        if (this.keys['e']) return 'UPPER';
        if (this.keys['r']) return 'LOWER';
        return 'UPPER';
    }
    
    getMouseMovement() {
        return {
            x: this.mouse.movementX,
            y: this.mouse.movementY
        };
    }
    
    update(dt) {
        this.mouse.movementX = 0;
        this.mouse.movementY = 0;
    }
}
