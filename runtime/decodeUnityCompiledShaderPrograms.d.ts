export type UnityCompiledShaderSource = Readonly<{
    platforms: readonly string[]
    compressedLengths: readonly (readonly number[])[]
    offsets: readonly (readonly number[])[]
    decompressedLengths: readonly (readonly number[])[]
    compressedBlob: Uint8Array
    reader: Readonly<{ version: readonly number[] }>
}>

export function decodeUnityCompiledShaderPrograms(
    shader: UnityCompiledShaderSource,
    shaderPlatform: string,
    selectedProgramIndices?: ReadonlySet<number>,
): readonly Readonly<{
    programIndex: number
    programType: string | undefined
    keywords: readonly string[]
    code: string
}>[]

type UnitySubShaderQueueSource = Readonly<{
    tags: Readonly<{ tags: readonly Readonly<{ key: string; value: string }>[] }>
    passes: readonly Readonly<{ state: Readonly<{ name: string }> }>[]
}>

export function resolveUnityRuntimeSubShaderQueue(
    subShaders: readonly UnitySubShaderQueueSource[],
): 2000 | 2450 | 3000

export function projectUnityRuntimeForwardShaderQueue(
    shader: Readonly<{ parsedForm: Readonly<{ subShaders: readonly UnitySubShaderQueueSource[] }> }>,
): 2000 | 2450 | 3000
