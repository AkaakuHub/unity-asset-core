import {
    boolean,
    color4,
    integer,
    vector2,
} from './unityRuntimeTypeTreeValues.js'

export function projectUnityRuntimeSpriteRenderer(fields) {
    return {
        color: color4(fields.m_Color, 'SpriteRenderer color'),
        flipX: boolean(fields.m_FlipX, 'SpriteRenderer flip X'),
        flipY: boolean(fields.m_FlipY, 'SpriteRenderer flip Y'),
        drawMode: integer(fields.m_DrawMode, 'SpriteRenderer draw mode'),
        size: vector2(fields.m_Size, 'SpriteRenderer size'),
        sortingLayerId: integer(fields.m_SortingLayerID, 'SpriteRenderer sorting layer ID'),
        sortingOrder: integer(fields.m_SortingOrder, 'SpriteRenderer sorting order'),
        maskInteraction: integer(fields.m_MaskInteraction, 'SpriteRenderer mask interaction'),
        spriteSortPoint: integer(fields.m_SpriteSortPoint, 'SpriteRenderer sort point'),
    }
}
