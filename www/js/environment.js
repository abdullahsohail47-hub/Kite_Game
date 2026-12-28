/**
 * environment.js
 * Builds the 3D South Asian Basant rooftop skyline, mosque minarets,
 * water tanks, festive bunting, and NPC rooftop kite flyers.
 */

export function createEnvironment(scene) {
    // Warm golden-hazy Basant afternoon sky & fog
    const skyColor = new THREE.Color(0xd8c9b0);
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xd8c9b0, 0.0042);

    // Sky gradient dome
    const skyGeo = new THREE.SphereGeometry(320, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
            topColor: { value: new THREE.Color(0x5b9bd5) },
            midColor: { value: new THREE.Color(0xc9d6df) },
            bottomColor: { value: new THREE.Color(0xe6c89c) }
        },
        vertexShader: `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 midColor;
            uniform vec3 bottomColor;
            varying vec3 vWorldPosition;
            void main() {
                float h = normalize(vWorldPosition).y;
                vec3 col = mix(bottomColor, midColor, smoothstep(-0.05, 0.25, h));
                col = mix(col, topColor, smoothstep(0.25, 0.85, h));
                gl_FragColor = vec4(col, 1.0);
            }
        `
    });
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfff5e4, 0x6b5b4d, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff0d4, 1.15);
    sunLight.position.set(45, 75, -35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 200;
    const d = 70;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    // Ground plane
    const groundGeo = new THREE.PlaneGeometry(500, 500);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x4a433d });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -20;
    scene.add(ground);

    // Player's own rooftop parapet (camera stands at y = 0, z = 0 looking toward -Z)
    const playerRoofGroup = new THREE.Group();
    const roofFloor = new THREE.Mesh(
        new THREE.BoxGeometry(18, 1, 14),
        new THREE.MeshLambertMaterial({ color: 0x8d867e })
    );
    roofFloor.position.set(0, -2.6, 2);
    roofFloor.receiveShadow = true;
    playerRoofGroup.add(roofFloor);

    const parapetMat = new THREE.MeshLambertMaterial({ color: 0xa89f94 });
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 0.5), parapetMat);
    parapet.position.set(0, -1.5, -4.5);
    parapet.receiveShadow = true;
    playerRoofGroup.add(parapet);

    // Parapet top ledge
    const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(18.2, 0.18, 0.7),
        new THREE.MeshLambertMaterial({ color: 0xc2b7aa })
    );
    ledge.position.set(0, -0.82, -4.5);
    playerRoofGroup.add(ledge);
    scene.add(playerRoofGroup);

    // Building palette matching South Asian old-city rooftops
    const wallColors = [
        0xd9cbb8, 0x8ecae6, 0xe9d8a6, 0xc8b6a6,
        0xb5c99a, 0xd4a373, 0xa8dadc, 0xe29578,
        0xcbd5e1, 0xeddcd2
    ];
    const roofColors = [0x9e978e, 0x7f8c8d, 0x8d7b68, 0x6d6875];
    const tankColors = [0x1d3557, 0x2a9d8f, 0x222222, 0x457b9d];

    const npcFlyers = [];
    const buildingGroup = new THREE.Group();

    // Deterministic pseudo-random helper
    let seed = 4219;
    function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    // Create dense neighborhood of rooftops in front of player (-Z) and sides
    const rows = 7;
    const cols = 11;
    for (let r = 0; r < rows; r++) {
        for (let c = -Math.floor(cols / 2); c <= Math.floor(cols / 2); c++) {
            const zCenter = -16 - r * 17 - rand() * 4;
            const xCenter = c * 15 + (rand() - 0.5) * 4;
            const w = 10 + rand() * 5;
            const dLen = 10 + rand() * 5;
            const roofY = -5 + (rand() - 0.45) * 7 - r * 0.4;
            const h = roofY + 20;

            const wallColor = wallColors[Math.floor(rand() * wallColors.length)];
            const roofColor = roofColors[Math.floor(rand() * roofColors.length)];

            const bldg = new THREE.Mesh(
                new THREE.BoxGeometry(w, h, dLen),
                new THREE.MeshLambertMaterial({ color: wallColor })
            );
            bldg.position.set(xCenter, roofY - h / 2, zCenter);
            bldg.castShadow = true;
            bldg.receiveShadow = true;
            buildingGroup.add(bldg);

            // Roof slab
            const slab = new THREE.Mesh(
                new THREE.BoxGeometry(w + 0.3, 0.35, dLen + 0.3),
                new THREE.MeshLambertMaterial({ color: roofColor })
            );
            slab.position.set(xCenter, roofY + 0.15, zCenter);
            slab.receiveShadow = true;
            buildingGroup.add(slab);

            // Parapet walls on rooftop
            const pH = 0.75;
            const pMat = new THREE.MeshLambertMaterial({ color: wallColor });
            const frontP = new THREE.Mesh(new THREE.BoxGeometry(w, pH, 0.3), pMat);
            frontP.position.set(xCenter, roofY + pH / 2 + 0.3, zCenter + dLen / 2 - 0.15);
            buildingGroup.add(frontP);

            const backP = new THREE.Mesh(new THREE.BoxGeometry(w, pH, 0.3), pMat);
            backP.position.set(xCenter, roofY + pH / 2 + 0.3, zCenter - dLen / 2 + 0.15);
            buildingGroup.add(backP);

            // Rooftop water tank on some buildings
            if (rand() > 0.42) {
                const tCol = tankColors[Math.floor(rand() * tankColors.length)];
                const tank = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.85, 0.85, 1.5, 10),
                    new THREE.MeshLambertMaterial({ color: tCol })
                );
                tank.position.set(
                    xCenter + (rand() - 0.5) * (w * 0.45),
                    roofY + 1.1,
                    zCenter + (rand() - 0.5) * (dLen * 0.45)
                );
                tank.castShadow = true;
                buildingGroup.add(tank);
            }

            // Staircase mumty / room on some rooftops
            if (rand() > 0.55) {
                const mumty = new THREE.Mesh(
                    new THREE.BoxGeometry(3.2, 2.4, 3.2),
                    new THREE.MeshLambertMaterial({ color: wallColor })
                );
                mumty.position.set(
                    xCenter - w * 0.2,
                    roofY + 1.4,
                    zCenter - dLen * 0.2
                );
                mumty.castShadow = true;
                buildingGroup.add(mumty);
            }

            // Basant flag / bamboo pole on some rooftops
            if (rand() > 0.65) {
                const pole = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.05, 0.06, 3.2, 6),
                    new THREE.MeshLambertMaterial({ color: 0x6b4f35 })
                );
                pole.position.set(xCenter + w * 0.3, roofY + 1.9, zCenter + dLen * 0.3);
                buildingGroup.add(pole);

                const flagCols = [0xffbe0b, 0xfb5607, 0xff006e, 0x3a86ff, 0x06d6a0];
                const flag = new THREE.Mesh(
                    new THREE.PlaneGeometry(1.1, 0.65),
                    new THREE.MeshBasicMaterial({
                        color: flagCols[Math.floor(rand() * flagCols.length)],
                        side: THREE.DoubleSide
                    })
                );
                flag.position.set(xCenter + w * 0.3 + 0.55, roofY + 3.1, zCenter + dLen * 0.3);
                buildingGroup.add(flag);
            }

            // Place NPC kite flyers on visible mid-ground rooftops (rows 0..3, inner cols)
            if (r >= 0 && r <= 3 && Math.abs(c) <= 3 && rand() > 0.45) {
                const flyer = createNPCFlyer(rand);
                const fx = xCenter + (rand() - 0.5) * 3;
                const fz = zCenter + (rand() - 0.5) * 2;
                flyer.group.position.set(fx, roofY + 0.32, fz);
                buildingGroup.add(flyer.group);
                npcFlyers.push({
                    ...flyer,
                    anchorPos: new THREE.Vector3(fx, roofY + 2.1, fz)
                });
            }
        }
    }

    // Add iconic Mosque with domes & minarets in the background skyline (like the video)
    const mosque = createMosque();
    mosque.position.set(22, -6, -135);
    buildingGroup.add(mosque);

    scene.add(buildingGroup);

    return {
        npcFlyers,
        update(time) {
            for (let i = 0; i < npcFlyers.length; i++) {
                const f = npcFlyers[i];
                const sway = Math.sin(time * 2.5 + i * 1.7) * 0.25;
                f.rightArm.rotation.x = -1.2 + sway;
                f.leftArm.rotation.x = -0.9 - sway * 0.8;
            }
        }
    };
}

function createNPCFlyer(rand) {
    const group = new THREE.Group();
    const shirtColors = [0x10b981, 0x059669, 0xef4444, 0xf59e0b, 0x3b82f6];
    const shirtColor = shirtColors[Math.floor(rand() * shirtColors.length)];

    const skinMat = new THREE.MeshLambertMaterial({ color: 0xd49a6a });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x2b2d42 });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.24, 0.85, 0.24);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.16, 0.425, 0);
    group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.16, 0.425, 0);
    group.add(rightLeg);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.8, 0.34), shirtMat);
    torso.position.set(0, 1.25, 0);
    torso.castShadow = true;
    group.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), skinMat);
    head.position.set(0, 1.88, 0);
    group.add(head);

    // Hair
    const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshLambertMaterial({ color: 0x1a1a1a })
    );
    hair.position.set(0, 1.9, 0);
    group.add(hair);

    // Arms raised holding kite string
    const armGeo = new THREE.BoxGeometry(0.16, 0.65, 0.16);
    const leftArm = new THREE.Mesh(armGeo, skinMat);
    leftArm.position.set(-0.42, 1.55, -0.15);
    leftArm.rotation.x = -1.0;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, skinMat);
    rightArm.position.set(0.42, 1.55, -0.15);
    rightArm.rotation.x = -1.2;
    group.add(rightArm);

    return { group, leftArm, rightArm };
}

function createMosque() {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb8 });
    const domeMat = new THREE.MeshLambertMaterial({ color: 0xf4f1de });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xb08968 });

    // Main hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(28, 16, 18), stoneMat);
    hall.position.y = 8;
    group.add(hall);

    // Central dome
    const mainDome = new THREE.Mesh(
        new THREE.SphereGeometry(6.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65),
        domeMat
    );
    mainDome.position.set(0, 16, 0);
    group.add(mainDome);

    // Side domes
    [-8, 8].forEach(x => {
        const sd = new THREE.Mesh(
            new THREE.SphereGeometry(3.6, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
            domeMat
        );
        sd.position.set(x, 16, 0);
        group.add(sd);
    });

    // Twin tall minarets
    [-16, 16].forEach(x => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 34, 12), stoneMat);
        tower.position.set(x, 17, 6);
        group.add(tower);

        const balcony = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.9, 12), trimMat);
        balcony.position.set(x, 26, 6);
        group.add(balcony);

        const topDome = new THREE.Mesh(new THREE.ConeGeometry(1.9, 4.5, 12), domeMat);
        topDome.position.set(x, 36.2, 6);
        group.add(topDome);
    });

    return group;
}
