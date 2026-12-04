import { projectUnityRuntimeSerializedComponent } from './projectUnitySerializedComponent.js'
import {
    unityRuntimeObjectClassName,
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

export function projectUnityRuntimeSerializedObject(object) {
    const assetFile = object.reader?.assetFile
    const info = assetFile?.getObjectByPathID(object.pathID)
    if (!info) {
        throw new Error(`Unity object info is absent: ${object.pathID}`)
    }
    const className = unityRuntimeObjectClassName(object)
    const script = className === 'MonoBehaviour' ? object.script.object : null
    return projectUnityRuntimeSerializedComponent(info.readTypeTreeObject(), {
        id: unityRuntimeObjectId(object),
        sourceName: unityRuntimeObjectSourceName(object),
        serializedFileName: assetFile.name,
        pathId: unityRuntimeObjectPathId(object),
        className,
        script: script
            ? {
                assemblyName: script.assemblyName,
                namespace: script.namespace,
                className: script.className,
            }
            : null,
    })
}
