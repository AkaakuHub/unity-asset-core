export const unityCompiledHumanBodyPartNames: readonly [
    'Hips',
    'LeftUpperLeg',
    'RightUpperLeg',
    'LeftLowerLeg',
    'RightLowerLeg',
    'LeftFoot',
    'RightFoot',
    'Spine',
    'Chest',
    'UpperChest',
    'Neck',
    'Head',
    'LeftShoulder',
    'RightShoulder',
    'LeftUpperArm',
    'RightUpperArm',
    'LeftLowerArm',
    'RightLowerArm',
    'LeftHand',
    'RightHand',
    'LeftToes',
    'RightToes',
    'LeftEye',
    'RightEye',
    'Jaw',
]

export type UnityCompiledHumanBodyPartName =
    (typeof unityCompiledHumanBodyPartNames)[number]

export type UnityCompiledHumanBodyPart = Readonly<{
    humanName: UnityCompiledHumanBodyPartName
    positionHumanNames: readonly UnityCompiledHumanBodyPartName[]
}>

export const unityCompiledHumanBodyParts: readonly UnityCompiledHumanBodyPart[]
