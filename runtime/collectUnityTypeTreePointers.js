function collectPointerValues(value, tree, pointerType, path, pointers) {
    if (tree.type === pointerType) {
        pointers.push({ value, path })
        return
    }
    if (tree.type === 'Array') {
        if (!Array.isArray(value)) return
        const elementTree = tree.children?.[1]
        if (!elementTree) return
        value.forEach((element, index) =>
            collectPointerValues(element, elementTree, pointerType, `${path}[${index}]`, pointers),
        )
        return
    }
    if (tree.children?.length === 1 && tree.children[0].type === 'Array') {
        collectPointerValues(value, tree.children[0], pointerType, path, pointers)
        return
    }
    if (!value || typeof value !== 'object' || value instanceof Uint8Array) return
    if (tree.type === 'pair' && Array.isArray(value)) {
        tree.children.forEach((child, index) =>
            collectPointerValues(value[index], child, pointerType, `${path}[${index}]`, pointers),
        )
        return
    }
    for (const child of tree.children ?? []) {
        collectPointerValues(value[child.name], child, pointerType, `${path}.${child.name}`, pointers)
    }
}

export function collectUnityTypeTreePointers(value, tree, pointerType) {
    if (typeof pointerType !== 'string' || !pointerType.startsWith('PPtr<')) {
        throw new TypeError('Unity TypeTree pointer type is invalid')
    }
    const pointers = []
    collectPointerValues(value, tree, pointerType, tree.name || tree.type, pointers)
    return pointers
}
