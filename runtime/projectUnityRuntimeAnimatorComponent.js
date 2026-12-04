const fields = [
    'm_GameObject',
    'm_Enabled',
    'm_Avatar',
    'm_Controller',
    'm_CullingMode',
    'm_UpdateMode',
    'm_ApplyRootMotion',
    'm_LinearVelocityBlending',
    'm_StabilizeFeet',
    'm_HasTransformHierarchy',
    'm_AllowConstantClipSamplingOptimization',
    'm_KeepAnimatorStateOnDisable',
    'm_WriteDefaultValuesOnDisable',
]

export function projectUnityRuntimeAnimatorComponent(tree) {
    requiredObject(tree, fields, 'Animator')
    const controller = projectPPtr(tree.m_Controller, 'controller')
    if (controller.fileId !== 0 || controller.pathId !== '0') {
        throw new Error('Unity runtime root Animator controller must be null')
    }
    return {
        gameObject: projectPPtr(tree.m_GameObject, 'GameObject'),
        enabled: requiredBoolean(tree.m_Enabled, 'enabled'),
        avatar: projectPPtr(tree.m_Avatar, 'Avatar'),
        controller,
        cullingMode: requiredInteger(tree.m_CullingMode, 'culling mode'),
        updateMode: requiredInteger(tree.m_UpdateMode, 'update mode'),
        applyRootMotion: requiredBoolean(tree.m_ApplyRootMotion, 'apply root motion'),
        linearVelocityBlending: requiredBoolean(
            tree.m_LinearVelocityBlending,
            'linear velocity blending',
        ),
        stabilizeFeet: requiredBoolean(tree.m_StabilizeFeet, 'stabilize feet'),
        hasTransformHierarchy: requiredBoolean(
            tree.m_HasTransformHierarchy,
            'transform hierarchy',
        ),
        allowConstantClipSamplingOptimization: requiredBoolean(
            tree.m_AllowConstantClipSamplingOptimization,
            'constant clip sampling optimization',
        ),
        keepAnimatorStateOnDisable: requiredBoolean(
            tree.m_KeepAnimatorStateOnDisable,
            'keep state on disable',
        ),
        writeDefaultValuesOnDisable: requiredBoolean(
            tree.m_WriteDefaultValuesOnDisable,
            'write defaults on disable',
        ),
    }
}

export function projectUnityRuntimePPtr(value, label) {
    return projectPPtr(value, label)
}

export function requiredUnityRuntimeTypeTreeObject(value, expectedFields, label) {
    return requiredObject(value, expectedFields, label)
}

function projectPPtr(value, label) {
    const pointer = requiredObject(value, ['m_FileID', 'm_PathID'], `${label} PPtr`)
    const fileId = requiredInteger(pointer.m_FileID, `${label} FileID`)
    const pathId = String(pointer.m_PathID)
    if (!/^-?(?:0|[1-9]\d*)$/u.test(pathId)) {
        throw new Error(`Unity runtime ${label} PathID is invalid`)
    }
    return { fileId, pathId }
}

function requiredObject(value, expectedFields, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Unity runtime ${label} is invalid`)
    }
    const keys = Object.keys(value)
    if (
        keys.length !== expectedFields.length ||
        expectedFields.some((field) => !Object.hasOwn(value, field))
    ) {
        throw new Error(`Unity runtime ${label} fields differ`)
    }
    return value
}

function requiredInteger(value, label) {
    if (!Number.isSafeInteger(value)) {
        throw new Error(`Unity runtime Animator ${label} must be an integer`)
    }
    return value
}

function requiredBoolean(value, label) {
    if (value !== false && value !== true && value !== 0 && value !== 1) {
        throw new Error(`Unity runtime Animator ${label} must be boolean`)
    }
    return Boolean(value)
}
