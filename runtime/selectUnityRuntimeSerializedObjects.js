export function selectUnityRuntimeSerializedObjects(objects, components) {
    const componentIds = new Set(components.map(({ id }) => id))
    return objects.filter(({ id }) => !componentIds.has(id))
}
