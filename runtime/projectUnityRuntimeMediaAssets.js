import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

export async function projectUnityRuntimeMediaAssets(managers, audioOnly) {
    return Promise.all(managers.flatMap((manager) =>
        manager.getObjectInfosByClass(audioOnly ? ['AudioClip'] : ['AudioClip', 'VideoClip']).map(async (info) => {
            const object = info.object
            const serializedFile = object.reader.assetFile
            const bundleNames = manager.getObjectInfosByClass('AssetBundle')
                .filter((bundle) => bundle.object.reader.assetFile === serializedFile)
                .map((bundle) => bundle.object.name)
            if (bundleNames.length !== 1 || typeof bundleNames[0] !== 'string' || bundleNames[0].length === 0) {
                throw new Error(`Unity media AssetBundle identity differs: ${serializedFile.name}`)
            }
            const rawBytes = info.className === 'AudioClip'
                ? object.createBinaryData()
                : manager.resolveResource(
                    object.externalResources.source,
                    object.externalResources.offset,
                    object.externalResources.size,
                )
            if (!rawBytes) throw new Error(`Unity media payload is unresolved: ${object.name}`)
            const bytes = rawBytes instanceof Uint8Array
                ? rawBytes.slice()
                : new Uint8Array(rawBytes).slice()
            const audioType = info.className === 'AudioClip' ? object.getAudioType(bytes) : null
            return {
                kind: info.className === 'AudioClip' ? 'audio-clip' : 'video-clip',
                id: unityRuntimeObjectId(object),
                sourceName: unityRuntimeObjectSourceName(object),
                serializedFileName: serializedFile.name,
                pathId: unityRuntimeObjectPathId(object),
                assetName: object.name,
                bundleLabel: bundleNames[0],
                mediaType: info.className === 'VideoClip'
                    ? 'video/mp4'
                    : audioType === 'mp3'
                        ? 'audio/mpeg'
                        : audioType === 'ogg'
                            ? 'audio/ogg'
                            : audioType === 'm4a'
                                ? 'audio/mp4'
                                : 'audio/wav',
                bytes,
            }
        }),
    ))
}
