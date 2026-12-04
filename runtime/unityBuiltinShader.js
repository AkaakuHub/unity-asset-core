const unity2022BuiltinShaderNames = new Map([
    ['10752', 'Unlit/Texture'],
    ['10753', 'Sprites/Default'],
    ['10757', 'Sprites/Mask'],
    ['10770', 'UI/Default'],
])

export function resolveUnityBuiltinShaderName(assetFile, pointer) {
    if (!Number.isInteger(pointer.fileID) || pointer.fileID <= 0) {
        throw new Error('Unity built-in Shader FileID is invalid')
    }
    const external = assetFile.externals[pointer.fileID - 1]
    if (external?.path !== 'Resources/unity_builtin_extra') {
        throw new Error('Unity built-in Shader external path is invalid')
    }
    const name = unity2022BuiltinShaderNames.get(String(pointer.pathID))
    if (name === undefined) {
        throw new Error(`Unity built-in Shader PathID is unsupported: ${pointer.pathID}`)
    }
    return name
}

export function resolveUnityShaderName(assetFile, pointer) {
    const external = pointer.fileID > 0 ? assetFile.externals[pointer.fileID - 1] : null
    if (external?.path === 'Resources/unity_builtin_extra') {
        return resolveUnityBuiltinShaderName(assetFile, pointer)
    }
    const shader = pointer.object
    if (shader) {
        const name = shader.parsedForm?.name
        if (typeof name !== 'string' || name.length === 0) {
            throw new Error('Unity Shader parsed name is invalid')
        }
        return name
    }
    return null
}
