import { expect, test } from 'bun:test'
import { projectPPtr } from '../../runtime/animationClip/projectUnityAnimationValues.js'

test('object graphの正規化済みPPtrをsigned 64bitのままprojectする', () => {
    const pathId = '-9223372036854775808'
    expect(projectPPtr({ m_FileID: 0, m_PathID: pathId }, 'clip')).toEqual({ fileId: 0, pathId })
    for (const invalid of ['01', '-0', '+1', '1.0', '9223372036854775808']) {
        expect(() => projectPPtr({ m_FileID: 0, m_PathID: invalid }, 'clip')).toThrow()
    }
})
