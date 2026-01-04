import { Scene, GameObjects, Math as PhaserMath } from 'phaser';

export class Track extends GameObjects.Container {
    private graphics: GameObjects.Graphics;
    private path: Phaser.Curves.Path;
    private trackWidth: number = 400; // Total width of the asphalt
    private trackPoints: PhaserMath.Vector2[] = [];

    constructor(scene: Scene) {
        super(scene, 0, 0);

        this.graphics = scene.add.graphics();
        this.add(this.graphics);

        // Define a more complex path with turns
        this.path = new Phaser.Curves.Path(0, 0); // Start at Origin

        // Straight start
        this.path.lineTo(1500, 0);

        // Turn 1 (Right hairpin)
        this.path.cubicBezierTo(
            new PhaserMath.Vector2(2000, 0),
            new PhaserMath.Vector2(2000, 1000),
            new PhaserMath.Vector2(1500, 1000)
        );

        // Winding S-section
        this.path.cubicBezierTo(
            new PhaserMath.Vector2(1000, 1000),
            new PhaserMath.Vector2(1000, 500),
            new PhaserMath.Vector2(500, 500)
        );

        this.path.cubicBezierTo(
            new PhaserMath.Vector2(0, 500),
            new PhaserMath.Vector2(0, 1500),
            new PhaserMath.Vector2(-500, 1500)
        );

        // Long back straight return
        this.path.lineTo(-1500, 1500);

        // Final turn complex
        this.path.cubicBezierTo(
            new PhaserMath.Vector2(-2500, 1500),
            new PhaserMath.Vector2(-2500, 0),
            new PhaserMath.Vector2(-1500, 0)
        );

        this.path.lineTo(0, 0); // Finish line

        this.path.closePath();

        // CACHE POINTS IMMEDIATELY
        this.trackPoints = this.path.getPoints(800); // Higher resolution for longer track

        this.draw();

        scene.add.existing(this);
    }

    private draw() {
        this.graphics.clear();

        // Draw Track Surface
        this.graphics.lineStyle(this.trackWidth, 0x333333);
        this.path.draw(this.graphics);

        // Draw Centerline
        this.graphics.lineStyle(5, 0xffffff, 0.5);
        this.path.draw(this.graphics);

        // Draw "Kerbs" / Stripes to help visualize speed
        const points = this.path.getPoints(100);
        this.graphics.lineStyle(2, 0x555555, 0.5);

        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            const nextP = points[(i + 1) % points.length];

            // Calculate tangent
            const tangent = nextP.clone().subtract(p).normalize();
            // Calculate normal
            const normal = new PhaserMath.Vector2(-tangent.y, tangent.x);

            const start = p.clone().add(normal.clone().scale(this.trackWidth / 2));
            const end = p.clone().add(normal.clone().scale(-this.trackWidth / 2));

            this.graphics.lineBetween(start.x, start.y, end.x, end.y);
        }

        // Draw Start/Finish Line
        this.graphics.lineStyle(this.trackWidth, 0xffffff, 0.8);
        this.graphics.lineBetween(0, -this.trackWidth / 2, 0, this.trackWidth / 2);
    }

    public getGripAt(x: number, y: number): number {
        const p = new PhaserMath.Vector2(x, y);
        let minDistanceSq = Number.MAX_VALUE;

        // Optimization: iterate cached points
        for (const point of this.trackPoints) {
            const dSq = p.distanceSq(point);
            if (dSq < minDistanceSq) {
                minDistanceSq = dSq;
            }
        }

        // Compare with squared radius (halfWidth * halfWidth)
        const halfWidth = this.trackWidth / 2;
        if (minDistanceSq < (halfWidth * halfWidth)) {
            return 1.0; // Full Grip
        } else {
            return 0.3; // Grass Grip
        }
    }

    // Returns a collision normal if hitting a wall (distance > width/2), else null
    public checkWallCollision(x: number, y: number): PhaserMath.Vector2 | null {
        const p = new PhaserMath.Vector2(x, y);

        let minDistanceSq = Number.MAX_VALUE;
        let closestPoint = this.trackPoints[0];

        // Find closest point on path center
        for (const point of this.trackPoints) {
            const dSq = p.distanceSq(point);
            if (dSq < minDistanceSq) {
                minDistanceSq = dSq;
                closestPoint = point;
            }
        }

        const halfWidth = this.trackWidth / 2;

        // If distance > halfWidth, we are hitting wall
        if (minDistanceSq > (halfWidth * halfWidth)) {
            return closestPoint.clone().subtract(p).normalize();
        }

        return null;
    }
}
