import { NamedObject } from './namedObject.js'
import { PPtr } from './pptr.js'
import { resolveExternalData } from '../utils.js'
//import JSZip from "jszip.js";

export class StreamedResource {
    static exposedAttributes = ['source', 'offset', 'size']

    constructor(reader) {
        this.source = reader.readAlignedString()
        this.offsetPosition = reader.tell()
        this.offset = Number(reader.readInt64())
        this.sizePosition = reader.tell()
        this.size = Number(reader.readInt64())
    }
}

export class VideoClip extends NamedObject {
    static exposedAttributes = [
        'originalPath',
        'proxyWidth',
        'proxyHeight',
        'width',
        'height',
        'frameRate',
        'frameCount',
        'format',
        'audioChannelCount',
        'audioSampleRate',
        'audioLanguage',
        'externalResources',
        'hasSplitAlpha',
    ]
    exportExtension = '.mp4' // assumed

    constructor(reader) {
        super(reader)
        this.originalPath = reader.readAlignedString()
        this.proxyWidth = reader.readUInt32()
        this.proxyHeight = reader.readUInt32()
        this.width = reader.readUInt32()
        this.height = reader.readUInt32()
        if (reader.versionGTE(2017, 2)) {
            this.pixelAspectRationNum = reader.readUInt32() // numerator
            this.pixelAspectRationDen = reader.readUInt32() // denominator
        }
        this.frameRate = reader.readFloat64()
        this.frameCount = reader.readUInt64()
        this.format = reader.readInt32()
        this.audioChannelCount = reader.readArrayT(reader.readUInt16.bind(reader), reader.readUInt32())
        reader.align(4)
        this.audioSampleRate = reader.readArrayT(reader.readUInt32.bind(reader), reader.readUInt32())
        this.audioLanguage = reader.readArrayT(reader.readAlignedString.bind(reader), reader.readUInt32())
        if (reader.version[0] >= 2020) {
            let numVideoShaders = reader.readInt32()
            this.videoShaders = new Array(numVideoShaders)
            for (let i = 0; i < numVideoShaders; i++) {
                this.videoShaders[i] = new PPtr(reader)
            }
        }
        this.externalResources = new StreamedResource(reader)
        this.hasSplitAlpha = reader.readBool()
        if (reader.version[0] >= 2020) {
            this.sRGB = reader.readBool()
        }
    }

    createExternalResourceSizeReplacement(size) {
        if (!Number.isSafeInteger(size) || size <= 0) {
            throw new RangeError('VideoClip external resource size is invalid')
        }
        const rawOffset = typeof this.objectHideFlags === 'undefined' ? 0 : 4
        const position = this.externalResources.sizePosition - rawOffset
        if (position < 0 || position + 8 > this._raw.byteLength) {
            throw new RangeError('VideoClip external resource size position is invalid')
        }
        const output = this._raw.slice()
        new DataView(output.buffer, output.byteOffset, output.byteLength).setBigInt64(
            position,
            BigInt(size),
            this.reader.endian === 'little',
        )
        return output
    }

    async loadData() {
        this.data = resolveExternalData(this, {
            offset: this.externalResources.offset,
            size: this.externalResources.size,
            path: this.externalResources.source,
        })
    }

    async getExport() {
        await this.loadData()
        return this.data
    }
}
