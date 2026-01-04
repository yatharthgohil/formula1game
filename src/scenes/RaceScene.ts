import { Scene } from 'phaser';
import { Car } from '../objects/Car';
import { Track } from '../objects/Track';

export class RaceScene extends Scene {
    private playerCar!: Car;
    private track!: Track;

    constructor() {
        super('RaceScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#2d5e2e'); // Green grass background

        // Create Track FIRST so it's below car
        this.track = new Track(this);

        // Initialize Player Car at start line
        this.playerCar = new Car(this, 100, 0);

        // Camera follows car, ROTATES with car (so car always faces "up" on screen)
        this.cameras.main.startFollow(this.playerCar, true, 0.1, 0.1); // Tighter lerp
        this.cameras.main.setZoom(1.2); // Closer zoom for racing feel
        // Deadzone removed for tighter, more immersive feel

        this.add.text(20, 20, 'Arrows to Drive', { fontSize: '18px', color: '#fff' }).setScrollFactor(0);
    }

    update(_time: number, delta: number) {
        // 1. Surface detection
        const grip = this.track.getGripAt(this.playerCar.x, this.playerCar.y);
        this.playerCar.setGrip(grip);

        // 2. Car physics update
        this.playerCar.update(delta);

        // 3. Wall Collision
        const wallNormal = this.track.checkWallCollision(this.playerCar.x, this.playerCar.y);
        if (wallNormal) {
            this.playerCar.resolveCollision(wallNormal);
        }

        // 4. Rotate Camera to match car angle (Car always faces UP on screen)
        // Phaser camera rotation is counter-clockwise positive.
        // Car angle 0 = pointing RIGHT (in Phaser world coords).
        // We want the camera to rotate so the car's forward (after -90 offset in physics) is UP.
        // Camera rotation should be negative of car world angle + 90 degrees offset.
        this.cameras.main.setRotation(-this.playerCar.getAngle() * (Math.PI / 180));
    }
}
