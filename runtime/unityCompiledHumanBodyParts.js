export const unityCompiledHumanBodyParts = [
    { humanName: 'Hips', positionHumanNames: ['LeftUpperLeg', 'RightUpperLeg', 'Spine'] },
    { humanName: 'LeftUpperLeg', positionHumanNames: ['LeftUpperLeg', 'LeftLowerLeg'] },
    { humanName: 'RightUpperLeg', positionHumanNames: ['RightUpperLeg', 'RightLowerLeg'] },
    { humanName: 'LeftLowerLeg', positionHumanNames: ['LeftLowerLeg', 'LeftFoot'] },
    { humanName: 'RightLowerLeg', positionHumanNames: ['RightLowerLeg', 'RightFoot'] },
    { humanName: 'LeftFoot', positionHumanNames: ['LeftFoot'] },
    { humanName: 'RightFoot', positionHumanNames: ['RightFoot'] },
    { humanName: 'Spine', positionHumanNames: ['Spine', 'Chest'] },
    { humanName: 'Chest', positionHumanNames: ['Chest', 'UpperChest'] },
    {
        humanName: 'UpperChest',
        positionHumanNames: ['UpperChest', 'Neck', 'LeftShoulder', 'RightShoulder'],
    },
    { humanName: 'Neck', positionHumanNames: ['Neck', 'Head'] },
    { humanName: 'Head', positionHumanNames: ['Head'] },
    { humanName: 'LeftShoulder', positionHumanNames: ['LeftShoulder', 'LeftUpperArm'] },
    { humanName: 'RightShoulder', positionHumanNames: ['RightShoulder', 'RightUpperArm'] },
    { humanName: 'LeftUpperArm', positionHumanNames: ['LeftUpperArm', 'LeftLowerArm'] },
    { humanName: 'RightUpperArm', positionHumanNames: ['RightUpperArm', 'RightLowerArm'] },
    { humanName: 'LeftLowerArm', positionHumanNames: ['LeftUpperArm', 'LeftHand'] },
    { humanName: 'RightLowerArm', positionHumanNames: ['RightLowerArm', 'RightHand'] },
    { humanName: 'LeftHand', positionHumanNames: ['LeftHand'] },
    { humanName: 'RightHand', positionHumanNames: ['RightHand'] },
    { humanName: 'LeftToes', positionHumanNames: ['LeftToes'] },
    { humanName: 'RightToes', positionHumanNames: ['RightToes'] },
    { humanName: 'LeftEye', positionHumanNames: ['LeftEye'] },
    { humanName: 'RightEye', positionHumanNames: ['RightEye'] },
    { humanName: 'Jaw', positionHumanNames: ['Jaw'] },
]

export const unityCompiledHumanBodyPartNames = unityCompiledHumanBodyParts.map(
    ({ humanName }) => humanName,
)
