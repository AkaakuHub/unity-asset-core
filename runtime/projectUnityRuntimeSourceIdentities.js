export function projectUnityRuntimeSourceIdentities(sources, managers) {
    if (sources.length !== managers.length) {
        throw new Error('Unity runtime source and manager counts differ')
    }
    return sources.map((source, index) => {
        if (typeof source?.name !== 'string' || source.name.length === 0) {
            throw new TypeError(`Unity runtime source name is invalid: ${index}`)
        }
        const cab = managers[index]?.primaryAssetFile?.name
        if (typeof cab !== 'string' || cab.length === 0) {
            throw new Error(`Unity runtime source CAB is unavailable: ${source.name}`)
        }
        return { name: source.name, cab }
    })
}
