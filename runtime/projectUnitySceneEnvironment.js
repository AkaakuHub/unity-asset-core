import {
    boolean,
    color4,
    finiteNumber,
    integer,
    requiredRecord,
} from './unityRuntimeTypeTreeValues.js'

const LIGHT_TYPES = ['spot', 'directional', 'point', 'area', 'rectangle', 'disc']

function pathId(value, label) {
    const pointer = requiredRecord(value, label)
    const path = String(pointer.m_PathID)
    if (!/^-?(?:0|[1-9]\d*)$/u.test(path)) {
        throw new Error(`Unity ${label} PathID is invalid`)
    }
    return path
}

export function projectUnityRuntimeCamera(fields, component) {
    const fieldOfViewDegrees = finiteNumber(fields['field of view'], 'Camera field of view')
    const orthographicSize = finiteNumber(fields['orthographic size'], 'Camera orthographic size')
    const nearClipPlane = finiteNumber(fields['near clip plane'], 'Camera near clip plane')
    const farClipPlane = finiteNumber(fields['far clip plane'], 'Camera far clip plane')
    const cullingMask = requiredRecord(fields.m_CullingMask, 'Camera culling mask')
    if (fieldOfViewDegrees <= 0 || fieldOfViewDegrees >= 180) {
        throw new Error('Unity Camera field of view is outside its valid range')
    }
    if (orthographicSize <= 0) {
        throw new Error('Unity Camera orthographic size is outside its valid range')
    }
    return {
        ...component,
        enabled: boolean(fields.m_Enabled, 'Camera enabled'),
        backgroundColor: color4(fields.m_BackGroundColor, 'Camera background color'),
        nearClipPlane,
        farClipPlane,
        clearFlags: integer(fields.m_ClearFlags, 'Camera clear flags'),
        cullingMask: integer(cullingMask.m_Bits, 'Camera culling mask bits') >>> 0,
        hdr: boolean(fields.m_HDR, 'Camera HDR'),
        fieldOfViewDegrees,
        orthographic: boolean(fields.orthographic, 'Camera orthographic'),
        orthographicSize,
    }
}

export function projectUnityRuntimeLight(fields, component) {
    const type = LIGHT_TYPES[integer(fields.m_Type, 'Light type')]
    if (!type) {
        throw new Error(`Unity Light type is unsupported: ${fields.m_Type}`)
    }
    const shadows = requiredRecord(fields.m_Shadows, 'Light shadows')
    const cullingMask = requiredRecord(fields.m_CullingMask, 'Light culling mask')
    const color = color4(fields.m_Color, 'Light color')
    const maskBits = integer(cullingMask.m_Bits, 'Light culling mask bits')
    return {
        ...component,
        type,
        enabled: boolean(fields.m_Enabled, 'Light enabled'),
        color,
        intensity: finiteNumber(fields.m_Intensity, 'Light intensity'),
        shadows: {
            type: integer(shadows.m_Type, 'Light shadow type'),
            strength: finiteNumber(shadows.m_Strength, 'Light shadow strength'),
        },
        cullingMask: maskBits >>> 0,
    }
}

export function projectUnityRuntimeRenderSettings(fields) {
    const ambientProbe = requiredRecord(fields.m_AmbientProbe, 'RenderSettings ambient probe')
    const defaultReflectionMode = integer(fields.m_DefaultReflectionMode, 'RenderSettings default reflection mode')
    if (defaultReflectionMode !== 0 && defaultReflectionMode !== 1) {
        throw new Error(`Unity RenderSettings default reflection mode is unsupported: ${defaultReflectionMode}`)
    }
    return {
        fog: boolean(fields.m_Fog, 'RenderSettings fog'),
        fogColor: color4(fields.m_FogColor, 'RenderSettings fog color'),
        fogMode: integer(fields.m_FogMode, 'RenderSettings fog mode'),
        fogDensity: finiteNumber(fields.m_FogDensity, 'RenderSettings fog density'),
        linearFogStart: finiteNumber(fields.m_LinearFogStart, 'RenderSettings linear fog start'),
        linearFogEnd: finiteNumber(fields.m_LinearFogEnd, 'RenderSettings linear fog end'),
        ambientSkyColor: color4(fields.m_AmbientSkyColor, 'RenderSettings ambient sky color'),
        ambientEquatorColor: color4(fields.m_AmbientEquatorColor, 'RenderSettings ambient equator color'),
        ambientGroundColor: color4(fields.m_AmbientGroundColor, 'RenderSettings ambient ground color'),
        ambientIntensity: finiteNumber(fields.m_AmbientIntensity, 'RenderSettings ambient intensity'),
        ambientMode: integer(fields.m_AmbientMode, 'RenderSettings ambient mode'),
        ambientProbeIrradiance: Array.from({ length: 9 }, (_, index) => [
            finiteNumber(ambientProbe[`sh[${String(index).padStart(2, ' ')}]`], `RenderSettings ambient probe ${index}`),
            finiteNumber(ambientProbe[`sh[${String(index + 9).padStart(2, ' ')}]`], `RenderSettings ambient probe ${index + 9}`),
            finiteNumber(ambientProbe[`sh[${String(index + 18).padStart(2, ' ')}]`], `RenderSettings ambient probe ${index + 18}`),
        ]),
        reflectionIntensity: finiteNumber(fields.m_ReflectionIntensity, 'RenderSettings reflection intensity'),
        reflectionBounces: integer(fields.m_ReflectionBounces, 'RenderSettings reflection bounces'),
        defaultReflectionMode,
        generatedSkyboxReflectionPathId: pathId(fields.m_GeneratedSkyboxReflection, 'RenderSettings generated skybox reflection'),
        skyboxPathId: pathId(fields.m_SkyboxMaterial, 'RenderSettings skybox'),
        sunPathId: pathId(fields.m_Sun, 'RenderSettings sun'),
        customReflectionPathId: pathId(fields.m_CustomReflection, 'RenderSettings custom reflection'),
    }
}

export function selectUnityRuntimeRenderSettings(settings, assetFile) {
    const matches = settings.filter((info) => info.assetFile === assetFile)
    if (matches.length === 0) return null
    if (matches.length !== 1) {
        throw new Error(`Unity RenderSettings must resolve exactly once: ${matches.length}`)
    }
    return matches[0]
}
