const queuesByTag = new Map([
    ['Geometry', 2000],
    ['AlphaTest', 2450],
    ['Transparent', 3000],
])

const shaderQueues = new WeakMap()

export function projectUnityRuntimeForwardShaderQueue(shader) {
    const cached = shaderQueues.get(shader)
    if (cached !== undefined) return cached
    const subShaders = shader.parsedForm.subShaders.filter((subShader) =>
        subShader.passes.some((pass) => pass.state.name === 'Universal Forward'))
    const queue = resolveUnityRuntimeSubShaderQueue(subShaders)
    shaderQueues.set(shader, queue)
    return queue
}

export function resolveUnityRuntimeSubShaderQueue(subShaders) {
    const queues = new Set(subShaders.map((subShader) => {
        const tag = subShader.tags.tags.find(({ key }) => key.toUpperCase() === 'QUEUE')
        const queue = queuesByTag.get(tag?.value ?? 'Geometry')
        if (queue === undefined) throw new Error(`Unsupported saved shader queue: ${tag.value}`)
        return queue
    }))
    if (queues.size !== 1) throw new Error('Saved Forward shader queue is absent or differs across subshaders')
    return [...queues][0]
}
