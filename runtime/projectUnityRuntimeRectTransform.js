import { vector2 } from './unityRuntimeTypeTreeValues.js'

export function projectUnityRuntimeRectTransform(fields, nodeId) {
    return {
        anchorMin: vector2(fields.m_AnchorMin, `${nodeId} RectTransform anchor minimum`),
        anchorMax: vector2(fields.m_AnchorMax, `${nodeId} RectTransform anchor maximum`),
        anchoredPosition: vector2(fields.m_AnchoredPosition, `${nodeId} RectTransform anchored position`),
        sizeDelta: vector2(fields.m_SizeDelta, `${nodeId} RectTransform size delta`),
        pivot: vector2(fields.m_Pivot, `${nodeId} RectTransform pivot`),
    }
}
