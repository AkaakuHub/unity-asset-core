import { describe, expect, test } from 'bun:test'
import { projectUnityRuntimeRendererReflection } from '../../runtime/decodeUnityRuntimeScene.js'

describe('Unity runtime renderer reflection', () => {
    test('保存usageと未指定anchorを保持する', () => {
        expect(projectUnityRuntimeRendererReflection({
            reflectionProbeUsage: 1,
            probeAnchor: { fileID: 0, pathID: 0n },
        }, 'Renderer')).toEqual({
            reflectionProbeUsage: 1,
            probeAnchorNodeId: null,
        })
    })

    test('指定anchorはTransformのlogical IDへ解決する', () => {
        expect(projectUnityRuntimeRendererReflection({
            reflectionProbeUsage: 3,
            probeAnchor: {
                fileID: 0,
                pathID: 9n,
                object: {
                    reader: { classID: 4, assetFile: { name: 'CAB-stage' } },
                    pathID: 9n,
                },
            },
        }, 'Renderer')).toEqual({
            reflectionProbeUsage: 3,
            probeAnchorNodeId: 'CAB-stage:9',
        })
    })

    test('未知usageと不正anchorを拒否する', () => {
        expect(() => projectUnityRuntimeRendererReflection({
            reflectionProbeUsage: 4,
            probeAnchor: { fileID: 0, pathID: 0n },
        }, 'Renderer')).toThrow('usage')
        expect(() => projectUnityRuntimeRendererReflection({
            reflectionProbeUsage: 1,
            probeAnchor: { fileID: 1, pathID: 0n },
        }, 'Renderer')).toThrow('anchor')
    })
})
