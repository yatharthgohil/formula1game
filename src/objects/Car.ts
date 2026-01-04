import { Scene, GameObjects, Math as PhaserMath } from 'phaser';

export class Car extends GameObjects.Container {
    public velocity: PhaserMath.Vector2;
    public acceleration: number = 0;

    // F1 Physics Constants - tuned for responsiveness
    public maxSpeed: number = 800; // Higher top speed
    public accelerationRate: number = 600; // Strong acceleration (F1 cars are rockets)
    public brakeRate: number = 800; // Even stronger braking
    public drag: number = 0.985; // Slightly higher drag for more control feel
    public turnSpeed: number = 180; // Degrees per second at max speed, will scale

    // Advanced Grip
    private gripMultiplier: number = 1.0;
    private baseLateralGrip: number = 0.92; // How much lateral momentum is killed per frame (0 = ice, 1 = rail)

    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private speedo!: Phaser.GameObjects.Text;

    constructor(scene: Scene, x: number, y: number) {
        super(scene, x, y);
        this.velocity = new PhaserMath.Vector2(0, 0);

        // --- Car Visual ---
        // Simple rectangle, vertically oriented (long axis is Y)
        const chassis = scene.add.rectangle(0, 0, 20, 40, 0xcc0000); // Red F1 car
        // Front wing marker
        const frontWing = scene.add.rectangle(0, -18, 18, 4, 0x000000);
        // Rear wing marker
        const rearWing = scene.add.rectangle(0, 18, 16, 4, 0x111111);

        this.add([chassis, frontWing, rearWing]);

        scene.add.existing(this);

        // Input
        if (scene.input.keyboard) {
            this.cursors = scene.input.keyboard.createCursorKeys();
        }

        // Optional Speedometer HUD
        this.speedo = scene.add.text(20, 60, 'SPD: 0', { fontSize: '16px', color: '#0f0' })
            .setScrollFactor(0)
            .setDepth(100);
    }

    update(delta: number) {
        const dt = delta / 1000; // Convert to seconds

        this.handleInput(dt);
        this.applyPhysics(dt);

        // Update HUD
        const speed = Math.round(this.velocity.length());
        this.speedo.setText(`SPD: ${speed}`);
    }

    private handleInput(dt: number) {
        if (!this.cursors) return;

        const speed = this.velocity.length();

        // --- Steering ---
        // Steering is speed-dependent: faster = less turn rate (F1 cars are stable at speed)
        // At low speed, very agile; at high speed, smoother turns
        const turnMultiplier = PhaserMath.Clamp(1.0 - (speed / this.maxSpeed) * 0.5, 0.5, 1.0);
        const effectiveTurnSpeed = this.turnSpeed * turnMultiplier;

        if (this.cursors.left.isDown) {
            this.angle -= effectiveTurnSpeed * dt;
        } else if (this.cursors.right.isDown) {
            this.angle += effectiveTurnSpeed * dt;
        }

        // --- Throttle / Brake ---
        if (this.cursors.up.isDown) {
            this.acceleration = this.accelerationRate;
        } else if (this.cursors.down.isDown) {
            // Braking is harder than acceleration (F1 cars have powerful brakes)
            this.acceleration = -this.brakeRate;
        } else {
            this.acceleration = 0;
        }
    }

    private applyPhysics(dt: number) {
        // 1. Calculate forward direction based on current rotation
        // In Phaser, angle 0 = right. We want angle 0 (or -90) to mean "up" visually.
        // With angle = 0 meaning RIGHT, we need to offset by -90 degrees for "up".
        // OR, we just keep the math consistent and rotate camera. Let's do the second.
        const forwardVector = new PhaserMath.Vector2(
            Math.cos(PhaserMath.DegToRad(this.angle - 90)), // Offset so 0 = up
            Math.sin(PhaserMath.DegToRad(this.angle - 90))
        );

        // 2. Apply acceleration
        if (this.acceleration !== 0) {
            // Check if we're trying to accelerate in direction opposite to velocity (e.g., braking)
            const isReversing = this.velocity.dot(forwardVector) < 0;

            let effectiveAccel = this.acceleration * this.gripMultiplier;

            // If braking while moving forward, just slow down (don't reverse immediately)
            const accelerationVec = forwardVector.clone().scale(effectiveAccel * dt);
            this.velocity.add(accelerationVec);
        }

        // 3. Apply Drag (always active, provides baseline deceleration)
        this.velocity.scale(this.drag);

        // 4. Lateral Grip / Controlled Drift
        // This is what makes the car "stick" or "slide"
        const speed = this.velocity.length();

        if (speed > 1) { // Avoid NaN on zero vector
            const forwardVelocity = forwardVector.clone().scale(this.velocity.dot(forwardVector));
            const rightVector = new PhaserMath.Vector2(forwardVector.y, -forwardVector.x); // Perpendicular
            const lateralVelocity = rightVector.clone().scale(this.velocity.dot(rightVector));

            // Higher baseLateralGrip = more grip = less slide
            // Lower gripMultiplier (grass) = more slide
            // The scaling factor determines how much lateral velocity we kill per frame
            const effectiveGrip = this.baseLateralGrip * this.gripMultiplier;
            lateralVelocity.scale(1.0 - effectiveGrip); // Kill a portion of lateral momentum

            // Recombine
            this.velocity = forwardVelocity.add(lateralVelocity);
        }

        // 5. Clamp max speed
        if (speed > this.maxSpeed) {
            this.velocity.setLength(this.maxSpeed);
        }

        // 6. Update Position
        this.x += this.velocity.x * dt;
        this.y += this.velocity.y * dt;
    }

    // Apply external collision
    public resolveCollision(normal: PhaserMath.Vector2) {
        const dot = this.velocity.dot(normal);

        if (dot < 0) { // Moving INTO wall
            const bounce = normal.clone().scale(2 * dot);
            this.velocity.subtract(bounce);
            this.velocity.scale(0.4); // Significant speed loss on wall hit
        }

        // Push out of wall
        this.x += normal.x * 5;
        this.y += normal.y * 5;
    }

    public setGrip(value: number) {
        this.gripMultiplier = value;
    }

    public getAngle(): number {
        return this.angle;
    }
}
