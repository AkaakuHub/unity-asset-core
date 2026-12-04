import { MonoScript } from '../../unityfs/classes/monoScript.js'
import { normalizeUnityRuntimeAssemblyName } from '../projectUnitySerializedComponent.js'

export function projectUnityRuntimeMonoScriptType(script) {
    if (script === null) return null
    if (!(script instanceof MonoScript) || typeof script.propertiesHash !== 'string') {
        throw new Error('Unity animation script definition is invalid')
    }
    return JSON.stringify([
        normalizeUnityRuntimeAssemblyName(script.assemblyName),
        script.namespace,
        script.className,
        script.propertiesHash,
    ])
}

export function projectUnityRuntimeAnimationScriptTypes(projected, assetFile) {
    const scriptTypes = new Map()
    const bindingType = (binding) => {
        const { fileId, pathId } = binding.script
        const key = `${fileId}:${pathId}`
        if (!scriptTypes.has(key)) {
            const script = assetFile.context.resolvePPtr(assetFile, fileId, BigInt(pathId))
            scriptTypes.set(key, projectUnityRuntimeMonoScriptType(script))
        }
        return { ...binding, scriptType: scriptTypes.get(key) }
    }
    return {
        ...projected,
        floatCurves: projected.floatCurves.map((curve) => curve.classId === 114 ? bindingType(curve) : curve),
        clipBindingConstant: {
            ...projected.clipBindingConstant,
            genericBindings: projected.clipBindingConstant.genericBindings.map(
                (binding) => binding.typeId === 114 ? bindingType(binding) : binding,
            ),
        },
    }
}
