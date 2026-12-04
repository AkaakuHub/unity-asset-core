export function projectUnityRuntimeSpriteAtlas(fields, texture, material, shader) {
    const characters = requireArray(fields?.m_SpriteCharacterTable, 'Sprite character table')
    const glyphs = requireArray(fields?.m_SpriteGlyphTable, 'Sprite glyph table')
    if (characters.length === 0 || characters.length !== glyphs.length) {
        throw new Error('Unity SpriteAsset character and glyph counts differ')
    }
    const charactersByGlyphIndex = new Map()
    for (const value of characters) {
        const character = requireRecord(value, 'Sprite character')
        const glyphIndex = requireInteger(character.m_GlyphIndex, 'Sprite character glyph index')
        if (charactersByGlyphIndex.has(glyphIndex)) {
            throw new Error(`Unity SpriteAsset glyph character is ambiguous: ${glyphIndex}`)
        }
        charactersByGlyphIndex.set(glyphIndex, {
            name: requireString(character.m_Name, 'Sprite character name'),
            unicode: requireInteger(character.m_Unicode, 'Sprite character unicode'),
            characterScale: requirePositiveNumber(
                character.m_Scale,
                'Sprite character scale',
            ),
        })
    }
    return {
        kind: 'unity-runtime-sprite-atlas',
        name: requireString(fields.m_Name, 'SpriteAsset name'),
        faceInfo: projectFaceInfo(fields.m_FaceInfo),
        glyphs: glyphs.map((value) => projectGlyph(value, charactersByGlyphIndex)),
        texture,
        material,
        shader,
    }
}

function projectFaceInfo(value) {
    const faceInfo = requireRecord(value, 'Sprite face info')
    return {
        pointSize: requireNonNegativeNumber(faceInfo.m_PointSize, 'Sprite face point size'),
        scale: requireNonNegativeNumber(faceInfo.m_Scale, 'Sprite face scale'),
        ascentLine: requireNonNegativeNumber(faceInfo.m_AscentLine, 'Sprite face ascent line'),
    }
}

function projectGlyph(value, charactersByGlyphIndex) {
    const glyph = requireRecord(value, 'Sprite glyph')
    const index = requireInteger(glyph.m_Index, 'Sprite glyph index')
    const character = charactersByGlyphIndex.get(index)
    if (character === undefined) {
        throw new Error(`Unity SpriteAsset glyph character is absent: ${index}`)
    }
    const metrics = requireRecord(glyph.m_Metrics, 'Sprite glyph metrics')
    const rect = requireRecord(glyph.m_GlyphRect, 'Sprite glyph rect')
    return {
        index,
        ...character,
        metrics: {
            width: requirePositiveNumber(metrics.m_Width, 'Sprite glyph width'),
            height: requirePositiveNumber(metrics.m_Height, 'Sprite glyph height'),
            horizontalBearingX: requireFiniteNumber(
                metrics.m_HorizontalBearingX,
                'Sprite glyph horizontal bearing X',
            ),
            horizontalBearingY: requireFiniteNumber(
                metrics.m_HorizontalBearingY,
                'Sprite glyph horizontal bearing Y',
            ),
            horizontalAdvance: requirePositiveNumber(
                metrics.m_HorizontalAdvance,
                'Sprite glyph horizontal advance',
            ),
        },
        glyphRect: {
            x: requireNonNegativeNumber(rect.m_X, 'Sprite glyph rect X'),
            y: requireNonNegativeNumber(rect.m_Y, 'Sprite glyph rect Y'),
            width: requirePositiveNumber(rect.m_Width, 'Sprite glyph rect width'),
            height: requirePositiveNumber(rect.m_Height, 'Sprite glyph rect height'),
        },
        glyphScale: requirePositiveNumber(glyph.m_Scale, 'Sprite glyph scale'),
    }
}

function requireRecord(value, label) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        throw new TypeError(`${label} is invalid`)
    }
    return value
}

function requireArray(value, label) {
    if (!Array.isArray(value)) throw new TypeError(`${label} is invalid`)
    return value
}

function requireString(value, label) {
    if (typeof value !== 'string' || value.length === 0) {
        throw new TypeError(`${label} is invalid`)
    }
    return value
}

function requireFiniteNumber(value, label) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new TypeError(`${label} is invalid`)
    }
    return value
}

function requirePositiveNumber(value, label) {
    const number = requireFiniteNumber(value, label)
    if (number <= 0) throw new RangeError(`${label} is invalid`)
    return number
}

function requireNonNegativeNumber(value, label) {
    const number = requireFiniteNumber(value, label)
    if (number < 0) throw new RangeError(`${label} is invalid`)
    return number
}

function requireInteger(value, label) {
    const number = requireFiniteNumber(value, label)
    if (!Number.isInteger(number)) throw new RangeError(`${label} is invalid`)
    return number
}
