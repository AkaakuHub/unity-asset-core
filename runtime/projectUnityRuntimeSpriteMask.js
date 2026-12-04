import {
    boolean,
    finiteNumber,
    integer,
} from './unityRuntimeTypeTreeValues.js'

export function projectUnityRuntimeSpriteMask(fields) {
    return {
        alphaCutoff: finiteNumber(fields.m_MaskAlphaCutoff, 'SpriteMask alpha cutoff'),
        isCustomRangeActive: boolean(fields.m_IsCustomRangeActive, 'SpriteMask custom range'),
        frontSortingLayerId: integer(fields.m_FrontSortingLayerID, 'SpriteMask front sorting layer ID'),
        frontSortingOrder: integer(fields.m_FrontSortingOrder, 'SpriteMask front sorting order'),
        backSortingLayerId: integer(fields.m_BackSortingLayerID, 'SpriteMask back sorting layer ID'),
        backSortingOrder: integer(fields.m_BackSortingOrder, 'SpriteMask back sorting order'),
    }
}
