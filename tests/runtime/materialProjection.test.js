import { expect, test } from 'bun:test'
import { projectUnityRuntimeMaterial } from '../../runtime/projectUnityRuntimeMaterial.js'

test('projects a built-in shader material without loading its external resource', () => {
    const material = {
        pathID: 1n,
        reader: { assetFile: {
            name: 'scene.assets',
            context: { options: { name: 'scene' } },
            externals: [{ path: 'Resources/unity_builtin_extra' }],
        } },
        shader: {
            fileID: 1,
            pathID: 10770n,
            get object() { throw new Error('External built-in shader is unavailable') },
        },
        savedProperties: { texEnvs: [], ints: [], floats: [], colors: [] },
    }
    const projected = projectUnityRuntimeMaterial(material, ({ shaderName }) => ({
        builtIn: shaderName === 'UI/Default',
    }))
    expect(projected).toMatchObject({ shaderName: 'UI/Default', builtIn: true })
})
