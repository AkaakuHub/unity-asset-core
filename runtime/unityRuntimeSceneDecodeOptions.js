export function validateUnityRuntimeSceneDecodeOptions(options) {
    if (!options || typeof options !== 'object') {
        throw new TypeError('Unity runtime scene decode options are required')
    }
    const selection = options.serializedObjects
    if (
        selection !== 'all' &&
        selection !== 'none' &&
        !isScriptSelection(selection)
    ) {
        throw new TypeError('Unity runtime serialized object selection is invalid')
    }
    if (
        options.texturePayloadKind !== undefined &&
        options.texturePayloadKind !== 'rgba8' &&
        options.texturePayloadKind !== 'native-compressed'
    ) {
        throw new TypeError('Unity runtime texture payload kind is invalid')
    }
    if (options.timelineOnly !== undefined && options.timelineOnly !== true) {
        throw new TypeError('Unity runtime timeline-only mode is invalid')
    }
    return options
}

function isScriptSelection(value) {
    if (!value || typeof value !== 'object' || !Array.isArray(value.scripts)) return false
    const keys = Object.keys(value)
    if (keys.length !== 1 || keys[0] !== 'scripts') return false
    return value.scripts.every((script) => {
        if (!script || typeof script !== 'object') return false
        const scriptKeys = Object.keys(script)
        return (
            scriptKeys.length === 3 &&
            scriptKeys.includes('assemblyName') &&
            scriptKeys.includes('namespace') &&
            scriptKeys.includes('className') &&
            typeof script.assemblyName === 'string' &&
            script.assemblyName.length > 0 &&
            typeof script.namespace === 'string' &&
            typeof script.className === 'string' &&
            script.className.length > 0
        )
    })
}
