import { expect, test } from 'bun:test'
import { selectUnityRuntimeSerializedObjects } from '../../runtime/selectUnityRuntimeSerializedObjects.js'

test('共有serialized objectからscene componentだけを除外する', () => {
    const component = { id: 'level2:10' }
    const referenced = { id: 'level2:20' }
    const external = { id: 'sharedassets2.assets:30' }

    const selected = selectUnityRuntimeSerializedObjects(
        [component, referenced, external],
        [component],
    )

    expect(selected).toEqual([referenced, external])
    expect(selected[0]).toBe(referenced)
    expect(selected[1]).toBe(external)
})
