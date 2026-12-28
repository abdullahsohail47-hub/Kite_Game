/**
 * environment.js
 * Displays the user's panoramic rooftop/skyline backdrops (alternating bg1.jpg / bg2.jpg)
 * with foreground rooftop parapet and visible NPC kite flyers on neighboring rooftops.
 */

export function createEnvironment(scene) {
    scene.background = new THREE.Color(0x5ba4e5);

    // Lighting for 3D kites & NPC flyers
    const hemiLight = new THREE.HemisphereLight(0xfff8eb, 0x6b5b4d, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff3d6, 1.1);
    sunLight.position.set(40, 70, -20);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // Load alternating panoramic backdrops (bg1.jpg & bg2.jpg)
    const loader = new THREE.TextureLoader();
    const backdrops = [
        loader.load('./assets/bg1.jpg'),
        loader.load('./assets/bg2.jpg')
    ];

    const backdropMat = new THREE.MeshBasicMaterial({
        map: backdrops[0],
        depthWrite: false
    });
    const backdropMesh = new THREE.Mesh(new THREE.PlaneGeometry(310, 165), backdropMat);
    backdropMesh.position.set(0, 26, -115);
    scene.add(backdropMesh);

    // Player's own rooftop parapet in immediate foreground
    const parapetGroup = new THREE.Group();
    const parapet = new THREE.Mesh(
        new THREE.BoxGeometry(26, 1.4, 0.6),
        new THREE.MeshLambertMaterial({ color: 0xb08968 })
    );
    parapet.position.set(0, -2.0, -5.2);
    parapetGroup.add(parapet);

    const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(26.4, 0.2, 0.8),
        new THREE.MeshLambertMaterial({ color: 0xd9cbb8 })
    );
    ledge.position.set(0, -1.25, -5.2);
    parapetGroup.add(ledge);
    scene.add(parapetGroup);

    // Mid-ground rooftop ledges with visible NPC kite flyers
    const npcFlyers = [];
    const roofSpots = [
        { x: -24, y: -4.2, z: -22, col: 0xd9cbb8 },
        { x: -13, y: -3.6, z: -26, col: 0x8ecae6 },
        { x: -4,  y: -4.5, z: -30, col: 0xe9d8a6 },
        { x: 6,   y: -3.8, z: -24, col: 0xe29578 },
        { x: 16,  y: -4.3, z: -28, col: 0xa8dadc },
        { x: 26,  y: -3.9, z: -23, col: 0xd4a373 },
        { x: -19, y: -5.0, z: -36, col: 0xc8b6a6 },
        { x: 12,  y: -4.8, z: -35, col: 0xb5c99a }
    ];

    roofSpots.forEach((spot, i) => {
        // Small rooftop terrace ledge so flyers stand naturally on rooftops
        const roofSlab = new THREE.Mesh(
            new THREE.BoxGeometry(6.5, 4.0, 4.5),
            new THREE.MeshLambertMaterial({ color: spot.col })
        );
        roofSlab.position.set(spot.x, spot.y - 2.0, spot.z);
        scene.add(roofSlab);

        const flyer = createNPCFlyer(i);
        flyer.group.position.set(spot.x, spot.y, spot.z);
        scene.add(flyer.group);

        npcFlyers.push({
            ...flyer,
            anchorPos: new THREE.Vector3(spot.x, spot.y + 1.8, spot.z)
        });
    });

    return {
        npcFlyers,
        setBackdrop(index) {
            const idx = index % backdrops.length;
            backdropMat.map = backdrops[idx];
            backdropMat.needsUpdate = true;
        },
        update(time) {
            for (let i = 0; i < npcFlyers.length; i++) {
                const f = npcFlyers[i];
                const sway = Math.sin(time * 2.6 + i * 1.5) * 0.28;
                f.rightArm.rotation.x = -1.25 + sway;
                f.leftArm.rotation.x = -0.95 - sway * 0.75;
            }
        }
    };
}

function createNPCFlyer(index) {
    const group = new THREE.Group();
    const shirtColors = [0x10b981, 0xef4444, 0xf59e0b, 0x3b82f6, 0xec4899, 0x06b6d4];
    const shirtColor = shirtColors[index % shirtColors.length];

    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd49a6a });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1f2937 });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.26, 0.9, 0.26);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.17, 0.45, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.17, 0.45, 0);
    group.add(rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.36), shirtMat);
    torso.position.set(0, 1.32, 0);
    group.add(torso);

    // Head & Hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), skinMat);
    head.position.set(0, 1.98, 0);
    group.add(head);

    const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshLambertMaterial({ color: 0x111827 })
    );
    hair.position.set(0, 2.0, 0);
    group.add(hair);

    // Arms raised holding kite string
    const armGeo = new THREE.BoxGeometry(0.18, 0.7, 0.18);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.46, 1.62, -0.15);
    leftArm.rotation.x = -1.0;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.46, 1.62, -0.15);
    rightArm.rotation.x = -1.25;
    group.add(rightArm);

    group.scale.set(1.15, 1.15, 1.15);
    return { group, leftArm, rightArm };
}
