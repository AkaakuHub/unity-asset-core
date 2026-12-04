import { expect, test } from 'bun:test'
import { projectUnityRuntimeResources } from '../../index.js'

test('MaterialとTextureを同じ共通resource graphへ投影する', async () => {
    const assetFile = {
        name: 'CAB-resource',
        externals: [],
        context: { options: { name: 'resource.bundle' } },
    }
    const texture = {
        pathID: 12n,
        name: 'MainTexture',
        width: 1,
        height: 1,
        mipCount: 1,
        textureFormat: 'RGBA32',
        colorSpace: 1,
        streamingMipmaps: false,
        textureSettings: {
            filterMode: 1,
            anisotropicFiltering: 1,
            mipBias: 0,
            wrapU: 0,
            wrapV: 0,
            wrapW: 0,
        },
        reader: { classID: 28, assetFile },
        decodeRgba: async () => new Uint8Array([10, 20, 30, 255]),
        decodeMipmaps: async () => [{ width: 1, height: 1, rgba: new Uint8Array([10, 20, 30, 255]) }],
    }
    const material = {
        pathID: 13n,
        name: 'MainMaterial',
        shader: { fileID: 0, pathID: 0n, object: null },
        shaderKeywords: '',
        validKeywords: [],
        invalidKeywords: [],
        customRenderQueue: -1,
        lightmapFlags: 4,
        enableInstancingVariants: false,
        doubleSidedGI: false,
        savedProperties: {
            texEnvs: [
                {
                    key: '_MainTex',
                    value: {
                        texture: { fileID: 0, pathID: 12n, object: texture },
                        scale: { x: 1, y: 1 },
                        offset: { x: 0, y: 0 },
                    },
                },
				{
					key: '_MovieTex',
					value: {
						texture: {
							fileID: 0,
							pathID: 14n,
							object: {
								pathID: 14n,
								reader: { classID: 84, assetFile },
							},
						},
						scale: { x: 1, y: 1 },
						offset: { x: 0, y: 0 },
					},
				},
            ],
            ints: [],
            floats: [],
            colors: [],
        },
        reader: { classID: 21, assetFile },
    }
    const assetBundle = {
        pathID: 1n,
        name: 'resource_bundle',
        container: [
            {
                key: 'assets/main.mat',
                value: {
                    preloadIndex: 0,
                    preloadSize: 1,
                    asset: { fileID: 0, pathID: 13n, object: material },
                },
            },
        ],
        preloadTable: [{ fileID: 0, pathID: 12n, object: texture }],
        reader: { classID: 142, assetFile },
    }
    const manager = {
        assetFiles: [assetFile],
        primaryAssetFile: assetFile,
        getMetadata: () => ({ targetPlatform: 'Android' }),
        getObjectInfosByClass(classNames) {
            const names = Array.isArray(classNames) ? classNames : [classNames]
            return [
                names.includes('AssetBundle') ? { object: assetBundle } : null,
                names.includes('Material') ? { object: material } : null,
                names.includes('Texture2D') ? { object: texture } : null,
            ].filter(Boolean)
        },
    }
    const projected = await projectUnityRuntimeResources(
        [{ name: 'resource.bundle', bytes: new Uint8Array([1]) }],
        [manager],
        { resolveExternalAssetFile: () => null },
    )

    expect(projected.materials[0].textureProperties[0]).toEqual({
        name: '_MainTex',
        textureId: 'CAB-resource:12',
        scale: [1, 1],
        offset: [0, 0],
    })
	expect(projected.materials[0].textureProperties[1]).toEqual({
		name: '_MovieTex',
		textureId: null,
		renderTextureId: 'CAB-resource:14',
		scale: [1, 1],
		offset: [0, 0],
	})
    expect(projected.materials[0].serializedFileName).toBe('CAB-resource')
    expect(projected.sources[0]).toEqual({
        name: 'resource.bundle',
        cab: 'CAB-resource',
        targetPlatform: 'Android',
    })
    expect(projected.assetBundles[0].entries[0]).toEqual({
        name: 'assets/main.mat',
        assetId: 'CAB-resource:13',
        preloads: [{ fileId: 0, pathId: '12', objectId: 'CAB-resource:12' }],
    })
    expect(projected.assetBundles[0].preloads).toEqual([
        { fileId: 0, pathId: '12', objectId: 'CAB-resource:12' },
    ])
    expect(projected.textures[0]).toMatchObject({
        id: 'CAB-resource:12',
        name: 'MainTexture',
        textureFormatId: 4,
        rgba: new Uint8Array([10, 20, 30, 255]),
    })
})
