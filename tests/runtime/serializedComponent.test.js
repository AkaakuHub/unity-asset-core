import { expect, test } from 'bun:test'
import { projectUnityRuntimeSerializedComponent } from '../../runtime/projectUnitySerializedComponent.js'

test('Unity component TypeTreeをbinaryのまま共通runtimeへ投影する', () => {
    const bytes = new Uint8Array([1, 2, 3])
    const component = projectUnityRuntimeSerializedComponent(
        {
            m_Enabled: 1,
            m_Target: { m_FileID: 0, m_PathID: 9_007_199_254_740_992n },
            m_Values: [0.5, bytes],
        },
        {
            id: 'CAB-stage:20',
            sourceName: 'example-scene',
            serializedFileName: 'CAB-stage',
            pathId: '20',
            path: 'Stage/Director',
            componentSlotIndex: 1,
            nodeId: 'CAB-stage:10',
            className: 'MonoBehaviour',
            script: {
                assemblyName: 'Core.dll',
                namespace: 'Example',
                className: 'DirectionalLightChanger',
            },
        },
    )

    expect(component.fields).toEqual({
        m_Enabled: 1,
        m_Target: { m_FileID: 0, m_PathID: '9007199254740992' },
        m_Values: [0.5, bytes],
    })
    expect(component.fields.m_Values[1]).toBe(bytes)
    expect(component.script.assemblyName).toBe('Core')
})

test('Unity Timelineの無限大extrapolation時刻を数値のまま保持する', () => {
    const component = projectUnityRuntimeSerializedComponent(
        {
            m_Clips: [
                {
                    m_PreExtrapolationTime: Number.NEGATIVE_INFINITY,
                    m_PostExtrapolationTime: Number.POSITIVE_INFINITY,
                },
            ],
        },
        {
            id: 'CAB-timeline:20',
            sourceName: 'example-timeline',
            serializedFileName: 'CAB-timeline',
            pathId: '20',
            path: 'Timeline/Director',
            componentSlotIndex: 1,
            nodeId: 'CAB-timeline:10',
            className: 'MonoBehaviour',
            script: null,
        },
    )

    expect(component.fields).toEqual({
        m_Clips: [
            {
                m_PreExtrapolationTime: Number.NEGATIVE_INFINITY,
                m_PostExtrapolationTime: Number.POSITIVE_INFINITY,
            },
        ],
    })
})

test('Unity component TypeTreeのNaNは拒否する', () => {
    expect(() =>
        projectUnityRuntimeSerializedComponent(
            { m_Value: Number.NaN },
            {
                id: 'CAB-stage:20',
                sourceName: 'example-scene',
                serializedFileName: 'CAB-stage',
                pathId: '20',
                path: 'Stage/Director',
                componentSlotIndex: 1,
                nodeId: 'CAB-stage:10',
                className: 'MonoBehaviour',
                script: null,
            },
        ),
    ).toThrow('Unity MonoBehaviour fields.m_Value is NaN')
})
