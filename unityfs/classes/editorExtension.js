import { UnityObject } from './object.js'
import { PPtr } from './pptr.js'

export class EditorExtension extends UnityObject {
    constructor(reader) {
        super(reader)
        if (reader.platform === 'No Target') {
            this.prefabParentObject = new PPtr(reader)
            this.prefabInternal = new PPtr(reader)
            if (reader.versionGTE(2018, 3)) {
                this.prefabAsset = new PPtr(reader)
            }
        }
    }
}
