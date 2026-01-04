import { Scene } from 'phaser';

export class MenuScene extends Scene {
    constructor() {
        super('MenuScene');
    }

    create() {
        console.log('MenuScene created');
        this.add.text(100, 100, 'F1 Arcade Season', { fontSize: '32px', color: '#fff' });

        const startText = this.add.text(100, 200, 'Click to Start', { fontSize: '24px', color: '#0f0', backgroundColor: '#333333' })
            .setPadding(10)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                console.log('Start Clicked');
                this.scene.start('RaceScene');
            });

        // Also allow clicking anywhere
        this.input.on('pointerdown', () => {
            console.log('Global Pointer Down');
            // If the text click didn't fire (or even if it did), let's ensure we log.
            // Note: Scene start might happen twice if we aren't careful, but simpler is better for now.
            if (this.scene.isActive('MenuScene')) {
                this.scene.start('RaceScene');
            }
        });
    }
}
