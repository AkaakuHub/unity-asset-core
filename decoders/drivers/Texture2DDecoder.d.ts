export type TextureDecodeOptions = Readonly<{ version?: readonly number[] }>

export function decodeTexture2D(
    data: Uint8Array, width: number, height: number, textureFormat: string,
    options?: TextureDecodeOptions,
): Promise<Uint8Array<ArrayBuffer>>

export function decodeTexture2DMipmaps(
    data: Uint8Array, width: number, height: number, textureFormat: string,
    mipCount: number, options?: TextureDecodeOptions,
): Promise<Array<{ width: number; height: number; rgba: Uint8Array<ArrayBuffer> }>>
