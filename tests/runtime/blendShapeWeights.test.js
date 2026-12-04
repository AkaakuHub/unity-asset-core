import { expect, test } from 'bun:test'
import { projectUnityRuntimeBlendShapeWeights } from '../../runtime/projectUnityRuntimeBlendShapeWeights.js'

test('serialized末尾で省略されたBlendShape weightをMesh channel数まで0で復元する', () => {
    const weights = projectUnityRuntimeBlendShapeWeights(
        { blendShapeWeights: new Float32Array([25]) },
        { shapes: { channels: [{}, {}, {}] } },
    )

    expect([...weights]).toEqual([25, 0, 0])
})

test('Mesh channel数を超えるBlendShape weightを拒否する', () => {
    expect(() =>
        projectUnityRuntimeBlendShapeWeights(
            { blendShapeWeights: new Float32Array([0, 0]) },
            { shapes: { channels: [{}] } },
        ),
    ).toThrow('Unity renderer blend shape weight count exceeds Mesh: 2/1')
})
