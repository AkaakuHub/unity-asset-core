import { expect, test } from 'bun:test'
import {
    projectUnityRuntimeCamera,
    projectUnityRuntimeLight,
    projectUnityRuntimeRenderSettings,
    selectUnityRuntimeRenderSettings,
} from '../../runtime/projectUnitySceneEnvironment.js'
import { projectUnityRuntimeWorldTransforms } from '../../runtime/projectUnityRuntimeWorldTransforms.js'

const component = {
    id: 'CAB-stage:20',
    sourceName: 'example-scene',
    path: 'Stage/Camera',
    componentSlotIndex: 1,
    nodeId: 'CAB-stage:10',
}

test('Camera TypeTreeを共通runtime cameraへ投影する', () => {
    expect(projectUnityRuntimeCamera({
        m_Enabled: 1,
        m_BackGroundColor: { r: 0.2, g: 0.3, b: 0.4, a: 0 },
        'near clip plane': 0.3,
        'far clip plane': 1000,
        m_ClearFlags: 2,
        m_CullingMask: { m_Bits: 2097152 },
        m_HDR: true,
        'field of view': 60,
        orthographic: 0,
        'orthographic size': 5,
    }, component)).toEqual({
        ...component,
        enabled: true,
        backgroundColor: [0.2, 0.3, 0.4, 0],
        nearClipPlane: 0.3,
        farClipPlane: 1000,
        clearFlags: 2,
        cullingMask: 2097152,
        hdr: true,
        fieldOfViewDegrees: 60,
        orthographic: false,
        orthographicSize: 5,
    })
})

test('Directional Light TypeTreeを共通runtime lightへ投影する', () => {
    expect(projectUnityRuntimeLight({
        m_Type: 1,
        m_Enabled: 1,
        m_Color: { r: 0.8, g: 0.7, b: 0.6, a: 1 },
        m_Intensity: 1.5,
        m_Shadows: { m_Type: 2, m_Strength: 0.75 },
        m_CullingMask: { m_Bits: -1 },
    }, component)).toEqual({
        ...component,
        type: 'directional',
        enabled: true,
        color: [0.8, 0.7, 0.6, 1],
        intensity: 1.5,
        shadows: { type: 2, strength: 0.75 },
        cullingMask: 0xffff_ffff,
    })
})

test('RenderSettings TypeTreeを共通runtime環境設定へ投影する', () => {
    const ambientProbe = Object.fromEntries(
        Array.from({ length: 27 }, (_, index) => [`sh[${String(index).padStart(2, ' ')}]`, index + 1]),
    )
    expect(projectUnityRuntimeRenderSettings({
        m_Fog: 1,
        m_FogColor: { r: 1, g: 2, b: 3, a: 4 },
        m_FogMode: 2,
        m_FogDensity: 0.01,
        m_LinearFogStart: 10,
        m_LinearFogEnd: 100,
        m_AmbientSkyColor: { r: 5, g: 6, b: 7, a: 8 },
        m_AmbientEquatorColor: { r: 9, g: 10, b: 11, a: 12 },
        m_AmbientGroundColor: { r: 13, g: 14, b: 15, a: 16 },
        m_AmbientIntensity: 0.5,
        m_AmbientMode: 3,
        m_AmbientProbe: ambientProbe,
        m_ReflectionIntensity: 0.75,
        m_ReflectionBounces: 2,
        m_DefaultReflectionMode: 0,
        m_GeneratedSkyboxReflection: { m_FileID: 0, m_PathID: 395 },
        m_SkyboxMaterial: { m_FileID: 0, m_PathID: 101 },
        m_Sun: { m_FileID: 0, m_PathID: 102 },
        m_CustomReflection: { m_FileID: 0, m_PathID: 103 },
    })).toMatchObject({
        fog: true,
        fogColor: [1, 2, 3, 4],
        ambientProbeIrradiance: [
            [1, 10, 19],
            [2, 11, 20],
            [3, 12, 21],
            [4, 13, 22],
            [5, 14, 23],
            [6, 15, 24],
            [7, 16, 25],
            [8, 17, 26],
            [9, 18, 27],
        ],
        skyboxPathId: '101',
        sunPathId: '102',
        customReflectionPathId: '103',
        defaultReflectionMode: 0,
        generatedSkyboxReflectionPathId: '395',
    })
})

test('node階層のlocal transformをworld transformへ一度だけ合成する', () => {
    const node = (id, parentId, position, rotation, scale) => ({
        id,
        parentId,
        position,
        rotation,
        scale,
    })
    const transforms = projectUnityRuntimeWorldTransforms([
        node('root', null, [10, 0, 0], [0, 0, Math.SQRT1_2, Math.SQRT1_2], [2, 3, 4]),
        node('child', 'root', [1, 2, 3], [0, 0, 0, 1], [5, 6, 7]),
    ])

    const child = transforms.get('child')
    expect(child?.position[0]).toBeCloseTo(4)
    expect(child?.position[1]).toBeCloseTo(2)
    expect(child?.position[2]).toBeCloseTo(12)
    expect(child?.rotation).toEqual([0, 0, Math.SQRT1_2, Math.SQRT1_2])
    expect(child?.scale).toEqual([10, 18, 28])
})

test('未定義の反射modeを生成済みskyboxへ置き換えない', () => {
    expect(() => projectUnityRuntimeRenderSettings({
        m_AmbientProbe: {},
        m_DefaultReflectionMode: 2,
    })).toThrow('default reflection mode is unsupported: 2')
})

test('rootと同じSerializedFileのRenderSettingsだけを選択する', () => {
    const rootAssetFile = {}
    const rootSettings = { assetFile: rootAssetFile }
    const otherSettings = { assetFile: {} }

    expect(
        selectUnityRuntimeRenderSettings([otherSettings, rootSettings], rootAssetFile),
    ).toBe(rootSettings)
})
