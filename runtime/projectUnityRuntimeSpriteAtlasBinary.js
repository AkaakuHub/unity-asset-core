const utf8 = new TextDecoder('utf-8', { fatal: true })

export function projectUnityRuntimeSpriteAtlasBinary(fields, texturePointerOffset) {
    if (!(fields instanceof Uint8Array) || fields.byteLength < 32) {
        throw new Error('Unity TMP SpriteAsset serialized fields are invalid')
    }
    if (!Number.isSafeInteger(texturePointerOffset) || texturePointerOffset < 0) {
        throw new Error('Unity TMP SpriteAsset texture pointer offset is invalid')
    }
    const view = new DataView(fields.buffer, fields.byteOffset, fields.byteLength)
    const [name, nameEnd] = alignedString(fields, view, 28, 'SpriteAsset name')
    let cursor = nameEnd + 20
    ;[, cursor] = alignedString(fields, view, cursor, 'SpriteAsset face family name', true)
    cursor = uint32(view, cursor, 'SpriteAsset face style name hash')[1]
    ;[, cursor] = alignedString(fields, view, cursor, 'SpriteAsset face style name', true)
    ;[, cursor] = alignedString(fields, view, cursor, 'SpriteAsset face reference name', true)
    const [pointSize, pointSizeEnd] = uint32(view, cursor, 'SpriteAsset face point size')
    const [scale, scaleEnd] = float32(view, pointSizeEnd, 'SpriteAsset face scale')
    cursor = uint32(view, scaleEnd, 'SpriteAsset face units per em')[1]
    cursor = float32(view, cursor, 'SpriteAsset face line height')[1]
    const [ascentLine] = float32(view, cursor, 'SpriteAsset face ascent line')

    cursor = texturePointerOffset + 12
    const [characterCount, characterStart] = uint32(
        view,
        cursor,
        'SpriteAsset character count',
    )
    cursor = characterStart
    const charactersByGlyphIndex = new Map()
    for (let index = 0; index < characterCount; index += 1) {
        const [elementType, elementTypeEnd] = uint32(
            view,
            cursor,
            'SpriteAsset character type',
        )
        if (elementType !== 2) throw new Error('Unity TMP SpriteAsset character type is invalid')
        const [unicode, unicodeEnd] = uint32(view, elementTypeEnd, 'SpriteAsset unicode')
        const [glyphIndex, glyphIndexEnd] = uint32(
            view,
            unicodeEnd,
            'SpriteAsset glyph index',
        )
        const [characterScale, characterScaleEnd] = float32(
            view,
            glyphIndexEnd,
            'SpriteAsset character scale',
        )
        const [characterName, characterNameEnd] = alignedString(
            fields,
            view,
            characterScaleEnd,
            'SpriteAsset character name',
        )
        cursor = uint32(view, characterNameEnd, 'SpriteAsset character hash')[1]
        if (charactersByGlyphIndex.has(glyphIndex)) {
            throw new Error(`Unity TMP SpriteAsset glyph character is ambiguous: ${glyphIndex}`)
        }
        charactersByGlyphIndex.set(glyphIndex, {
            name: characterName,
            unicode,
            characterScale,
        })
    }
    const [glyphCount, glyphStart] = uint32(view, cursor, 'SpriteAsset glyph count')
    cursor = glyphStart
    if (glyphCount === 0 || glyphCount !== characterCount) {
        throw new Error('Unity TMP SpriteAsset character and glyph counts differ')
    }
    const glyphs = []
    for (let glyphNumber = 0; glyphNumber < glyphCount; glyphNumber += 1) {
        const [index, indexEnd] = uint32(view, cursor, 'SpriteAsset glyph index')
        cursor = indexEnd
        const metrics = []
        for (let metric = 0; metric < 5; metric += 1) {
            const [value, next] = float32(view, cursor, 'SpriteAsset glyph metric')
            metrics.push(value)
            cursor = next
        }
        const rect = []
        for (let component = 0; component < 4; component += 1) {
            const [value, next] = uint32(view, cursor, 'SpriteAsset glyph rect')
            rect.push(value)
            cursor = next
        }
        const [glyphScale, glyphScaleEnd] = float32(
            view,
            cursor,
            'SpriteAsset glyph scale',
        )
        cursor = glyphScaleEnd + 20
        if (cursor > fields.byteLength) throw new Error('Unity TMP SpriteAsset glyph is truncated')
        const character = charactersByGlyphIndex.get(index)
        if (character === undefined) {
            throw new Error(`Unity TMP SpriteAsset glyph character is absent: ${index}`)
        }
        glyphs.push({
            index,
            ...character,
            metrics: {
                width: requirePositive(metrics[0], 'SpriteAsset glyph width'),
                height: requirePositive(metrics[1], 'SpriteAsset glyph height'),
                horizontalBearingX: requireFinite(metrics[2], 'SpriteAsset glyph bearing X'),
                horizontalBearingY: requireFinite(metrics[3], 'SpriteAsset glyph bearing Y'),
                horizontalAdvance: requirePositive(metrics[4], 'SpriteAsset glyph advance'),
            },
            glyphRect: {
                x: rect[0],
                y: rect[1],
                width: requirePositive(rect[2], 'SpriteAsset glyph rect width'),
                height: requirePositive(rect[3], 'SpriteAsset glyph rect height'),
            },
            glyphScale: requirePositive(glyphScale, 'SpriteAsset glyph scale'),
        })
    }
    return {
        kind: 'unity-runtime-sprite-atlas',
        name,
        faceInfo: {
            pointSize,
            scale: requireNonNegative(scale, 'SpriteAsset face scale'),
            ascentLine: requireNonNegative(ascentLine, 'SpriteAsset face ascent line'),
        },
        glyphs,
    }
}

function alignedString(fields, view, offset, label, allowEmpty = false) {
    const [size, start] = uint32(view, offset, `${label} size`)
    const end = start + size
    if ((!allowEmpty && size === 0) || end > fields.byteLength) {
        throw new Error(`Unity TMP ${label} is invalid`)
    }
    return [utf8.decode(fields.subarray(start, end)), (end + 3) & ~3]
}

function uint32(view, offset, label) {
    if (offset + 4 > view.byteLength) throw new Error(`Unity TMP ${label} is truncated`)
    return [view.getUint32(offset, true), offset + 4]
}

function float32(view, offset, label) {
    if (offset + 4 > view.byteLength) throw new Error(`Unity TMP ${label} is truncated`)
    return [requireFinite(view.getFloat32(offset, true), label), offset + 4]
}

function requireFinite(value, label) {
    if (!Number.isFinite(value)) throw new Error(`Unity TMP ${label} is invalid`)
    return value
}

function requirePositive(value, label) {
    const finite = requireFinite(value, label)
    if (finite <= 0) throw new Error(`Unity TMP ${label} is invalid`)
    return finite
}

function requireNonNegative(value, label) {
    const finite = requireFinite(value, label)
    if (finite < 0) throw new Error(`Unity TMP ${label} is invalid`)
    return finite
}
