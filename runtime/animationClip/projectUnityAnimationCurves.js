import {
    projectPPtr,
    projectVector3,
    projectVector4,
    requiredArray,
    requiredObject,
} from './projectUnityAnimationValues.js'

function projectKeyframe(value, projectValue, label) {
    const keyframe = requiredObject(value, [
        'time',
        'value',
        'inSlope',
        'outSlope',
        'weightedMode',
        'inWeight',
        'outWeight',
    ], label)
    return {
        time: keyframe.time,
        value: projectValue(keyframe.value, `${label} value`),
        inSlope: projectValue(keyframe.inSlope, `${label} in slope`),
        outSlope: projectValue(keyframe.outSlope, `${label} out slope`),
        weightedMode: keyframe.weightedMode,
        inWeight: projectValue(keyframe.inWeight, `${label} in weight`),
        outWeight: projectValue(keyframe.outWeight, `${label} out weight`),
    }
}

function projectCurve(value, projectValue, label) {
    const curve = requiredObject(value, ['m_Curve', 'm_PreInfinity', 'm_PostInfinity', 'm_RotationOrder'], label)
    return {
        keyframes: requiredArray(curve.m_Curve, `${label} keyframes`).map((keyframe) =>
            projectKeyframe(keyframe, projectValue, `${label} keyframe`),
        ),
        preInfinity: curve.m_PreInfinity,
        postInfinity: curve.m_PostInfinity,
        rotationOrder: curve.m_RotationOrder,
    }
}

export function projectObjectCurves(value, projectValue, label) {
    return requiredArray(value, label).map((entry) => {
        const objectCurve = requiredObject(entry, ['curve', 'path'], label)
        return {
            curve: projectCurve(objectCurve.curve, projectValue, `${label} curve`),
            path: objectCurve.path,
        }
    })
}

function projectPackedUnsigned(value) {
    const packed = requiredObject(value, ['m_NumItems', 'm_Data', 'm_BitSize'], 'packed unsigned values')
    return {
        numItems: packed.m_NumItems,
        data: Uint8Array.from(requiredArray(packed.m_Data, 'packed unsigned data')),
        bitSize: packed.m_BitSize,
    }
}

function projectPackedValue(value) {
    const packed = requiredObject(value, ['m_NumItems', 'm_Data'], 'packed values')
    return {
        numItems: packed.m_NumItems,
        data: Uint8Array.from(requiredArray(packed.m_Data, 'packed value data')),
    }
}

function projectPackedFloat(value) {
    const packed = requiredObject(
        value,
        ['m_NumItems', 'm_Range', 'm_Start', 'm_Data', 'm_BitSize'],
        'packed float values',
    )
    return {
        numItems: packed.m_NumItems,
        range: packed.m_Range,
        start: packed.m_Start,
        data: Uint8Array.from(requiredArray(packed.m_Data, 'packed float data')),
        bitSize: packed.m_BitSize,
    }
}

export function projectCompressedRotationCurves(value) {
    return requiredArray(value, 'compressed rotation curves').map((entry) => {
        const curve = requiredObject(entry, [
            'm_Path',
            'm_Times',
            'm_Values',
            'm_Slopes',
            'm_PreInfinity',
            'm_PostInfinity',
        ], 'compressed rotation curve')
        return {
            path: curve.m_Path,
            times: projectPackedUnsigned(curve.m_Times),
            values: projectPackedValue(curve.m_Values),
            slopes: projectPackedFloat(curve.m_Slopes),
            preInfinity: curve.m_PreInfinity,
            postInfinity: curve.m_PostInfinity,
        }
    })
}

export function projectFloatCurves(value) {
    return requiredArray(value, 'float curves').map((entry) => {
        const curve = requiredObject(
            entry,
            ['curve', 'attribute', 'path', 'classID', 'script', 'flags'],
            'float curve',
        )
        return {
            curve: projectCurve(curve.curve, (scalar) => scalar, 'float curve'),
            attribute: curve.attribute,
            path: curve.path,
            classId: curve.classID,
            script: projectPPtr(curve.script, 'float curve script'),
            flags: curve.flags,
        }
    })
}

export function projectPPtrCurves(value) {
    return requiredArray(value, 'PPtr curves').map((entry) => {
        const curve = requiredObject(
            entry,
            ['curve', 'attribute', 'path', 'classID', 'script', 'flags'],
            'PPtr curve',
        )
        return {
            curve: requiredArray(curve.curve, 'PPtr curve keyframes').map((keyframeValue) => {
                const keyframe = requiredObject(keyframeValue, ['time', 'value'], 'PPtr keyframe')
                return { time: keyframe.time, value: projectPPtr(keyframe.value, 'PPtr keyframe') }
            }),
            attribute: curve.attribute,
            path: curve.path,
            classId: curve.classID,
            script: projectPPtr(curve.script, 'PPtr curve script'),
            flags: curve.flags,
        }
    })
}

export const projectQuaternionCurves = (value) =>
    projectObjectCurves(value, projectVector4, 'rotation curves')

export const projectVector3Curves = (value, label) =>
    projectObjectCurves(value, projectVector3, label)
