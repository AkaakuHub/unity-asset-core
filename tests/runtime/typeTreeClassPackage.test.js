import { expect, test } from 'bun:test'
import { installUnityClassPackageTypeTrees } from '../../unityfs/typeTree/classPackage.js'

test('stripped Unity 2022 classへversion一致のrelease TypeTreeを供給する', async () => {
    const references = new Map([
        [20, {}],
        [104, {}],
        [108, {}],
        [198, {}],
        [199, {}],
        [210, {}],
        [212, {}],
        [223, {}],
        [224, {}],
        [225, {}],
        [331, {}],
    ])
    const manager = {
        assetFiles: [{
            enableTypeTrees: false,
            unityVersion: '2022.3.21f1',
            version: 22,
            getClass: (classId) => references.get(classId) ?? null,
        }],
    }

    await installUnityClassPackageTypeTrees([manager], [...references.keys()])

    expect(references.get(20).externalTree.type).toBe('Camera')
    expect(references.get(104).externalTree.type).toBe('RenderSettings')
    expect(references.get(104).externalTree.children.map(({ name }) => name)).toContain('m_AmbientProbe')
    expect(references.get(108).externalTree.type).toBe('Light')
    expect(references.get(198).externalTree.type).toBe('ParticleSystem')
    expect(references.get(198).externalTree.children.map(({ name }) => name)).toContain('InitialModule')
    expect(references.get(199).externalTree.type).toBe('ParticleSystemRenderer')
    expect(references.get(210).externalTree.type).toBe('SortingGroup')
    expect(references.get(212).externalTree.type).toBe('SpriteRenderer')
    expect(references.get(223).externalTree.type).toBe('Canvas')
    expect(references.get(224).externalTree.type).toBe('RectTransform')
    expect(references.get(225).externalTree.type).toBe('CanvasGroup')
    expect(references.get(331).externalTree.type).toBe('SpriteMask')
})
