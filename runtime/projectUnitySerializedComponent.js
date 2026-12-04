function serializedValue(value, label) {
    if (
        value === null ||
        typeof value === 'boolean' ||
        typeof value === 'string' ||
        value instanceof Uint8Array
    ) {
        return value
    }
    if (typeof value === 'number') {
        if (Number.isNaN(value)) throw new Error(`Unity ${label} is NaN`)
        return Object.is(value, -0) ? 0 : value
    }
    if (typeof value === 'bigint') {
        return value >= BigInt(Number.MIN_SAFE_INTEGER) && value <= BigInt(Number.MAX_SAFE_INTEGER)
            ? Number(value)
            : String(value)
    }
    if (Array.isArray(value)) {
        return value.map((entry, index) => serializedValue(entry, `${label}[${index}]`))
    }
    if (typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, entry]) => [key, serializedValue(entry, `${label}.${key}`)]),
        )
    }
    throw new Error(`Unity ${label} is not serializable`)
}

export function projectUnityRuntimeSerializedComponent(fields, component) {
    return {
        ...component,
        script: component.script === null
            ? null
            : {
                  ...component.script,
                  assemblyName: normalizeUnityRuntimeAssemblyName(component.script.assemblyName),
              },
        fields: serializedValue(fields, `${component.className} fields`),
    }
}

export function normalizeUnityRuntimeAssemblyName(assemblyName) {
    return assemblyName.endsWith('.dll') ? assemblyName.slice(0, -4) : assemblyName
}
