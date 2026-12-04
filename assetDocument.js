function normalizeAssetName(path) {
    const normalizedPath = path.replaceAll('\\', '/').toLowerCase()
    return normalizedPath.slice(normalizedPath.lastIndexOf('/') + 1)
}

export class AssetDocument {
    constructor() {
        this.managers = new Set()
        this.assetFilesByName = new Map()
    }

    addManager(manager) {
        if (manager.document && manager.document !== this) {
            throw new Error('AssetManager already belongs to another AssetDocument')
        }
        manager.document = this
        this.managers.add(manager)
        for (const assetFile of manager.assetFiles) {
            this.registerAssetFile(assetFile)
        }
    }

    registerAssetFile(assetFile) {
        if (!assetFile.name) {
            return
        }
        this.assetFilesByName.set(normalizeAssetName(assetFile.name), assetFile)
    }

    resolveExternalAssetFile(path) {
        return this.assetFilesByName.get(normalizeAssetName(path)) ?? null
    }

    removeManager(manager) {
        if (!this.managers.delete(manager)) {
            return
        }
        for (const [name, assetFile] of this.assetFilesByName) {
            if (assetFile.context === manager) {
                this.assetFilesByName.delete(name)
            }
        }
        manager.document = null
    }

    dispose() {
        for (const manager of [...this.managers]) {
            manager.dispose()
        }
    }
}
