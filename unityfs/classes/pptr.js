export class PPtr {
    constructor(reader) {
        this.fileID = reader.readInt32()
        this.pathID = reader.fileVersion < 14 ? BigInt(reader.readInt32()) : reader.readInt64()
        this.assetFile = reader.assetFile
        this._object = null
        this._resolved = false
        this.info = null
    }

    get object() {
        this.resolve()
        return this._object
    }

    resolve() {
        if (this._resolved) return
        const manager = this.assetFile?.context
        if (!manager) {
            throw new Error('PPtr source asset is not registered with an AssetManager')
        }
        this._object = manager.resolvePPtr(this.assetFile, this.fileID, this.pathID)
        this._resolved = true
    }
}
