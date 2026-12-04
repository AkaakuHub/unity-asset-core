export function isUnityRuntimeTmpMeshRenderer(gameObject, meshRenderer, meshFilter) {
    if (!meshRenderer || meshFilter) return false
    return gameObject.components.some(({ object }) => {
        const script = object?.script?.object
        return script?.namespace === 'TMPro' && script.className === 'TextMeshPro'
    })
}
