import type { UnityRuntimeTexture } from '../index.js'

export function encodeUnityRuntimeTexturePng(
    texture: Extract<UnityRuntimeTexture, Readonly<{ dimension: '2d' }>>,
): Promise<Uint8Array<ArrayBuffer>>
