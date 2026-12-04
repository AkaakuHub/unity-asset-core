import { expect, test } from 'bun:test'
import { isUnityRuntimeTmpMeshRenderer } from '../../runtime/isUnityRuntimeTmpMeshRenderer.js'

test('recognizes a TextMeshPro generated MeshRenderer without MeshFilter', () => {
    const meshRenderer = { pathID: 2n }
    const gameObject = {
        components: [
            { object: meshRenderer },
            {
                object: {
                    script: {
                        object: { namespace: 'TMPro', className: 'TextMeshPro' },
                    },
                },
            },
        ],
    }

    expect(isUnityRuntimeTmpMeshRenderer(gameObject, meshRenderer, null)).toBe(true)
    expect(isUnityRuntimeTmpMeshRenderer(gameObject, meshRenderer, {})).toBe(false)
})

test('does not accept an incomplete ordinary static MeshRenderer', () => {
    const meshRenderer = { pathID: 2n }
    const gameObject = {
        components: [{ object: meshRenderer }],
    }

    expect(isUnityRuntimeTmpMeshRenderer(gameObject, meshRenderer, null)).toBe(false)
})
